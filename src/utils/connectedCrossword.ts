import type { DifficultyLevel, QuizQuestion } from '../types/lingoquest';

export const CROSSWORD_TIME_LIMITS: Record<DifficultyLevel,number> = {easy:300, moderate:360, hard:450};
export const CROSSWORD_ENTRY_COUNT = 5;
const MAX_SIDE = 12;
const MAX_STEPS = 3500;
export const crosswordLetters = (value:string) => value.toUpperCase().replace(/[^A-Z]/g,'');

type Direction = 'Across'|'Down';
type Position = {row:number; column:number};
type Candidate = {question:QuizQuestion; letters:string};
type Placement = Candidate & Position & {direction:Direction};
type Letter = {value:string; axes:number};
type Bounds = {left:number;right:number;top:number;bottom:number};
type Draft = {placements:Placement[]; letters:Map<string,Letter>; bounds:Bounds; positions:Position[]};

export type CrosswordEntry = Placement & {number:number; cells:string[]};
export type CrosswordBoard = {
 rows:number; columns:number;
 entries:CrosswordEntry[];
 cells:Record<string,{entries:number[]; number?:number}>;
};

export const crosswordCell = (row:number,column:number) => `${row},${column}`;

function place(draft:Draft,candidate:Candidate,row:number,column:number,direction:Direction):Draft|null {
 const dy = Number(direction==='Down');
 const dx = 1-dy;
 const axis = direction==='Across'?1:2;
 const {letters,positions,bounds} = draft;
 const endRow = row + dy * (candidate.letters.length-1);
 const endColumn = column + dx * (candidate.letters.length-1);
 const expanded = {left:Math.min(bounds.left,column),right:Math.max(bounds.right,endColumn),
  top:Math.min(bounds.top,row),bottom:Math.max(bounds.bottom,endRow)};
 if (expanded.right-expanded.left>=MAX_SIDE || expanded.bottom-expanded.top>=MAX_SIDE ||
  letters.has(crosswordCell(row-dy,column-dx)) || letters.has(crosswordCell(endRow+dy,endColumn+dx))) return null;
 const next = new Map(letters);
 const added:Position[] = [];
 for (let i=0;i<candidate.letters.length;i++) {
  const y=row+dy*i, x=column+dx*i, key=crosswordCell(y,x);
  const current=letters.get(key), value=candidate.letters[i];
  if (current && (current.value!==value || current.axes&axis)) return null;
  if (!current) {
   if (letters.has(crosswordCell(y-dx,x-dy)) || letters.has(crosswordCell(y+dx,x+dy))) return null;
   added.push({row:y,column:x});
  }
  next.set(key,{value,axes:(current?.axes ?? 0)|axis});
 }
 return {letters:next,positions:[...positions,...added],bounds:expanded,placements:[...draft.placements,{...candidate,row,column,direction}]};
}

function serialize({placements,bounds}:Draft):CrosswordBoard {
 const sorted=placements.map(entry=>({...entry,row:entry.row-bounds.top,column:entry.column-bounds.left}))
  .sort((a,b)=>a.row-b.row||a.column-b.column||a.direction.localeCompare(b.direction));
 const numbers=new Map<string,number>();
 const cells:CrosswordBoard['cells']={};
 const entries=sorted.map((entry,index)=>{
  const start=crosswordCell(entry.row,entry.column);
  const number=numbers.get(start) ?? numbers.size+1;
  numbers.set(start,number);
  const keys=Array.from(entry.letters,(_,i)=>crosswordCell(entry.row+(entry.direction==='Down'?i:0),entry.column+(entry.direction==='Across'?i:0)));
  for (const key of keys) {
   cells[key] ??= {entries:[]};
   cells[key].entries.push(index);
  }
  cells[start].number=number;
  return {...entry,number,cells:keys};
 });
 return {rows:bounds.bottom-bounds.top+1,columns:bounds.right-bounds.left+1,entries,cells};
}

export function createConnectedCrossword(questions:QuizQuestion[],difficulty:DifficultyLevel,random=Math.random):CrosswordBoard|null {
 const shuffled=questions.map(question=>({question,letters:crosswordLetters(question.answer),order:random()})).sort((a,b)=>a.order-b.order);
 const unique=new Map<string,Candidate>();
 for (const item of shuffled) {
  if (item.question.type==='crosswordGame' && item.question.difficulty===difficulty &&
      /^[a-z -]+$/i.test(item.question.answer) && item.letters.length>=2 && item.letters.length<=MAX_SIDE &&
      !unique.has(item.letters)) unique.set(item.letters,item);
 }
 if (unique.size<CROSSWORD_ENTRY_COUNT) return null;
 let steps=0;
 function extend(draft:Draft,available:Candidate[]):Draft|null {
  if (draft.placements.length===CROSSWORD_ENTRY_COUNT) return draft;
  if (++steps>MAX_STEPS) return null;
  const candidates:{draft:Draft; used:Candidate; area:number}[]=[];
  for (const candidate of available) {
   const starts=new Set<string>();
   for (const {row,column} of draft.positions) {
    const existing=draft.letters.get(crosswordCell(row,column))!;
    if (existing.axes===3) continue;
    const direction:Direction=existing.axes===1?'Down':'Across';
    for (let offset=0;offset<candidate.letters.length;offset++) {
     if (candidate.letters[offset]!==existing.value) continue;
     const y=row-(direction==='Down'?offset:0),x=column-(direction==='Across'?offset:0);
     const key=`${y},${x},${direction}`;
     if (starts.has(key)) continue;
     starts.add(key);
     const next=place(draft,candidate,y,x,direction);
     if (next) {
      const {left,right,top,bottom}=next.bounds;
      candidates.push({draft:next,used:candidate,area:(right-left+1)*(bottom-top+1)});
     }
    }
   }
  }
  candidates.sort((a,b)=>a.area-b.area);
  for (const candidate of candidates) {
   const result=extend(candidate.draft,available.filter(other=>other!==candidate.used));
   if (result) return result;
   if (steps>=MAX_STEPS) break;
  }
  return null;
 }
 const available=[...unique.values()];
 for (const seed of available) {
  const first=place({placements:[],positions:[],letters:new Map(),bounds:{left:0,top:0,right:0,bottom:0}},seed,0,0,'Across')!;
  const board=extend(first,available.filter(item=>item!==seed));
  if (board) return serialize(board);
  if (steps>=MAX_STEPS) break;
 }
 return null;
}

export function scoreCrossword(board:CrosswordBoard,values:Record<string,string>,passPercentage:number) {
 const entries=board.entries.map(entry=>{
  const response=entry.cells.map(key=>values[key] ?? '').join('');
  return {entry,response,isCorrect:response===entry.letters};
 });
 const score=entries.filter(entry=>entry.isCorrect).length;
 const percentage=100*score/entries.length;
 return {entries,score,percentage,passed:percentage>=passPercentage};
}
