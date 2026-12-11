import { describe, expect, it } from "vitest";
import {
  filterVoicesByLanguage,
  pickEveraItalianVoice,
  prepareEveraSpeechText,
  rebindVoice,
  scoreItalianFemaleVoice,
} from "./voice-selection";

function fakeVoice(partial: {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
  default?: boolean;
}): SpeechSynthesisVoice {
  return {
    name: partial.name,
    lang: partial.lang,
    voiceURI: partial.voiceURI ?? `${partial.name}-${partial.lang}`,
    localService: partial.localService ?? true,
    default: partial.default ?? false,
  } as SpeechSynthesisVoice;
}

describe("voice-selection", () => {
  it("filters only Italian voices", () => {
    const voices = [
      fakeVoice({ name: "Samantha", lang: "en-US" }),
      fakeVoice({ name: "Alice", lang: "it-IT" }),
      fakeVoice({ name: "Thomas", lang: "fr-FR" }),
      fakeVoice({ name: "Google italiano", lang: "it_IT" }),
    ];
    const italian = filterVoicesByLanguage(voices, "it-IT");
    expect(italian.map((v) => v.name)).toEqual(["Alice", "Google italiano"]);
  });

  it("never falls back to English when no Italian voice exists", () => {
    const voices = [
      fakeVoice({ name: "Samantha", lang: "en-US" }),
      fakeVoice({ name: "Daniel", lang: "en-GB" }),
    ];
    expect(pickEveraItalianVoice(voices, null)).toBeNull();
  });

  it("prefers Shelley Italian over Alice after diagnostic validation", () => {
    const voices = [
      fakeVoice({ name: "Samantha", lang: "en-US" }),
      fakeVoice({ name: "Shelley (Italian (Italy))", lang: "it-IT" }),
      fakeVoice({ name: "Reed (Italian (Italy))", lang: "it-IT" }),
      fakeVoice({ name: "Alice", lang: "it-IT" }),
    ];
    const picked = pickEveraItalianVoice(voices, null);
    expect(picked?.name).toBe("Shelley (Italian (Italy))");
    expect(scoreItalianFemaleVoice(picked!)).toBeGreaterThan(
      scoreItalianFemaleVoice(voices[3]!),
    );
  });

  it("migrates saved Alice preference to Shelley when available", () => {
    const voices = [
      fakeVoice({ name: "Alice", lang: "it-IT", voiceURI: "Alice" }),
      fakeVoice({
        name: "Shelley (Italian (Italy))",
        lang: "it-IT",
        voiceURI: "Shelley (Italian (Italy))",
      }),
    ];
    expect(pickEveraItalianVoice(voices, "Alice")?.name).toBe(
      "Shelley (Italian (Italy))",
    );
  });

  it("ignores preferred English URI and still picks Italian", () => {
    const shelley = fakeVoice({
      name: "Shelley (Italian (Italy))",
      lang: "it-IT",
      voiceURI: "Shelley (Italian (Italy))",
    });
    const samantha = fakeVoice({
      name: "Samantha",
      lang: "en-US",
      voiceURI: "Samantha",
    });
    const voices = [shelley, samantha];
    expect(pickEveraItalianVoice(voices, "Samantha")?.name).toBe(
      "Shelley (Italian (Italy))",
    );
  });

  it("rebinds voice from a fresh getVoices list", () => {
    const stale = fakeVoice({
      name: "Shelley (Italian (Italy))",
      lang: "it-IT",
      voiceURI: "Shelley (Italian (Italy))",
    });
    const fresh = fakeVoice({
      name: "Shelley (Italian (Italy))",
      lang: "it-IT",
      voiceURI: "Shelley (Italian (Italy))",
    });
    const rebound = rebindVoice([fresh], stale);
    expect(rebound).toBe(fresh);
  });

  it("maps Evera to Évera for TTS without the verb È", () => {
    expect(prepareEveraSpeechText("Ciao, sono Evera.")).toBe("Ciao, sono Évera.");
    expect(prepareEveraSpeechText("Ciao, sono Èvera.")).toBe("Ciao, sono Évera.");
    expect(prepareEveraSpeechText("evera e Evera")).toBe("Évera e Évera");
  });
});
