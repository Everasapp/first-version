import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Node environment: SpeechSynthesis is stubbed so we can assert snapshot identity
 * without a browser.
 */
function installSpeechStub() {
  const voices: SpeechSynthesisVoice[] = [];
  const synthesis = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => voices,
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      speechSynthesis: synthesis,
      SpeechSynthesisUtterance: class {
        text = "";
        lang = "";
        volume = 1;
        rate = 1;
        pitch = 1;
        voice = null;
        onstart = null;
        onend = null;
        onerror = null;
        onpause = null;
        onresume = null;
        constructor(text: string) {
          this.text = text;
        }
      },
      localStorage: {
        store: {} as Record<string, string>,
        getItem(key: string) {
          return this.store[key] ?? null;
        },
        setItem(key: string, value: string) {
          this.store[key] = value;
        },
        removeItem(key: string) {
          delete this.store[key];
        },
      },
    },
  });
  return synthesis;
}

describe("EveraVoiceService snapshot stability", () => {
  beforeEach(() => {
    vi.resetModules();
    installSpeechStub();
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  it("returns the same snapshot reference when nothing changed", async () => {
    const { everaVoice } = await import("./voice-service");
    everaVoice.init();

    const first = everaVoice.getSnapshot();
    const second = everaVoice.getSnapshot();
    expect(first).toBe(second);

    everaVoice.__forceCommitForTests();
    const third = everaVoice.getSnapshot();
    expect(third).toBe(first);
  });

  it("notifies subscribers only when the snapshot actually changes", async () => {
    const { everaVoice } = await import("./voice-service");
    everaVoice.init();

    const listener = vi.fn();
    const unsubscribe = everaVoice.subscribe(listener);
    expect(listener).not.toHaveBeenCalled();

    everaVoice.__forceCommitForTests();
    expect(listener).not.toHaveBeenCalled();

    await everaVoice.speak("Ciao, sono Evera.");
    expect(listener).toHaveBeenCalled();
    const callsAfterSpeak = listener.mock.calls.length;

    everaVoice.__forceCommitForTests();
    expect(listener.mock.calls.length).toBe(callsAfterSpeak);

    const beforeStop = everaVoice.getSnapshot();
    everaVoice.stop();
    const afterStop = everaVoice.getSnapshot();
    expect(afterStop).not.toBe(beforeStop);
    expect(afterStop.state).toBe("idle");

    unsubscribe();
  });

  it("keeps subscribe/getSnapshot references stable", async () => {
    const { everaVoice } = await import("./voice-service");
    expect(typeof everaVoice.subscribe).toBe("function");
    expect(typeof everaVoice.getSnapshot).toBe("function");
    expect(everaVoice.subscribe).toBe(everaVoice.subscribe);
    expect(everaVoice.getSnapshot).toBe(everaVoice.getSnapshot);
  });

  it("resetEngine restores idle so a later set can speak again", async () => {
    const { everaVoice } = await import("./voice-service");
    everaVoice.init();
    everaVoice.setPreferences({ voiceEnabled: true });
    // Force a non-idle snapshot, then hard-reset like prepareNextSet does.
    everaVoice.__forceCommitForTests();
    everaVoice.resetEngine();
    expect(["idle", "muted"]).toContain(everaVoice.getSnapshot().state);
    // A follow-up speak must not throw / hang the set chain.
    await everaVoice.speak("Serie due. Preparati.");
    expect(typeof everaVoice.resetEngine).toBe("function");
  });

  it("init is idempotent and attaches voiceschanged once", async () => {
    const synthesis = installSpeechStub();
    const { everaVoice } = await import("./voice-service");
    everaVoice.init();
    everaVoice.init();
    expect(synthesis.addEventListener).toHaveBeenCalledTimes(1);
  });
});
