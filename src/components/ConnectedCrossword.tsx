import { QuizStartCountdown } from './QuizStartCountdown';
import { soundFX } from '../utils/soundEffects';
import React, { useEffect, useId, useRef, useState } from 'react';
import { useAudioSettings } from '../context/AudioContext';
import { QuizFinishScene } from './QuizFinishScene';
import { QuizFinishVoice } from './QuizFinishVoice';
import { ArrowLeft, Clock3, TriangleAlert } from 'lucide-react';
import { InabelHeaderStrip } from './InabelHeaderStrip';
import type { DifficultyLevel, QuizQuestion } from '../types/lingoquest';
import { createCrosswordTutorial } from '../data/curriculum/crosswordTutorial';
import { createConnectedCrossword, CROSSWORD_TIME_LIMITS, crosswordCell, scoreCrossword, type CrosswordBoard } from '../utils/connectedCrossword';

type Props = {
 questions:QuizQuestion[];
 quarter?:number;
 title:string;
 difficulty:DifficultyLevel;
 passPercentage:number;
 hideReviewAnswers?: boolean;
 scoredGame?: {
  start: () => Promise<{ board: CrosswordBoard; sessionId: string; secondsRemaining: number }>;
  submit: (sessionId: string, answers: string[]) => Promise<void>;
 };
 onExit:()=>void;
};
type Mode = 'practice'|'timed';
type Round = {board:CrosswordBoard; mode:Mode; deadline:number|null; sessionId?:string};
type Feedback = {message:string; state:'neutral'|'correct'|'retry'};
const secondsText=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
const clueLabel=(entry:CrosswordBoard['entries'][number])=>`${entry.number} ${entry.direction}`;

function clueCopy(entry:CrosswordBoard['entries'][number]) {
 const { prompt,contextSentence } = entry.question;
 return contextSentence && contextSentence.trim()!==prompt.trim() ? `${contextSentence} ${prompt}` : prompt;
}

