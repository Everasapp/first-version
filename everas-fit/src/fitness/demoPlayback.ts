import type { SessionPhase } from "./types";

/**
 * Demo video playback driven only by live session phase + pause.
 * Film end must never advance the workout queue.
 *
 * Sequence for exercises with video:
 * 1) exercise_intro + countdown → "poster" (file preloads, frame frozen)
 * 2) Via! / active_hold|active_reps → "playing" (motion starts with Via)
 */
export type DemoPlaybackState = "poster" | "playing" | "frozen";

/** Work-timer phases — demo motion is allowed only here (starts at Via). */
export function isDemoWorkPhase(phase: SessionPhase): boolean {
  return phase === "active_hold" || phase === "active_reps";
}

/**
 * Resolve demo media playback from session state.
 * - poster: preloaded + frozen during name and 3-2-1 (ready for instant Via play)
 * - playing: muted loop from Via through the work timer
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
