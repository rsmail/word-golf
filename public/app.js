import {
  activeHoleIndex, applyShot, buyHint, nextHintIndex, normalize, pickup, recordTarget,
  recover, relativeScore, roundScore, scoreLabel, shareText, validate
} from './game.js';
import {landing, zone} from './game.js';
import {isRecord, msUntilNextUtcDay, recoverCourse, resumeCourse, shareScorecard, utcDate as today} from './daily.js';
const $ = id => document.getElementById(id);

function renderCourse(hole, state) {
  const label = course.mode === 'synthetic-fixture' ? 'Practice · Synthetic scores'
    : course.mode === 'real-unreviewed' ? 'Practice · Preview rankings' : 'Daily course';
  $('courseDate').textContent = `${course.date} · ${label}`;
  $('holeTitle').innerHTML = `Hole ${String(hole.number).padStart(2, '0')} <span>/ ${String(course.holes.length).padStart(2, '0')}</span>`;
  $('parPill').textContent = `PAR ${hole.par}`;
  $('zone').textContent = state.status === 'solved' ? 'IN THE CUP!' : state.status === 'capped' ? 'HOLE ENDED' :
    state.history.length ? zone(state.currentDistance).toUpperCase() : 'ON THE TEE';
  $('teeLabel').textContent = 'TEE: ' + hole.startWord.toUpperCase().slice(0, 12);
  $('progressFill').style.width = `${Math.max(0, 100 * (1 - state.currentDistance / 350))}%`;
  const position = landing(state.currentDistance);
  const previous = state.history.length ? landing(state.history.at(-2)?.yards ?? hole.startYards) : null;
  for (const [id, offset] of [['ball', 0], ['shadow', 5], ['dimple', -3]]) {
    $(id).setAttribute('cy', position.y + offset);
  }
  if (previous) $('previous').setAttribute('transform', `translate(0 ${previous.y - 358})`);
  $('previous').setAttribute('opacity', previous ? '1' : '0');
}

const STORAGE = 'word-links:progress:v2';
const LEGACY_STORAGE = 'word-links:progress:v1';
const LAST_COURSE = 'word-links:last-course:v1';
let course, states, selected = 0, pending = false, session = 0;
const meta = () => course.holes[selected];
const current = () => states[meta().id];

function setNotice(text) {
  $('notice').textContent = text;
  $('notice').classList.toggle('visible', Boolean(text));
}

function feedback(text, style = '') {
  $('feedback').textContent = text;
  $('feedback').className = 'feedback ' + style;
}

async function api(path, body) {
  const res = await fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.message || 'Something went wrong.');
  return result;
}

function getSaved(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (isRecord(saved)) return saved;
  } catch {}
  return {};
}

function persist() {
  try {
    const saved = getSaved(STORAGE);
    saved[course.courseId] = states;
    localStorage.setItem(STORAGE, JSON.stringify(saved));
    localStorage.setItem(LAST_COURSE, course.courseId);
  } catch {
    setNotice('Progress could not be saved on this device.');
  }
}

async function loadCourse(date, expectedCourseId) {
  const token = ++session;
  pending = true;
  render();
  setNotice('Loading course…');
  try {
    let res = await fetch('/api/course?date=' + encodeURIComponent(date), {cache: 'no-store'});
    let nextCourse = res.ok ? await res.json() : null;
    let notice = '';
    if (expectedCourseId && (res.status === 404 || (res.ok && nextCourse.courseId !== expectedCourseId))) {
      notice = 'Your saved course is unavailable in this version. Its progress is still saved on this device.';
      res = await fetch('/api/course', {cache: 'no-store'});
      nextCourse = res.ok ? await res.json() : null;
    }
    if (token !== session) return;
    if (!res.ok) throw Error(notice || (res.status === 404 ? 'There is no published course for this UTC date.' : 'Could not load the course. Try again.'));
    const saved = getSaved(STORAGE)[nextCourse.courseId];
    const legacy = saved === undefined;
    const stored = legacy ? getSaved(LEGACY_STORAGE)[nextCourse.courseId] : saved;
    course = nextCourse;
    states = recoverCourse(course, stored, recover, legacy);
    selected = activeHoleIndex(course, states);
    $('guessInput').value = '';
    render();
    setNotice(notice);
    persist();
  } catch (err) {
    if (token === session) setNotice(err.message || 'Could not load the course.');
  } finally {
    if (token === session) {
      pending = false;
      render();
      updateNewDay();
    }
  }
  if (token === session) revealIfNeeded();
}

function renderHistory(state) {
  $('historyCount').textContent = `${state.history.length} SHOT${state.history.length === 1 ? '' : 'S'}`;
  const rows = state.history.toReversed().map((guess, index) => {
    const row = document.createElement('li');
    const word = document.createElement('div');
    const number = document.createElement('span');
    number.className = 'shot-index';
    number.textContent = '#' + String(state.history.length - index).padStart(2, '0');
    const label = document.createElement('span');
    label.className = 'shot-word';
    label.textContent = guess.word;
    word.append(number, label);
    const distance = document.createElement('span');
    distance.className = 'shot-distance';
    distance.textContent = Math.round(guess.yards) + ' yd';
    const status = document.createElement('span');
    status.className = 'shot-feedback' + (guess.feedback === 'Closer' ? ' closer' : '');
    status.textContent = guess.rank === 0 ? 'Holed' : guess.feedback;
    row.append(word, distance, status);
    return row;
  });
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-history';
    empty.textContent = 'No shots yet.';
    rows.push(empty);
  }
  $('history').replaceChildren(...rows);
}

