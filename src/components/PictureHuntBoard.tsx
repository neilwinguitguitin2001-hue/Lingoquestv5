import { CheckCircle2, ScanEye, XCircle } from 'lucide-react';
import type { QuizAnswerOutcome } from './QuizAnswerFeedback';
import type { QuizQuestion } from '../types/lingoquest';
import { PictureHuntOptionVisual, PictureHuntVisual } from './PictureHuntVisual';
import { pictureHuntScene } from '../data/curriculum/pictureHuntScenes';
import { PictureHuntScene } from './PictureHuntScene';
import { PictureHuntIllustration } from './PictureHuntIllustration';
import { PictureHuntFormatArt } from './PictureHuntFormatArt';
import { PictureHuntQuestionImage } from './PictureHuntQuestionImage';
import { PictureHuntClueCard } from './PictureHuntClueCard';
import { pictureHuntChoiceArt, pictureHuntPassageScene } from '../data/curriculum/pictureHuntEvidence';
import { QuizPictureInspector } from './QuizPictureInspector';

type Props = {
 question: QuizQuestion;
 selectedId: string;
 removedIds: readonly string[];
 locked: boolean;
 showAnswer?: boolean;
 outcome?: QuizAnswerOutcome;
 busy: boolean;
 onSelect: (id: string) => void;
 onSubmit: (id: string) => void;
};

export function PictureHuntBoard({question,selectedId,removedIds,locked,showAnswer=false,outcome,busy,onSelect,onSubmit}: Props) {
 const reveal = locked && showAnswer;
 const options = question.pictureOptions ?? [];
 const choices = options.map((option,index)=>({option, letter:String.fromCharCode(65+index)}))
  .filter(({option})=>!removedIds.includes(option.id));
 const selected = choices.find(({option})=>option.id===selectedId);
 const art = pictureHuntChoiceArt(options);
 const hasImages = Boolean(art) || choices.some(({option})=>option.sourceGraphic || option.sourceImageUrl);
 const compactPictures = choices.every(({option})=>option.sourceGraphic?.quizVisual?.kind === 'pair'
  || (!option.sourceGraphic && !option.sourceImageUrl));
 const gridColumns = hasImages ? (compactPictures ? 'min-[440px]:grid-cols-2' : 'min-[640px]:grid-cols-2') : '';
 const sourceImage = question.sourceImageUrl?.trim();
 const clueNotice = question.sourceGraphic?.quizVisual;
 const passageScene = !question.sourceGraphic && !sourceImage && question.contextSentence
  ? pictureHuntPassageScene(question.contextSentence, options) : undefined;
 const noticeCopy = clueNotice?.kind === 'notice' ? `${clueNotice.title}. ${clueNotice.message}` : '';
 const context = question.contextSentence?.trim();
 const repeatsNotice = clueNotice?.kind === 'notice' && (context === noticeCopy.trim() || context === clueNotice.message.trim());
 return <form className="lq-hunt-board grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
  onSubmit={event=>{
   event.preventDefault();
   if (selected && !busy && !locked) onSubmit(selected.option.id);
  }}>
  <section className="lq-hunt-evidence min-w-0 overflow-hidden rounded-2xl" aria-label="Question evidence">
   <h3 className="flex items-center gap-2 border-b border-teal-400 bg-[#0e324c] px-4 py-3 text-sm font-bold text-white"><ScanEye size={18} aria-hidden="true"/> Study the evidence</h3>
   <div className="space-y-3 p-3 pb-4 pr-4 sm:p-4 sm:pb-5 sm:pr-5">
    {question.sourceGraphic && <PictureHuntVisual block={question.sourceGraphic} questionClue choices={options} animate revealed={reveal} explanation={reveal ? question.explanation : undefined}/>}
    {sourceImage && !question.sourceGraphic && <PictureHuntQuestionImage key={sourceImage} src={sourceImage} description="Question illustration" clue={context || question.prompt}/>}
    {passageScene && <div data-hunt-question-art="scene" className="lq-hunt-art-tile mx-auto w-full max-w-48">
     {pictureHuntScene(passageScene) ? <PictureHuntScene name={passageScene}/> : <PictureHuntIllustration term={passageScene} coastal className="h-auto w-full"/>}
    </div>}
    {context && !repeatsNotice && <PictureHuntClueCard title="Clue text" message={context}
     illustrateWith={question.sourceGraphic || sourceImage || passageScene ? undefined : options}/>}
    {!question.sourceGraphic && !sourceImage && !context && <PictureHuntFormatArt layout="story"/>}
   </div>
  </section>
  <fieldset className="min-w-0 space-y-3" disabled={busy || locked}>
   <legend className="text-sm font-bold text-slate-950">{hasImages ? 'Choose a picture' : 'Choose a caption or answer'}</legend>
   {hasImages && <div className="min-h-11">
    {!locked && <QuizPictureInspector pictures={options} removedIds={removedIds} art={art}/>}
   </div>}
   <div className={`grid gap-2.5 ${gridColumns}`}>
    {choices.map(({option,letter})=>{
     const selected = selectedId===option.id;
     const hit = locked && selected && outcome !== 'timeout' ? outcome : undefined;
     const correct = hit === 'correct' || (reveal && option.id === question.answer);
     const incorrect = hit === 'incorrect' || (reveal && selected && !correct);
     const labelIsVisual = Boolean(option.sourceGraphic);
     return <label key={option.id} data-quiz-outcome={hit} className={`lq-quiz-choice relative flex min-h-12 min-w-0 flex-col justify-start gap-2 rounded-xl border-2 p-2.5 shadow-sm transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sky-600 ${locked||busy?'':'cursor-pointer hover:border-sky-600'}
      ${correct?'border-emerald-600 bg-emerald-50':incorrect?'border-red-500 bg-red-50':selected?'border-sky-600 bg-[#e7f5fc]':'border-slate-200 bg-white'}`}>
      <input type="radio" name={`picture-hunt-${question.id}`} value={option.id} checked={selected}
       onChange={()=>onSelect(option.id)} aria-label={`${letter}. ${option.sourceGraphic?.transcript || option.label}`} className="sr-only"/>
      <div className="flex min-w-0 items-center gap-2.5">
       <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${selected||correct?'bg-sky-800 text-white':'bg-sky-100 text-sky-950'}`}>{letter}</span>
       {!labelIsVisual && <span className="min-w-0 break-words text-sm font-semibold leading-snug text-slate-950">{option.label}</span>}
       {incorrect && <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-bold text-red-900"><XCircle size={15} aria-hidden="true"/> Incorrect</span>}
       {correct && <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-900"><CheckCircle2 size={15} aria-hidden="true"/> Correct</span>}
      </div>
      <PictureHuntOptionVisual option={option} art={art?.get(option.id)} revealed={reveal && correct}/>
      {option.caption && <span className="mt-1 text-sm text-slate-700">{option.caption}</span>}
     </label>;
    })}
   </div>
   <div className="min-h-11">
    {!locked && <div className="flex flex-wrap items-center justify-between gap-2.5">
    <p className="text-sm text-slate-700" aria-live="polite">{selected ? `Choice ${selected.letter} selected` : 'Select a choice to continue.'}</p>
    <button type="submit" disabled={!selected || busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:bg-slate-300 disabled:text-slate-700">
     Submit Answer
    </button>
    </div>}
   </div>
  </fieldset>
 </form>;
}
