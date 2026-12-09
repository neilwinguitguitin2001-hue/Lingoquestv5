import { useEffect, useId, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { HomeArchipelagoScene } from './HomeArchipelagoScene';
import { IslandBoat } from './IslandBoat';
import { InabelHeaderStrip } from './InabelHeaderStrip';

const seconds = 3;
const goDurationMs = 400;
const dockPositions = [14, 38, 62, 86];

export function QuizStartCountdown({ gameName, quarter, onStart, onCancel }: {
  gameName: string;
  quarter?: number;
  onStart: () => Promise<void>;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  const [remaining, setRemaining] = useState(seconds);
  const [loading, setLoading] = useState(false);
  const nextAction = useRef(onStart);
  nextAction.current = onStart;

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => current?.close();
  }, []);

  useEffect(() => {
    if (loading) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        if (document.hidden) return;
        if (remaining === 0) {
          setLoading(true);
          void nextAction.current();
        }
        else setRemaining(remaining - 1);
      }, remaining === 0 ? goDurationMs : 1000);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [remaining, loading]);

  const stop = seconds - remaining;

  return (
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={description}
      onCancel={event => { event.preventDefault(); if (!loading) onCancel(); }}
      className="lq-launch-dialog m-auto w-[calc(100%-2rem)] max-w-md overflow-x-hidden overflow-y-auto rounded-2xl border-2 text-white shadow-2xl">
      <InabelHeaderStrip variant="royal" height={12} />
      <div className="p-4 sm:p-6">
        <h2 id={title} className="font-display text-2xl font-bold sm:text-3xl">{gameName}</h2>
        <p id={description} className="mt-1 text-sm text-sky-100">Your timer starts when the round opens.</p>
        <div className="lq-launch-harbor mt-4" aria-hidden="true" data-arrived={remaining === 0}>
          <HomeArchipelagoScene quarter={quarter} routeOverlay={<></>} />
          <svg viewBox="-38 -46 76 61" className="lq-launch-boat" style={{ left: `${dockPositions[stop]}%` }}>
            <path d="M-32 10Q-12 14 13 10m-40 4q14 3 35 1" fill="none" stroke="#bdeeed" strokeOpacity=".68" strokeWidth="1.4" strokeLinecap="round" />
            <IslandBoat animate={false} />
          </svg>
          <div className="lq-launch-dock">
            {dockPositions.map((position, index) => (
              <span key={position} style={{ left: `${position}%` }} data-current={index === stop} data-passed={index < stop}
                className="lq-launch-buoy">
                {index === seconds ? <Flag size={16} /> : seconds - index}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-teal-100" role="status" aria-atomic="true">
            {loading ? 'Opening the round…' : remaining ? `Starting in ${remaining}…` : 'Set sail!'}
          </p>
          <button type="button" autoFocus disabled={loading} onClick={onCancel}
            className="min-h-11 shrink-0 rounded-lg border border-sky-300/50 px-3 text-sm font-semibold hover:bg-white/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200">
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  );
}
