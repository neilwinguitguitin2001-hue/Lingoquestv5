import { QuizStartCountdown } from './QuizStartCountdown';
import { soundFX } from '../utils/soundEffects';
import React, { useEffect, useRef, useState } from 'react';
import { useAudioSettings } from '../context/AudioContext';
import { QuizFinishScene } from './QuizFinishScene';
import { QuizFinishVoice } from './QuizFinishVoice';
import { ArrowLeft, Clock3 } from 'lucide-react';
import type { DifficultyLevel, QuizQuestion } from '../types/lingoquest';
import { createCrosswordTutorial } from '../data/curriculum/crosswordTutorial';
import { createConnectedCrossword, CROSSWORD_TIME_LIMITS, crosswordCell, scoreCrossword, type CrosswordBoard } from '../utils/connectedCrossword';

type Props = {
 questions:QuizQuestion[];
 title:string;
 difficulty:DifficultyLevel;
 passPercentage:number;
 onExit:()=>void;
};
type Mode = 'practice'|'timed';
type Round = {board:CrosswordBoard; mode:Mode; deadline:number|null};
type Feedback = {message:string; state:'neutral'|'correct'|'retry'};
const secondsText=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
const clueLabel=(entry:CrosswordBoard['entries'][number])=>`${entry.number} ${entry.direction}`;

function clueCopy(entry:CrosswordBoard['entries'][number]) {
 const { prompt,contextSentence } = entry.question;
 return contextSentence && contextSentence.trim()!==prompt.trim() ? `${contextSentence} ${prompt}` : prompt;
}

export function ConnectedCrossword({questions,title,difficulty,passPercentage,onExit}:Props) {
 const duration=CROSSWORD_TIME_LIMITS[difficulty];
 const [round,setRound]=useState<Round|null>(null);
 const [readyBoard,setReadyBoard]=useState<CrosswordBoard|null>(null);
 const [error,setError]=useState('');

 const open=(mode:Mode)=>{
  const board=mode==='practice' ? createCrosswordTutorial()
   : createConnectedCrossword(questions,difficulty) ?? createConnectedCrossword(questions,difficulty,()=>0);
  if(!board) {
   setError('This grid could not be opened. Please try again.');
   return;
  }
  setError('');
  if (mode==='timed') setReadyBoard(board);
  else setRound({board,mode,deadline:null});
 };

 const startTimed=(board:CrosswordBoard)=>{
  soundFX.playQuestStart();
  setReadyBoard(null);
  setRound({board,mode:'timed',deadline:Date.now()+duration*1000});
 };

 if(round) return <CrosswordRound {...round} title={title} difficulty={difficulty}
  passPercentage={passPercentage} onExit={()=>setRound(null)}/>;

 return <div className="lq-view max-w-5xl rounded-2xl bg-[#f7f5ef] text-[#142b42]">
  {readyBoard && <QuizStartCountdown gameName="Crossword Game" onCancel={()=>setReadyBoard(null)} onStart={()=>startTimed(readyBoard)}/>}
  <CrosswordHeading title={title} subtitle={difficulty[0].toUpperCase()+difficulty.slice(1)}
   heading="Crossword Game" backLabel="Quiz setup" onExit={onExit}/>
  <section className="linocut-card overflow-hidden rounded-xl bg-white">
   <div className="inabel-header-strip" aria-hidden="true"/>
   <div className="space-y-4 p-5 sm:p-7">
    <h2 className="font-display text-xl font-bold">Five clues, one grid</h2>
    <p className="text-slate-700">Solve the module crossword, or try a short tutorial to learn how letters cross.</p>
    <div className="flex flex-wrap items-center gap-3">
     <button type="button" onClick={()=>open('timed')} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800">Start Timed Grid · {secondsText(duration)}</button>
     <button type="button" onClick={()=>open('practice')} className="min-h-11 rounded-lg border border-sky-200 bg-white px-4 font-bold text-sky-900 hover:bg-sky-50">Learn to Play</button>
    </div>
    {error&&<p role="alert" className="text-sm font-semibold text-red-800">{error}</p>}
   </div>
  </section>
 </div>;
}

