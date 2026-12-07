import { useEffect, useId, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { InabelHeaderStrip } from './InabelHeaderStrip';

const seconds = 3;
const goDurationMs = 250;

export function QuizStartCountdown({ gameName, onStart, onCancel }: {
  gameName: string;
  onStart: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [remaining, setRemaining] = useState(seconds);
  const nextAction = useRef(onStart);
  nextAction.current = onStart;

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => current?.close();
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        if (document.hidden) return;
        if (remaining === 0) nextAction.current();
        else setRemaining(remaining - 1);
      }, remaining === 0 ? goDurationMs : 1000);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [remaining]);

  return (
    <dialog ref={dialog} aria-labelledby={title}
      onCancel={event => { event.preventDefault(); onCancel(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-2xl border border-sky-500 bg-[#0b2944] text-white shadow-2xl backdrop:bg-[#071527]/80">
      <InabelHeaderStrip variant="royal" label={gameName} />
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <h2 id={title} className="flex items-center gap-2 font-display text-2xl font-bold">
          <Compass className="size-5 text-teal-300" aria-hidden="true" /> Get ready
        </h2>
        <div key={remaining} aria-hidden="true"
          className={`lq-quiz-start-number grid h-24 min-w-24 place-items-center rounded-full border-2 px-4 font-display text-5xl font-bold tabular-nums ${remaining === 0 ? 'border-teal-300 bg-teal-300 text-[#0b2944]' : 'border-sky-300 bg-[#103754] text-sky-100'}`}>
          {remaining || 'Go!'}
        </div>
        <span className="sr-only" role="status">{remaining ? `Starting in ${remaining}` : 'Go!'}</span>
        <button type="button" autoFocus onClick={onCancel}
          className="min-h-11 rounded-lg border border-sky-400/70 px-4 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300">
          Cancel start
        </button>
      </div>
    </dialog>
  );
}