export function ConnectedCrossword({questions,quarter,title,difficulty,passPercentage,scoredGame,hideReviewAnswers,onExit}:Props) {
 const duration=CROSSWORD_TIME_LIMITS[difficulty];
 const [round,setRound]=useState<Round|null>(null);
 const [countdown,setCountdown]=useState(false);
 const [starting,setStarting]=useState(false);
 const [error,setError]=useState('');

 const open=(mode:Mode)=>{
  if (mode==='timed') {
   setError('');
   setCountdown(true);
   return;
  }
  const board=createCrosswordTutorial();
  if(!board) {
   setError('This grid could not be opened. Please try again.');
   return;
  }
  setError('');
  setRound({board,mode,deadline:null});
 };

 const startTimed=async()=>{
  setStarting(true);
  try {
   if (scoredGame) {
    const {board,sessionId,secondsRemaining}=await scoredGame.start();
    soundFX.playQuestStart();
    setRound({board,mode:'timed',sessionId,deadline:Date.now()+secondsRemaining*1000});
   } else {
    const board=createConnectedCrossword(questions,difficulty) ?? createConnectedCrossword(questions,difficulty,()=>0);
    if (!board) throw new Error('This grid could not be opened. Please try again.');
    soundFX.playQuestStart();
    setRound({board,mode:'timed',deadline:Date.now()+duration*1000});
   }
  } catch (error) {
   setError(error instanceof Error ? error.message : 'The crossword could not be started.');
  } finally {
   setStarting(false);
   setCountdown(false);
  }
 };

 if(round) return <CrosswordRound {...round} title={title} quarter={quarter} difficulty={difficulty}
  passPercentage={passPercentage} hideReviewAnswers={hideReviewAnswers} scoredGame={scoredGame} onExit={()=>setRound(null)}/>;

 return <div className="lq-view max-w-5xl rounded-2xl bg-[#f7f5ef] text-[#142b42]">
  {countdown && <QuizStartCountdown quarter={quarter} gameName="Crossword Game" onCancel={()=>setCountdown(false)} onStart={startTimed}/>}
  <CrosswordHeading title={title} subtitle={difficulty[0].toUpperCase()+difficulty.slice(1)}
   heading="Crossword Game" backLabel="Quiz setup" onExit={onExit}/>
  <section className="linocut-card overflow-hidden rounded-xl bg-white">
   <div className="inabel-header-strip" aria-hidden="true"/>
   <div className="space-y-4 p-5 sm:p-7">
    <h2 className="font-display text-xl font-bold">Five clues, one grid</h2>
    <p className="text-slate-700">Solve the module crossword, or try a short tutorial to learn how letters cross.</p>
    {scoredGame && <p className="text-sm font-medium text-sky-900">The timed grid counts toward module progress. The tutorial is untimed.</p>}
    <div className="flex flex-wrap items-center gap-3">
     <button type="button" disabled={starting} onClick={()=>open('timed')} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800">{starting?'Opening crossword…':`Start Timed Grid · ${secondsText(duration)}`}</button>
     <button type="button" disabled={starting} onClick={()=>open('practice')} className="min-h-11 rounded-lg border border-sky-200 bg-white px-4 font-bold text-sky-900 hover:bg-sky-50">Learn to Play</button>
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

function CrosswordExitDialog({ finished, timed, onStay, onLeave }: {
 finished: boolean; timed: boolean; onStay: () => void; onLeave: () => void;
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const title = useId();
 const description = useId();

 useEffect(() => {
  const node = dialog.current;
  node?.showModal();
  return () => node?.close();
 }, []);

 const dismiss = (next: () => void) => {
  dialog.current?.close();
  next();
 };

 return <dialog ref={dialog} role="alertdialog" aria-labelledby={title} aria-describedby={description}
  onCancel={event => { event.preventDefault(); dismiss(onStay); }}
  className="linocut-card m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white text-slate-950 backdrop:bg-[#07192f]/75">
  <InabelHeaderStrip variant="royal" height={12}/>
  <div className="space-y-5 p-4 sm:p-6">
   <div className="flex items-start gap-3">
    <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-900">
     <TriangleAlert size={22} aria-hidden="true"/>
    </div>
    <div>
     <h2 id={title} className="font-display text-xl font-bold">Leave the crossword?</h2>
     <p id={description} className="mt-1 text-sm leading-relaxed text-slate-700">
      {finished ? 'This results screen will close when you return to Crossword setup.'
       : 'Your entries will be cleared when you return to Crossword setup.'}
      {timed && !finished && ' The timer keeps running while this prompt is open.'}
     </p>
    </div>
   </div>
   <div className="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:justify-end">
    <button type="button" autoFocus onClick={() => dismiss(onStay)}
     className="min-h-11 rounded-lg border border-sky-300 px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">
     {finished ? 'Stay on results' : 'Keep solving'}
    </button>
    <button type="button" onClick={() => dismiss(onLeave)}
     className="min-h-11 rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800">
     Return to setup
    </button>
   </div>
  </div>
 </dialog>;
}

function CrosswordRound({quarter,board,mode,deadline,title,difficulty,passPercentage,scoredGame,hideReviewAnswers,sessionId,onExit}:Round&Omit<Props,'questions'>) {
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
 const [saving,setSaving]=useState(false);
 const [saveError,setSaveError]=useState('');
 const savingRef=useRef(false);
 const attemptedTimeout=useRef(false);
 const [exitOpen,setExitOpen]=useState(false);
 const inputs=useRef(new Map<string,HTMLInputElement>());
 const lastClick=useRef('');
 const resultHeading=useRef<HTMLHeadingElement>(null);
 const entry=board.entries[active];
 const {playQuizAnswer}=useAudioSettings();

 const finish=React.useCallback(async()=>{
  if (savingRef.current) return;
  setExpired(Boolean(deadline && Date.now()>=deadline));
  if (!sessionId || !scoredGame) {
   setResult(scoreCrossword(board,latestValues.current,passPercentage));
   return;
  }
  savingRef.current=true;
  setSaving(true);
  setSaveError('');
  try {
   const answers=board.entries.map(item=>item.cells.map(key=>latestValues.current[key] ?? '').join(''));
   await scoredGame.submit(sessionId,answers);
  } catch (error) {
   setSaveError(error instanceof Error ? error.message : 'The grid could not be saved.');
   savingRef.current=false;
   setSaving(false);
  }
 },[board,deadline,passPercentage,scoredGame,sessionId]);

 useEffect(()=>{
  if (!deadline || result) return;
  const update=()=>{
   const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
   setRemaining(seconds);
   if (seconds===0 && !attemptedTimeout.current && !savingRef.current) {
    attemptedTimeout.current=true;
    void finish();
   }
  };
  const interval=window.setInterval(update,250);
  update();
  return ()=>window.clearInterval(interval);
 },[deadline,result,finish]);

 useEffect(()=>{
  if(result) resultHeading.current?.focus();
 },[result]);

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
  if (result || savingRef.current || expired || fixed(key)) return;
  if (deadline && Date.now()>=deadline) return;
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

 const crossings = board.cells[cursor]?.entries ?? [];
 const nextUnfinished = board.entries
  .map((_, offset) => (active + offset + 1) % board.entries.length)
  .find(index => index !== active && (mode === 'practice' ? !solved.has(index) : board.entries[index].cells.some(cell => !values[cell])));
 const filled=board.entries.filter(item=>item.cells.every(key=>values[key])).length;
 return <div className="lq-view max-w-5xl rounded-2xl bg-[#f7f5ef] text-[#142b42]">
  <CrosswordHeading title={mode==='practice'?'Around the harbor':title}
   subtitle={mode==='practice'?'Untimed tutorial':difficulty[0].toUpperCase()+difficulty.slice(1)}
   heading={mode==='practice'?'Learn to Play':'Crossword Game'} backLabel="Crossword setup" onExit={()=>{if(!savingRef.current)setExitOpen(true);}}/>
  {exitOpen && <CrosswordExitDialog finished={Boolean(result)} timed={mode==='timed'}
   onStay={()=>setExitOpen(false)} onLeave={onExit}/>}
  <section className="linocut-card overflow-hidden rounded-xl bg-white" aria-label="Crossword puzzle">
   <div className="inabel-header-strip" aria-hidden="true"/>
   <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0c2946] px-4 py-3 text-white">
    <p className="font-semibold">{mode==='practice'?`${solved.size} of 5 solved`:`${filled} of 5 filled`}</p>
    {mode==='timed'&&!result&&<p className="flex items-center gap-2 font-mono font-bold" role="timer" aria-label="Time remaining"><Clock3 size={16}/>{secondsText(remaining)}</p>}
   </div>
   <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div className="min-w-0 bg-sky-50 p-3 sm:p-6">
     <h2 className="mb-3 font-display text-lg font-bold">Puzzle grid</h2>
     {!result && <div className="mb-3 space-y-2 rounded-lg border border-sky-200 bg-white p-3">
      <div aria-live="polite" aria-atomic="true">
       <p className="text-sm font-bold text-sky-900">{clueLabel(entry)} · {entry.letters.length} letters</p>
       <p className="mt-1 text-base leading-relaxed text-slate-900">{clueCopy(entry)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
       <button type="button" onClick={()=>choose(Math.max(0,active-1),undefined,false)} disabled={active===0}
        className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50">Previous clue</button>
       <button type="button" onClick={() => { if (nextUnfinished !== undefined) choose(nextUnfinished); }} disabled={nextUnfinished === undefined}
        className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50">Next clue</button>
      </div>
      {crossings.length > 1 && <div role="group" aria-label="Crossing direction" className="flex flex-wrap gap-2">
       {crossings.map(index => <button key={index} type="button" aria-pressed={index === active}
        onClick={() => choose(index, cursor)} className="min-h-11 rounded-lg border border-sky-300 px-3 text-sm font-semibold aria-pressed:border-sky-800 aria-pressed:bg-sky-100">
        {board.entries[index].direction}
       </button>)}
      </div>}
     </div>}
     <div className="overflow-x-auto pb-1" tabIndex={0} aria-label="Scrollable crossword grid">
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
          maxLength={1} readOnly={Boolean(result)||saving||expired||fixed(key)} value={values[key]??''}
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
     <p className="mt-3 max-w-prose text-sm text-slate-700">Choose a clue to highlight its squares. At a crossing, use Across or Down to switch clues. Enter multiword answers without spaces.</p>
    </div>
    <div className="min-w-0 space-y-4 p-3 sm:p-6">
     {result?<div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
      <h2 ref={resultHeading} tabIndex={-1} className="scroll-mt-36 font-display text-xl font-bold">{expired?'Time’s up':'Crossword results'}</h2>
      <p className="mt-1 font-bold">{result.score} of 5 correct · {result.percentage}% · {result.passed?'Passed':'Try again'}</p>
      <QuizFinishVoice outcome={result.score === board.entries.length ? 'perfect' : result.passed ? 'passed' : 'practice'} />
      <div className="my-4 mr-1">
       <QuizFinishScene quarter={quarter} outcome={result.score === board.entries.length ? 'perfect' : result.passed ? 'passed' : 'practice'} />
      </div>
      {(!hideReviewAnswers || mode === 'practice') && <ol className="mt-3 space-y-2 text-sm">
       {result.entries.map(({entry:item,isCorrect})=><li key={item.question.id}>
        <strong>{clueLabel(item)} · {item.question.answer.toUpperCase()} · {isCorrect?'Correct':'Needs review'}</strong>
        <p>{item.question.explanation}</p>
       </li>)}
      </ol>}
     </div>:<>
      <div className="flex flex-wrap gap-2">
       {mode==='practice'
        ? <button type="button" onClick={checkEntry} disabled={solved.has(active)} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800 disabled:bg-slate-500">Check entry</button>
        : <button type="button" disabled={saving} onClick={()=>{if(expired||filled===5||window.confirm('Submit your filled entries? Empty or unfinished entries earn 0 points.'))finish();}} className="min-h-11 rounded-lg bg-sky-700 px-4 font-bold text-white hover:bg-sky-800">{saving?'Saving grid…':saveError?'Retry submission':'Submit grid'}</button>}
       {saveError && <p role="alert" className="text-sm font-semibold text-red-800">{saveError}</p>}
      </div>
      <p role="status" className={`text-sm ${feedback?.state==='correct'?'font-bold text-emerald-800':feedback?.state==='retry'?'font-bold text-red-800':'text-slate-700'}`}>
       {feedback?.message}
       {mode==='practice'&&solved.size===5&&<span className="mt-1 block font-bold text-emerald-800">Crossword complete. All five clues are solved.</span>}
      </p>
      {mode==='practice' && solved.size===board.entries.length && <div className="mr-1">
       <QuizFinishScene quarter={quarter} outcome="perfect" />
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
  <p className="px-1 text-sm text-slate-600">{mode==='practice'?'Learn the controls at your own pace.':sessionId?'Your result counts toward module progress.':'Preview scores are for review.'}</p>
 </div>;
}
