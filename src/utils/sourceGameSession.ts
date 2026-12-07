import type { DifficultyLevel, Module, QuizGameType, QuizQuestion } from '../types/lingoquest';
export const GAME_QUESTION_COUNT = 10;
export const MIXED_QUESTION_COUNT = 10;
export const PREVIEW_GAME_QUESTION_COUNT = 5;
export const SOURCE_GAME_MODES: QuizGameType[] = ['analogyMaster', 'missingPiece', 'crosswordGame', 'pictureHunt', 'typeHunter'];
export const getSessionQuestionCount=(mode:QuizGameType|'all',shortRound=false)=>mode==='all'?MIXED_QUESTION_COUNT:shortRound?PREVIEW_GAME_QUESTION_COUNT:GAME_QUESTION_COUNT;
function shuffled<T>(items:T[],random:()=>number){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[result[i],result[j]]=[result[j],result[i]];}return result;}
export function createSourceGameSession(module:Module,bank:QuizQuestion[],mode:QuizGameType|'all',difficulty:DifficultyLevel,random=Math.random,previousIds:ReadonlySet<string>=new Set(),shortRound=false):QuizQuestion[]|null {
 const valid=[...new Map(bank.filter(q=>module.pdfLesson&&q.source&&q.source.fileId===module.pdfLesson.source.fileId&&q.source.pdfSha256===module.pdfLesson.source.sha256&&q.source.page>=1&&q.source.page<=module.pdfLesson.source.pageCount&&q.source.quote&&q.source.answerQuote&&q.answer&&q.difficulty===difficulty).map(q=>[q.id,q])).values()];
 if (!shortRound) {
  let selected:QuizQuestion[]=[];
  const preferNew=(pool:QuizQuestion[])=>shuffled(pool,random).sort((a,b)=>Number(previousIds.has(a.id))-Number(previousIds.has(b.id)));
  if(mode==='all'){
   // Two questions per mode; each selection uses a different PDF answer target.
   const usedTargets=new Set<string>();
   for(const type of shuffled(SOURCE_GAME_MODES,random)){
    const pool=preferNew(valid.filter(q=>q.type===type));
    if(pool.length<GAME_QUESTION_COUNT)return null;
    for(const question of pool){
     if(usedTargets.has(question.learningTargetId||question.id))continue;
     selected.push(question);usedTargets.add(question.learningTargetId||question.id);
     if(selected.filter(q=>q.type===type).length===2)break;
    }
    if(selected.filter(q=>q.type===type).length!==2)return null;
   }
  }else{const pool=valid.filter(q=>q.type===mode);if(pool.length<GAME_QUESTION_COUNT)return null;selected=preferNew(pool).slice(0,GAME_QUESTION_COUNT);}
  if(selected.length!==getSessionQuestionCount(mode)||new Set(selected.map(q=>q.id)).size!==selected.length)return null;
  return shuffled(selected,random).map(q=>({...q,options:q.options?shuffled(q.options,random):undefined,pictureOptions:q.pictureOptions?shuffled(q.pictureOptions,random):undefined}));
 
 }
 const count = getSessionQuestionCount(mode, true);
 const clue = (q: QuizQuestion) => [q.prompt, q.contextSentence ?? '', q.type === 'pictureHunt' ? q.sourceGraphic?.transcript ?? '' : ''].join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
 const target = (q: QuizQuestion) => q.learningTargetId || q.id;
 const preferNew = (pool: QuizQuestion[]) => {
  const seen = new Set<string>();
  return shuffled(pool, random).sort((a,b) => Number(previousIds.has(a.id))-Number(previousIds.has(b.id)))
   .filter(q => { const key = clue(q); if (seen.has(key)) return false; seen.add(key); return true; });
 };
 let selected: QuizQuestion[];
 if (mode === 'all') {
  const pools = shuffled(SOURCE_GAME_MODES, random)
   .map(type => preferNew(valid.filter(q => q.type === type)))
   .sort((a,b) => a.length-b.length);
  if (pools.some(pool => pool.length < 2) || new Set(pools.flat().map(target)).size < count) return null;
  // Assign two slots per mode using augmenting paths. A scarce mode can
  // reclaim a target already held by a mode that has another option.
  const slots = pools.flatMap(pool => [pool, pool]);
  const owner = new Map<string, number>();
  const picks: QuizQuestion[] = [];
  function assign(slot: number, visited: Set<string>): boolean {
   for (const question of slots[slot]) {
    const key = target(question);
    if (visited.has(key)) continue;
    visited.add(key);
    const previous = owner.get(key);
    if (previous !== undefined && !assign(previous, visited)) continue;
    owner.set(key, slot);
    picks[slot] = question;
    return true;
   }
   return false;
  }
  if (!slots.every((_, i) => assign(i, new Set()))) return null;
  selected = picks;
 } else {
  selected = preferNew(valid.filter(q => q.type === mode)).slice(0, count);
 }
 if (selected.length !== count || new Set(selected.map(q => q.id)).size !== count || new Set(selected.map(clue)).size !== count) return null;
 return shuffled(selected,random).map(q=>({...q,options:q.options?shuffled(q.options,random):undefined,pictureOptions:q.pictureOptions?shuffled(q.pictureOptions,random):undefined}));
}
