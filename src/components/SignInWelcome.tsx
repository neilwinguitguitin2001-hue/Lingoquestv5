import { useId, useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { InabelWovenStrip } from './FilipinianaMotifs';
import { HomeArchipelagoScene } from './HomeArchipelagoScene';
import { IslandBoat } from './IslandBoat';
import { LingoQuestLogo } from './LingoQuestLogo';
import './SignInWelcome.css';

type Props = {
  title: string;
  subtitle: string;
  exiting: boolean;
  onSkip: () => void;
};

export function SignInWelcome({ title, subtitle, exiting, onSkip }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-status`}
      onCancel={event => {
        event.preventDefault();
        onSkip();
      }}
      className={`lq-signin-welcome fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto bg-[#081b31] text-white ${exiting ? 'opacity-0' : 'opacity-100'}`}
    >
      <InabelWovenStrip variant="emerald" height={9} />
      <div className="grid min-h-[calc(100%-9px)] place-items-center px-5 py-6">
        <div className="grid w-full max-w-lg justify-items-center gap-4 text-center">
          <LingoQuestLogo size="md" variant="reversed" align="center" showTagline={false} />
          <div className="space-y-1.5">
            <h1 id={`${id}-title`} className="break-words font-display text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
            <p id={`${id}-status`} className="text-sm text-sky-100 sm:text-base">{subtitle}</p>
          </div>
          <div className="w-full overflow-hidden rounded-2xl border border-sky-200/25">
            <HomeArchipelagoScene quarter={1} routeOverlay={
              <>
                <path d="M-35 213Q75 235 231 206" fill="none" stroke="#d1faed" strokeWidth="2"
                  strokeOpacity=".73" strokeDasharray="4 8" strokeLinecap="round" />
                <circle cx="231" cy="206" r="4" fill="#baf5e7" />
                <g transform="translate(219 211)">
                  <g className="lq-signin-boat">
                    <path d="M-46 5q12 7 42 6m-32 2q9 4 21 4" fill="none" stroke="#c4f8ef"
                      strokeOpacity=".76" strokeWidth="1.8" strokeLinecap="round" />
                    <IslandBoat />
                  </g>
                </g>
              </>
            } />
          </div>
          <button type="button" onClick={onSkip}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-300/60 px-4 py-2 text-sm font-bold text-sky-100 transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200">
            Skip animation <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
