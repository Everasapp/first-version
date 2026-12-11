/**
 * Soft metronome for workout timers (reps / hold / rest / countdown).
 * Web Audio only — no external services.
 */

let sharedCtx: AudioContext | null = null;
let speakingDuck = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  return sharedCtx;
}

export function setMetronomeSpeakingDuck(active: boolean): void {
  speakingDuck = active;
}

export function isMetronomeSpeakingDuck(): boolean {
  return speakingDuck;
}

export function unlockMetronomeAudio(): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
}

export type MetronomeTickOptions = {
  accent?: boolean;
  /** 0–1 master volume from preferences. */
  volume?: number;
  enabled?: boolean;
};

/** Soft tick; ducks while Evera is speaking. */
export function playMetronomeTick(options: MetronomeTickOptions = {}): void {
  const enabled = options.enabled !== false;
  if (!enabled) return;

  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();

  const master = Math.min(1, Math.max(0, options.volume ?? 0.35));
  const duck = speakingDuck ? 0.12 : 1;
  const peak = Math.max(0.0001, master * duck * (options.accent ? 0.22 : 0.14));

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = options.accent ? 760 : 540;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}
