import {LessonTable} from './LessonTable';
import references from '../data/curriculum/lessonReferences.json';
import {getDiscussionEntries, splitDiscussionList} from '../utils/lessonLists';
import React, {useMemo} from 'react';
import {ArrowDown, ArrowUp, Image as ImageIcon, Play} from 'lucide-react';
import type {Module} from '../types/lingoquest';
import type {DigitalContent, DigitalBlock} from '../data/curriculum/digitalContent';
import {AnalogyVideoExplainer} from './AnalogyVideoExplainer';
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
 page: number;
 content: React.ReactNode;
};

const jumpLink = 'inline-flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-sky-900 underline decoration-sky-300 underline-offset-4 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

function getSourceVisuals(moduleId: string, content?: DigitalContent): SourceVisual[] {
 const sections = content?.sourceSections?.filter(section => section.kind === 'discussion');
 if (!content || !sections) return [];
 const visuals: SourceVisual[] = [];
 const seen = new Set<string>();
 let unnamed = 0;

 for (const section of sections) for (const entry of section.entries) for (const blockId of entry.blockIds) {
  const block = content.blocks[blockId];
  const key = getLessonVisualKey(moduleId, blockId, block);
  if (!key || seen.has(key)) continue;
  seen.add(key);
  const id = `lesson-illustration-${moduleId}-${blockId}`;
  const page = entry.page;
  const correction = getLessonVisualCorrection(moduleId, blockId);
  if (correction && 'text' in correction) {
   visuals.push({id, page, content:<p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-800">{correction.text}</p>});
   continue;
  }
  const repaired = correction ? [correction] : block.type === 'figure' ? getRestoredLessonFigures(moduleId, block.page) : undefined;
  if (repaired?.length) {
   repaired.forEach((figure, index) => visuals.push({
    id: `${id}-${index + 1}`, page, title: figure.title,
    content: <RestoredLessonFigures figures={[figure]} page={block.page}/>,
   }));
   continue;
  }
  const cards = getGenreCards(moduleId, blockId);
  visuals.push({
   id, page,
   title: cards?.map(card => card.title).join(', ') || `${block.type === 'diagram' ? 'Diagram' : 'Illustration'} ${++unnamed}`,
   content: cards ? <LessonGenreCards cards={cards}/> : <SourceBlock block={block}/>,
  });
 }

 return visuals;
}

export function SourceLessonSections({module, content, error, retry, dataSaver = false}: {
 dataSaver?: boolean; module: Module; content?: DigitalContent; error?: string; retry: () => void;
}) {
 const lesson = module.pdfLesson!;
 const sourceSha256 = lesson.source.sha256;
 const guide = getLessonDiscussion(module.id);
 const pilot = getLessonPilot(module.id);
 const video = getLessonVideo(module.id);
 const explainer = getModuleVideoExplainer(module.id, sourceSha256);
 const visualGuide = getLessonVisualGuide(module.id, sourceSha256);
 const title = lesson.sourceSections?.find(section => section.kind === 'discussion')?.title || 'Concepts & Rules';
 const visuals = useMemo(() => getSourceVisuals(module.id, content), [module.id, content]);
 const readingPages = useMemo(() => {
  if (!content) return [];
  const entries = content.sourceSections?.filter(section => section.kind === 'discussion').flatMap(section => section.entries) ?? [];
  const reading = getDiscussionEntries(entries, content.blocks, module.id);
  return [...new Set(entries.map(entry => entry.page))].flatMap(page => {
   const blocks = reading.filter(entry => entry.page === page).flatMap(entry => entry.blocks);
   const links = visuals.filter(visual => visual.page === page && visual.title);
   return blocks.length || links.length ? [{ page, blocks, links }] : [];
  });
 }, [content, module.id, visuals]);

 return <div className="pdf-source-module grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6" data-static={dataSaver}>
  <div className="min-w-0 space-y-6 lg:col-span-7">
   <section className="overflow-hidden rounded-xl border-2 border-[#231F20] bg-white linocut-card" aria-labelledby="lesson-discussion-title">
    <InabelStrip variant="royal" label={`${title} • ${lesson.sourceLabel}`}/>
    <div className="lq-lesson-reading space-y-5 p-5 sm:p-6">
     <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-100 pb-3" data-guide-target="concepts">
      <h2 id="lesson-discussion-title" tabIndex={-1} className="lq-lesson-jump-target font-display font-bold">{title}</h2>
      {visualGuide && <a href="#lesson-worked-example" className={jumpLink}>
       <ImageIcon size={16} className="shrink-0" aria-hidden="true"/> View the visual example
      </a>}
     </div>
     {guide ? <LessonDiscussionGuide moduleId={module.id} discussion={guide} pilot={pilot}/> : <p>{lesson.overview.text}</p>}
     <section className="lq-source-discussion" aria-labelledby="lesson-detailed-discussion">
      <h3 id="lesson-detailed-discussion" className="border-t border-sky-100 pt-4 font-display font-bold">Detailed discussion and examples</h3>
      {error ? (
       <div role="status">
        <p>The full discussion could not be loaded.</p>
        <button type="button" onClick={retry} className="mt-3 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white">Retry lesson content</button>
       </div>
      ) : !content ? (
       <p role="status">Loading the full discussion…</p>
      ) : readingPages.map(({page, blocks, links}) => (
       <article key={page} id={`lesson-discussion-page-${page}`} tabIndex={-1} className="lq-lesson-jump-target border-t border-slate-100">
        <div>{blocks.map(block => <DiscussionBlock key={block.id} block={block} blockId={block.id}/>)}</div>
        {links.length > 0 && <ul className="flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-sky-50/70 px-2 py-1">
         {links.map(visual => <li key={visual.id}><a href={`#${visual.id}`} className={jumpLink}>
          <ImageIcon size={16} className="shrink-0" aria-hidden="true"/> {visual.title}
         </a></li>)}
        </ul>}
       </article>
      ))}
     </section>
    </div>
   </section>
   <LessonReferences lesson={lesson}/>
  </div>

  <aside className="lq-lesson-jump-target min-w-0 space-y-6 lg:col-span-5" id="lesson-visual-examples" aria-label="Visual explanations" tabIndex={-1}>
   <section className="rounded-xl border-2 border-[#231F20] bg-white linocut-card">
    <InabelStrip variant="emerald" label="Illustrated Examples"/>
    <div className="lq-lesson-support space-y-4 p-4 sm:p-5">
     <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-950">
      <ImageIcon className="h-4 w-4 text-sky-700" aria-hidden="true"/> Visual Explanations
     </h2>
     {video && <a href="#lesson-watch-video" className={jumpLink}>
      <Play size={15} aria-hidden="true"/> Watch &amp; Understand <ArrowDown size={14} aria-hidden="true"/>
     </a>}
     <AnalogyVideoExplainer moduleId={module.id} sourceSha256={sourceSha256}/>
     {explainer && <ModuleVideoExplainer key={module.id} moduleId={module.id} explainer={explainer}/>}
     {visualGuide && <section className="lq-lesson-jump-target" id="lesson-worked-example" tabIndex={-1} aria-label={visualGuide.title}>
      <LessonWorkedVisual moduleId={module.id} sourceSha256={sourceSha256}/>
      <a href="#lesson-discussion-title" className={jumpLink}><ArrowUp size={16} aria-hidden="true"/> Back to Concepts &amp; Rules</a>
     </section>}
     {visuals.map(({id, title, page, content: visual}) => title ? (
      <section key={id} id={id} tabIndex={-1} className="lq-lesson-jump-target space-y-1 border-t border-sky-100 pt-4" aria-label={title}>
       {visual}
       <a href={`#lesson-discussion-page-${page}`} className={jumpLink}><ArrowUp size={16} aria-hidden="true"/> Back to the discussion</a>
      </section>
     ) : (
      <div key={id} className="pdf-source-visual-stage">{visual}</div>
     ))}
    </div>
   </section>
   {video && <LessonVideo key={video.id} video={video}/>}
   {pilot && <LessonWatchStoryboard lesson={pilot} accompaniesVideo={Boolean(explainer)}/>}
  </aside>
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


function LessonReferences({lesson}: {lesson: NonNullable<Module['pdfLesson']>}) {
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
    {bibliography && <div>
     <h3 className="font-bold text-sky-950">References listed in the original PDF</h3>
     <p className="mb-2">Reference heading on PDF page {bibliography.page}.</p>
     {bibliography.text && <p className="whitespace-pre-line break-words [overflow-wrap:anywhere]">{bibliography.text}</p>}
    </div>}
   </div>
  </details>
 );
}
