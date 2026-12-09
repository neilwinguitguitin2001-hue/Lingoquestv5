import {VisualVerbalLessonSample} from './VisualVerbalLessonSample';
import {LessonTable} from './LessonTable';
import {SourceIllustration} from './SourceIllustration';
import references from '../data/curriculum/lessonReferences.json';
import illustrationDescriptions from '../data/curriculum/lessonIllustrationDescriptions.json';
import {getDiscussionEntries, getLessonFigureCredits, normalizeLessonMarkers, splitDiscussionList} from '../utils/lessonLists';
import React, {useMemo} from 'react';
import {ArrowDown, Play} from 'lucide-react';
import type {Module} from '../types/lingoquest';
import type {DigitalContent, DigitalBlock} from '../data/curriculum/digitalContent';
import {ANALOGY_VIDEO_SOURCE, AnalogyVideoExplainer} from './AnalogyVideoExplainer';
import {getModuleVideoExplainer, ModuleVideoExplainer} from './ModuleVideoExplainer';
import {getLessonVisualGuide, LessonWorkedVisual} from './LessonWorkedVisual';
import {InabelStrip} from './InabelStrip';
import {SourceBlock} from './SourceContent';
import {LessonInline} from './LessonProse';
import {getLessonPilot} from '../data/curriculum/lessonPilot';
import {LessonDiscussionGuide, LessonWatchStoryboard} from './LessonPilotGuide';
import {getLessonDiscussion} from '../data/curriculum/lessonDiscussions';
import {getGenreCards, LessonGenreCards} from './LessonGenreCards';
import {getLessonVideo, LessonVideo} from './LessonVideo';
import {getLessonVisualCorrection, getLessonVisualKey, getRestoredLessonFigures, RestoredLessonFigures} from './RestoredLessonFigures';

type SourceVisual = {
 id: string;
 title?: string;
 blockId: string;
 content: React.ReactNode;
};

const reviewedIllustrations: Partial<Record<string, string>> = illustrationDescriptions;

const jumpLink = 'inline-flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-sky-900 underline decoration-sky-300 underline-offset-4 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

function getSourceVisuals(moduleId: string, content?: DigitalContent): SourceVisual[] {
 const sections = content?.sourceSections?.filter(section => section.kind === 'discussion');
 if (!content || !sections) return [];
 const visuals: SourceVisual[] = [];
 const seen = new Set<string>();


 for (const section of sections) for (const entry of section.entries) for (const blockId of entry.blockIds) {
  const block = content.blocks[blockId];
  const key = getLessonVisualKey(moduleId, blockId, block);
  if (!key || seen.has(key)) continue;
  seen.add(key);
  const id = `lesson-illustration-${moduleId}-${blockId}`;
  const correction = getLessonVisualCorrection(moduleId, blockId);
  if (correction && 'text' in correction) {
   const normalized = normalizeLessonMarkers(correction.text);
   const content = normalized === correction.text
    ? <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800">{correction.text}</p>
    : <DiscussionBlock block={{page: block.page, type: 'paragraph', text: normalized}} blockId={blockId}/>;
   visuals.push({id, blockId, content});
   continue;
  }
  const repaired = correction ? [correction] : block.type === 'figure' ? getRestoredLessonFigures(moduleId, block.page) : undefined;
  if (repaired?.length) {
   repaired.forEach((figure, index) => visuals.push({
    id: `${id}-${index + 1}`, blockId, title: figure.title,
    content: <RestoredLessonFigures figures={[figure]} page={block.page}/>,
   }));
   continue;
  }
  const cards = getGenreCards(moduleId, blockId);
  const description = reviewedIllustrations[blockId];
  const describedBlock = description && !block.transcript ? {...block, transcript: description} : block;
  visuals.push({
   id, blockId,
   title: cards?.map(card => card.title).join(', '),
   content: cards ? <LessonGenreCards cards={cards}/> : <SourceBlock block={describedBlock}/>,
  });
 }

 return visuals;
}

