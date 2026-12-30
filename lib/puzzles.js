import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { yards, normalize } from './game.js';
// Private server modules: neither fixtures nor generated rankings are served as static files.
const path=resolve(process.cwd(),process.env.WORD_LINKS_DATA || 'data/fixtures/puzzles.json');
const bank=JSON.parse(readFileSync(path,'utf8'));
if(!Array.isArray(bank.vocabulary) || !Array.isArray(bank.holes)) throw new Error('Invalid puzzle bank');
const words=bank.vocabulary.map(normalize);
const vocab=new Map(words.map((w,i)=>[w,i]));
if(vocab.size!==words.length) throw new Error('Duplicate vocabulary entries');
export const mode=bank.mode;
export const scoringVersion=bank.scoringVersion;
export const availableDates=bank.dates||null;
const H=bank.holes.map((h,i)=>{
  if(!vocab.has(h.target) || !vocab.has(h.startWord)) throw new Error('Puzzle contains unknown word');
  let ranks;
  if(Array.isArray(h.ranks)) {
    if(h.ranks.length!==words.length || new Set(h.ranks).size!==words.length || h.ranks[vocab.get(h.target)]!==0) throw new Error('Bad generated ranks');
    ranks=h.ranks;
  } else {
    // Synthetic fixture ONLY, deterministic artificial ranking based on hand-selected exemplars.
    if(mode!=='synthetic-fixture') throw new Error('Real scoring requires generated ranks');
    const ordered=[h.target,...h.near.filter(w=>w!==h.target),...words.filter(w=>w!==h.target && !h.near.includes(w) && !h.far.includes(w)),...h.far];
    const map=new Map([...new Set(ordered)].map((w,j)=>[w,j]));
    ranks=words.map(w=>map.get(w));
  }
  const startRank=ranks[vocab.get(h.startWord)];
  return {...h,id:h.id||`h${i+1}`,number:i+1,ranks,startRank,startYards:yards(startRank,words.length)};
});
export function getCourse(date) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(`${date}T00:00:00Z`).toISOString().slice(0,10)!==date) return null;
  if(availableDates && !availableDates.includes(date)) return null;
  const courseId=`${mode==='synthetic-fixture'?'demo':'daily'}-${date}-${scoringVersion}`;
  return {courseId,date,scoringVersion,mode,holes:H.map(h=>({id:h.id,number:h.number,par:h.par,startWord:h.startWord,hint:h.hint,startYards:h.startYards,startRank:h.startRank,vocabSize:words.length,courseId,scoringVersion}))};
}
export function score(courseId,holeId,word) {
  const hole=H.find(h=>h.id===holeId);
  if(!hole) return null;
  if(!courseId.endsWith(`-${scoringVersion}`) || !(courseId.startsWith('demo-')||courseId.startsWith('daily-'))) return null;
  const index=vocab.get(word);
  if(index===undefined) return {error:'UNKNOWN_WORD'};
  const rank=hole.ranks[index];
  return {accepted:true,word,rank,yards:yards(rank,words.length),solved:rank===0};
}
export function reveal(courseId,holeId) {
  if(!courseId.endsWith(`-${scoringVersion}`)) return null;
  return H.find(h=>h.id===holeId)?.target || null;
}
