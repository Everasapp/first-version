/**
 * Client-only workout BGM — local loop, no external music APIs.
 * Syncs with exercise timer; ducks while Evera speaks.
 */

/** Cache-bust when replacing the loop asset (keep same file). */
export const WORKOUT_MUSIC_SRC = "/audio/workout-loop.mp3?v=3";

const DUCK_RATIO = 0.18;
const FADE_MS = 180;

let audio: HTMLAudioElement | null = null;
let unlocked = false;
let speakingDuck = false;
let desiredPlaying = false;
let masterVolume = 0.45;
let enabled = true;
let fadeTimer: number | null = null;
/** Generation token so a stale unlock().then(pause) cannot kill later playback. */
let playGeneration = 0;

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(WORKOUT_MUSIC_SRC);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;
    audio.setAttribute("playsinline", "true");
  }
  return audio;
}

function clearFade() {
  if (fadeTimer != null) {
    window.clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function targetVolume(): number {
  if (!enabled || !desiredPlaying) return 0;
  const duck = speakingDuck ? DUCK_RATIO : 1;
  return Math.min(1, Math.max(0, masterVolume * duck));
}

function fadeTo(next: number) {
  const el = getAudio();
  if (!el) return;
  clearFade();
  const start = el.volume;
  const delta = next - start;
  if (Math.abs(delta) < 0.01) {
    el.volume = next;
    return;
  }
  const steps = 8;
  let i = 0;
  fadeTimer = window.setInterval(() => {
    i += 1;
    const t = i / steps;
    el.volume = Math.min(1, Math.max(0, start + delta * t));
    if (i >= steps) {
      clearFade();
      el.volume = next;
    }
  }, Math.max(16, Math.round(FADE_MS / steps)));
}

async function ensurePlaying() {
  const el = getAudio();
  if (!el || !enabled || !desiredPlaying) return;
  const gen = playGeneration;
  try {
    if (el.paused) {
      const playPromise = el.play();
      if (playPromise) await playPromise;
    }
    // A stale unlock warm-up must not leave us paused after this resolve.
    if (gen !== playGeneration || !desiredPlaying) return;
    fadeTo(targetVolume());
  } catch {
    // Autoplay / gesture restrictions — wait for next user gesture unlock.
  }
}

export function setMusicSpeakingDuck(active: boolean): void {
  speakingDuck = active;
  if (!desiredPlaying || !enabled) return;
  fadeTo(targetVolume());
}

export function setWorkoutMusicEnabled(next: boolean): void {
  enabled = next;
  if (!enabled) {
    desiredPlaying = false;
    playGeneration += 1;
    const el = getAudio();
    if (el) {
      clearFade();
      el.pause();
      el.volume = 0;
    }
    return;
  }
  if (desiredPlaying) void ensurePlaying();
}

export function setWorkoutMusicVolume(volume: number): void {
  masterVolume = Math.min(1, Math.max(0, volume));
  if (desiredPlaying && enabled) fadeTo(targetVolume());
}

/**
 * Unlock / warm decode on a user gesture (iOS/Safari).
 * Must NEVER pause after a later startWorkoutMusic() has requested playback.
 */
export function unlockWorkoutMusic(): void {
  const el = getAudio();
  if (!el) return;
  unlocked = true;
  if (!el.paused) return;

  // If playback is already desired, start for real instead of warm-up/pause.
  if (desiredPlaying && enabled) {
    void ensurePlaying();
    return;
  }

  const warmGen = playGeneration;
  el.volume = 0;
  void el
    .play()
    .then(() => {
      // Only pause if nothing requested music since this warm-up began.
      if (warmGen !== playGeneration || desiredPlaying) {
        if (desiredPlaying && enabled) fadeTo(targetVolume());
        return;
      }
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        // ignore
      }
      el.volume = 0;
    })
    .catch(() => {
      // ignore
    });
}

/** Start or resume loop for active exercise work (not rest). */
export function startWorkoutMusic(): void {
  desiredPlaying = true;
  playGeneration += 1;
  if (!enabled) return;
  unlocked = true;
  void ensurePlaying();
}

export function pauseWorkoutMusic(): void {
  desiredPlaying = false;
  playGeneration += 1;
  const el = getAudio();
  if (!el) return;
  clearFade();
  el.pause();
}

export function stopWorkoutMusic(): void {
  desiredPlaying = false;
  playGeneration += 1;
  const el = getAudio();
  if (!el) return;
  clearFade();
  el.pause();
  try {
    el.currentTime = 0;
  } catch {
    // ignore
  }
  el.volume = 0;
}

export function syncWorkoutMusicFromPrefs(prefs: {
  musicEnabled?: boolean;
  musicVolume?: number;
}): void {
  if (typeof prefs.musicEnabled === "boolean") {
    setWorkoutMusicEnabled(prefs.musicEnabled);
  }
  if (typeof prefs.musicVolume === "number") {
    setWorkoutMusicVolume(prefs.musicVolume);
  }
}

/** Test helpers */
export function __musicDebugState() {
  return {
    unlocked,
    desiredPlaying,
    enabled,
    speakingDuck,
    masterVolume,
    paused: audio?.paused ?? true,
    src: WORKOUT_MUSIC_SRC,
  };
}
