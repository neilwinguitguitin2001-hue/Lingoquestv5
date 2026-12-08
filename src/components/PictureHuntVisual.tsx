import { ArrowRight } from 'lucide-react';
import { pictureHuntScene } from '../data/curriculum/pictureHuntScenes';
import type { DigitalBlock } from '../data/curriculum/digitalContent';
import type { PictureOption } from '../types/lingoquest';
import { pictureHuntNoticeEvidence, type PictureHuntChoiceArt } from '../data/curriculum/pictureHuntEvidence';
import { PictureHuntIllustration } from './PictureHuntIllustration';
import { PictureHuntScene } from './PictureHuntScene';
import { SourceGraphic, type GraphicSelection } from './SourceContent';
import { PictureHuntQuestionImage } from './PictureHuntQuestionImage';
import { PictureHuntClueCard } from './PictureHuntClueCard';

type Visual = NonNullable<DigitalBlock['quizVisual']>;
type Artwork = Extract<Visual,{kind:'pair'}>;

function PicturePair({items, label, revealed, animate}: {
 items: Artwork['items']; label?: string; revealed: boolean; animate: boolean;
}) {
 const part = items[0]==='Wheel'&&items[1]==='Bicycle'?'wheel':items[0]==='Page'&&items[1]==='Book'?'page':undefined;
 return <div role="img" aria-label={label || `${items[0]} points to ${items[1]}.`}
  className={`mx-auto grid w-full max-w-[32rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2 ${revealed?'text-emerald-800':'text-sky-800'}`}>
  {items.map((item,index)=><div key={index} className="contents">
   {index===1&&<div aria-hidden="true" className={`lq-hunt-art-arrow grid size-6 place-items-center sm:size-8 ${revealed?'motion-safe:animate-[lq-hunt-evidence_450ms_ease-out]':''}`}>
    <ArrowRight className="size-3.5 sm:size-4"/>
   </div>}
   <figure className="lq-hunt-art-tile min-w-0 self-stretch">
    <PictureHuntScene name={item} animate={animate} focus={revealed&&index===1?part:undefined}/>
    <figcaption className="lq-hunt-art-caption">{item}</figcaption>
   </figure>
  </div>)}
 </div>;
}

type ClueSelection = GraphicSelection;

function EvidenceMark({ clue, selection, children }: {
 clue: string; selection?: ClueSelection; children: React.ReactNode;
}) {
 if (!selection) return <div>{children}</div>;
 return <button type="button" aria-pressed={selection.selected.includes(clue)} onClick={() => selection.select(clue)}
  className="block min-h-11 w-full rounded-md text-left outline-offset-2 hover:bg-sky-100 aria-pressed:bg-amber-100 aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-amber-600">
  {children}
 </button>;
}

