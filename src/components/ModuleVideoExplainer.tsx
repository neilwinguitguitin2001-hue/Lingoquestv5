import { useId } from 'react';
import { Film, FileText } from 'lucide-react';
import explainers from '../data/curriculum/moduleExplainers.json';
import { LessonVideoPlayer } from './LessonVideoPlayer';

export function getModuleVideoExplainer(moduleId: string, sourceSha256: string) {
  if (!Object.hasOwn(explainers, moduleId)) return undefined;
  const explainer = explainers[moduleId as keyof typeof explainers];
  return explainer.sourceSha256 === sourceSha256 ? explainer : undefined;
}

type Explainer = NonNullable<ReturnType<typeof getModuleVideoExplainer>>;

export function ModuleVideoExplainer({ moduleId, explainer }: { moduleId: string; explainer: Explainer }) {
  const titleId = useId();
  const promptId = useId();
  const asset = `/video/lessons/${moduleId}-explainer`;

  return (
    <section className="space-y-3 rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-emerald-50 p-3 sm:p-4" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="flex items-center gap-2 font-display text-lg font-bold text-sky-950">
          <Film size={18} aria-hidden="true" /> Watch &amp; Understand
        </h3>
        <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800">
          Optional · English · {explainer.durationSeconds} sec
        </span>
      </div>
      <p id={promptId} className="text-sm leading-relaxed text-slate-700">{explainer.prompt}</p>
      <LessonVideoPlayer
        src={`${asset}.mp4`}
        poster={`${asset}.jpg`}
        captions={`${asset}.en.vtt`}
        label={`${explainer.title} — narrated animated explainer`}
        describedBy={promptId}
      />
      <p className="text-xs leading-relaxed text-slate-600">
        {explainer.note} Watching is optional and does not affect your score or lesson completion.
      </p>
      <details className="rounded-lg border border-sky-100 bg-white text-sm text-slate-700">
        <summary className="cursor-pointer rounded-lg p-3 font-semibold text-sky-900 focus-visible:outline-2 focus-visible:outline-sky-700">
          <FileText size={15} className="mr-1 inline" aria-hidden="true" /> Read the video transcript
        </summary>
        <div className="space-y-3 px-3 pb-3 leading-relaxed">
          {explainer.transcript.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </details>
    </section>
  );
}
