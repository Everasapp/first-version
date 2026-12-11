import type { LiveSessionState } from "../types";

const LIVE_KEY = "everasfit-live-session-v1";

export function saveLiveSessionSnapshot(state: LiveSessionState): void {
  if (typeof window === "undefined") return;
  if (state.phase === "idle" || state.phase === "summary" || state.phase === "feedback") {
    clearLiveSessionSnapshot();
    return;
  }
  if (!state.startedAt && state.phase === "prep") {
    clearLiveSessionSnapshot();
    return;
  }
  try {
    window.localStorage.setItem(LIVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function readLiveSessionSnapshot(): LiveSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveSessionState;
    if (!parsed || !Array.isArray(parsed.queue) || parsed.queue.length === 0) return null;
    if (parsed.phase === "idle" || parsed.phase === "summary") return null;
    if (typeof parsed.holdPerSideSec !== "number") {
      parsed.holdPerSideSec = 0;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearLiveSessionSnapshot(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LIVE_KEY);
}
