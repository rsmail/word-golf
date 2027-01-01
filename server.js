import http from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCourse, getCourseById, score, reveal, requestHint, utcDate } from './lib/puzzles.js';
import { normalize, validate } from './lib/game.js';

const PORT = Number(process.env.PORT) || 3000;
const WEB = resolve(process.cwd(), 'public');
const ASSETS = new Set(['index.html', 'app.js', 'game.js', 'daily.js', 'styles.css', 'favicon.svg']);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function failure(res, status, error, message) {
  return json(res, status, { accepted: false, error, message });
}

async function body(req, limit) {
  let bytes = 0;
  const chunks = [];
  // Leave the socket open for the error response if the request exceeds the limit.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > limit) throw new Error('Request too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return url.host === req.headers.host && ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}

export function createHandler(store = { getCourse, getCourseById, score, reveal, requestHint }, clock = utcDate) {
  return async function handleRequest(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    let url;
    try {
      url = new URL(req.url || '/', 'http://localhost');
    } catch {
      return failure(res, 400, 'INVALID_REQUEST', 'Could not read request.');
    }
    if (req.method === 'GET' && url.pathname === '/api/course') {
      const today = clock();
      const course = store.getCourse(url.searchParams.get('date') ?? today, today);
      return course ? json(res, 200, course) : failure(res, 404, 'COURSE_UNAVAILABLE', 'No course is available for this date.');
    }
    if (req.method === 'POST' && ['/api/guess', '/api/reveal', '/api/hint'].includes(url.pathname)) {
      if (!sameOrigin(req)) return failure(res, 403, 'FORBIDDEN', 'Request origin was not accepted.');
      const requestingHint = url.pathname === '/api/hint';
      let data;
      try {
        data = await body(req, requestingHint ? 128 * 1024 : 2048);
        if (!data || typeof data !== 'object') throw new Error('Invalid body');
      } catch {
        return failure(res, 400, 'INVALID_REQUEST', 'Could not read request.');
      }
      const today = clock();
      if (requestingHint) {
        const course = store.getCourseById(data.courseId, today);
        if (!course) return failure(res, 404, 'COURSE_UNAVAILABLE', 'Unknown course.');
        const hole = course.holes.find(item => item.id === data.holeId);
        if (!hole) return failure(res, 404, 'UNKNOWN_HOLE', 'Unknown hole.');
        const hint = store.requestHint(hole, data, today);
        return hint ? json(res, 200, hint) : failure(res, 400, 'HINT_UNAVAILABLE', 'That Caddie Hint is unavailable.');
      }
      const revealing = url.pathname === '/api/reveal';
      if (!revealing && validate(data.word)) return failure(res, 400, 'INVALID_WORD', 'Enter one word using letters A-Z (no spaces or hyphens).');
      const result = revealing
        ? store.reveal(data.courseId, data.holeId, today)
        : store.score(data.courseId, data.holeId, normalize(data.word), today);
      if (!result) return failure(res, 404, 'COURSE_UNAVAILABLE', 'Unknown course.');
      if (result.error === 'UNKNOWN_HOLE') return failure(res, 404, 'UNKNOWN_HOLE', 'Unknown hole.');
      if (result.error === 'UNKNOWN_WORD') return failure(res, 422, 'UNKNOWN_WORD', "That word is not in this course's vocabulary. Try another.");
      return json(res, 200, revealing ? { target: result } : result);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return failure(res, 405, 'METHOD_NOT_ALLOWED', 'Unsupported request.');
    const asset = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!ASSETS.has(asset)) return failure(res, 404, 'NOT_FOUND', 'Not found.');
    try {
      const data = readFileSync(resolve(WEB, asset));
      res.writeHead(200, { 'Content-Type': MIME[extname(asset)], 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      return failure(res, 404, 'NOT_FOUND', 'Not found.');
    }
  };
}

export const handler = createHandler();
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  http.createServer(handler).listen(PORT, () => console.log(`Word Golf at http://localhost:${PORT}`));
}
