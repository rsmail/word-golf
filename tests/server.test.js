import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {handler} from '../server.js';
let server,base;
test.before(async()=>{server=http.createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;});
test.after(async()=>{await new Promise(r=>server.close(r));});
const post=(url,data,headers={})=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
test('public course has no secret target or rank table',async()=>{const r=await fetch(base+'/api/course?date=2026-12-30');assert.equal(r.status,200);const text=await r.text();assert.ok(!text.includes('"target"'));assert.ok(!text.includes('"ranks"'));assert.ok(text.includes('synthetic-fixture'));});
test('guess and reveal are explicitly separate',async()=>{const c=await(await fetch(base+'/api/course?date=2026-12-30')).json();let r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:' LAVA '});assert.equal(r.status,200);const data=await r.json();assert.equal(data.word,'lava');assert.equal(data.solved,false);assert.equal(data.target,undefined);r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:'volcano'});assert.equal((await r.json()).yards,0);r=await post('/api/reveal',{courseId:c.courseId,holeId:'h1'});assert.equal((await r.json()).target,'volcano');});
test('unknown, invalid, oversized, cross origin, invalid date',async()=>{const c=await(await fetch(base+'/api/course')).json();let r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:'two words'});assert.equal(r.status,400);r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:'qwertyy'});assert.equal(r.status,422);r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:'lava'},{Origin:'https://evil.example'});assert.equal(r.status,403);r=await post('/api/guess',{courseId:c.courseId,holeId:'h1',word:'x'.repeat(3000)});assert.equal(r.status,400);r=await fetch(base+'/api/course?date=garbage');assert.equal(r.status,404);r=await fetch(base+'/data/fixtures/puzzles.json');assert.equal(r.status,404);});
test('static frontend serves safely',async()=>{for(const file of ['/','/app.js','/game.js','/daily.js','/styles.css','/favicon.svg'])assert.equal((await fetch(base+file)).status,200);const html=await(await fetch(base+'/')).text();assert.ok(!html.includes('"target":"volcano"'));});

test('Caddie API guards par and sequence, and retries return one identical clue', async () => {
  const course = await (await fetch(base + '/api/course')).json();
  const [hole] = course.holes;
  assert.equal(hole.hintCount, 2);
  assert.ok(!('extraHints' in hole));
  const request = {
    courseId: course.courseId, holeId: hole.id, index: 1,
    guesses: ['lava', 'earthquake', 'smoke', 'ocean'], previousHints: []
  };
  const send = changes => post('/api/hint', {...request, ...changes});
  async function denied(changes) {
    const response = await send(changes);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'HINT_UNAVAILABLE');
  }
  await denied({guesses: request.guesses.slice(1)});
  for (const word of ['lava', hole.startWord, 'qwertyy', 'volcano']) {
    await denied({guesses: [...request.guesses, word]});
  }
  await denied({index: 2});
  await denied({index: 2, previousHints: ['forged']});
  assert.equal((await post('/api/hint', request, {Origin: 'https://other.example'})).status, 403);

  const responses = await Promise.all([send(), send()]);
  assert.ok(responses.every(res => res.status === 200 && res.headers.get('cache-control') === 'no-store'));
  const [first, retry] = await Promise.all(responses.map(res => res.json()));
  assert.deepEqual(first, retry);
  assert.deepEqual(Object.keys(first).sort(), ['index', 'text']);
  assert.ok(!JSON.stringify(course).includes(first.text));
  const next = await send({index: 2, previousHints: [first.text]});
  assert.equal(next.status, 200);
  const second = await next.json();
  assert.equal(second.index, 2);
  assert.notEqual(second.text, first.text);
  assert.ok(!JSON.stringify(course).includes(second.text));
  await denied({index: 3, previousHints: [first.text, second.text]});
  await denied({guesses: [...request.guesses, 'fire', 'heat', 'eruption', 'tree']});
});
