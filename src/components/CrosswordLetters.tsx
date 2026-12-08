import React,{useRef} from 'react';
import type {QuizQuestion} from '../types/lingoquest';
export function CrosswordLetters({question,value,onChange,onSubmit,locked}:{question:QuizQuestion;value:string;onChange:(v:string)=>void;onSubmit:()=>void;locked:boolean}){
 const inputs=useRef<(HTMLInputElement|null)[]>([]);
 const given=new Map(question.crosswordClue?.letterGrid?.filter(g=>g.isGiven).map(g=>[g.index,g.letter]));
 const isLetter=(character:string)=>/[A-Za-z•?]/.test(character);
 const move=(index:number,step:number)=>{for(let i=index+step;i>=0&&i<question.answer.length;i+=step)if(!given.has(i)&&isLetter(question.answer[i])){inputs.current[i]?.focus();break;}};
 return <>{[...question.answer].map((character,index)=>{
  const fixed=given.has(index)||!isLetter(character);
  const displayed=fixed?(given.get(index)||character):(value[index]||'');
  if(character===' ')return <span key={index} className="w-2" aria-label="Word space"/>;
  return <div key={index} className={`flex h-11 w-9 shrink-0 flex-col items-center justify-between border border-[#112b42] p-0.5 font-bold sm:h-12 sm:w-12 ${fixed?'bg-amber-100 text-slate-950':'bg-white text-slate-950 focus-within:bg-sky-100'}`}>
   <span className="text-[9px] text-slate-700 self-start leading-none">{index===0?question.crosswordClue?.clueNumber:''}</span>
   {fixed?<span className="text-base uppercase leading-none mb-1">{displayed}</span>:<input ref={el=>{inputs.current[index]=el;}} aria-label={`Crossword letter ${index+1}`} autoComplete="off" autoCapitalize="characters" spellCheck={false} disabled={locked} maxLength={1} value={displayed.trim().replace(/[•?]/g,'')} className="w-full h-7 min-w-0 bg-transparent text-center uppercase text-base focus:outline-2 focus:outline-sky-700" onChange={e=>{const char=e.target.value.replace(/[^A-Za-z]/g,'').slice(-1);const letters=[...question.answer].map((c,i)=>!isLetter(c)?c:given.get(i)||value[i]||' ');letters[index]=char||' ';onChange(letters.join(''));if(char)move(index,1);}} onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();move(index,1);}if(e.key==='ArrowLeft'){e.preventDefault();move(index,-1);}if(e.key==='Backspace'&&!value[index]?.trim()){e.preventDefault();move(index,-1);}if(e.key==='Enter'){e.preventDefault();onSubmit();}}}/>}
  </div>;
 })}</>;
}
