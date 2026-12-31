import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,validate,yards,landing,newHole,applyShot,recover,scoreLabel,shareText,activeHoleIndex,roundScore,buyHint,nextHintIndex,pickup,recordTarget} from '../lib/game.js';
import {getCourse,score,reveal} from '../lib/puzzles.js';
const course=getCourse('2026-12-30'),h=course.holes[0];
test('rank mapping endpoints and monotonicity',()=>{assert.equal(yards(0,250),0);assert.equal(yards(1,250),1);assert.equal(yards(249,250),350);for(let i=2;i<250;i++)assert.ok(yards(i,250)>yards(i-1,250));assert.throws(()=>yards(-1,10));assert.throws(()=>yards(10,10));assert.equal(yards(1,2),1);});
test('normalization, token validation',()=>{assert.equal(normalize('  LAVA '),'lava');assert.equal(validate('  Lava '),null);for(const w of ['','hot lava','ice-cream',"can't",'123','éclair','a'.repeat(41)])assert.equal(validate(w),'INVALID_WORD');});
test('synthetic scoring is deterministic, exact and two-way',()=>{const lava=score(course.courseId,'h1','lava');const ocean=score(course.courseId,'h1','ocean');const answer=score(course.courseId,'h1','volcano');assert.equal(answer.yards,0);assert.equal(answer.solved,true);assert.ok(lava.rank<h.startRank);assert.ok(ocean.rank>h.startRank);assert.equal(score(course.courseId,'h1','lava').rank,lava.rank);assert.equal(score(course.courseId,'h1','zqxyz').error,'UNKNOWN_WORD');assert.equal(reveal(course.courseId,'h1'),'volcano');});
test('stroke tracking, best independent of latest, finish locks',()=>{let s=newHole(h);s=applyShot(s,h,score(course.courseId,'h1','lava'));assert.equal(s.history.length,1);assert.equal(s.bestGuess.word,'lava');s=applyShot(s,h,score(course.courseId,'h1','ocean'));assert.equal(s.history.length,2);assert.equal(s.history[1].feedback,'Farther');assert.equal(s.bestGuess.word,'lava');s=applyShot(s,h,score(course.courseId,'h1','volcano'));assert.equal(s.history.length,3);assert.equal(s.status,'solved');assert.equal(s.currentDistance,0);assert.equal(applyShot(s,h,score(course.courseId,'h1','fire')),s);});
test('duplicate and tee do not count; recovery and corruption',()=>{let s=newHole(h);const hit=score(course.courseId,'h1','lava');s=applyShot(s,h,hit);assert.equal(applyShot(s,h,hit),s);assert.equal(applyShot(s,h,{...hit,word:h.startWord}),s);assert.equal(recover(h,s).history.length,1);assert.equal(recover(h,{...s,scoringVersion:'wrong'}).history.length,0);assert.equal(recover(h,{...s,history:[{word:'lava',rank:-1,yards:0}]}).history.length,0);});
test('ball lies on fixed radial corridor, always in SVG bounds',()=>{assert.deepEqual(landing(0),{x:180,y:65});assert.deepEqual(landing(350),{x:180,y:358});for(let i=0;i<=350;i++)assert.ok(landing(i).y>=65&&landing(i).y<=358);});
test('golf scores and sharing without answers',()=>{assert.equal(scoreLabel(1,4),'Hole in one');assert.equal(scoreLabel(2,4),'Eagle');assert.equal(scoreLabel(3,4),'Birdie');assert.equal(scoreLabel(4,4),'Par');assert.equal(scoreLabel(5,4),'Bogey');assert.equal(scoreLabel(6,4),'Double bogey');const states=Object.fromEntries(course.holes.map(h=>[h.id,newHole(h)]));states.h1=applyShot(states.h1,h,score(course.courseId,'h1','volcano'));const message=shareText(course,states,'http://localhost:3000');assert.ok(message.includes('Hole in one'));assert.ok(!message.includes('volcano'));assert.ok(message.includes('Course incomplete'));});

const guess = (state, hole, word) => applyShot(state, hole, score(course.courseId, hole.id, word));
const wrong = ['lava', 'fire', 'smoke', 'earthquake', 'ocean'];

test('a last-stroke exact guess holes out, while a miss caps at the same score', () => {
  const hole = {...h, maxScore: 3};
  const start = wrong.slice(0, 2).reduce((state, word) => guess(state, hole, word), newHole(hole));
  const holed = guess(start, hole, 'volcano');
  const capped = guess(start, hole, 'ocean');
  assert.equal(holed.status, 'solved');
  assert.equal(holed.score, 3);
  assert.equal(capped.status, 'capped');
  assert.equal(capped.score, 3);
  assert.equal(capped.endedReason, 'score-cap');
  assert.equal(guess(capped, hole, 'volcano'), capped);
});

