/**
 * Unlock workout audio + Evera speech on a real user gesture (tap).
 *
 * Safari/iOS only allows speechSynthesis after speak() in the gesture turn.
 * A later speechSynthesis.cancel() revokes that unlock — stop/reset must not
 * cancel while this unlock window is fresh.
 */

import { unlockMetronomeAudio } from "@/src/lib/audio/metronomeTick";
import { unlockWorkoutMusic } from "@/src/lib/audio/workoutMusic";

const UNLOCK_FLAG = "everasfit-speech-gesture-unlock-at";
const PRIMED_INTRO_KEY = "everasfit-primed-intro-title";
/** Long enough for navigate → openExercise → name → 3-2-1-Via. */
const UNLOCK_WINDOW_MS = 20_000;

export function markSpeechGestureUnlock(): void {
  try {
    sessionStorage.setItem(UNLOCK_FLAG, String(Date.now()));
  } catch {
    // ignore
  }
}

export function isSpeechGestureUnlockFresh(windowMs = UNLOCK_WINDOW_MS): boolean {
  try {
    const raw = sessionStorage.getItem(UNLOCK_FLAG);
    const at = raw ? Number(raw) : 0;
    return Number.isFinite(at) && Date.now() - at < windowMs;
  } catch {
    return false;
  }
}

/** Title spoken during the Home tap; openExercise should not re-speak it. */
export function setPrimedIntroTitle(title: string): void {
  try {
    sessionStorage.setItem(PRIMED_INTRO_KEY, title);
  } catch {
    // ignore
  }
}

export function takePrimedIntroTitle(): string | null {
  try {
    const value = sessionStorage.getItem(PRIMED_INTRO_KEY);
    sessionStorage.removeItem(PRIMED_INTRO_KEY);
    return value;
  } catch {
    return null;
  }
}

export function unlockSessionAudioFromGesture(options?: {
  /** Prefer the first exercise title so Safari hears real content in-gesture. */
  primeText?: string;
}): void {
  if (typeof window === "undefined") return;

  markSpeechGestureUnlock();
  unlockMetronomeAudio();
  unlockWorkoutMusic();

  const prime = options?.primeText?.trim();
  if (prime) setPrimedIntroTitle(prime);

  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    try {
      synth.resume();
    } catch {
      // ignore
    }
    // Real speak() in the gesture stack — callers must not cancel() afterwards.
    const utterance = new SpeechSynthesisUtterance(prime || ".");
    utterance.lang = "it-IT";
    if (!prime) {
      utterance.volume = 0.01;
      utterance.rate = 2;
    }
    synth.speak(utterance);
  } catch {
    // Music/metronome unlock may still help.
  }
}
