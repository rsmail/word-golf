import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import { join } from 'node:path';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { createSchedule } from '../lib/daily-schedule.js';
import { msUntilNextUtcDay, resumeCourse, recoverCourse, shareScorecard } from '../public/daily.js';
import { applyShot, newHole, pickup, recover, shareText, yards } from '../public/game.js';

const days = Array.from({ length: 7 }, (_, index) => `2030-01-0${index + 1}`);
const vocabulary = ['tee', ...Array.from('abcdefghijklmnopqrstu', letter => `test${letter}`)];
const holes = vocabulary.slice(1).map((target, index) => ({
  id: `hole-${index + 1}`, par: 3, maxScore: 8, hint: 'Synthetic test clue',
  extraHints: ['Synthetic paid clue'], approved: true, startWord: 'tee', target,
  ranks: vocabulary.map(word => word === target ? 0 : 1 + vocabulary.filter(item => item !== target).indexOf(word))
}));
const bank = {
  mode: 'real-reviewed', scheduleVersion: 1, scoringVersion: 'test-v1',
  vocabulary, holes, courses: days.map((date, index) => ({
    date,
    holeIds: holes.slice(index * 3, index * 3 + 3).map(hole => hole.id)
  }))
};

let directory, server, base, clockDate;
test.before(async () => {
  directory = await mkdtemp(join(os.tmpdir(), 'word-golf-test-'));
  const path = join(directory, 'daily-test.json');
  await writeFile(path, JSON.stringify(bank));
  const original = process.env.WORD_LINKS_DATA;
  process.env.WORD_LINKS_DATA = path;
  try {
    const { createHandler } = await import('../server.js');
    clockDate = days[0];
    server = http.createServer(createHandler(undefined, () => clockDate));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  } finally {
    if (original === undefined) delete process.env.WORD_LINKS_DATA;
    else process.env.WORD_LINKS_DATA = original;
  }
});
test.after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (directory) await rm(directory, { recursive: true, force: true });
});