function CrosswordHeading({title,subtitle,heading,backLabel,onExit}:{
 title:string; subtitle:string; heading:string; backLabel:string; onExit:()=>void;
}) {
 return <div className="flex flex-wrap items-start justify-between gap-3 px-1">
  <div>
   <p className="mb-1 text-sm font-bold text-emerald-800">{title} · {subtitle}</p>
   <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h1>
  </div>
  <button type="button" onClick={onExit} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-200 bg-white px-4 font-bold text-sky-900 hover:bg-sky-50"><ArrowLeft size={17}/>{backLabel}</button>
 </div>;
}

function CrosswordRound({board,mode,deadline,title,difficulty,passPercentage,onExit}:Round&Omit<Props,'questions'>) {
 const [remaining,setRemaining]=useState(CROSSWORD_TIME_LIMITS[difficulty]);
 const [values,setValues]=useState<Record<string,string>>({});
 const latestValues=useRef(values);
 const [active,setActive]=useState(0);
 const activeChoice=useRef(0);
 const [cursor,setCursor]=useState(board.entries[0].cells[0]);
 const [solved,setSolved]=useState<Set<number>>(()=>new Set());
 const [feedback,setFeedback]=useState<Feedback|null>(null);
 const [result,setResult]=useState<ReturnType<typeof scoreCrossword>|null>(null);
 const [expired,setExpired]=useState(false);
 const inputs=useRef(new Map<string,HTMLInputElement>());
 const lastClick=useRef('');
 const resultHeading=useRef<HTMLHeadingElement>(null);
 const entry=board.entries[active];
 const {setQuiz,playQuizAnswer}=useAudioSettings();
 const playing=!result;

 useEffect(()=>{
  if (!playing) return;
  setQuiz(true);
  return ()=>setQuiz(false);
 },[playing,setQuiz]);

 useEffect(()=>{
  if (!deadline || result) return;
  const update=()=>{
   const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
   setRemaining(seconds);
   if (seconds===0) {
    setExpired(true);
    setResult(scoreCrossword(board,latestValues.current,passPercentage));
   }
  };
  const interval=window.setInterval(update,250);
  update();
  return ()=>window.clearInterval(interval);
 },[deadline,result,board,passPercentage]);

 useEffect(()=>{
  if(result) resultHeading.current?.focus();
 },[result]);

 const finish=()=>{
  setExpired(Boolean(deadline && Date.now()>=deadline));
  setResult(scoreCrossword(board,latestValues.current,passPercentage));
 };

 const choose=(index:number,key?:string,focus=true)=>{
  const next=board.entries[index];
  const first=key ?? next.cells.find(cell=>!values[cell]) ?? next.cells[0];
  activeChoice.current=index;
  setActive(index);
  setCursor(first);
  setFeedback(solved.has(index)?{message:next.question.explanation,state:'correct'}:null);
  if(focus) inputs.current.get(first)?.focus();
 };

 const fixed=(key:string)=>board.cells[key].entries.some(index=>solved.has(index));

 const move=(step:number,selected=entry,key=cursor)=>{
  const index=selected.cells.indexOf(key);
  for(let next=index+step;next>=0 && next<selected.cells.length;next+=step) {
   const cell=selected.cells[next];
   if(!fixed(cell)) {
    setCursor(cell);
    inputs.current.get(cell)?.focus({preventScroll:true});
    return;
   }
  }
 };

 const update=(key:string,value:string)=>{
  if (result || fixed(key)) return;
  if (deadline && Date.now()>=deadline) {finish();return;}
  const letter=value.replace(/[^a-z]/gi,'').slice(-1).toUpperCase();
  const updated={...latestValues.current,[key]:letter};
  latestValues.current=updated;
  setValues(updated);
  setFeedback(null);
  if(letter) move(1,entry,key);
 };

 const checkEntry=()=>{
  if(mode!=='practice'||solved.has(active))return;
  const missing=entry.cells.find(key=>!values[key]);
  if(missing) {
   inputs.current.get(missing)?.focus();
   setFeedback({message:'Fill the highlighted squares before checking.',state:'neutral'});
   return;
  }
  if(entry.cells.map(key=>values[key]).join('')!==entry.letters) {
   playQuizAnswer(false);
   setFeedback({message:'Check the clue and your crossing letters, then try again.',state:'retry'});
   return;
  }
  playQuizAnswer(true);
  setSolved(new Set([...solved,active]));
  setFeedback({message:entry.question.explanation,state:'correct'});
 };

 const leave=()=>{
  if (mode==='practice' || result || window.confirm('Leave this timed crossword? Your current entries will be cleared.')) onExit();
 };

 const filled=board.entries.filter(item=>item.cells.every(key=>values[key])).length;
 return <div className="lq-view max-w-5xl rounded-2xl bg-[#f7f5ef] text-[#142b42]">
  <CrosswordHeading title={mode==='practice'?'Around the harbor':title}
   subtitle={mode==='practice'?'Untimed tutorial':difficulty[0].toUpperCase()+difficulty.slice(1)}
   heading={mode==='practice'?'Learn to Play':'Crossword Game'} backLabel="Crossword setup" onExit={leave}/>
  <section className="linocut-card overflow-hidden rounded-xl bg-white" aria-label="Crossword puzzle">
   <div className="inabel-header-strip" aria-hidden="true"/>
   <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0c2946] px-4 py-3 text-white">
    <p className="font-semibold">{mode==='practice'?`${solved.size} of 5 solved`:`${filled} of 5 filled`}</p>
    {mode==='timed'&&!result&&<p className="flex items-center gap-2 font-mono font-bold" role="timer" aria-label="Time remaining"><Clock3 size={16}/>{secondsText(remaining)}</p>}
   </div>
   <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div className="min-w-0 bg-sky-50 p-3 sm:p-6">
     <h2 className="mb-3 font-display text-lg font-bold">Puzzle grid</h2>
     <div className="overflow-x-auto pb-1">
      <div role="group" aria-label="Crossword squares" className="mx-auto grid w-full max-w-[460px] gap-[2px] rounded-md border-4 border-[#112b42] bg-[#112b42]" style={{gridTemplateColumns:`repeat(${board.columns}, minmax(0, 1fr))`,minWidth:board.columns*25}}>
       {Array.from({length:board.rows},(_,row)=>Array.from({length:board.columns},(_,column)=>{
        const key=crosswordCell(row,column);
        const cell=board.cells[key];
        if(!cell)return <div className="aspect-square bg-[#182f45]" key={key} aria-hidden="true"/>;
        const highlighted=cell.entries.includes(active);
        const color=cursor===key?'bg-amber-100':fixed(key)?'bg-emerald-100':highlighted?'bg-sky-200':'bg-white';
        return <div className={`relative aspect-square min-w-0 ${color}`} key={key}>
         {cell.number&&<span aria-hidden="true" className="pointer-events-none absolute left-[2px] top-[1px] text-[9px] font-bold sm:text-[11px]">{cell.number}</span>}
         <input
          aria-label={`Row ${row+1}, column ${column+1}, ${cell.entries.map(i=>clueLabel(board.entries[i])).join(' and ')}`}
          ref={node=>{if(node) inputs.current.set(key,node);else inputs.current.delete(key);}}
          tabIndex={key===cursor?0:-1} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          maxLength={1} readOnly={Boolean(result)||fixed(key)} value={values[key]??''}
          className="h-full w-full rounded-none bg-transparent pt-2 text-center text-base font-extrabold uppercase outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-700 sm:text-xl"
          onChange={event=>update(key,event.target.value)}
          onFocus={event=>{
           if(!cell.entries.includes(activeChoice.current)) choose(cell.entries[0],key,false);
           else setCursor(key);
           event.target.select();
          }}
          onClick={()=>{
           if(lastClick.current===key && cell.entries.length>1) choose(cell.entries.find(i=>i!==activeChoice.current)!,key,false);
           lastClick.current=key;
          }}
          onKeyDown={event=>{
           if(result)return;
           if(event.key==='Enter' && mode==='practice') {event.preventDefault();checkEntry();return;}
           if(event.key==='Backspace' && !values[key]) {event.preventDefault();move(-1,entry,key);return;}
           if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
           event.preventDefault();
           const direction=event.key==='ArrowLeft'||event.key==='ArrowRight'?'Across':'Down';
           const next=cell.entries.find(i=>board.entries[i].direction===direction);
           if(next===undefined)return;
           choose(next,key,false);
           move(event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1,board.entries[next],key);
          }}
         />
        </div>;
       }))}
      </div>
     </div>
     <p className="mt-3 max-w-prose text-sm text-slate-700">Choose a clue to highlight its squares. Tap a crossing twice to switch direction. Enter multiword answers without spaces.</p>
    </div>
    <div className="min-w-0 space-y-4 p-3 sm:p-6">
     {result?<div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
      <h2 ref={resultHeading} tabIndex={-1} className="scroll-mt-36 font-display text-xl font-bold">{expired?'Time’s up':'Crossword results'}</h2>
      <p className="mt-1 font-bold">{result.score} of 5 correct · {result.percentage}% · {result.passed?'Passed':'Try again'}</p>
      <QuizFinishVoice outcome={result.score === board.entries.length ? 'perfect' : result.passed ? 'passed' : 'practice'} />
      <div className="my-4 mr-1">
       <QuizFinishScene outcome={result.score === board.entries.length ? 'perfect' : result.passed ? 'passed' : 'practice'} />
      </div>
      <ol className="mt-3 space-y-2 text-sm">
       {result.entries.map(({entry:item,isCorrect})=><li key={item.question.id}>
        <strong>{clueLabel(item)} · {item.question.answer.toUpperCase()} · {isCorrect?'Correct':'Needs review'}</strong>
        <p>{item.question.explanation}</p>
       </li>)}
      </ol>
     </div>:<>
      <div className="rounded-lg border border-sky-200 border-l-4 border-l-sky-700 bg-sky-50 p-4" aria-live="polite">
       <p className="mb-1 text-sm font-bold text-sky-900">{clueLabel(entry)} · {entry.letters.length} letters</p>
       <p className="text-sm text-slate-800 sm:text-base">{clueCopy(entry)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
       {mode==='practice'
        ? <button type="button" onClick={checkEntry} disabled={solved.has(active)} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800 disabled:bg-slate-500">Check entry</button>
        : <button type="button" onClick={()=>{if(filled===5||window.confirm('Submit your filled entries? Empty or unfinished entries earn 0 points.'))finish();}} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800">Submit grid</button>}
      </div>
      <p role="status" className={`text-sm ${feedback?.state==='correct'?'font-bold text-emerald-800':feedback?.state==='retry'?'font-bold text-red-800':'text-slate-700'}`}>
       {feedback?.message}
       {mode==='practice'&&solved.size===5&&<span className="mt-1 block font-bold text-emerald-800">Crossword complete. All five clues are solved.</span>}
      </p>
      {mode==='practice' && solved.size===board.entries.length && <div className="mr-1">
       <QuizFinishScene outcome="perfect" />
      </div>}
      <div className="grid gap-3 sm:grid-cols-2">
       {(['Across','Down'] as const).map(direction=><div key={direction}>
        <h2 className="mb-1 font-bold">{direction}</h2>
        <ul className="space-y-1">
         {board.entries.map((item,index)=>item.direction===direction&&<li key={item.question.id}>
          <button type="button" aria-pressed={active===index} onClick={()=>choose(index)} className={`min-h-11 w-full rounded-md border px-2 py-2 text-left text-xs sm:text-sm ${active===index?'border-sky-400 bg-sky-100':'border-slate-200 bg-white hover:bg-sky-50'}`}>
           <strong>{item.number}. </strong>{clueCopy(item)} {solved.has(index)&&<span className="font-bold text-emerald-800">✓ Solved</span>}
          </button>
         </li>)}
        </ul>
       </div>)}
      </div>
     </>}
    </div>
   </div>
  </section>
  <p className="px-1 text-sm text-slate-600">{mode==='practice'?'Learn the controls at your own pace.':'Preview scores are for review.'}</p>
 </div>;
}
