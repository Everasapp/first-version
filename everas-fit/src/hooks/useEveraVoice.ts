"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  everaVoice,
  getEveraVoiceServerSnapshot,
} from "@/src/lib/evera/voice-service";
import type {
  EveraAudioPreferences,
  SpeakOptions,
  SpeakSequencePart,
} from "@/src/lib/evera/types";

/**
 * Subscribe / getSnapshot / getServerSnapshot are stable references.
 * Init runs only in an effect so render stays pure (no ensureInit side effects).
 */
export function useEveraVoice() {
  useEffect(() => {
    everaVoice.init();
  }, []);

  const snapshot = useSyncExternalStore(
    everaVoice.subscribe,
    everaVoice.getSnapshot,
    getEveraVoiceServerSnapshot,
  );

  const speak = useCallback(
    (text: string, options?: SpeakOptions) => everaVoice.speak(text, options),
    [],
  );
  const speakSequence = useCallback(
    (parts: SpeakSequencePart[], options?: SpeakOptions) =>
      everaVoice.speakSequence(parts, options),
    [],
  );
  const pause = useCallback(() => everaVoice.pause(), []);
  const resume = useCallback(() => everaVoice.resume(), []);
  const stop = useCallback(() => everaVoice.stop(), []);
  const repeat = useCallback(() => everaVoice.repeat(), []);
  const setPreferences = useCallback(
    (partial: Partial<EveraAudioPreferences>) => everaVoice.setPreferences(partial),
    [],
  );
  const resetPreferences = useCallback(() => everaVoice.resetPreferences(), []);

  return {
    ...snapshot,
    speak,
    speakSequence,
    pause,
    resume,
    stop,
    repeat,
    setPreferences,
    resetPreferences,
  };
}

/** Stops speech when the component unmounts. */
export function useStopEveraVoiceOnLeave() {
  const { stop } = useEveraVoice();
  useEffect(() => () => stop(), [stop]);
}