function EvidencePanels({visual,revealed,selection}:{visual:Extract<Visual,{kind:'panels'}>;revealed:boolean;selection?:ClueSelection}) {
 const sequence = visual.layout==='sequence';
 return <ol aria-label={sequence?'Sequence of events':'Side-by-side evidence'}
  className={`lq-hunt-panels grid gap-2.5 ${visual.panels.length===2?'sm:grid-cols-2':'sm:grid-cols-3'}`}>
  {visual.panels.map(({label,text},index)=>{
   const focus = revealed && visual.focus?.includes(index);
   return <li key={label} data-hunt-focus={focus ? "true" : undefined} className={`lq-hunt-art-tile relative min-w-0 ${focus ? 'motion-safe:animate-[lq-hunt-evidence_450ms_ease-out]' : ''}`}>
    <EvidenceMark clue={label} selection={selection}>
    <span className={`flex min-h-12 items-center gap-2 border-b px-3 py-2.5 ${focus?'border-emerald-200 bg-emerald-100 text-emerald-950':index%2?'border-emerald-200 bg-[#e1f4eb] text-emerald-950':'border-sky-200 bg-[#e0f1f8] text-sky-950'}`}>
     {sequence&&<span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-black tabular-nums">{index+1}</span>}
     <span className="min-w-0 break-words text-xs font-bold leading-snug sm:text-sm">{label}</span>
    </span>
    <span className="block min-w-0 break-words px-3 py-3 text-sm leading-relaxed text-[#173449] sm:text-base">{text}</span>
    </EvidenceMark>
   </li>;
  })}
 </ol>;
}

function NoticeDiagram({evidence,selection}: {evidence: NonNullable<ReturnType<typeof pictureHuntNoticeEvidence>>;selection?:ClueSelection}) {
 if (evidence.kind === 'schedule') return <div className="lq-hunt-art-tile">
  <div className="min-w-0 overflow-x-auto">
   {selection && <div className="space-y-1 p-2" aria-label="Mark a schedule entry" role="group">
    {evidence.rows.map(row => {
     const clue = row.join(' · ');
     return <EvidenceMark key={clue} clue={clue} selection={selection}><span className="block px-2 py-1">{clue}</span></EvidenceMark>;
    })}
   </div>}
   <table className="w-full text-left text-sm text-sky-950">
    <caption className="lq-hunt-data-heading">Practice schedule</caption>
    <thead><tr>{evidence.columns.map(column => <th key={column} scope="col" className="bg-sky-100 px-2 py-1.5">{column}</th>)}</tr></thead>
    <tbody>{evidence.rows.map(row => <tr key={row[0]}>{row.map((value,index) => <td key={index} className="border-t border-sky-100 px-2 py-1.5">{value}</td>)}</tr>)}</tbody>
   </table>
  </div>
 </div>;
 const maximum = Math.max(...evidence.items.map(([,value])=>value));
 return <figure className="lq-hunt-art-tile">
  <figcaption className="lq-hunt-data-heading">{evidence.unit}</figcaption>
  <ul className="space-y-3 bg-[#f5faf6] p-3 text-[#123449]">{evidence.items.map(([label,value]) => <li key={label} className="text-sm">
   <EvidenceMark clue={`${label}: ${value}`} selection={selection}>
   <span className="flex items-center justify-between gap-2">
    <span className="min-w-0 break-words font-semibold">{label}</span>
    <strong className="lq-hunt-data-value tabular-nums">{value}</strong>
   </span>
   <span aria-hidden="true" className="lq-hunt-data-track block"><span className="lq-hunt-data-bar block" style={{width:`${value/maximum*100}%`}} /></span>
   </EvidenceMark>
  </li>)}</ul>
 </figure>;
}

function NoticeEvidence({visual,revealed,explanation,questionClue,selection}:{visual:Extract<Visual,{kind:'notice'}>;revealed:boolean;explanation?:string;questionClue:boolean;selection?:ClueSelection}) {
 const {title,message} = visual;
 const evidence = pictureHuntNoticeEvidence(title,message);
 const quote = revealed && explanation
  ? Array.from(explanation.matchAll(/[“"]([^”"]{3,100})[”"]/g), match=>match[1])
   .find(text=>message.toLowerCase().includes(text.toLowerCase()))
  : undefined;
 const primaryArt = evidence?.kind;
 return <div className="lq-hunt-illustration grid gap-3" data-hunt-evidence={primaryArt ?? 'formatted-clue'}
  data-hunt-question-art={questionClue ? primaryArt : undefined}>
  {evidence && <NoticeDiagram evidence={evidence} selection={selection}/>}
  <PictureHuntClueCard title={title} message={message} highlight={quote}/>
 </div>;
}

export function PictureHuntVisual({block,revealed=false,explanation,animate=false,questionClue=false,selection}:{
 block:DigitalBlock;revealed?:boolean;explanation?:string;animate?:boolean;questionClue?:boolean;selection?:ClueSelection;
}) {
 const visual = block.quizVisual;
 if (visual?.kind==='pair') {
  const hasPictures = visual.items.every(item=>pictureHuntScene(item));
  return <div className="space-y-2" data-hunt-question-art={questionClue && hasPictures ? 'pair' : undefined}>
   <PicturePair items={visual.items} label={block.transcript} revealed={revealed} animate={animate}/>
  </div>;
 }
 if (visual?.kind==='panels') return <div className="space-y-2" data-hunt-question-art={questionClue ? 'panels' : undefined}>
  <EvidencePanels visual={visual} revealed={revealed} selection={selection}/>
 </div>;
 if (visual?.kind==='notice') return <NoticeEvidence visual={visual} revealed={revealed} explanation={explanation} questionClue={questionClue} selection={selection}/>;
 const image = block.src?.trim();
 if (questionClue && image && !block.shapes?.length && !block.images?.length) {
  return <PictureHuntQuestionImage key={image} src={image} description={block.transcript || 'Question illustration'}/>;
 }
 const hasDrawing = Boolean(block.shapes?.some(shape=>shape.d.trim()) || block.images?.some(item=>item.src.trim()));
 if (!hasDrawing && !block.labels?.length) return block.transcript || block.text
  ? <PictureHuntClueCard title="Source text" message={block.transcript || block.text || ''}/>
  : null;
 return <div className="lq-hunt-art-tile lq-hunt-diagram space-y-2 p-2 sm:p-3"
  data-hunt-question-art={questionClue && (hasDrawing || block.labels?.length) ? 'diagram' : undefined}>
  {(hasDrawing || Boolean(block.labels?.length)) && <SourceGraphic block={block} selection={selection} evidenceLabels={revealed?block.evidenceLabels:undefined}/>}
  {selection && Boolean(selection.targets?.length || block.labels?.length) && <details className="space-y-1" aria-label="Diagram details">
   <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-sky-900">Choose details from a list</summary>
   <div className="grid gap-1 sm:grid-cols-2">
    {[...new Set(selection.targets?.map(target => target.label) ?? block.labels?.map(label => label.text))].map(label => <EvidenceMark key={label} clue={label} selection={selection}>
     <span className="block px-2 py-1">{label}</span>
    </EvidenceMark>)}
   </div>
  </details>}
 </div>;
}

export function PictureHuntOptionVisual({option,art,revealed=false}:{option:PictureOption;art?:PictureHuntChoiceArt;revealed?:boolean}) {
 if (option.sourceGraphic) return <PictureHuntVisual block={option.sourceGraphic} revealed={revealed}/>;
 if (option.sourceImageUrl) return <PictureHuntQuestionImage src={option.sourceImageUrl} description={option.caption||option.label}/>;
 if (art?.kind === 'scene') return <div className="lq-hunt-art-tile mx-auto w-full max-w-48"><PictureHuntScene name={art.term}/></div>;
 if (art?.kind === 'concept') return <div className="lq-hunt-art-tile mx-auto w-full max-w-64">
  <PictureHuntIllustration term={art.term} coastal className="block h-auto w-full"/>
 </div>;
 return null;
}
