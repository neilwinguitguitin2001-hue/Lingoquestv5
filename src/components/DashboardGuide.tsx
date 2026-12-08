import { supabase } from '../lib/supabase';
import { soundFX } from '../utils/soundEffects';
import { useEffect, useRef, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { InabelWovenStrip } from './FilipinianaMotifs';

import { gameVoiceDirectory } from '../data/gameVoice';
import { dashboardTours, getTourNarration, type GuideView, type TourRole } from '../data/dashboardTours';
export type { GuideView } from '../data/dashboardTours';

const button = 'min-h-11 rounded-xl px-3 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400';

export function DashboardGuide({ accountId, role, currentView, onNavigate, onReturnHome }: {
  accountId: string;
  role: TourRole;
  currentView: string;
  onNavigate: (destination: GuideView) => void;
  onReturnHome?: () => void;
}) {
  const dashboard = role === 'student' ? 'STUDENT_DASHBOARD' : role === 'teacher' ? 'TEACHER' : 'ADMIN';
  const key = `lq-dashboard-guide-v2:${role}:${accountId}`;
  const [mode, setMode] = useState<'tour' | 'guide' | 'closed'>('closed');
  const automaticClaim = useRef<Promise<boolean> | null>(null);
  useEffect(() => {
    if (role === 'division' || !supabase) return;
    let active = true;
    // Reuse the request during React's effect replay. The database atomically
    // claims a new account's welcome once across browsers and devices.
    automaticClaim.current ??= (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user.id !== accountId) return false;
      const { data, error } = await supabase.rpc('claim_new_account_guide');
      return !error && data === true;
    })().catch(() => false);
    automaticClaim.current.then(show => {
      if (active && show) setMode(previous => previous === 'closed' ? 'tour' : previous);
    });
    return () => { active = false; };
  }, [accountId, role]);
  const [index, setIndex] = useState(0);
  const headingId = useId();
  const steps = dashboardTours[role];
  const tourLabel = role === 'student' ? 'Student tour' : role === 'teacher' ? 'Teacher tour'
    : role === 'principal' ? 'Principal tour' : 'Division admin tour';
  const step = steps[index];
  const visible = mode === 'tour' && (role === 'student' || currentView === dashboard || (step.target === 'class-map' && currentView === 'MAP'));

  useEffect(() => {
    if (visible && role !== 'division') {
      try { localStorage.setItem(key, 'seen'); } catch {}
    }
  }, [visible, key, role]);

  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem('lq-tour-narration-muted') === 'true'; }
    catch { return false; }
  });
  const [voiceError, setVoiceError] = useState(false);
  const { clip: recording, text: stepText } = getTourNarration(role, index, currentView);
  const audioClip = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try { localStorage.setItem('lq-tour-narration-muted', String(muted)); } catch {}
    setVoiceError(false);
    if (!visible || muted) return;
    const clip = new Audio(`${import.meta.env.BASE_URL}${gameVoiceDirectory}/tours/${recording}.mp3`);
    audioClip.current = clip;
    let active = true;
    let started = false;
    const start = () => {
      if (!active || started || document.hidden) return;
      started = true;
      void clip.play().catch(() => {
        if (!active) return;
        started = false;
        setVoiceError(true);
      });
    };
    const retry = () => {
      if (started) return;
      setVoiceError(false);
      start();
    };
    clip.onerror = () => { if (active) setVoiceError(true); };
    const visibility = () => {
      if (document.hidden) { clip.pause(); started = false; }
      else start();
    };
    start();
    document.addEventListener('pointerup', retry);
    document.addEventListener('keydown', retry);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      active = false;
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
      if (audioClip.current === clip) audioClip.current = null;
      document.removeEventListener('pointerup', retry);
      document.removeEventListener('keydown', retry);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [visible, muted, recording, role, accountId]);

  useEffect(() => {
    if (!visible) return;
    let highlighted: HTMLElement | undefined;
    const main = document.querySelector('main');
    if (!main) return;

    const highlight = () => {
      let target = step.target;
      if (target === 'quiz' && currentView === 'MAP') target = 'lesson';
      if (target === 'lesson' && currentView === 'LESSON_QUIZ') target = 'concepts';
      if (target === 'class-map' && currentView === 'MAP') target = 'islands';
      const match = Array.from(main.querySelectorAll<HTMLElement>(`[data-guide-target~="${target}"]`))
        .find(element => element.getClientRects().length > 0);
      if (match === highlighted) return;
      highlighted?.removeAttribute('data-guide-highlight');
      highlighted = match;
      if (!match) return;
      match.setAttribute('data-guide-highlight', '');
      if (match.getBoundingClientRect().top < 150 || match.getBoundingClientRect().top > window.innerHeight * 0.55) {
        match.scrollIntoView({ block: 'center' });
      }
    };

    highlight();
    const observer = new MutationObserver(highlight);
    observer.observe(main, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      highlighted?.removeAttribute('data-guide-highlight');
    };
  }, [visible, step.target, currentView]);

  function closeGuide() {
    try { localStorage.setItem(key, 'seen'); } catch {}
    setMode('closed');
  }

  function exitTour() {
    closeGuide();
    if (onReturnHome) onReturnHome();
    else if (dashboard !== 'ADMIN') onNavigate(dashboard);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }

  function showStep(nextIndex: number) {
    soundFX.playClick();
    const next = steps[nextIndex];
    setIndex(nextIndex);
    setMode('tour');
    if (role === 'teacher' && currentView !== dashboard) onNavigate('TEACHER');
    if (next.view && !(next.target === 'quiz' && currentView === 'LESSON_QUIZ')) {
      onNavigate(next.view);
    }
  }

  return (
    <>
      {currentView === dashboard && mode !== 'tour' && (
        <section aria-label="LingoQuest guide" className="lq-page lq-guide pb-2 pt-4">
          {mode === 'closed' ? (
            <button type="button" onClick={() => setMode('guide')} className={`${button} inline-flex w-full items-center gap-3 border border-teal-600 bg-gradient-to-r from-sky-950 to-teal-800 text-left text-white hover:to-teal-700 sm:w-auto`}>
              <BookOpen size={20} aria-hidden="true" />
              How LingoQuest works
              <ArrowRight size={17} aria-hidden="true" className="ml-auto shrink-0 text-emerald-200" />
            </button>
          ) : (
            <div className="space-y-3 rounded-2xl border border-sky-800 bg-[#071930] p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">How LingoQuest works</h2>
                <button type="button" onClick={closeGuide} className={button}>Close guide</button>
              </div>
              <p className="text-sm text-sky-100">Start from the beginning or choose a feature to explore on the dashboard.</p>
              <div className="flex flex-wrap gap-2">
                {steps.map(({ title }, i) => (
                  <button type="button" key={title} onClick={() => showStep(i)} className={`${button} border border-sky-700 hover:bg-sky-900`}>{title}</button>
                ))}
              </div>
              <button type="button" onClick={() => showStep(0)} className={`${button} bg-emerald-300 text-slate-950`}>Start interactive tour</button>
            </div>
          )}
        </section>
      )}
      {visible && createPortal(
        <aside aria-labelledby={headingId} className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-h-[42dvh] max-w-lg overflow-y-auto rounded-2xl border border-sky-700 bg-[#071930] text-white shadow-2xl">
          <InabelWovenStrip variant="azure" height={6} />
          <div className="space-y-2 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div aria-live="polite" aria-atomic="true">
                <p className="text-xs font-semibold text-emerald-300">{tourLabel} · {index + 1} of {steps.length}</p>
                <h2 id={headingId} className="mt-1 font-display text-lg font-bold">{step.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-sky-100">
                  {stepText}
                </p>
              </div>
              <button type="button" aria-label="Close tour" onClick={exitTour} className="grid size-11 shrink-0 place-items-center rounded-xl border border-sky-700 hover:bg-sky-900"><X size={18} aria-hidden="true" /></button>
            </div>
            <button type="button" onClick={() => setMuted(value => !value)} aria-pressed={muted} className={`${button} border border-sky-700 hover:bg-white/10`}>
              {muted ? 'Unmute narration' : 'Mute narration'}
            </button>
            {voiceError && <p role="status" className="text-sm text-amber-200">Tap anywhere to enable narration. If audio is unavailable, follow the written step.</p>}
            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" onClick={exitTour} className={`${button} text-sky-200`}>Skip tour</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => showStep(index - 1)} disabled={index === 0} className={`${button} border border-sky-700 disabled:opacity-40`}>Back</button>
                <button type="button" onClick={() => index === steps.length - 1 ? exitTour() : showStep(index + 1)} className={`${button} bg-emerald-300 text-slate-950 hover:bg-emerald-200`}>
                  {index === steps.length - 1 ? 'Finish tour' : 'Next'}
                </button>
              </div>
            </div>
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
