import type { EveraVoiceLanguageCode } from "./voice-selection";
import { EVERA_RATE_PRESETS } from "./ratePresets";

export type EveraVoiceUiState =
  | "idle"
  | "preparing"
  | "speaking"
  | "paused"
  | "muted"
  | "error";

export type EveraAudioPreferences = {
  voiceEnabled: boolean;
  /** BCP-47 language for Evera TTS. Only it-IT is active in Phase 1B. */
  language: EveraVoiceLanguageCode;
  voiceURI: string | null;
  volume: number;
  /** Speech rate — use presets 0.75 / 0.85 / 1.0 */
  rate: number;
  /** Subtle pitch lift; keep near 1.0, do not exaggerate youth. */
  pitch: number;
  animationsEnabled: boolean;
  /** Soft second tick during hold/rest timers. */
  metronomeEnabled: boolean;
  /** 0–1 volume for metronome ticks. */
  metronomeVolume: number;
  /** Instrumental workout loop during active exercise timers. */
  musicEnabled: boolean;
  /** 0–1 volume for workout music (independent from Evera voice). */
  musicVolume: number;
};

export const DEFAULT_AUDIO_PREFERENCES: EveraAudioPreferences = {
  voiceEnabled: true,
  language: "it-IT",
  voiceURI: null,
  volume: 1,
  rate: EVERA_RATE_PRESETS.normal,
  pitch: 1.05,
  animationsEnabled: true,
  metronomeEnabled: true,
  metronomeVolume: 0.35,
  musicEnabled: true,
  musicVolume: 0.45,
};

export type EveraVoiceSnapshot = {
  state: EveraVoiceUiState;
  text: string | null;
  errorMessage: string | null;
  supported: boolean;
  voices: SpeechSynthesisVoice[];
  prefs: EveraAudioPreferences;
  /** Italian voices filtered for the current language preference. */
  italianVoices: SpeechSynthesisVoice[];
  hasItalianVoice: boolean;
  /** Resolved Italian voice currently used for playback (null if none). */
  activeVoiceName: string | null;
  activeVoiceLang: string | null;
};

export type SpeakOptions = {
  rate?: number;
  /** Called synchronously before each sequence part starts speaking. */
  onPart?: (part: SpeakSequencePart, index: number) => void;
};

export type SpeakSequencePart = {
  text: string;
  /** Silence after this part finishes (ms). */
  pauseMs?: number;
};
