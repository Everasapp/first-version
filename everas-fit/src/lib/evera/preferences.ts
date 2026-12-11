import {
  DEFAULT_AUDIO_PREFERENCES,
  type EveraAudioPreferences,
} from "./types";
import { nearestRatePreset } from "./ratePresets";
import type { EveraVoiceLanguageCode } from "./voice-selection";

const STORAGE_KEY = "everasfit-evera-audio-prefs";

const SUPPORTED_LANGUAGES: EveraVoiceLanguageCode[] = ["it-IT", "en-US", "fr-FR"];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function readAudioPreferences(): EveraAudioPreferences {
  if (typeof window === "undefined") return DEFAULT_AUDIO_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<EveraAudioPreferences>;
    const language =
      typeof parsed.language === "string" &&
      SUPPORTED_LANGUAGES.includes(parsed.language as EveraVoiceLanguageCode)
        ? (parsed.language as EveraVoiceLanguageCode)
        : DEFAULT_AUDIO_PREFERENCES.language;

    const rawRate =
      typeof parsed.rate === "number" ? parsed.rate : DEFAULT_AUDIO_PREFERENCES.rate;
    // Snap legacy fast rates (e.g. 1.15 / 1.25) to the calm preset set.
    const rate = nearestRatePreset(clamp(rawRate, 0.7, 1.4));

    return {
      voiceEnabled:
        typeof parsed.voiceEnabled === "boolean"
          ? parsed.voiceEnabled
          : DEFAULT_AUDIO_PREFERENCES.voiceEnabled,
      language: language === "it-IT" ? "it-IT" : "it-IT",
      voiceURI:
        typeof parsed.voiceURI === "string" || parsed.voiceURI === null
          ? parsed.voiceURI
          : DEFAULT_AUDIO_PREFERENCES.voiceURI,
      volume:
        typeof parsed.volume === "number"
          ? clamp(parsed.volume, 0, 1)
          : DEFAULT_AUDIO_PREFERENCES.volume,
      rate,
      pitch:
        typeof parsed.pitch === "number"
          ? clamp(parsed.pitch, 0.8, 1.3)
          : DEFAULT_AUDIO_PREFERENCES.pitch,
      animationsEnabled:
        typeof parsed.animationsEnabled === "boolean"
          ? parsed.animationsEnabled
          : DEFAULT_AUDIO_PREFERENCES.animationsEnabled,
      metronomeEnabled:
        typeof parsed.metronomeEnabled === "boolean"
          ? parsed.metronomeEnabled
          : DEFAULT_AUDIO_PREFERENCES.metronomeEnabled,
      metronomeVolume:
        typeof parsed.metronomeVolume === "number"
          ? clamp(parsed.metronomeVolume, 0, 1)
          : DEFAULT_AUDIO_PREFERENCES.metronomeVolume,
      musicEnabled:
        typeof parsed.musicEnabled === "boolean"
          ? parsed.musicEnabled
          : DEFAULT_AUDIO_PREFERENCES.musicEnabled,
      musicVolume:
        typeof parsed.musicVolume === "number"
          ? clamp(parsed.musicVolume, 0, 1)
          : DEFAULT_AUDIO_PREFERENCES.musicVolume,
    };
  } catch {
    return DEFAULT_AUDIO_PREFERENCES;
  }
}

export function writeAudioPreferences(prefs: EveraAudioPreferences) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private mode / quota failures.
  }
}