const visualVerbalExamples = [
 {key: '6a9eb068cbdc96066fe5-1', title: 'Line graph', cue: 'Trace the line from March to June. Which direction does it move?', explanation: 'A line graph connects values in time order. Here, the rising line shows that the reported case count was higher each month shown.'},
 {key: 'e698ee95f70c4d61a2d2-1', title: 'Bar graph', cue: 'Compare the heights of the bars. Which month has the tallest bar?', explanation: 'June has the tallest bar. Each bar uses the same vertical scale, so their heights show how the monthly counts compare.'},
 {key: '0cf1fd69473cd87426b4-1', title: 'Map', cue: 'Find Luzon, Visayas, and Mindanao. Which label sits between the other two?', explanation: 'The Visayas are between Luzon and Mindanao on this map. Use position words to describe where one place is in relation to another.'},
 {key: '1ac36649acf9a6871623-1', title: 'Concept map', cue: 'Start at the center. Follow one line to an outer label.', explanation: 'Each branch connects a place to the central idea. The lines show how ideas relate to each other.'},
 {key: '1ac36649acf9a6871623-2', title: 'Pie chart', cue: 'Find June’s slice. How does it compare with the other slices?', explanation: 'June takes up the largest share of the cases shown for these four months. Use the line graph above when you want to show how the counts changed over time.'},
 {key: 'd5125538ac8d4abae324-1', title: 'Enrollment flowchart', cue: 'Follow the arrows. What happens just before you submit the form?', explanation: 'You fill out the form before submitting it. The arrows show the order of the steps.', crop: '0 0 1451 652', transcript: 'First get the Learner Enrollment and Survey Form. Then fill it out completely. Finally submit it to the school guard or barangay personnel, or put it in the drop box.'},
 {key: 'rainfall-infographic', title: 'Rainfall infographic', cue: 'Find the yellow advisory. What response goes with it?', explanation: 'The yellow row says to monitor the weather. The icons and text connect each warning with an action.', crop: '0 928 1451 626', transcript: 'The example pairs yellow with monitoring the weather, orange with an alert for possible evacuation, and red with evacuation.'},
] as const;

const visualVerbalCredits = [
 '“Home – COVID 19 PH Official Website.” COVID 19 PH Official Website, 2020.',
 'Get Ready For Disasters: Workbook For Intermediate Students. DepEd LR Portal, 2016.',
];

function VisualVerbalDiscussion({visuals}: {visuals: SourceVisual[]}) {
 return <section aria-labelledby="visual-types-title" className="lq-inline-visual-types space-y-4">
  <h4 id="visual-types-title" className="font-display text-lg font-bold">How different visuals explain information</h4>
  {visualVerbalExamples.map(example => {
   const {key, title, cue, explanation} = example;
   const id = `lesson-illustration-g8-q2-m1-${key}`;
   const visual = visuals.find(item => item.id === id);
   return <section key={key} id={id} tabIndex={-1} className="lq-lesson-jump-target lq-inline-visual-example min-w-0 space-y-3 rounded-xl border border-sky-200 bg-white p-3 sm:p-4">
    <h5 className="font-semibold text-sky-950">{title}</h5>
    <p>{cue}</p>
    {'crop' in example ? <SourceIllustration
     block={{type:'figure', page:16}}
     imageDescription={title}
     expandedMinWidth={720}
    >
     <svg viewBox={example.crop} className="block h-auto w-full overflow-hidden" role="img" aria-label={example.transcript}>
      <image href="/assets/curriculum/composited/d5125538ac8d4abae324.webp" width="1451" height="1554"/>
     </svg>
    </SourceIllustration> : visual?.content}
    <p>{explanation}</p>
   </section>;
  })}
 </section>;
}

