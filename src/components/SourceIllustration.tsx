import React, { useId, useRef, useState } from 'react';
import { Expand, ImageOff, X } from 'lucide-react';
import type { DigitalBlock } from '../data/curriculum/digitalContent';

export function SourceIllustration({
  block,
  children,
  imageDescription = 'Lesson illustration',
  expandedMinWidth,
}: {
  block: DigitalBlock;
  children?: React.ReactNode;
  imageDescription?: string;
  expandedMinWidth?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [expanded, setExpanded] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string>();
  const unavailable = !children && (!block.src || block.src === failedSrc);
  const readableText = block.transcript?.trim()
    || block.labels?.map(label => label.text.trim()).filter(Boolean).join('\n');


  return (
    <figure className="pdf-source-illustration min-w-0 space-y-3">
      <div className="pdf-source-visual-stage">
        {unavailable ? (
          <div className="flex items-start gap-3 text-sm text-slate-700" role="status">
            <ImageOff className="h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
            <p>{readableText ? 'The illustration could not load. Read its text below.' : 'The illustration could not load. Continue with Concepts & Rules.'}</p>
          </div>
        ) : (
          children || (
            <img
              src={block.src}
              alt={readableText || imageDescription}
              width={block.width}
              height={block.height}
              loading="lazy"
              decoding="async"
              onError={() => setFailedSrc(block.src)}
              className="mx-auto block h-auto max-h-[34rem] max-w-full object-contain"
            />
          )
        )}
      </div>
      {!unavailable && (
        <>
          <button ref={trigger} type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 text-sm font-semibold text-sky-950 hover:bg-sky-100"
            onClick={() => { dialog.current?.showModal(); setExpanded(true); }}>
            <Expand size={16} aria-hidden="true" /> Open illustration
          </button>
          <dialog ref={dialog} aria-labelledby={headingId}
            className="m-auto max-h-[90dvh] w-[min(94vw,64rem)] max-w-none overflow-auto rounded-xl border-2 border-sky-900 bg-white text-slate-900 backdrop:bg-slate-950/75"
            onClose={() => { setExpanded(false); trigger.current?.focus(); }}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-sky-100 bg-white p-3">
              <h3 id={headingId} className="font-bold">{imageDescription}</h3>
              <button type="button" autoFocus onClick={() => dialog.current?.close()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sky-900 px-3 text-sm font-bold text-white">
                <X size={16} aria-hidden="true" /> Close
              </button>
            </div>
            {expanded && <div className="p-3 sm:p-5">
              {expandedMinWidth ? (
                <div className="overflow-x-auto" role="region" aria-label={`Scrollable ${imageDescription.toLowerCase()}`} tabIndex={0}>
                  <div style={{minWidth: expandedMinWidth}}>{children}</div>
                </div>
              ) : children || <img src={block.src} alt={readableText || imageDescription} className="mx-auto block h-auto max-w-full" />}
            </div>}
          </dialog>
        </>
      )}
      {unavailable && readableText && (
        <p className="whitespace-pre-line break-words text-sm leading-relaxed">{readableText}</p>
      )}
    </figure>
  );
}
