import http from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCourse, score, reveal, requestHint } from './lib/puzzles.js';
import { normalize, validate } from './lib/game.js';
const PORT=Number(process.env.PORT)||3000;
const WEB=resolve(process.cwd(),'public');
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
const failure=(res,status,code,message)=>json(res,status,{accepted:false,error:code,message});
const today=()=>new Date().toISOString().slice(0,10);
const isValidCourse=id=>{if(typeof id!=='string'||id.length>100)return false;const date=id.match(/^(?:demo|daily)-(\d{4}-\d{2}-\d{2})-/)?.[1];return date?getCourse(date)?.courseId===id:false;};
async function body(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({destroyOnReturn: false})) {
    size += chunk.length;
    if (size > limit) throw new Error('TOO_LARGE');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function sameOrigin(req){const origin=req.headers.origin;if(!origin)return true;try{const u=new URL(origin);return u.host===req.headers.host && ['http:','https:'].includes(u.protocol);}catch{return false;}}
export function handler(req,res){
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`);
  if(req.method==='GET'&&url.pathname==='/api/course') {
    const date=url.searchParams.get('date')||today();
    let course;try{course=getCourse(date);}catch{}
    return course?json(res,200,course):failure(res,404,'COURSE_UNAVAILABLE','No course is available for this date.');
  }
  if(req.method==='POST'&&['/api/guess','/api/reveal','/api/hint'].includes(url.pathname)){
    if(!sameOrigin(req))return failure(res,403,'FORBIDDEN','Request origin was not accepted.');
    const buyingHint = url.pathname === '/api/hint';
    return body(req, buyingHint ? 128 * 1024 : 2048).then(data=>{
      if(!data || !isValidCourse(data.courseId))return failure(res,404,'COURSE_UNAVAILABLE','Unknown course.');
      const current=getCourse(data.courseId.match(/^(?:demo|daily)-(\d{4}-\d{2}-\d{2})-/)[1]);
      const meta = current.holes.find(hole => hole.id === data.holeId);
      if(!meta)return failure(res,404,'UNKNOWN_HOLE','Unknown hole.');
      if(url.pathname==='/api/reveal')return json(res,200,{target:reveal(data.courseId,data.holeId)});
      if (buyingHint) {
        const hint = requestHint(meta, data);
        return hint ? json(res, 200, hint) : failure(res, 400, 'HINT_UNAVAILABLE', 'That Caddie Hint is unavailable.');
      }
      const word=normalize(data.word);
      if(validate(data.word))return failure(res,400,'INVALID_WORD','Enter one word using letters A–Z (no spaces or hyphens).');
      const result=score(data.courseId,data.holeId,word);
      if(result?.error)return failure(res,422,'UNKNOWN_WORD','That word is not in this course’s vocabulary. Try another.');
      return result?json(res,200,result):failure(res,404,'UNKNOWN_HOLE','Unknown hole.');
    }).catch(()=>failure(res,400,'INVALID_REQUEST','Could not read request.'));
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return failure(res,405,'METHOD_NOT_ALLOWED','Unsupported request.');
  const asset=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).slice(1);
  if(!['index.html','app.js','game.js','styles.css','favicon.svg'].includes(asset))return failure(res,404,'NOT_FOUND','Not found.');
  try{const data=readFileSync(resolve(WEB,asset));res.writeHead(200,{'Content-Type':MIME[extname(asset)],'Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});res.end(req.method==='HEAD'?undefined:data);}catch{failure(res,404,'NOT_FOUND','Not found.');}
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))http.createServer(handler).listen(PORT,()=>console.log(`Word Links at http://localhost:${PORT} (local fixture unless real artifacts configured)`));
