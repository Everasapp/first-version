/** Screen Wake Lock helper — optional, never required. */

export type WakeLockHandle = {
  release: () => Promise<void>;
};

export function wakeLockSupported(): boolean {
  return typeof navigator !== "undefined" && "wakeLock" in navigator;
}

export async function requestWakeLock(): Promise<WakeLockHandle | null> {
  if (!wakeLockSupported()) return null;
  try {
    const wakeLock = (
      navigator as Navigator & {
        wakeLock: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock;
    const sentinel = await wakeLock.request("screen");
    return {
      release: async () => {
        try {
          await sentinel.release();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    return null;
  }
}