test('pickup at zero or after a shot records the cap and retains actual guesses', () => {
  for (const state of [newHole(h), guess(newHole(h), h, 'lava')]) {
    const capped = pickup(state, h);
    assert.equal(capped.score, h.maxScore);
    assert.equal(capped.endedReason, 'voluntary-pickup');
    assert.equal(capped.history, state.history);
    assert.equal(pickup(capped, h), capped);
    assert.deepEqual(recover(h, recordTarget(capped, 'volcano')), recordTarget(capped, 'volcano'));
  }
});

test('hints charge once, in sequence, after par and leave the ball and best shot alone', () => {
  const hint1 = {index: 1, text: 'First clue'};
  const hint2 = {index: 2, text: 'More specific clue'};
  const start = wrong.slice(0, h.par - 1).reduce((state, word) => guess(state, h, word), newHole(h));
  assert.equal(buyHint(start, h, hint1), start);
  const atPar = guess(start, h, wrong[h.par - 1]);
  assert.equal(buyHint(atPar, h, hint2), atPar);
  const first = buyHint(atPar, h, hint1);
  assert.equal(buyHint(first, h, hint1), first);
  const second = buyHint(first, h, hint2);
  assert.equal(second.score, h.par + 2);
  assert.equal(second.history, atPar.history);
  assert.equal(second.currentDistance, atPar.currentDistance);
  assert.equal(second.bestGuess, atPar.bestGuess);
  assert.equal(nextHintIndex(second, h), null);
  assert.deepEqual(recover(h, second), second);
  const holed = guess(second, h, 'volcano');
  assert.equal(holed.score, h.par + 3);
  assert.deepEqual(recover(h, holed), holed);
});

test('cap policy either reserves an answer attempt or ends the hole on the hint', () => {
  const reserve = {...h, maxScore: h.par + 1};
  const atPar = wrong.slice(0, h.par).reduce((state, word) => guess(state, reserve, word), newHole(reserve));
  const hint = {index: 1, text: 'First clue'};
  assert.equal(buyHint(atPar, reserve, hint), atPar);
  const endHole = {...reserve, hintCapPolicy: 'end-hole'};
  const capped = buyHint(atPar, endHole, hint);
  assert.equal(capped.status, 'capped');
  assert.equal(capped.endedReason, 'hint-cap');
  assert.equal(capped.score, endHole.maxScore);
  assert.deepEqual(recover(endHole, capped), capped);
});

test('progress resumes under the current version and isolates legacy DNF and stale rules', () => {
  const shot = guess(newHole(h), h, 'lava');
  assert.deepEqual(recover(h, {...shot, score: 99}), shot);
  assert.deepEqual(recover(h, {...shot, rulesVersion: 'different'}), newHole(h));
  const legacy = {...shot, rulesVersion: undefined, hints: undefined};
  assert.deepEqual(recover(h, legacy, {legacy: true}), shot);
  assert.deepEqual(recover(h, {...legacy, status: 'dnf'}, {legacy: true}), newHole(h));
  assert.equal(guess(shot, h, 'unrecognizedword'), shot);
});

test('unlock sequence and share a three-hole total including caps without spoilers', () => {
  const states = Object.fromEntries(course.holes.map(hole => [hole.id, newHole(hole)]));
  assert.equal(activeHoleIndex(course, states), 0);
  states.h1 = recordTarget(pickup(states.h1, h), 'volcano');
  assert.equal(activeHoleIndex(course, states), 1);
  assert.equal(roundScore(course, states), null);
  states.h2 = guess(states.h2, course.holes[1], 'bridge');
  assert.equal(activeHoleIndex(course, states), 2);
  states.h3 = recordTarget(pickup(states.h3, course.holes[2]), 'movie');
  const total = h.maxScore + 1 + course.holes[2].maxScore;
  const par = course.holes.reduce((sum, hole) => sum + hole.par, 0);
  assert.deepEqual(roundScore(course, states), {strokes: total, par, relative: total - par});
  const message = shareText(course, states);
  assert.match(message, /Capped/);
  assert.match(message, /Holed/);
  assert.ok(message.includes(`${total} strokes`));
  assert.doesNotMatch(message, /volcano|bridge|movie/);
});
