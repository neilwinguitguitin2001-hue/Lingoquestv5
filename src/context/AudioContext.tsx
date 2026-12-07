import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createIslandMusic, createQuestMusic, createSeaAmbience } from '../utils/islandMusic';
import { soundFX } from '../utils/soundEffects';

type AudioPreferences = {
  musicEnabled: boolean;
  effectsEnabled: boolean;
  musicVolume: number;
  quizMusicVolume: number;
  effectsVolume: number;
};
const storageKey = 'lingoquest_audio_settings_v1';

function loadPreferences(): AudioPreferences {
  const defaults: AudioPreferences = { musicEnabled: true, effectsEnabled: true, musicVolume: 45, quizMusicVolume: 60, effectsVolume: 65 };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const hasSavedMusicVolume = Number.isFinite(saved.musicVolume);
    const musicVolume = hasSavedMusicVolume ? Math.max(0, Math.min(100, saved.musicVolume)) : defaults.musicVolume;
    return {
      musicEnabled: typeof saved.musicEnabled === 'boolean' ? saved.musicEnabled : localStorage.getItem('lingoquest_background_music') !== 'false',
      effectsEnabled: typeof saved.effectsEnabled === 'boolean' ? saved.effectsEnabled : localStorage.getItem('lingoquest_sound_muted') !== 'true',
      musicVolume,
      quizMusicVolume: Number.isFinite(saved.quizMusicVolume) ? Math.max(0, Math.min(100, saved.quizMusicVolume))
        : hasSavedMusicVolume ? musicVolume : defaults.quizMusicVolume,
      effectsVolume: Number.isFinite(saved.effectsVolume) ? Math.max(0, Math.min(100, saved.effectsVolume)) : defaults.effectsVolume,
    };
  } catch { return defaults; }
}

type MapAudioMode = 'dashboard' | 'landingIdle' | 'landingFocused';
type BackgroundScene = 'dashboard' | 'study' | 'landing';

type AudioControls = {
  preferences: AudioPreferences;
  update: (changes: Partial<AudioPreferences>) => void;
  error: boolean;
  setBackgroundScene: (scene: BackgroundScene) => void;
  setQuiz: (quiz: boolean) => void;
  playQuizAnswer: (correct: boolean) => void;
  registerMap: (mode: MapAudioMode) => () => void;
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
  const [scene, setBackgroundScene] = useState<BackgroundScene>('landing');
  const [quiz, setQuiz] = useState(false);
  const [maps, setMaps] = useState<Record<MapAudioMode, number>>({
    dashboard: 0, landingIdle: 0, landingFocused: 0,
  });
  const engine = useRef<{ context: AudioContext; music: GainNode; quest: GainNode; feedbackMix: GainNode; sea: GainNode } | null>(null);
  const suspendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ preferences, scene, quiz, maps });
  latest.current = { preferences, scene, quiz, maps };

  function syncAudio() {
    const { preferences: value, scene: background, quiz: playing, maps: activeMaps } = latest.current;
    const output = engine.current;
    if (!output) return;
    const { context, music, quest, sea } = output;
    const musicOn = value.musicEnabled && !document.hidden;
    const volume = musicOn ? value.musicVolume / 100 : 0;
    const quizVolume = musicOn ? value.quizMusicVolume / 100 : 0;
    const audible = playing ? quizVolume > 0 : volume > 0;
    const hasMap = activeMaps.dashboard || activeMaps.landingIdle || activeMaps.landingFocused;
    const seaLevel = activeMaps.dashboard ? 0.8 : activeMaps.landingFocused ? 0.25 : activeMaps.landingIdle ? 0.06 : 0;
    const musicMix = (background === 'dashboard' ? 1.45 : 1) * (background === 'study' ? 0.25 : hasMap ? 0.55 : 1);
    music.gain.setTargetAtTime(playing ? 0 : volume * musicMix, context.currentTime, 0.25);
    quest.gain.setTargetAtTime(playing ? quizVolume * 1.1 : 0, context.currentTime, 0.25);
    sea.gain.setTargetAtTime(playing ? 0 : volume * seaLevel, context.currentTime, 0.25);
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
    if (!current.preferences.musicEnabled || document.hidden) return;
    if (!current.preferences.musicVolume && !current.preferences.quizMusicVolume) return;
    try {
      if (!engine.current) {
        const context = new AudioContext();
        const music = context.createGain();
        const sea = context.createGain();
        const quest = context.createGain();
        const feedbackMix = context.createGain();
        music.gain.value = 0;
        quest.gain.value = 0;
        sea.gain.value = 0;
        music.connect(context.destination);
        sea.connect(context.destination);
        quest.connect(feedbackMix).connect(context.destination);
        engine.current = { context, music, quest, feedbackMix, sea };
        createIslandMusic(context, music).start();
        createQuestMusic(context, quest).start();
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
  }, [preferences, scene, quiz, maps]);

  return (
    <AudioControlsContext.Provider value={{
      preferences, error, setBackgroundScene, setQuiz, playQuizAnswer,
      update: changes => setPreferences(previous => ({ ...previous, ...changes })),
      registerMap: mode => {
        setMaps(counts => ({ ...counts, [mode]: counts[mode] + 1 }));
        return () => setMaps(counts => ({ ...counts, [mode]: counts[mode] - 1 }));
      },
    }}>
      {children}
    </AudioControlsContext.Provider>
  );
}

// These hooks keep audio in sync with the actual rendered screen.
export function AudioScene({ scene }: { scene: BackgroundScene }) {
  const { setBackgroundScene } = useAudioSettings();
  useEffect(() => { setBackgroundScene(scene); return () => setBackgroundScene('landing'); }, [scene, setBackgroundScene]);
  return null;
}

export function useMapAudio(mode: MapAudioMode) {
  const { registerMap } = useAudioSettings();
  const register = useRef(registerMap);
  useEffect(() => register.current(mode), [mode]);
}
