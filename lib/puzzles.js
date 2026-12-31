import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applyShot, buyHint, MAX_STROKES, newHole, nextHintIndex, normalize, validate, yards } from './game.js';
// Private server modules: neither fixtures nor generated rankings are served as static files.
const path=resolve(process.cwd(),process.env.WORD_LINKS_DATA || 'data/fixtures/puzzles.json');
const bank=JSON.parse(readFileSync(path,'utf8'));
if (!Array.isArray(bank.vocabulary) || bank.vocabulary.length < 2 || !Array.isArray(bank.holes) || bank.holes.length !== 3) throw new Error('Invalid puzzle bank');
const words=bank.vocabulary;
const vocab=new Map(words.map((w,i)=>[w,i]));
if (vocab.size !== words.length || words.some(word => validate(word) || normalize(word) !== word)) throw new Error('Invalid puzzle vocabulary');
export const mode=bank.mode;
export const scoringVersion=bank.scoringVersion;
const rulesVersion = bank.rulesVersion ?? 'golf-rules-v1';
const hintCapPolicies = ['reserve-shot', 'end-hole'];

function holeRules(hole) {
  // Legacy generated banks retain the old safety ceiling as a provisional score cap.
  const maxScore = hole.maxScore ?? MAX_STROKES;
  const extraHints = hole.extraHints ?? [];
  const hintCapPolicy = hole.hintCapPolicy ?? 'reserve-shot';
  if (!Number.isInteger(hole.par) || hole.par < 1 || !Number.isInteger(maxScore) ||
      maxScore < hole.par || maxScore > MAX_STROKES || !hintCapPolicies.includes(hintCapPolicy) ||
      !Array.isArray(extraHints) || extraHints.length > MAX_STROKES ||
      extraHints.some(hint => typeof hint !== 'string' || !hint.trim() || hint.length > 160)) {
    throw new Error(`Invalid golf rules for hole ${hole.id}`);
  }
  return {maxScore, extraHints, hintCapPolicy};
}

const H=bank.holes.map((h,i)=>{
  if (!vocab.has(h.target) || !vocab.has(h.startWord) || h.target === h.startWord ||
      typeof h.hint !== 'string' || !h.hint.trim()) throw new Error('Puzzle has an invalid target, tee word or clue');
  let ranks;
  if(Array.isArray(h.ranks)) {
    ranks=h.ranks;
  } else {
    // Synthetic fixture ONLY, deterministic artificial ranking based on hand-selected exemplars.
    if(mode!=='synthetic-fixture') throw new Error('Real scoring requires generated ranks');
    const ordered=[h.target,...h.near.filter(w=>w!==h.target),...words.filter(w=>w!==h.target && !h.near.includes(w) && !h.far.includes(w)),...h.far];
    const map=new Map([...new Set(ordered)].map((w,j)=>[w,j]));
    ranks=words.map(w=>map.get(w));
  }
  if (ranks.length !== words.length || new Set(ranks).size !== words.length || ranks[vocab.get(h.target)] !== 0 ||
      ranks.some(rank => !Number.isInteger(rank) || rank < 0 || rank >= words.length)) throw new Error('Bad generated ranks');
  const startRank=ranks[vocab.get(h.startWord)];
  const id = h.id ?? `h${i+1}`;
  return {...h,...holeRules(h),id,ranks,startRank,startYards:yards(startRank,words.length)};
});
export const availableDates = bank.dates ?? null;
if (new Set(H.map(hole => hole.id)).size !== H.length) throw new Error('Duplicate hole IDs');

function publicCourse(course) {
  if (!course) return null;
  const { courseId, date } = course;
  return {
    courseId, date, scoringVersion, rulesVersion, mode,
    holes: course.holes.map((hole, index) => ({
      id: hole.id, number: index + 1, par: hole.par, maxScore: hole.maxScore,
      hintCount: hole.extraHints.length, hintCapPolicy: hole.hintCapPolicy,
      startWord: hole.startWord, hint: hole.hint, startYards: hole.startYards,
      startRank: hole.startRank, vocabSize: words.length, courseId, scoringVersion, rulesVersion
    }))
  };
}
export function getCourse(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  if (availableDates && !availableDates.includes(date)) return null;
  const courseId = `${mode === 'synthetic-fixture' ? 'demo' : 'daily'}-${date}-${scoringVersion}`;
  return publicCourse({courseId, date, holes: H});
}

function findHole(courseId, holeId) {
  if (typeof courseId !== 'string') return null;
  const date = courseId.match(/^(?:daily|demo)-(\d{4}-\d{2}-\d{2})-/)?.[1];
  if (!date || getCourse(date)?.courseId !== courseId) return null;
  return H.find(hole => hole.id === holeId) ?? null;
}
export function score(courseId,holeId,word) {
  const hole = findHole(courseId, holeId);
  if (!hole) return null;
  const index=vocab.get(word);
  if(index===undefined) return {error:'UNKNOWN_WORD'};
  const rank=hole.ranks[index];
  return {accepted:true,word,rank,yards:yards(rank,words.length),solved:rank===0};
}
export function reveal(courseId,holeId) {
  const hole = findHole(courseId, holeId);
  return hole?.target ?? null;
}

export function requestHint(meta, {index, guesses, previousHints}) {
  if (!Number.isInteger(index) || index < 1 || index > meta.hintCount ||
      !Array.isArray(guesses) || guesses.length > meta.maxScore ||
      !Array.isArray(previousHints) || previousHints.length !== index - 1) return null;

  const hole = findHole(meta.courseId, meta.id);
  if (!hole) return null;
  let state = newHole(meta);
  for (const raw of guesses) {
    if (validate(raw)) return null;
    const shot = score(meta.courseId, meta.id, normalize(raw));
    const next = applyShot(state, meta, shot);
    if (next === state) return null;
    state = next;
  }
  // The previous clues prove access to their steps without a server-side guest session.
  for (const [offset, text] of previousHints.entries()) {
    if (text !== hole.extraHints[offset]) return null;
    const next = buyHint(state, meta, {index: offset + 1, text});
    if (next === state) return null;
    state = next;
  }
  if (nextHintIndex(state, meta) !== index) return null;
  return {index, text: hole.extraHints[index - 1]};
}
