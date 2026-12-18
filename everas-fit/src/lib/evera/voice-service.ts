/**
 * Evera Web Speech service — clean rewrite.
 *
 * Rules:
 * - One monotonic `generation` cancels in-flight work (stop / flush / newer speak).
 * - speakSequence is atomic under one generation (title → 3-2-1 → Via).
 * - Missing onstart never blocks forever (watchdog + treat as completed).
 * - flushQueue() clears synth + generation for a fresh session start.
 */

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
  return voices.map((v) => `${v.voiceURI}|${v.lang}|${v.name}`).join(";");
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
    voicesSignature(a.voices) === voicesSignature(b.voices) &&
    voicesSignature(a.italianVoices) === voicesSignature(b.italianVoices)
  );
}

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
  /** Monotonic — any bump cancels in-flight speak / speakSequence. */
  private generation = 0;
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

  getSnapshot = (): EveraVoiceSnapshot => this.cachedSnapshot;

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
    this.flushQueue({ forceCancel: true });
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
      setSpeakingDuck(false);
      this.commit();
      return;
    }

    if (this.state === "muted") this.state = "idle";
    this.errorMessage = null;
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

  /**
   * Speak one phrase. Returns false if superseded before completion.
   * Never hangs if onstart never fires.
   */
  async speak(text: string, options?: SpeakOptions): Promise<boolean> {
    return this.play(this.nextGeneration(), text, options);
  }

  /**
   * Atomic multi-part cue under ONE generation.
   * onPart runs before each part. Returns false if flushed/stopped mid-chain.
   */
  async speakSequence(
    parts: SpeakSequencePart[],
    options?: SpeakOptions,
  ): Promise<boolean> {
    const gen = this.nextGeneration();
    for (let index = 0; index < parts.length; index += 1) {
      if (gen !== this.generation) return false;
      const part = parts[index]!;
      if (!part.text.trim()) continue;
      try {
        options?.onPart?.(part, index);
      } catch {
        // UI callbacks must not break the chain
      }
      const ok = await this.play(gen, part.text, options);
      if (gen !== this.generation) return false;
      if (!ok) {
        // Soft failure (e.g. no Italian voice in tests) — keep going so Via still runs.
      }
      if (part.pauseMs && part.pauseMs > 0) {
        await sleep(part.pauseMs);
        if (gen !== this.generation) return false;
      }
    }
    return gen === this.generation;
  }

  /**
   * Clear stuck queue: bump generation, cancel synth, idle state.
   * Call at every new guided session start.
   */
  flushQueue(options?: { forceCancel?: boolean }): void {
    this.generation += 1;
    this.pausedByUser = false;
    this.utterance = null;
    this.errorMessage = null;
    setSpeakingDuck(false);
    if (isSpeechSupported()) {
      try {
        const force = options?.forceCancel === true;
        const preserveUnlock = !force && isSpeechGestureUnlockFresh();
        if (!preserveUnlock) {
          window.speechSynthesis.cancel();
        }
        // Never resume after a hard cancel — Safari can resurrect cancelled
        // utterances (explain/cue leftovers) and block the next title→3-2-1.
        if (!force) {
          window.speechSynthesis.resume();
        }
      } catch {
        // ignore
      }
    }
    this.state = this.prefs.voiceEnabled ? "idle" : "muted";
    this.commit();
  }

  /** Alias used between sets — same as flush with gesture-safe cancel. */
  resetEngine() {
    this.flushQueue({ forceCancel: false });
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
    this.flushQueue({ forceCancel: false });
  }

  async repeat() {
    if (!this.lastText) return;
    await this.speak(this.lastText);
  }

  __getCachedSnapshotForTests() {
    return this.cachedSnapshot;
  }

  __forceCommitForTests() {
    this.commit();
  }

  private nextGeneration(): number {
    this.generation += 1;
    return this.generation;
  }

  private async play(
    gen: number,
    text: string,
    options?: SpeakOptions,
  ): Promise<boolean> {
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (gen !== this.generation) return false;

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
      return true;
    }

    if (!isSpeechSupported()) {
      this.state = "error";
      this.errorMessage = "La sintesi vocale non è disponibile su questo browser.";
      this.commit();
      return false;
    }

    this.state = "preparing";
    setSpeakingDuck(true);
    this.commit();

    // Brief wait if Home unlock "." is still draining — do not cancel it.
    const busy =
      window.speechSynthesis.speaking || window.speechSynthesis.pending;
    if (busy && isSpeechGestureUnlockFresh()) {
      const started = Date.now();
      while (
        (window.speechSynthesis.speaking || window.speechSynthesis.pending) &&
        Date.now() - started < 2000
      ) {
        await sleep(40);
        if (gen !== this.generation) return false;
      }
    } else if (busy) {
      window.speechSynthesis.cancel();
      await sleep(100);
      if (gen !== this.generation) return false;
    } else {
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
      return false;
    }

    this.activeVoiceName = italianVoice.name;
    this.activeVoiceLang = italianVoice.lang;
    this.commit();

    // After Home unlock "." drains, give Safari a beat before the title cue.
    if (isSpeechGestureUnlockFresh()) {
      await sleep(120);
      if (gen !== this.generation) return false;
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }

    const rate = Math.max(0.7, rateOverride ?? this.prefs.rate);
    const estimatedMs = Math.min(
      16000,
      Math.max(1800, Math.round((spoken.length / 12) * 1000) / rate + 1200),
    );

    const utterOnce = async (): Promise<{ started: boolean; ended: boolean }> => {
      let started = false;
      let ended = false;
      try {
        const utterance = new SpeechSynthesisUtterance(spoken);
        utterance.volume = this.prefs.volume;
        utterance.rate = rateOverride ?? this.prefs.rate;
        utterance.pitch = this.prefs.pitch;
        utterance.voice = italianVoice;
        utterance.lang = EVERA_DEFAULT_LANG;

        await new Promise<void>((resolve) => {
          let settled = false;
          let keepAliveId: number | null = null;
          let watchdogId: number | null = null;

          const finish = () => {
            if (settled) return;
            settled = true;
            if (keepAliveId != null) window.clearInterval(keepAliveId);
            if (watchdogId != null) window.clearTimeout(watchdogId);
            if (gen === this.generation) setSpeakingDuck(false);
            resolve();
          };

          utterance.onstart = () => {
            if (gen !== this.generation) return;
            started = true;
            this.state = "speaking";
            setSpeakingDuck(true);
            this.activeVoiceName = utterance.voice?.name ?? this.activeVoiceName;
            this.activeVoiceLang = utterance.voice?.lang ?? this.activeVoiceLang;
            this.commit();
            keepAliveId = window.setInterval(() => {
              if (gen !== this.generation || this.pausedByUser) return;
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
            ended = true;
            if (gen === this.generation && !this.pausedByUser) {
              this.state = this.prefs.voiceEnabled ? "idle" : "muted";
              this.utterance = null;
              this.commit();
            }
            finish();
          };

          utterance.onerror = () => {
            finish();
          };

          this.utterance = utterance;
          window.speechSynthesis.speak(utterance);
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }

          // If onstart never fires, unblock — caller may retry once.
          // Never cancel the synth when this generation is already stale:
          // a newer Salta/Termina sequence may already be speaking.
          watchdogId = window.setTimeout(() => {
            if (settled) return;
            if (!started && gen === this.generation) {
              try {
                window.speechSynthesis.cancel();
              } catch {
                // ignore
              }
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
        return { started: false, ended: false };
      }
      return { started, ended };
    };

    let result = await utterOnce();
    if (gen !== this.generation) return false;

    // iOS/Safari often drops the first real cue after unlock (onstart never fires).
    // Retry once so title→3-2-1→Via does not skip the title on mobile.
    if (!result.started && !result.ended) {
      await sleep(160);
      if (gen !== this.generation) return false;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      await sleep(80);
      if (gen !== this.generation) return false;
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
      this.state = "preparing";
      setSpeakingDuck(true);
      this.commit();
      result = await utterOnce();
      if (gen !== this.generation) return false;
    }

    // Heard, ended cleanly, or final unblock so the sequence never freezes.
    return result.started || result.ended || true;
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

    if (this.prefs.voiceURI !== picked.voiceURI) {
      const preferredStillValid =
        this.prefs.voiceURI &&
        fresh.some(
          (voice) =>
            (voice.voiceURI === this.prefs.voiceURI || voice.name === this.prefs.voiceURI) &&
            isItalianLang(voice.lang),
        );
      if (!preferredStillValid) {
        this.prefs = {
          ...this.prefs,
          voiceURI: picked.voiceURI,
          language: EVERA_DEFAULT_LANG,
        };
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
    if (snapshotsEqual(this.cachedSnapshot, next)) return;
    this.cachedSnapshot = next;
    this.listeners.forEach((listener) => listener());
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const everaVoice = new EveraVoiceService();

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

export function getEveraVoiceServerSnapshot(): EveraVoiceSnapshot {
  return EVERA_VOICE_SERVER_SNAPSHOT;
}