test('reviewed dates change at UTC midnight and past courses remain exact and playable', async () => {
  const post = (endpoint, body) => fetch(`${base}/api/${endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const today = await fetch(`${base}/api/course`);
  assert.equal(today.headers.get('cache-control'), 'no-store');
  const course = await today.json();
  assert.equal(course.date, days[0]);
  assert.deepEqual(course.holes.map(h => h.id), bank.courses[0].holeIds);
  assert.deepEqual(course.holes.map(h => h.number), [1, 2, 3]);
  for (const secret of ['target', 'ranks', 'extraHints', 'approved']) {
    assert.equal(Object.hasOwn(course.holes[0], secret), false);
  }
  assert.equal((await fetch(`${base}/api/course?date=${days[1]}`)).status, 404);
  assert.equal((await fetch(`${base}/api/course?date=2030-02-31`)).status, 404);
  const future = { courseId: `daily-${days[1]}-test-v1`, holeId: holes[3].id };
  assert.equal((await post('guess', { ...future, word: holes[3].target })).status, 404);
  assert.equal((await post('reveal', future)).status, 404);
  assert.equal((await post('hint', { ...future, index: 1 })).status, 404);
  const wrongHole = { courseId: course.courseId, holeId: holes[3].id };
  assert.equal((await post('reveal', wrongHole)).status, 404);
  assert.equal((await post('guess', { ...wrongHole, word: holes[3].target })).status, 404);
  assert.equal((await post('reveal', { courseId: course.courseId.replace('test-v1', 'test-v2'), holeId: holes[0].id })).status, 404);
  clockDate = days[1];
  const next = await (await fetch(`${base}/api/course`)).json();
  assert.deepEqual(next.holes.map(hole => hole.id), bank.courses[1].holeIds);
  const past = await (await fetch(`${base}/api/course?date=${days[0]}`)).json();
  assert.deepEqual(past, course);
  const exact = await post('guess', { courseId: past.courseId, holeId: holes[0].id, word: holes[0].target });
  assert.equal((await exact.json()).solved, true);
  assert.equal((await fetch(`${base}/data/generated/daily-test.json`)).status, 404);
  assert.equal((await fetch(`${base}/lib/puzzles.js`)).status, 404);
  clockDate = '2030-01-08';
  assert.equal((await fetch(`${base}/api/course`)).status, 404);
});

test('schedule rejects unreviewed, incomplete, malformed and repeated assignments', () => {
  for (const mutate of [
    draft => draft.courses.pop(),
    draft => { draft.courses[0].holeIds[0] = draft.courses[1].holeIds[0]; },
    draft => { draft.courses[1].date = '2030-02-30'; },
    draft => { draft.holes[0].approved = false; },
    draft => { draft.holes[1].target = draft.holes[0].target; }
  ]) {
    const draft = structuredClone(bank);
    mutate(draft);
    assert.throws(() => createSchedule(draft, draft.holes), /Invalid puzzle schedule/);
  }
  assert.throws(() => createSchedule({ ...bank, mode: 'real-unreviewed' }, holes, { production: true }), /production/);
});

test('prior rounds resume between holes and an explicit switch survives a refresh', () => {
  const old = `daily-${days[0]}-test-v1`;
  const next = `daily-${days[1]}-test-v1`;
  const state = {
    [old]: { one: { status: 'solved', history: [{}] }, two: { status: 'capped' }, three: { status: 'playing', history: [] } },
    'daily-2030-02-30-test-v1': { one: { status: 'playing', history: [{}] } },
    'daily-2030-01-03-test-v1': { one: { status: 'playing', history: [{}] } }
  };
  assert.deepEqual(resumeCourse(state, null, days[1]), { date: days[0], courseId: old });
  assert.deepEqual(resumeCourse(state, old, days[1]), { date: days[0], courseId: old });
  assert.deepEqual(resumeCourse(state, next, days[1]), { date: days[1], courseId: next });
  assert.deepEqual(resumeCourse({ [old]: 'damaged' }, old, days[1]), { date: days[1] });
  assert.equal(msUntilNextUtcDay(new Date('2030-01-01T23:59:59.950Z')), 50);
});

test('recovering and sharing a mixed scorecard preserves numeric caps without spoilers', async () => {
  const course = await (await fetch(`${base}/api/course?date=${days[0]}`)).json();
  const [a, b, c] = course.holes;
  const firstShot = { word: 'secretguess', rank: 1, yards: yards(1, a.vocabSize) };
  const solved = { word: 'secretanswer', rank: 0, yards: 0 };
  const state = recoverCourse(course, {
    [a.id]: applyShot(applyShot(newHole(a), a, firstShot), a, solved),
    [b.id]: { ...pickup(newHole(b), b), target: 'cappedanswer' },
    [c.id]: applyShot(newHole(c), c, solved)
  }, recover);
  const text = shareText(course, state, 'https://example.com');
  assert.match(text, /Capped \(8\/3\)/);
  assert.match(text, /11 strokes.*\+2/);
  assert.doesNotMatch(text, /secretguess|secretanswer|cappedanswer|Synthetic test clue/);
  assert.equal(recoverCourse(course, null, recover)[a.id].status, 'playing');
  assert.equal(recoverCourse(course, { [a.id]: { ...state[a.id], scoringVersion: 'stale' } }, recover)[a.id].status, 'playing');
  const result = await shareScorecard({
    share: async () => { throw new Error('Native sharing unavailable'); },
    clipboard: { writeText: async copied => assert.equal(copied, text) }
  }, text);
  assert.equal(result, 'copied');
  assert.equal(await shareScorecard({}, text), 'manual');
  assert.equal(await shareScorecard({ share: async () => { throw new DOMException('Cancelled', 'AbortError'); } }, text), 'cancelled');
});
