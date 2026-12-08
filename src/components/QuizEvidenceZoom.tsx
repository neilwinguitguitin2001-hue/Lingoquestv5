import { useId, useRef, useState, type ReactNode } from 'react';
import { X, ZoomIn } from 'lucide-react';

export function QuizEvidenceZoom({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);

  return <>
    <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-300 bg-white px-3 text-sm font-semibold text-sky-900"
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
      <ZoomIn size={17} aria-hidden="true"/> Enlarge evidence
    </button>
    <dialog ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border-2 border-sky-700 bg-[#eff9f5] p-4 text-slate-950 backdrop:bg-slate-950/75">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id={title} className="font-display text-lg font-bold">Question evidence</h3>
        <button type="button" aria-label="Close enlarged evidence" onClick={() => dialog.current?.close()}
          className="grid size-11 shrink-0 place-items-center rounded-lg border border-sky-300 bg-white"><X size={18}/></button>
      </div>
      {open && children}
    </dialog>
  </>;
}
