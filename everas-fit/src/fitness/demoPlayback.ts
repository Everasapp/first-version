import type { SessionPhase } from "./types";

/**
 * Demo video playback driven only by live session phase + pause.
 * Film end must never advance the workout queue.
 */
export type DemoPlaybackState = "poster" | "playing" | "frozen";

/** Active work timer phases — the only ones that may play the demo. */
export function isDemoWorkPhase(phase: SessionPhase): boolean {
  return phase === "active_hold" || phase === "active_reps";
}

/**
 * Resolve demo media playback from session state.
 * - poster: first frame (or static fallback), before the work timer
 * - playing: muted loop while the work timer runs
 * - frozen: paused in place (session pause, rest, side switch, etc.)
 */
export function resolveDemoPlayback(
  phase: SessionPhase,
  sessionPaused: boolean,
): DemoPlaybackState {
  if (isDemoWorkPhase(phase)) {
    return sessionPaused ? "frozen" : "playing";
  }
  if (
    phase === "exercise_intro" ||
    phase === "exercise_explain" ||
    phase === "countdown" ||
    phase === "welcome" ||
    phase === "prep" ||
    phase === "idle"
  ) {
    return "poster";
  }
  return "frozen";
}