export function SourceLessonSections({module, content, error, retry, dataSaver = false, staffPreview = false}: {
 dataSaver?: boolean; staffPreview?: boolean; module: Module; content?: DigitalContent; error?: string; retry: () => void;
}) {
 const lesson = module.pdfLesson!;
 const isVisualVerbalSample = module.id === 'g8-q2-m1';
 const sourceSha256 = lesson.source.sha256;
 const guide = getLessonDiscussion(module.id);
 const pilot = getLessonPilot(module.id);
 const video = getLessonVideo(module.id);
 const explainer = getModuleVideoExplainer(module.id, sourceSha256);
 const visualGuide = getLessonVisualGuide(module.id, sourceSha256);
 const analogyVideo = module.id === 'g7-q1-m1' && sourceSha256 === ANALOGY_VIDEO_SOURCE;
 const hasLessonMedia = Boolean(video || explainer || pilot || analogyVideo);
 const workedExample = !isVisualVerbalSample && visualGuide
  ? <LessonWorkedVisual moduleId={module.id} sourceSha256={sourceSha256}/>
  : null;
 const title = lesson.sourceSections?.find(section => section.kind === 'discussion')?.title || 'Concepts & Rules';
 const visuals = useMemo(() => getSourceVisuals(module.id, content), [module.id, content]);
 const readingPages = useMemo(() => {
  if (!content || isVisualVerbalSample) return [];
  const entries = content.sourceSections?.filter(section => section.kind === 'discussion').flatMap(section => section.entries) ?? [];
  const reading = getDiscussionEntries(entries, content.blocks, module.id);
  const textById = new Map(reading.flatMap(entry => entry.blocks.map(block => [block.id, block] as const)));
  const visualsById = new Map<string, SourceVisual[]>();
  for (const visual of visuals) {
   const figures = visualsById.get(visual.blockId) ?? [];
   figures.push(visual);
   visualsById.set(visual.blockId, figures);
  }
  const usedIds = new Set<string>();
  const byPage = new Map<number, React.ReactNode[]>();
  for (const entry of entries) {
   const items = byPage.get(entry.page) ?? [];
   for (const id of entry.blockIds) {
    if (usedIds.has(id)) continue;
    usedIds.add(id);
    const block = textById.get(id);
    if (block) items.push(<DiscussionBlock key={id} block={block} blockId={id}/>);
    for (const visual of visualsById.get(id) ?? []) {
     items.push(<div key={visual.id} id={visual.id} tabIndex={-1} className="lq-lesson-jump-target lq-inline-discussion-figure my-5 min-w-0" aria-label={visual.title}>{visual.content}</div>);
    }
   }
   if (items.length) byPage.set(entry.page, items);
  }
  return [...byPage];
 }, [content, isVisualVerbalSample, module.id, visuals]);

 return <div className="pdf-source-module grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6" data-inline-visuals data-static={dataSaver}>
  <div className={hasLessonMedia ? 'min-w-0 space-y-6 lg:col-span-7' : 'min-w-0 space-y-6 lg:col-span-12'}>
   <section className="lq-lesson-discussion-card overflow-hidden rounded-xl border-2 border-[#231F20] bg-white linocut-card" aria-labelledby="lesson-discussion-title">
    <InabelStrip variant="royal" label={`${title} • ${lesson.sourceLabel}`}/>
    <div className="lq-lesson-reading space-y-5 p-5 sm:p-6">
     <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-100 pb-3" data-guide-target="concepts">
      <h2 id="lesson-discussion-title" tabIndex={-1} className="lq-lesson-jump-target font-display font-bold">{title}</h2>
     </div>
     {isVisualVerbalSample ? <VisualVerbalLessonSample staffPreview={staffPreview}>
      {error ? <LessonContentError retry={retry}/> : content ? <VisualVerbalDiscussion visuals={visuals}/> : <p role="status">Loading lesson illustrations…</p>}
     </VisualVerbalLessonSample> : <>
      {guide ? <LessonDiscussionGuide moduleId={module.id} discussion={guide} pilot={pilot} workedExample={workedExample}/> : <>
       <p>{lesson.overview.text}</p>
       {workedExample}
      </>}
      <section className="lq-source-discussion" aria-labelledby="lesson-detailed-discussion">
       <h3 id="lesson-detailed-discussion" className="border-t border-sky-100 pt-4 font-display font-bold">Detailed discussion and examples</h3>
       {error ? <LessonContentError retry={retry}/> : !content ? <p role="status">Loading the full discussion…</p> : readingPages.map(([page, items]) => (
        <article key={page} id={`lesson-discussion-page-${page}`} tabIndex={-1} className="lq-lesson-jump-target border-t border-slate-100">
         {items}
        </article>
       ))}
     </section>
     </>}
    </div>
   </section>
   <LessonReferences lesson={lesson} figureCredits={isVisualVerbalSample ? visualVerbalCredits : getLessonFigureCredits(module.id)}/>
  </div>

  {hasLessonMedia && <aside className="min-w-0 space-y-6 lg:col-span-5" id="lesson-visual-examples" aria-label="Lesson media" tabIndex={-1}>
   {(analogyVideo || explainer) && <section className="rounded-xl border-2 border-[#231F20] bg-white linocut-card">
    <InabelStrip variant="emerald" label="Lesson video"/>
    <div className="lq-lesson-support space-y-4 p-4 sm:p-5">
     {video && <a href="#lesson-watch-video" className={jumpLink}>
      <Play size={15} aria-hidden="true"/> Watch the lesson video <ArrowDown size={14} aria-hidden="true"/>
     </a>}
     {analogyVideo && <AnalogyVideoExplainer moduleId={module.id} sourceSha256={sourceSha256}/>}
     {explainer && <ModuleVideoExplainer key={module.id} moduleId={module.id} explainer={explainer}/>}
    </div>
   </section>}
   {video && <LessonVideo key={video.id} video={video}/>}
   {pilot && <LessonWatchStoryboard lesson={pilot} accompaniesVideo={Boolean(explainer)}/>}
  </aside>}
 </div>;
}

