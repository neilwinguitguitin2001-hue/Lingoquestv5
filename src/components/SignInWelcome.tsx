import { useId, useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { InabelWovenStrip } from './FilipinianaMotifs';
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
          <svg viewBox="0 0 520 174" aria-hidden="true" focusable="false"
            className="block w-full rounded-2xl border border-sky-200/25">
            <defs>
              <linearGradient id={`${id}-sky`} x2="0" y2="1">
                <stop stopColor="#124b79" />
                <stop offset="1" stopColor="#75c7dc" />
              </linearGradient>
              <linearGradient id={`${id}-sea`} x2="0" y2="1">
                <stop stopColor="#167a9e" />
                <stop offset="1" stopColor="#064668" />
              </linearGradient>
            </defs>
            <path d="M0 0H520V174H0Z" fill={`url(#${id}-sky)`} />
            <circle cx="402" cy="47" r="25" fill="#ffe8ad" />
            <path d="M31 55q8-13 23-9 8-15 21-3 13-2 24 12ZM266 35q10-11 20-7 5-12 18-3 15-3 28 10Z"
              fill="#dcf3f4" opacity=".72" />
            <path d="M0 87L48 66l41 20 38-15 39 16h354v28H0Z" fill="#24617e" opacity=".7" />
            <path d="M0 88H520V174H0Z" fill={`url(#${id}-sea)`} />
            <g className="lq-signin-water" fill="none" stroke="#abf0eb" strokeOpacity=".56" strokeWidth="1.9" strokeLinecap="round">
              <path d="M-23 111q18-6 42 0m34 12q20-6 45 0m45-17q21-6 41 0m43 13q18-6 40 0m44-15q18-5 40 0m60 9q19-5 37 0m22 10q17-5 38 0" />
              <path d="M-23 148q18-6 42 0m97 8q22-6 49 0m64 1q30-7 62 0m49-9q19-6 46 0m52 9q22-5 52 0" />
            </g>
            <path d="M405 106q27-7 43-22 13-13 29-13 25-1 43 9v41q-55 11-115-15Z" fill="#efd39a" stroke="#156183" strokeWidth="2" />
            <path d="M425 102q14-9 23-19 13-13 29-13 25-1 43 9v32q-49 8-95-9Z" fill="#239a70" stroke="#156a66" strokeWidth="2" />
            <path d="M481 98q2-24 10-36" fill="none" stroke="#996937" strokeWidth="4" strokeLinecap="round" />
            <path d="M491 63q-12-16-29-11m29 11q-15-8-28 4m28-4q3-15 21-17m-21 17q15-8 27 2m-27-2q8 3 9 16"
              fill="none" stroke="#166b55" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M72 150Q209 158 390 130" fill="none" stroke="#d1faed" strokeWidth="2" strokeOpacity=".73" strokeDasharray="4 8" strokeLinecap="round" />
            <circle cx="390" cy="130" r="4" fill="#baf5e7" />
            <g transform="translate(373 132)">
              <g className="lq-signin-boat">
                <path d="M-46 5q12 7 42 6m-32 2q9 4 21 4" fill="none" stroke="#c4f8ef" strokeOpacity=".76" strokeWidth="1.8" strokeLinecap="round" />
                <IslandBoat />
              </g>
            </g>
          </svg>
          <button type="button" onClick={onSkip}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-300/60 px-4 py-2 text-sm font-bold text-sky-100 transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200">
            Skip animation <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
