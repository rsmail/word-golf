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
  return {courseId:meta.courseId, holeId:meta.id, scoringVersion:meta.scoringVersion, status:'playing', history:[], currentDistance:meta.startYards, currentRank:meta.startRank, bestGuess:null, startedAt:new Date().toISOString(), finishedAt:null};
}
export function applyShot(state, meta, shot) {
  if (state.status !== 'playing') return state;
  const word=normalize(shot.word);
  if (word===meta.startWord || state.history.some(g=>g.word===word)) return state;
  const oldRank=state.currentRank;
  const feedback=shot.rank < oldRank ? 'Closer' : shot.rank > oldRank ? 'Farther' : 'Same distance';
  const entry={word,rank:shot.rank,yards:shot.yards,feedback};
  const history=[...state.history,entry];
  const solved=shot.solved;
  const bestGuess=!state.bestGuess || shot.rank < state.bestGuess.rank ? entry : state.bestGuess;
  const dnf=!solved && history.length >= MAX_STROKES;
  return {...state,history,currentDistance:shot.yards,currentRank:shot.rank,bestGuess,status:solved?'solved':dnf?'dnf':'playing',finishedAt:solved||dnf?new Date().toISOString():null};
}
export function recover(meta, saved) {
  if (!saved || saved.courseId!==meta.courseId || saved.holeId!==meta.id || saved.scoringVersion!==meta.scoringVersion || !Array.isArray(saved.history) || saved.history.length>MAX_STROKES || !['playing','solved','dnf'].includes(saved.status)) return newHole(meta);
  let result=newHole(meta);
  const used=new Set([meta.startWord]);
  for(const shot of saved.history){
    if(!shot || validate(shot.word) || used.has(shot.word) || !Number.isInteger(shot.rank) || shot.rank<0 || shot.rank>=meta.vocabSize || !Number.isFinite(shot.yards) || Math.abs(yards(shot.rank,meta.vocabSize)-shot.yards)>0.001) return newHole(meta);
    used.add(shot.word); result=applyShot(result,meta,{...shot,solved:shot.rank===0});
  }
  if(saved.status==='dnf' && result.status==='playing') result={...result,status:'dnf',finishedAt:saved.finishedAt||new Date().toISOString()};
  return {...result,startedAt:typeof saved.startedAt==='string'?saved.startedAt:result.startedAt};
}
export function shareText(course,states,url) {
  const lines=[`WORD LINKS · ${course.date} ⛳`, course.mode==='synthetic-fixture'?'DEMO / SYNTHETIC SCORES':'DAILY COURSE'];
  course.holes.forEach((h,i)=>{ const s=states[h.id]; lines.push(`H${i+1}  ${s?.status==='solved'?`${scoreLabel(s.history.length,h.par)} (${s.history.length}/${h.par})` : s?.status==='dnf'?'DNF': 'Not finished'}`); });
  if(course.holes.every(h=>states[h.id]?.status==='solved')) {const strokes=course.holes.reduce((n,h)=>n+states[h.id].history.length,0); const par=course.holes.reduce((n,h)=>n+h.par,0);lines.push(`${strokes} strokes · ${strokes-par>0?'+':''}${strokes-par}`);} else lines.push('Course incomplete');
  if(url) lines.push(url);
  return lines.join('\n');
}
