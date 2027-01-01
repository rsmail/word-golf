export function utcDate(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function msUntilNextUtcDay(now = new Date()) {
  const midnight = new Date(now);
  midnight.setUTCHours(24, 0, 0, 0);
  return midnight - now;
}

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function dateFromId(courseId) {
  if (typeof courseId !== 'string') return null;
  const date = /^(?:demo|review|daily)-(\d{4}-\d{2}-\d{2})-[a-z0-9-]+$/.exec(courseId)?.[1];
  if (!date) return null;
  const time = new Date(date);
  return Number.isFinite(time.getTime()) && utcDate(time) === date ? date : null;
}

function hasUnfinishedProgress(saved) {
  if (!isRecord(saved)) return false;
  const holes = Object.values(saved).filter(isRecord);
  return holes.some(hole => hole.status === 'playing') && holes.some(hole =>
    hole.status === 'solved' || hole.status === 'capped' || (Array.isArray(hole.history) && hole.history.length > 0));
}

export function resumeCourse(saved, lastCourseId, today = utcDate()) {
  const requestedDate = dateFromId(lastCourseId);
  if (requestedDate === today) return { date: today, courseId: lastCourseId };
  if (requestedDate && requestedDate < today) {
    return hasUnfinishedProgress(saved[lastCourseId]) ? { date: requestedDate, courseId: lastCourseId } : { date: today };
  }
  // Older installs only stored per-hole progress. Migrate the most recent unfinished round once.
  const candidates = Object.keys(saved).map(courseId => ({ date: dateFromId(courseId), courseId }))
    .filter(({ date, courseId }) => date && date <= today && hasUnfinishedProgress(saved[courseId]))
    .sort((a, b) => b.date.localeCompare(a.date) || b.courseId.localeCompare(a.courseId));
  return candidates[0] ?? { date: today };
}

export function recoverCourse(course, saved, recoverHole, legacy = false) {
  const snapshot = isRecord(saved) ? saved : {};
  return Object.fromEntries(course.holes.map(hole => [hole.id, recoverHole(hole, snapshot[hole.id], { legacy })]));
}

export async function shareScorecard(platform, text) {
  if (platform.share) {
    try {
      await platform.share({ text });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
    }
  }
  if (platform.clipboard) {
    try {
      await platform.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'manual';
    }
  }
  return 'manual';
}
