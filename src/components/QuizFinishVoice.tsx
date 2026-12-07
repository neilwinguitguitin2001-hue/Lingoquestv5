import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useAudioSettings } from '../context/AudioContext';
import { gameVoiceDirectory } from '../data/gameVoice';

type QuizFinishVoiceOutcome = 'perfect' | 'bridge' | 'passed' | 'practice';

// Let the existing result chime finish before the voice line.
const narrationDelayMs = 1000;

export function QuizFinishVoice({ outcome }: { outcome: QuizFinishVoiceOutcome }) {
  const { preferences } = useAudioSettings();
  const volume = preferences.effectsVolume / 100;
  const enabled = preferences.effectsEnabled && volume > 0;
  const audioRef = useRef<HTMLAudioElement>(null);
  const triedAutoplay = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [playbackFailed, setPlaybackFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled) return;

    const timer = window.setTimeout(() => {
      if (triedAutoplay.current) return;
      triedAutoplay.current = true;
      if (!document.hidden) void audio.play().catch(() => {});
    }, narrationDelayMs);

    function stopInBackground() {
      if (document.hidden) audio?.pause();
    }

    document.addEventListener('visibilitychange', stopInBackground);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', stopInBackground);
      audio.pause();
    };
  }, [enabled]);

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || !enabled) return;
    triedAutoplay.current = true;
    setPlaybackFailed(false);

    if (!audio.paused) {
      audio.pause();
      return;
    }

    audio.currentTime = 0;
    void audio.play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setPlaybackFailed(true);
    });
  }

  return (
    <div className="mt-3">
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}${gameVoiceDirectory}/quiz-results/${outcome}.mp3`}
        preload={enabled ? 'auto' : 'none'}
        muted={!enabled}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <button
        type="button"
        disabled={!enabled}
        onClick={togglePlayback}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 text-sm font-semibold text-sky-900 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-600"
      >
        {enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
        {!enabled ? 'Voice-over muted' : playing ? 'Stop voice-over' : 'Play voice-over'}
      </button>
      {enabled && playbackFailed && <p role="status" className="mt-2 text-sm text-slate-600">Voice-over couldn’t play. Try again.</p>}
    </div>
  );
}