function renderScorecard() {
  const unlocked = activeHoleIndex(course, states);
  const tabs = course.holes.map((hole, index) => {
    const button = document.createElement('button');
    button.className = 'hole-tab' + (selected === index ? ' active' : '');
    button.disabled = pending || index > unlocked;
    button.setAttribute('aria-pressed', String(selected === index));
    const title = document.createElement('strong');
    title.textContent = `Hole ${index + 1} · Par ${hole.par}`;
    const status = document.createElement('span');
    const state = states[hole.id];
    if (index > unlocked) status.textContent = 'Locked';
    else if (state.status === 'solved') status.textContent = `Holed · ${state.score} · ${scoreLabel(state.score, hole.par)}`;
    else if (state.status === 'capped') status.textContent = `Capped · ${state.score}`;
    else status.textContent = `${state.score} · In play`;
    button.append(title, status);
    button.onclick = () => selectHole(index);
    return button;
  });
  $('holeTabs').replaceChildren(...tabs);
  const total = roundScore(course, states);
  $('roundSummary').textContent = total
    ? `Round complete · ${total.strokes} strokes on par ${total.par} (${relativeScore(total.relative)})`
    : 'Finish all three holes for a round score.';
  $('nextHole').hidden = selected >= unlocked;
  $('nextHole').disabled = pending;
  updateNewDay();
}

function updateNewDay() {
  const button = $('today');
  button.hidden = course ? course.date === today() : pending;
  button.disabled = pending;
  button.textContent = course ? "Switch to today's course" : 'Retry loading course';
}

function render() {
  if (!course) return;
  const hole = meta();
  const state = current();
  const playing = state.status === 'playing';
  renderCourse(hole, state);
  $('hint').textContent = hole.hint;
  $('distance').textContent = Math.round(state.currentDistance);
  $('strokes').textContent = state.score;
  $('scoreDetails').textContent = `${state.history.length} guesses · ${state.hints.length} hint ${state.hints.length === 1 ? 'stroke' : 'strokes'} · Max ${hole.maxScore}`;
  $('best').hidden = !state.bestGuess;
  if (state.bestGuess) $('best').textContent = `Best shot: ${state.bestGuess.word} · ${Math.round(state.bestGuess.yards)} yd`;
  $('guessInput').disabled = !playing || pending;
  $('shootButton').disabled = !playing || pending;
  $('shootButton').textContent = playing ? 'Take shot' : 'Hole finished';
  $('giveUp').hidden = !playing;
  $('giveUp').disabled = pending;
  $('answer').hidden = !state.target;
  $('answer').textContent = state.target ? `The word was ${state.target}.` : '';
  $('revealAnswer').hidden = state.status !== 'capped' || Boolean(state.target) || pending;

  const index = nextHintIndex(state, hole);
  $('buyHint').hidden = index === null;
  $('buyHint').disabled = pending;
  if (index !== null) $('buyHint').textContent = `Caddie Hint ${index} · +1 stroke`;
  $('paidHints').hidden = !state.hints.length;
  $('paidHints').replaceChildren(...state.hints.map(hint => {
    const item = document.createElement('li');
    item.textContent = hint.text;
    return item;
  }));
  if (state.status === 'solved') {
    feedback(`Holed in ${state.score} ${state.score === 1 ? 'stroke' : 'strokes'} · ${scoreLabel(state.score, hole.par)}`, 'complete');
  } else if (state.status === 'capped') {
    feedback(`Capped · ${state.score} strokes`, 'negative');
  } else if (state.history.length) {
    const last = state.history.at(-1);
    const oldYards = state.history.at(-2)?.yards ?? hole.startYards;
    const suffix = last.feedback === 'Closer' && Math.round(last.yards) === Math.round(oldYards)
      ? ' A little closer, with the same rounded yardage.' : '';
    feedback(`${last.feedback}! ${last.word} landed ${Math.round(last.yards)} yards from the flag.${suffix}`,
      last.feedback === 'Closer' ? 'positive' : last.feedback === 'Farther' ? 'negative' : '');
  } else {
    feedback('');
  }
  renderHistory(state);
  renderScorecard();
}

function selectHole(index) {
  if (pending || index < 0 || index > activeHoleIndex(course, states)) return;
  selected = index;
  $('guessInput').value = '';

  render();
  revealIfNeeded();
}

