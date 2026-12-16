import { setMetronomeSpeakingDuck } from "@/src/lib/audio/metronomeTick";
import { isSpeechGestureUnlockFresh } from "@/src/lib/audio/unlockSessionAudio";
import {
  setMusicSpeakingDuck,
  syncWorkoutMusicFromPrefs,
} from "@/src/lib/audio/workoutMusic";
import { readAudioPreferences, writeAudioPreferences } from "./preferences";
import {
  DEFAULT_AUDIO_PREFERENCES,
  type EveraAudioPreferences,
  type EveraVoiceSnapshot,
  type EveraVoiceUiState,
  type SpeakOptions,
  type SpeakSequencePart,
} from "./types";
import {
  EVERA_DEFAULT_LANG,
  ITALIAN_VOICE_MISSING_MESSAGE,
  filterVoicesByLanguage,
  isItalianLang,
  pickEveraItalianVoice,
  prepareEveraSpeechText,
  rebindVoice,
} from "./voice-selection";

type StoreListener = () => void;

function setSpeakingDuck(active: boolean) {
  setMetronomeSpeakingDuck(active);
  setMusicSpeakingDuck(active);
}

function isSpeechSupported() {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

function voicesSignature(voices: SpeechSynthesisVoice[]) {
  return voices.map((voice) => `${voice.voiceURI}|${voice.lang}|${voice.name}`).join(";");
}

function snapshotsEqual(a: EveraVoiceSnapshot, b: EveraVoiceSnapshot) {
  return (
    a.state === b.state &&
    a.text === b.text &&
    a.errorMessage === b.errorMessage &&
    a.supported === b.supported &&
    a.hasItalianVoice === b.hasItalianVoice &&
    a.activeVoiceName === b.activeVoiceName &&
    a.activeVoiceLang === b.activeVoiceLang &&
    a.prefs === b.prefs &&
    // Compare voice *content*, not array identity (getVoices() may return a new array).
    voicesSignature(a.voices) === voicesSignature(b.voices) &&
    voicesSignature(a.italianVoices) === voicesSignature(b.italianVoices)
  );
}

/**
 * Centralized Web Speech playback for Evera.
 * Snapshot identity is stable until an actual state change (useSyncExternalStore).
 */
class EveraVoiceService {
  private listeners = new Set<StoreListener>();
  private state: EveraVoiceUiState = "idle";
  private text: string | null = null;
  private lastText: string | null = null;
  private errorMessage: string | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private italianVoices: SpeechSynthesisVoice[] = [];
  private activeVoiceName: string | null = null;
  private activeVoiceLang: string | null = null;
  private prefs: EveraAudioPreferences = DEFAULT_AUDIO_PREFERENCES;
  private utterance: SpeechSynthesisUtterance | null = null;
  private pausedByUser = false;
  private voicesTimer: ReturnType<typeof setTimeout> | null = null;
  private initialized = false;
  private voicesListenerAttached = false;
  /** Bumped on stop / new speak to cancel in-flight sequences. */
  private speakGeneration = 0;
  private cachedSnapshot: EveraVoiceSnapshot = {
    state: "idle",
    text: null,
    errorMessage: null,
    supported: false,
    voices: [],
    italianVoices: [],
    hasItalianVoice: false,
    activeVoiceName: null,
    activeVoiceLang: null,
    prefs: DEFAULT_AUDIO_PREFERENCES,
  };

  /** Safe during render: no side effects. */
  getSnapshot = (): EveraVoiceSnapshot => this.cachedSnapshot;

  /**
   * useSyncExternalStore subscribe. Must NOT push a snapshot synchronously.
   */
  subscribe = (onStoreChange: StoreListener): (() => void) => {
    this.listeners.add(onStoreChange);
    return () => {
      this.listeners.delete(onStoreChange);
    };
  };

  init() {
    if (typeof window === "undefined" || this.initialized) return;
    this.initialized = true;

    this.prefs = readAudioPreferences();
    syncWorkoutMusicFromPrefs(this.prefs);
    this.commit();

    if (!isSpeechSupported()) {
      this.state = "error";
      this.errorMessage = "La sintesi vocale non è disponibile su questo browser.";
      this.commit();
      return;
    }

    this.refreshVoices();
    this.ensureDefaultItalianVoicePreference();

    if (!this.voicesListenerAttached) {
      window.speechSynthesis.addEventListener("voiceschanged", this.onVoicesChanged);
      this.voicesListenerAttached = true;
    }
  }

  destroy() {
    if (typeof window === "undefined") return;
    this.stop();
    if (this.voicesListenerAttached) {
      window.speechSynthesis.removeEventListener("voiceschanged", this.onVoicesChanged);
      this.voicesListenerAttached = false;
    }
    if (this.voicesTimer) {
      clearTimeout(this.voicesTimer);
      this.voicesTimer = null;
    }
    this.initialized = false;
  }

  getPreferences() {
    return this.prefs;
  }

  setPreferences(partial: Partial<EveraAudioPreferences>) {
    const language =
      partial.language && partial.language !== "it-IT"
        ? EVERA_DEFAULT_LANG
        : (partial.language ?? this.prefs.language);

    const next: EveraAudioPreferences = {
      ...this.prefs,
      ...partial,
      language,
    };

    // Reject non-Italian voiceURI selections.
    if (next.voiceURI) {
      const match = this.italianVoices.find(
        (voice) => voice.voiceURI === next.voiceURI || voice.name === next.voiceURI,
      );
      if (!match) {
        next.voiceURI = this.prefs.voiceURI;
      }
    }

    this.prefs = next;
    writeAudioPreferences(this.prefs);
    syncWorkoutMusicFromPrefs(this.prefs);

    if (!this.prefs.voiceEnabled) {
      if (
        this.state === "speaking" ||
        this.state === "paused" ||
        this.state === "preparing"
      ) {
        this.pausedByUser = false;
        if (isSpeechSupported()) window.speechSynthesis.cancel();
        this.utterance = null;
      }
      this.state = "muted";
    } else if (this.state === "muted") {
      this.state = "idle";
    }

    this.syncActiveVoiceLabel();
    this.commit();
  }

  resetPreferences() {
    this.prefs = { ...DEFAULT_AUDIO_PREFERENCES };
    this.ensureDefaultItalianVoicePreference();
    writeAudioPreferences(this.prefs);
    syncWorkoutMusicFromPrefs(this.prefs);
    if (this.state === "muted") this.state = "idle";
    this.errorMessage = null;
    this.syncActiveVoiceLabel();
    this.commit();
  }

  isSpeaking(): boolean {
    return this.state === "speaking" || this.state === "preparing" || this.state === "paused";
  }

  /** Speak one utterance. Resolves when finished, interrupted, or muted. */
  async speak(text: string, options?: SpeakOptions): Promise<void> {
    await this.speakAtGeneration(++this.speakGeneration, text, options);
  }

  /**
   * Speak multiple phrases with optional pauses. Returns false if cancelled
   * by stop() or a newer speak/speakSequence call.
   */
  async speakSequence(
    parts: SpeakSequencePart[],
    options?: SpeakOptions,
  ): Promise<boolean> {
    const generation = ++this.speakGeneration;
    for (const part of parts) {
      if (generation !== this.speakGeneration) return false;
      if (!part.text.trim()) continue;
      await this.speakAtGeneration(generation, part.text, options);
      if (generation !== this.speakGeneration) return false;
      if (part.pauseMs && part.pauseMs > 0) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, part.pauseMs);
        });
        if (generation !== this.speakGeneration) return false;
      }
    }
    return true;
  }

  private async speakAtGeneration(
    generation: number,
    text: string,
    options?: SpeakOptions,
  ): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (generation !== this.speakGeneration) return;

    const spoken = prepareEveraSpeechText(trimmed);
    this.lastText = spoken;
    this.text = spoken;
    this.errorMessage = null;
    this.pausedByUser = false;
    const rateOverride =
      typeof options?.rate === "number"
        ? Math.min(1.4, Math.max(0.7, options.rate))
        : null;

    if (!this.prefs.voiceEnabled) {
      this.state = "muted";
      setSpeakingDuck(false);
      this.commit();
      return;
    }

    if (!isSpeechSupported()) {
      this.state = "error";
      this.errorMessage = "La sintesi vocale non è disponibile su questo browser.";
      this.commit();
      return;
    }

    this.state = "preparing";
    setSpeakingDuck(true);
    this.commit();

    // Safari: cancel() after a gesture unlock silently kills later speak().
    // Only cancel when something is actually queued/playing; skip the settle
    // delay when we are idle inside a fresh gesture-unlock window.
    const synthBusy =
      window.speechSynthesis.speaking || window.speechSynthesis.pending;
    const preserveGestureUnlock =
      isSpeechGestureUnlockFresh() && !synthBusy;
    this.utterance = null;
    if (synthBusy) {
      window.speechSynthesis.cancel();
      await new Promise((resolve) => setTimeout(resolve, 160));
      if (generation !== this.speakGeneration) return;
    } else if (!preserveGestureUnlock) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }

    const italianVoice = this.resolveFreshItalianVoice();
    if (!italianVoice || !isItalianLang(italianVoice.lang)) {
      this.state = "error";
      this.errorMessage = ITALIAN_VOICE_MISSING_MESSAGE;
      this.activeVoiceName = null;
      this.activeVoiceLang = null;
      setSpeakingDuck(false);
      this.commit();
      return;
    }

    this.activeVoiceName = italianVoice.name;
    this.activeVoiceLang = italianVoice.lang;
    this.commit();

    try {
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }

      const utterance = new SpeechSynthesisUtterance(spoken);
      utterance.volume = this.prefs.volume;
      utterance.rate = rateOverride ?? this.prefs.rate;
      utterance.pitch = this.prefs.pitch;
      utterance.voice = italianVoice;
      utterance.lang = EVERA_DEFAULT_LANG;

      if (!utterance.voice || !isItalianLang(utterance.voice.lang)) {
        this.state = "error";
        this.errorMessage = ITALIAN_VOICE_MISSING_MESSAGE;
        setSpeakingDuck(false);
        this.commit();
        return;
      }

      await new Promise<void>((resolve) => {
        let settled = false;
        let keepAliveId: number | null = null;
        let watchdogId: number | null = null;

        const finish = () => {
          if (settled) return;
          settled = true;
          if (keepAliveId != null) window.clearInterval(keepAliveId);
          if (watchdogId != null) window.clearTimeout(watchdogId);
          if (generation === this.speakGeneration) {
            setSpeakingDuck(false);
          }
          resolve();
        };

        utterance.onstart = () => {
          if (generation !== this.speakGeneration) return;
          this.state = "speaking";
          setSpeakingDuck(true);
          this.activeVoiceName = utterance.voice?.name ?? this.activeVoiceName;
          this.activeVoiceLang = utterance.voice?.lang ?? this.activeVoiceLang;
          this.commit();
          // Chrome/Safari can stall speechSynthesis after long sessions;
          // periodic pause/resume keeps the queue alive.
          keepAliveId = window.setInterval(() => {
            if (generation !== this.speakGeneration || this.pausedByUser) return;
            try {
              if (window.speechSynthesis.speaking) {
                window.speechSynthesis.pause();
                window.speechSynthesis.resume();
              }
            } catch {
              // ignore
            }
          }, 9000);
        };
        utterance.onend = () => {
          if (generation === this.speakGeneration && !this.pausedByUser) {
            this.state = this.prefs.voiceEnabled ? "idle" : "muted";
            this.utterance = null;
            this.commit();
          }
          finish();
        };
        utterance.onerror = (event) => {
          if (event.error !== "interrupted" && event.error !== "canceled") {
            this.state = "error";
            this.errorMessage = "Non sono riuscita a riprodurre la voce. Puoi riprovare.";
            this.utterance = null;
            this.commit();
          }
          finish();
        };
        utterance.onpause = () => {
          this.state = "paused";
          this.commit();
        };
        utterance.onresume = () => {
          this.state = "speaking";
          setSpeakingDuck(true);
          this.commit();
        };

        this.utterance = utterance;
        window.speechSynthesis.speak(utterance);

        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }

        // If the engine drops the utterance without events, unblock callers
        // (prepareNextSet / countdown) so later sets keep speaking.
        const rate = Math.max(0.7, rateOverride ?? this.prefs.rate);
        const estimatedMs = Math.min(
          20000,
          Math.max(2500, Math.round((spoken.length / 12) * 1000) / rate + 1500),
        );
        watchdogId = window.setTimeout(() => {
          if (settled) return;
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
          if (generation === this.speakGeneration) {
            this.state = this.prefs.voiceEnabled ? "idle" : "muted";
            this.utterance = null;
            this.commit();
          }
          finish();
        }, estimatedMs);
      });
    } catch {
      this.state = "error";
      this.errorMessage = "Si è verificato un errore durante la sintesi vocale.";
      setSpeakingDuck(false);
      this.commit();
    }
  }

  /**
   * Hard-reset the speech engine between sets/exercises so a stuck
   * utterance cannot silence the rest of the workout.
   * Avoid cancel() while idle inside a fresh gesture unlock (Safari).
   */
  resetEngine() {
    this.speakGeneration += 1;
    this.pausedByUser = false;
    this.utterance = null;
    setSpeakingDuck(false);
    if (isSpeechSupported()) {
      try {
        const busy =
          window.speechSynthesis.speaking || window.speechSynthesis.pending;
        const preserve = isSpeechGestureUnlockFresh();
        if (busy && !preserve) {
          window.speechSynthesis.cancel();
        }
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }
    this.state = this.prefs.voiceEnabled ? "idle" : "muted";
    this.commit();
  }

  pause() {
    if (!isSpeechSupported() || this.state !== "speaking") return;
    this.pausedByUser = true;
    window.speechSynthesis.pause();
    this.state = "paused";
    this.commit();
  }

  resume() {
    if (!isSpeechSupported() || this.state !== "paused") return;
    this.pausedByUser = false;
    window.speechSynthesis.resume();
    this.state = "speaking";
    setSpeakingDuck(true);
    this.commit();
  }

  stop() {
    this.speakGeneration += 1;
    this.pausedByUser = false;
    this.utterance = null;
    setSpeakingDuck(false);
    if (isSpeechSupported()) {
      // Do not cancel during a fresh Home-tap unlock — Safari would go silent
      // for the whole name → countdown chain after navigation.
      if (!isSpeechGestureUnlockFresh()) {
        window.speechSynthesis.cancel();
      }
    }
    this.state = this.prefs.voiceEnabled ? "idle" : "muted";
    this.commit();
  }

  async repeat() {
    if (!this.lastText) return;
    await this.speak(this.lastText);
  }

  /** Exposed for regression tests. */
  __getCachedSnapshotForTests() {
    return this.cachedSnapshot;
  }

  /** Exposed for regression tests. */
  __forceCommitForTests() {
    this.commit();
  }

  private onVoicesChanged = () => {
    this.refreshVoices();
    this.ensureDefaultItalianVoicePreference();
  };

  private loadVoicesNow() {
    if (!isSpeechSupported()) return this.voices;
    const next = window.speechSynthesis.getVoices();
    if (voicesSignature(next) !== voicesSignature(this.voices)) {
      this.voices = next;
      this.italianVoices = filterVoicesByLanguage(next, EVERA_DEFAULT_LANG);
    }
    return this.voices;
  }

  private resolveFreshItalianVoice(): SpeechSynthesisVoice | null {
    const fresh = this.loadVoicesNow();
    const picked = pickEveraItalianVoice(fresh, this.prefs.voiceURI);
    if (!picked) return null;
    const rebound = rebindVoice(fresh, picked);
    if (!rebound || !isItalianLang(rebound.lang)) return null;
    return rebound;
  }

  private ensureDefaultItalianVoicePreference() {
    const fresh = this.loadVoicesNow();
    if (fresh.length === 0) return;

    const picked = pickEveraItalianVoice(fresh, this.prefs.voiceURI);
    if (!picked) {
      this.syncActiveVoiceLabel();
      this.commit();
      return;
    }

    // Persist Alice (or best Italian) so the profile select shows the real voice.
    if (this.prefs.voiceURI !== picked.voiceURI) {
      const preferredStillValid =
        this.prefs.voiceURI &&
        fresh.some(
          (voice) =>
            (voice.voiceURI === this.prefs.voiceURI || voice.name === this.prefs.voiceURI) &&
            isItalianLang(voice.lang),
        );
      if (!preferredStillValid) {
        this.prefs = { ...this.prefs, voiceURI: picked.voiceURI, language: EVERA_DEFAULT_LANG };
        writeAudioPreferences(this.prefs);
      }
    }

    this.syncActiveVoiceLabel();
    this.commit();
  }

  private syncActiveVoiceLabel() {
    const voice = pickEveraItalianVoice(this.voices, this.prefs.voiceURI);
    this.activeVoiceName = voice?.name ?? null;
    this.activeVoiceLang = voice?.lang ?? null;
  }

  private refreshVoices = () => {
    if (!isSpeechSupported()) return;
    const next = window.speechSynthesis.getVoices();
    if (voicesSignature(next) !== voicesSignature(this.voices)) {
      this.voices = next;
      this.italianVoices = filterVoicesByLanguage(next, EVERA_DEFAULT_LANG);
      this.syncActiveVoiceLabel();
      this.commit();
    }
    if (next.length === 0 && !this.voicesTimer) {
      this.voicesTimer = setTimeout(() => {
        this.voicesTimer = null;
        if (!isSpeechSupported()) return;
        const later = window.speechSynthesis.getVoices();
        if (voicesSignature(later) !== voicesSignature(this.voices)) {
          this.voices = later;
          this.italianVoices = filterVoicesByLanguage(later, EVERA_DEFAULT_LANG);
          this.syncActiveVoiceLabel();
          this.commit();
        }
      }, 250);
    }
  };

  private rebuildSnapshot(): EveraVoiceSnapshot {
    const state: EveraVoiceUiState = !this.prefs.voiceEnabled ? "muted" : this.state;
    return {
      state,
      text: this.text,
      errorMessage: this.errorMessage,
      supported: isSpeechSupported(),
      voices: this.voices,
      italianVoices: this.italianVoices,
      hasItalianVoice: this.italianVoices.length > 0,
      activeVoiceName: this.activeVoiceName,
      activeVoiceLang: this.activeVoiceLang,
      prefs: this.prefs,
    };
  }

  private commit() {
    const next = this.rebuildSnapshot();
    if (snapshotsEqual(this.cachedSnapshot, next)) {
      return;
    }
    this.cachedSnapshot = next;
    this.listeners.forEach((listener) => listener());
  }
}

export const everaVoice = new EveraVoiceService();

/** Stable server snapshot for SSR / hydration (single frozen reference). */
export const EVERA_VOICE_SERVER_SNAPSHOT: EveraVoiceSnapshot = Object.freeze({
  state: "idle",
  text: null,
  errorMessage: null,
  supported: false,
  voices: Object.freeze([]) as unknown as SpeechSynthesisVoice[],
  italianVoices: Object.freeze([]) as unknown as SpeechSynthesisVoice[],
  hasItalianVoice: false,
  activeVoiceName: null,
  activeVoiceLang: null,
  prefs: DEFAULT_AUDIO_PREFERENCES,
});

/** Stable getServerSnapshot for useSyncExternalStore. */
export function getEveraVoiceServerSnapshot(): EveraVoiceSnapshot {
  return EVERA_VOICE_SERVER_SNAPSHOT;
}
