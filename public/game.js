export const MAX_YARDS = 350;
export const MAX_STROKES = 100;
export const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
export function validate(word) {
  if (typeof word !== 'string' || word.length > 40 || !/^[a-z]+$/.test(normalize(word))) return 'INVALID_WORD';
  return null;
}
export function yards(rank, size, maximum = MAX_YARDS) {
  if (!Number.isInteger(rank) || !Number.isInteger(size) || size < 2 || rank < 0 || rank >= size) throw new RangeError('Invalid rank or vocabulary size');
  if (rank === 0) return 0;
  if (size === 2) return 1;
  return 1 + (maximum - 1) * Math.log(rank) / Math.log(size - 1);
}
export function scoreLabel(strokes, par) {
  if (strokes === 1) return 'Hole in one';
  return ({'-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey'})[String(strokes-par)] ?? `${strokes-par > 0 ? '+' : ''}${strokes-par} vs par`;
}
export function zone(distance) { return distance <= 35 ? 'Green' : distance <= 200 ? 'Fairway' : 'Rough'; }
export function landing(distance) {
  const safe = Math.max(0, Math.min(MAX_YARDS, Number(distance) || 0));
  // 350 yd at (180, 358), 0 yd at (180, 65): identical distance => identical radius.
  return { x: 180, y: 65 + (safe / MAX_YARDS) * 293 };
}

export function newHole(meta) {
  return {
    courseId: meta.courseId, holeId: meta.id, scoringVersion: meta.scoringVersion,
    rulesVersion: meta.rulesVersion, status: 'playing', endedReason: null,
    history: [], hints: [], score: 0, target: null,
    currentDistance: meta.startYards, currentRank: meta.startRank, bestGuess: null
  };
}

function finish(state, status, endedReason, score = state.score) {
  return {...state, status, endedReason, score};
}

export function applyShot(state, meta, shot) {
  if (state.status !== 'playing' || !shot || validate(shot.word)) return state;
  const word = normalize(shot.word);
  if (word === meta.startWord || state.history.some(guess => guess.word === word)) return state;
  const {rank} = shot;
  if (!Number.isInteger(rank) || rank < 0 || rank >= meta.vocabSize ||
      !Number.isFinite(shot.yards) || Math.abs(yards(rank, meta.vocabSize) - shot.yards) > 0.001) return state;

  const feedback = rank < state.currentRank ? 'Closer' : rank > state.currentRank ? 'Farther' : 'Same distance';
  const entry = {word, rank, yards: shot.yards, feedback};
  const next = {
    ...state, history: [...state.history, entry], score: state.score + 1,
    currentDistance: shot.yards, currentRank: rank,
    bestGuess: !state.bestGuess || rank < state.bestGuess.rank ? entry : state.bestGuess
  };
  if (rank === 0) return finish(next, 'solved', 'exact-guess');
  if (next.score === meta.maxScore) return finish(next, 'capped', 'score-cap');
  return next;
}

export function nextHintIndex(state, meta) {
  if (state.status !== 'playing' || state.history.length < meta.par || state.hints.length >= meta.hintCount) return null;
  if (meta.hintCapPolicy === 'reserve-shot' && state.score + 1 >= meta.maxScore) return null;
  return state.hints.length + 1;
}

export function buyHint(state, meta, hint) {
  const index = nextHintIndex(state, meta);
  if (index === null || hint?.index !== index || typeof hint.text !== 'string' || !hint.text.trim()) return state;
  const purchase = {index, text: hint.text, afterGuesses: state.history.length};
  const next = {...state, hints: [...state.hints, purchase], score: state.score + 1};
  return next.score === meta.maxScore ? finish(next, 'capped', 'hint-cap') : next;
}

export function pickup(state, meta) {
  return state.status === 'playing' ? finish(state, 'capped', 'voluntary-pickup', meta.maxScore) : state;
}

export function recordTarget(state, target) {
  if (state.status !== 'capped' || validate(target)) return state;
  return {...state, target: normalize(target)};
}

export function recover(meta, saved, {legacy = false} = {}) {
  const initial = newHole(meta);
  if (!saved || saved.courseId !== meta.courseId || saved.holeId !== meta.id ||
      saved.scoringVersion !== meta.scoringVersion || !Array.isArray(saved.history) ||
      saved.history.length > meta.maxScore) return initial;
  if (legacy && !['playing', 'solved'].includes(saved.status)) return initial;
  if (!legacy && (saved.rulesVersion !== meta.rulesVersion || !Array.isArray(saved.hints) ||
      saved.hints.length > meta.hintCount)) return initial;

  const hints = legacy ? [] : saved.hints;
  let state = initial;
  let hintCursor = 0;
  for (let shots = 0; shots <= saved.history.length; shots++) {
    if (shots > 0) {
      const next = applyShot(state, meta, saved.history[shots - 1]);
      if (next === state) return initial;
      state = next;
    }
    while (hints[hintCursor]?.afterGuesses === shots) {
      const next = buyHint(state, meta, hints[hintCursor++]);
      if (next === state) return initial;
      state = next;
    }
  }
  if (hintCursor !== hints.length) return initial;
  if (!legacy && saved.endedReason === 'voluntary-pickup') state = pickup(state, meta);
  if (saved.status !== state.status || (!legacy && saved.endedReason !== state.endedReason)) return initial;
  return recordTarget(state, saved.target);
}

export function activeHoleIndex(course, states) {
  const index = course.holes.findIndex(hole => states[hole.id]?.status !== 'solved' && states[hole.id]?.status !== 'capped');
  return index === -1 ? course.holes.length - 1 : index;
}

export function roundScore(course, states) {
  if (course.holes.some(hole => states[hole.id]?.status !== 'solved' && states[hole.id]?.status !== 'capped')) return null;
  const strokes = course.holes.reduce((total, hole) => total + states[hole.id].score, 0);
  const par = course.holes.reduce((total, hole) => total + hole.par, 0);
  return {strokes, par, relative: strokes - par};
}

export function relativeScore(value) {
  return value > 0 ? '+' + value : String(value);
}

export function shareText(course, states, url) {
  const label = course.mode === 'synthetic-fixture' ? 'DEMO / SYNTHETIC SCORES'
    : course.mode === 'real-unreviewed' ? 'PRACTICE / PREVIEW RANKINGS' : 'DAILY COURSE';
  const lines = [`WORD GOLF · ${course.date}`, label];
  course.holes.forEach((hole, index) => {
    const state = states[hole.id];
    let result = 'Not finished';
    if (state?.status === 'solved') result = `Holed · ${scoreLabel(state.score, hole.par)} (${state.score}/${hole.par})`;
    if (state?.status === 'capped') result = `Capped (${state.score}/${hole.par})`;
    lines.push(`H${index + 1}  ${result}`);
  });
  const total = roundScore(course, states);
  lines.push(total ? `${total.strokes} strokes · ${relativeScore(total.relative)}` : 'Course incomplete');
  if (url) lines.push(url);
  return lines.join('\n');
}