async function runAction(action) {
  if (!course || pending) return false;
  const hole = meta();
  const token = session;
  const request = {courseId: course.courseId, holeId: hole.id};
  pending = true;
  render();
  let error;
  let updated = false;
  try {
    const result = await action(hole, current(), request);
    if (token === session) {
      states[hole.id] = result;
      updated = true;
    }
  } catch (err) {
    error = err.message || 'Please try again.';
  } finally {
    if (token === session) {
      pending = false;
      render();
      if (updated) persist();
      if (error) feedback(error, 'negative');
    }
  }
  return updated;
}

function revealIfNeeded() {
  if (!course || current().status !== 'capped' || current().target) return;
  return runAction(async (_hole, state, request) => {
    const {target} = await api('reveal', request);
    return recordTarget(state, target);
  });
}

$('guessForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!course || pending || current().status !== 'playing') return;
  const raw = $('guessInput').value;
  const word = normalize(raw);
  if (validate(raw)) return feedback('Enter a single word using letters A–Z.', 'negative');
  if (word === meta().startWord || current().history.some(guess => guess.word === word)) {
    return feedback('You have already played that word. No stroke charged.', 'negative');
  }
  const updated = await runAction(async (hole, state, request) =>
    applyShot(state, hole, await api('guess', {...request, word})));
  if (updated) $('guessInput').value = '';
  if (current().status === 'playing') $('guessInput').focus();
  if (updated && current().status === 'solved') {
    const hole = meta();
    const state = current();
    showSolved(hole, state);
  }
  if (updated) revealIfNeeded();
});

function modal(title, message, confirmText, action, cancelable = false) {
  $('modalTitle').textContent = title;
  $('modalText').textContent = message;
  $('modalConfirm').textContent = confirmText;
  $('modalConfirm').onclick = () => {
    $('modal').close();
    action?.();
  };
  const actions = $('modalActions');
  actions.querySelector('.secondary-button')?.remove();
  if (cancelable) {
    const cancel = document.createElement('button');
    cancel.className = 'secondary-button';
    cancel.textContent = 'Keep playing';
    cancel.onclick = () => $('modal').close();
    actions.append(cancel);
  }
  $('modal').showModal();
}


function showSolved(hole, state) {
  modal(`${scoreLabel(state.score, hole.par)}!`,
    `Holed in ${state.score} ${state.score === 1 ? 'stroke' : 'strokes'} · Par ${hole.par}`,
    'See scorecard', () => $('courseBottom').scrollIntoView({block: 'nearest'}));
}

function help() {
  modal('How to play',
    'Each valid new word costs one stroke. The ball moves closer or farther based on the word’s meaning. Find the exact word to hole out. After par, optional Caddie Hints cost one stroke each. Finish or pick up to unlock the next hole. Daily courses reset at midnight UTC.',
    'Got it');
}

$('helpButton').onclick = help;
$('howto').onclick = help;
$('modalClose').onclick = () => $('modal').close();
$('nextHole').onclick = () => selectHole(selected + 1);
$('revealAnswer').onclick = revealIfNeeded;

$('giveUp').onclick = () => {
  if (!course || pending || current().status !== 'playing') return;
  modal('Pick up your ball?',
    `This scores the hole at its maximum of ${meta().maxScore} strokes and reveals the word.`,
    'Pick up', async () => {

      const updated = await runAction(async (hole, state) => pickup(state, hole));
      if (updated) revealIfNeeded();
    }, true);
};

$('buyHint').onclick = () => {
  if (!course || pending) return;
  const index = nextHintIndex(current(), meta());
  if (index === null) return;
  const endsHole = current().score + 1 === meta().maxScore;
  modal(`Buy Caddie Hint ${index}?`,
    endsHole ? 'This adds one stroke and ends the hole at the maximum score.' : 'This adds one stroke to your score.',
    'Buy hint', async () => {
      const updated = await runAction(async (hole, state, request) => {
        const hint = await api('hint', {
          ...request, index,
          guesses: state.history.map(guess => guess.word),
          previousHints: state.hints.map(hint => hint.text)
        });
        return buyHint(state, hole, hint);
      });
      if (updated) revealIfNeeded();
    }, true);
};

$('share').onclick = async () => {
  if (!course) return;
  const message = shareText(course, states, location.origin);
  const result = await shareScorecard(navigator, message);
  const status = $('shareStatus');
  status.textContent = result === 'shared' ? 'Scorecard shared.' : result === 'copied' ? 'Scorecard copied.' : '';
  if (result === 'manual' && !$('shareCopy').open) {
    const text = $('shareCopyText');
    text.value = message;
    $('shareCopy').showModal();
    text.focus();
    text.select();
  }
};

$('today').onclick = () => {

  void loadCourse(today());
};

const saved = {...getSaved(LEGACY_STORAGE), ...getSaved(STORAGE)};
let lastCourseId;
try { lastCourseId = localStorage.getItem(LAST_COURSE); } catch {}
const active = resumeCourse(saved, lastCourseId);
loadCourse(active.date, active.courseId);

let midnightTimer;
function watchUtcMidnight() {
  updateNewDay();
  clearTimeout(midnightTimer);
  midnightTimer = setTimeout(watchUtcMidnight, msUntilNextUtcDay());
}
document.addEventListener('visibilitychange', watchUtcMidnight);
watchUtcMidnight();
