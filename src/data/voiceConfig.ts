// ============================================================================
// Central Voice Persona & Neural TTS Engine Configuration for LingoQuest
// ============================================================================

export type VoicePersonaId = 'ate_rosa_ph' | 'ate_lingo_expressive' | 'kuya_james_ph';
export type PlaybackSpeed = 0.75 | 1 | 1.25;

export interface VoicePersonaProfile {
  id: VoicePersonaId;
  candidateLabel: 'Candidate A (Recommended)' | 'Candidate B' | 'Candidate C';
  displayName: string;
  roleTitle: string;
  gender: 'female' | 'male';
  accentDescription: string;
  personalitySummary: string;
  /** Azure Neural TTS voice name (Philippine English locale) */
  azureVoiceName: string;
  azureStyle: string;
  /** Gemini 3.8 Neural TTS prebuilt voice name ('Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir') */
  geminiVoiceName: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
  geminiStylePrompt: string;
  /** ElevenLabs voice ID fallback */
  elevenLabsVoiceId: string;
  /** Web Speech API fallback tuning */
  fallbackSpeechConfig: {
    preferredLangs: string[];
    preferredNameKeywords: string[];
    rate: number;
    pitch: number;
  };
}

export const VOICE_PERSONAS: Record<VoicePersonaId, VoicePersonaProfile> = {
  ate_rosa_ph: {
    id: 'ate_rosa_ph',
    candidateLabel: 'Candidate A (Recommended)',
    displayName: 'Ate Rosa (Ate Lingo)',
    roleTitle: 'Warm Filipina English Tutor · en-PH Neural',
    gender: 'female',
    accentDescription: 'Natural Philippine English (en-PH) with clear vowel articulation and warm coastal Mindanao friendliness',
    personalitySummary:
      'Patient, encouraging older sister ("Ate") who pauses before key reveals, stresses relationship words clearly, and celebrates student progress without sounding robotic.',
    azureVoiceName: 'en-PH-RosaNeural',
    azureStyle: 'friendly',
    geminiVoiceName: 'Kore',
    geminiStylePrompt:
      'Warm, friendly, patient Filipina English teacher ("Ate" tutor) speaking clearly to a Grade 7 student in Davao Oriental. Use a natural conversational rhythm, gentle pauses after commas, warm encouragement, and clear emphasis on key vocabulary.',
    elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    fallbackSpeechConfig: {
      preferredLangs: ['en-PH', 'fil-PH', 'en-SG', 'en-IN', 'en-US', 'en-GB'],
      preferredNameKeywords: ['Rosa', 'Filipino', 'Philippines', 'Natural', 'Aria', 'Samantha', 'Victoria', 'Google'],
      rate: 0.92,
      pitch: 1.04,
    },
  },
  ate_lingo_expressive: {
    id: 'ate_lingo_expressive',
    candidateLabel: 'Candidate B',
    displayName: 'Ate Lingo (Storyteller)',
    roleTitle: 'Upbeat Interactive Quest Guide · Expressive Neural',
    gender: 'female',
    accentDescription: 'Bright, expressive instructional narrator with lively pacing and storytelling warmth',
    personalitySummary:
      'Energetic island guide who brings Davao Oriental scenes (Mount Hamiguitan, Dahican surf, Pujada Bay) to life with vivid inflection and upbeat quiz coaching.',
    azureVoiceName: 'en-PH-RosaNeural',
    azureStyle: 'cheerful',
    geminiVoiceName: 'Zephyr',
    geminiStylePrompt:
      'Cheerful, upbeat, expressive young Filipina story-guide coaching a junior high student on an island quest. Lively intonation on questions, warm smile in the voice, and crisp pauses before answers.',
    elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
    fallbackSpeechConfig: {
      preferredLangs: ['en-PH', 'en-US', 'en-AU'],
      preferredNameKeywords: ['Zephyr', 'Jenny', 'Natural', 'Google', 'Samantha'],
      rate: 0.95,
      pitch: 1.08,
    },
  },
  kuya_james_ph: {
    id: 'kuya_james_ph',
    candidateLabel: 'Candidate C',
    displayName: 'Kuya James (Kuya Lingo)',
    roleTitle: 'Calm, Encouraging Kuya Coach · en-PH Neural',
    gender: 'male',
    accentDescription: 'Clear, grounded Philippine English (en-PH) male tutor voice; also used as the second voice in Pitfall vs. Correction dialogues',
    personalitySummary:
      'Calm, steady older brother ("Kuya") who breaks down tricky grammar formulas step by step and reads contrasting examples in two-speaker walkthroughs.',
    azureVoiceName: 'en-PH-JamesNeural',
    azureStyle: 'calm',
    geminiVoiceName: 'Puck',
    geminiStylePrompt:
      'Warm, calm, encouraging Filipino older brother ("Kuya" tutor) explaining English concepts step by step to a Grade 7 student. Steady, reassuring pace with clear pauses between steps.',
    elevenLabsVoiceId: 'TxGEqnHWrfWFTfGW9XjX',
    fallbackSpeechConfig: {
      preferredLangs: ['en-PH', 'en-SG', 'en-US', 'en-GB'],
      preferredNameKeywords: ['James', 'Guy', 'Natural', 'Daniel', 'Alex', 'Google'],
      rate: 0.91,
      pitch: 0.97,
    },
  },
};

export const DEFAULT_VOICE_PERSONA_ID: VoicePersonaId = 'ate_rosa_ph';

// ============================================================================
// Persistent User Voice Settings Helper
// ============================================================================
export interface UserVoicePreferences {
  personaId: VoicePersonaId;
  speed: PlaybackSpeed;
  muted: boolean;
  showCaptions: boolean;
  enableTaglishTouches: boolean;
}

const VOICE_PREFS_STORAGE_KEY = 'lingoquest_voice_prefs_v1';

export function loadUserVoicePreferences(): UserVoicePreferences {
  const defaults: UserVoicePreferences = {
    personaId: DEFAULT_VOICE_PERSONA_ID,
    speed: 1,
    muted: false,
    showCaptions: true,
    enableTaglishTouches: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      personaId:
        parsed.personaId && VOICE_PERSONAS[parsed.personaId as VoicePersonaId]
          ? (parsed.personaId as VoicePersonaId)
          : defaults.personaId,
      speed: parsed.speed === 0.75 || parsed.speed === 1 || parsed.speed === 1.25 ? parsed.speed : 1,
      muted: Boolean(parsed.muted),
      showCaptions: parsed.showCaptions !== undefined ? Boolean(parsed.showCaptions) : true,
      enableTaglishTouches:
        parsed.enableTaglishTouches !== undefined ? Boolean(parsed.enableTaglishTouches) : true,
    };
  } catch {
    return defaults;
  }
}

export function saveUserVoicePreferences(prefs: UserVoicePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}
