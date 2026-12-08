import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createIslandMusic, createQuestMusic, createSeaAmbience } from '../utils/islandMusic';
import { soundFX } from '../utils/soundEffects';

type AudioPreferences = {
  musicEnabled: boolean;
  effectsEnabled: boolean;
  musicVolume: number;
  quizVolume: number;
  effectsVolume: number;
};
const storageKey = 'lingoquest_audio_settings_v1';

function safeVolume(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback;
}

function loadPreferences(): AudioPreferences {
  const defaults: AudioPreferences = { musicEnabled: true, effectsEnabled: true, musicVolume: 50, quizVolume: 50, effectsVolume: 65 };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return {
      musicEnabled: typeof saved.musicEnabled === 'boolean' ? saved.musicEnabled : localStorage.getItem('lingoquest_background_music') !== 'false',
      effectsEnabled: typeof saved.effectsEnabled === 'boolean' ? saved.effectsEnabled : localStorage.getItem('lingoquest_sound_muted') !== 'true',
      musicVolume: safeVolume(saved.musicVolume, defaults.musicVolume),
      quizVolume: safeVolume(saved.quizVolume, safeVolume(saved.musicVolume, defaults.quizVolume)),
      effectsVolume: safeVolume(saved.effectsVolume, defaults.effectsVolume),
    };
  } catch { return defaults; }
}

type AudioControls = {
  preferences: AudioPreferences;
  update: (changes: Partial<AudioPreferences>) => void;
  error: boolean;
  setStudy: (study: boolean) => void;
  setQuiz: (quiz: boolean) => void;
  playQuizAnswer: (correct: boolean) => void;
  registerMap: () => () => void;
};
const AudioControlsContext = createContext<AudioControls | null>(null);
export function useAudioSettings() {
  const controls = useContext(AudioControlsContext);
  if (!controls) throw new Error('Audio settings require AudioProvider.');
  return controls;
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [error, setError] = useState(false);
  const [study, setStudy] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const [focusedMaps, setFocusedMaps] = useState(0);
  const engine = useRef<{
    context: AudioContext;
    music: GainNode;
    feedbackMix: GainNode;
    sea: GainNode;
    quest: { source: AudioBufferSourceNode; gain: GainNode } | null;
    previousQuest: AudioBufferSourceNode | null;
    questBuffer: AudioBuffer | null;
  } | null>(null);
  const suspendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ preferences, study, quiz, focusedMaps });
  latest.current = { preferences, study, quiz, focusedMaps };

  function syncAudio() {
    const { preferences: value, study: reading, quiz: playing, focusedMaps: activeMaps } = latest.current;
    const output = engine.current;
    if (!output) return;
    const { context, music, sea } = output;
    const now = context.currentTime;
    const enabled = value.musicEnabled && !document.hidden;
    const volume = enabled ? value.musicVolume / 100 : 0;
    const quizVolume = enabled ? value.quizVolume / 100 : 0;
    const audible = playing ? quizVolume > 0 : volume > 0;

    if (playing && audible && !output.quest) {
      output.previousQuest?.stop(now);
      output.previousQuest = null;
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(output.feedbackMix);
      const source = createQuestMusic(context, gain, output.questBuffer);
      output.questBuffer = source.buffer;
      source.onended = () => {
        if (output.previousQuest === source) output.previousQuest = null;
        gain.disconnect();
      };
      source.start();
      output.quest = { source, gain };
    } else if (!playing && output.quest) {
      const { source, gain } = output.quest;
      gain.gain.setTargetAtTime(0, now, 0.12);
      source.stop(now + 0.65);
      output.previousQuest = source;
      output.quest = null;
    }

    music.gain.setTargetAtTime(playing ? 0 : volume * (reading ? 0.3 : 1), now, 0.2);
    output.quest?.gain.gain.setTargetAtTime(quizVolume, now, 0.22);
    sea.gain.setTargetAtTime(!playing && activeMaps > 0 ? volume * 0.065 : 0, now, 0.28);
    // Keep the same looping sources through navigation and mute changes. Fade
    // before suspending a hidden tab, and cancel stale suspension on return.
    if (suspendTimer.current !== null) clearTimeout(suspendTimer.current);
    suspendTimer.current = null;
    if (document.hidden) {
      suspendTimer.current = setTimeout(() => {
        if (document.hidden && engine.current === output) void context.suspend().catch(() => {});
        suspendTimer.current = null;
      }, 1500);
    } else if (audible) {
      void context.resume().catch(() => {});
    }
  }

  function playQuizAnswer(correct: boolean) {
    if (!soundFX.playQuizAnswer(correct) || !engine.current || !latest.current.quiz) return;
    const { context, feedbackMix } = engine.current;
    const now = context.currentTime;
    feedbackMix.gain.cancelScheduledValues(now);
    feedbackMix.gain.setTargetAtTime(0.35, now, 0.02);
    feedbackMix.gain.setTargetAtTime(1, now + 0.36, 0.15);
  }

  function unlockAudio() {
    const current = latest.current;
    soundFX.setMuted(!current.preferences.effectsEnabled);
    soundFX.setVolume(current.preferences.effectsVolume / 100);
    const volume = current.quiz ? current.preferences.quizVolume : current.preferences.musicVolume;
    if (!current.preferences.musicEnabled || !volume || document.hidden) return;
    try {
      if (!engine.current) {
        const context = new AudioContext();
        const music = context.createGain();
        const sea = context.createGain();
        const feedbackMix = context.createGain();
        music.gain.value = 0;
        sea.gain.value = 0;
        music.connect(context.destination);
        sea.connect(context.destination);
        feedbackMix.connect(context.destination);
        engine.current = { context, music, feedbackMix, sea, quest: null, previousQuest: null, questBuffer: null };
        createIslandMusic(context, music).start();
        createSeaAmbience(context, sea).start();
      }
      syncAudio();
      setError(false);
    } catch { setError(true); }
  }

  useEffect(() => {
    document.addEventListener('pointerup', unlockAudio);
    document.addEventListener('keydown', unlockAudio);
    document.addEventListener('visibilitychange', syncAudio);
    return () => {
      document.removeEventListener('pointerup', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('visibilitychange', syncAudio);
      if (suspendTimer.current !== null) clearTimeout(suspendTimer.current);
      const context = engine.current?.context;
      engine.current = null;
      if (context) void context.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    soundFX.setMuted(!preferences.effectsEnabled);
    soundFX.setVolume(preferences.effectsVolume / 100);
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
    syncAudio();
  }, [preferences, study, quiz, focusedMaps]);

  return (
    <AudioControlsContext.Provider value={{
      preferences, error, setStudy, setQuiz, playQuizAnswer,
      update: changes => setPreferences(previous => ({ ...previous, ...changes })),
      registerMap: () => {
        setFocusedMaps(count => count + 1);
        return () => setFocusedMaps(count => count - 1);
      },
    }}>
      {children}
    </AudioControlsContext.Provider>
  );
}

// These hooks keep audio in sync with the actual rendered screen.
export function AudioScene({ study }: { study: boolean }) {
  const { setStudy } = useAudioSettings();
  useEffect(() => { setStudy(study); return () => setStudy(false); }, [study, setStudy]);
  return null;
}

export function useMapAudio(focused: boolean) {
  const { registerMap } = useAudioSettings();
  const register = useRef(registerMap);
  useEffect(() => {
    if (focused) return register.current();
  }, [focused]);
}
