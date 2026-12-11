import { describe, expect, it, beforeEach } from "vitest";
import {
  DEFAULT_AUDIO_PREFERENCES,
  type EveraAudioPreferences,
} from "@/src/lib/evera/types";
import { readAudioPreferences, writeAudioPreferences } from "@/src/lib/evera/preferences";
import { WORKOUT_MUSIC_SRC } from "../workoutMusic";

describe("workout music preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("defaults music on with independent volume", () => {
    expect(DEFAULT_AUDIO_PREFERENCES.musicEnabled).toBe(true);
    expect(DEFAULT_AUDIO_PREFERENCES.musicVolume).toBeGreaterThan(0);
    expect(DEFAULT_AUDIO_PREFERENCES.musicVolume).not.toBe(
      DEFAULT_AUDIO_PREFERENCES.volume,
    );
  });

  it("persists music fields in localStorage without dropping voice prefs", () => {
    const prefs: EveraAudioPreferences = {
      ...DEFAULT_AUDIO_PREFERENCES,
      musicEnabled: false,
      musicVolume: 0.2,
      voiceEnabled: true,
      volume: 0.9,
    };
    writeAudioPreferences(prefs);
    const read = readAudioPreferences();
    expect(read.musicEnabled).toBe(false);
    expect(read.musicVolume).toBe(0.2);
    expect(read.voiceEnabled).toBe(true);
    expect(read.volume).toBe(0.9);
  });

  it("fills missing music fields from legacy stored prefs", () => {
    window.localStorage.setItem(
      "everasfit-evera-audio-prefs",
      JSON.stringify({
        voiceEnabled: true,
        language: "it-IT",
        voiceURI: null,
        volume: 1,
        rate: 1,
        pitch: 1.05,
        animationsEnabled: true,
        metronomeEnabled: true,
        metronomeVolume: 0.35,
      }),
    );
    const read = readAudioPreferences();
    expect(read.musicEnabled).toBe(DEFAULT_AUDIO_PREFERENCES.musicEnabled);
    expect(read.musicVolume).toBe(DEFAULT_AUDIO_PREFERENCES.musicVolume);
  });

  it("points to a local static asset path", () => {
    expect(WORKOUT_MUSIC_SRC.startsWith("/audio/workout-loop.mp3")).toBe(true);
  });
});