function LessonContentError({retry}: {retry: () => void}) {
 return <div role="status">
  <p>The full discussion could not be loaded.</p>
  <button type="button" onClick={retry} className="mt-3 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white">Retry lesson content</button>
 </div>;
}

function DiscussionBlock({block, blockId}: {block: DigitalBlock; blockId: string}) {
 if (block.type === 'table') return <LessonTable blockId={blockId}/>;
 if (block.type !== 'paragraph' || block.text === undefined) return <SourceBlock block={block} asHeading={block.type === 'heading'}/>;
 if (!block.text.trim()) return null;
 const parts = splitDiscussionList(block.text);
 return parts.map((part, index) => {
  if (part.kind === 'text') return <SourceBlock key={index} block={{...block, text: part.text}}/>;
  if (parts[index - 1]?.kind === part.kind) return null;
  const nextKind = parts.findIndex((candidate, i) => i > index && candidate.kind !== part.kind);
  const items = parts.slice(index, nextKind === -1 ? undefined : nextKind);
  return part.kind === 'number'
   ? <ol key={index} className="lq-discussion-list list-decimal" start={part.number}>
      {items.map((item, i) => <li key={i} value={item.number}><LessonInline text={item.text} /></li>)}
     </ol>
   : <ul key={index} className="lq-discussion-list list-disc">
      {items.map((item, i) => <li key={i}><LessonInline text={item.text} /></li>)}
     </ul>;
 });
}


function LessonReferences({lesson, figureCredits}: {lesson: NonNullable<Module['pdfLesson']>; figureCredits?: readonly string[]}) {
 const bibliography = (references as Record<string, {page: number; text?: string}>)[lesson.id];
 return (
  <details className="linocut-card rounded-xl border-2 border-sky-950 bg-white">
   <summary className="cursor-pointer rounded-xl px-5 py-4 font-bold text-sky-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700">
    References
   </summary>
   <div className="space-y-4 border-t border-sky-100 px-5 py-4 text-sm leading-relaxed text-slate-700">
    <div>
     <h3 className="font-bold text-sky-950">Original lesson module</h3>
     <p>{lesson.title} · Grade {lesson.grade} · Quarter {lesson.quarter} · {lesson.sourceLabel}</p>
     <p className="break-words">{lesson.source.fileName}</p>
    </div>
    {figureCredits && figureCredits.length > 0 && <div>
     <h3 className="font-bold text-sky-950">Discussion and illustration credits</h3>
     <ul className="list-disc space-y-1 pl-5">{figureCredits.map(credit => <li key={credit}>{credit}</li>)}</ul>
    </div>}
    {bibliography && <div>
     <h3 className="font-bold text-sky-950">References listed in the original PDF</h3>
     <p className="mb-2">Reference heading on PDF page {bibliography.page}.</p>
     {bibliography.text && <p className="whitespace-pre-line break-words [overflow-wrap:anywhere]">{bibliography.text}</p>}
    </div>}
   </div>
  </details>
 );
}
