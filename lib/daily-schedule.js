const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const DAY_MS = 86_400_000;
const prefixes = { 'synthetic-fixture': 'demo', 'real-unreviewed': 'review', 'real-reviewed': 'daily' };

export function utcDate(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function isCourseDate(date) {
  if (typeof date !== 'string' || !DATE.test(date)) return false;
  const time = new Date(date);
  return Number.isFinite(time.getTime()) && utcDate(time) === date;
}

function check(condition, message) {
  if (!condition) throw new Error(`Invalid puzzle schedule: ${message}`);
}

export function createSchedule(bank, holes, { production = false } = {}) {
  const { mode, scoringVersion } = bank;
  check(Object.hasOwn(prefixes, mode), 'unknown mode');
  check(typeof scoringVersion === 'string' && ID.test(scoringVersion), 'invalid scoring version');
  const reviewed = mode === 'real-reviewed';
  check(!production || reviewed, 'production requires a reviewed daily bank');
  const byId = new Map(holes.map(hole => [hole.id, hole]));
  check(byId.size === holes.length && [...byId.keys()].every(id => typeof id === 'string' && ID.test(id)), 'invalid or repeated hole ID');

  const schedule = new Map();
  if (reviewed) {
    check(bank.scheduleVersion === 1 && Array.isArray(bank.courses) && bank.courses.length >= 7, 'expected at least seven scheduled courses');
    const used = new Set();
    const targets = new Set();
    let previous;
    for (const course of bank.courses) {
      check(isCourseDate(course?.date) && (!previous || Date.parse(course.date) - Date.parse(previous) === DAY_MS), 'dates must be consecutive and ordered');
      check(Array.isArray(course.holeIds) && course.holeIds.length === 3, 'expected three ordered holes per course');
      const ordered = course.holeIds.map(id => {
        const hole = byId.get(id);
        check(hole?.approved === true && !used.has(id) && !targets.has(hole.target), 'hole is unapproved, missing or repeated');
        used.add(id);
        targets.add(hole.target);
        return hole;
      });
      schedule.set(course.date, ordered);
      previous = course.date;
    }
    check(used.size === holes.length, 'unscheduled holes are present');
  } else {
    check(holes.length >= 3, 'practice needs three candidate holes');
  }

  const prefix = prefixes[mode];
  const practice = holes.slice(0, 3);
  function resolveDate(date, today) {
    if (!isCourseDate(date)) return null;
    // Previously published courses remain available to finish. Future courses stay private.
    const activeHoles = reviewed ? (date <= today ? schedule.get(date) : undefined) : practice;
    return activeHoles ? { courseId: `${prefix}-${date}-${scoringVersion}`, date, holes: activeHoles } : null;
  }

  return {
    resolveDate,
    resolveId(courseId, today) {
      if (typeof courseId !== 'string' || courseId.length > 100 || !courseId.startsWith(`${prefix}-`)) return null;
      const date = courseId.slice(prefix.length + 1, prefix.length + 11);
      const course = resolveDate(date, today);
      return course?.courseId === courseId ? course : null;
    }
  };
}
