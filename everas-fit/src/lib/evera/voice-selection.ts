/**
 * Italian-first voice selection for Evera.
 * Never falls back to an English (or non-Italian) system voice.
 *
 * Diagnostic note (macOS en-GB): Alice (it-IT) can still sound English,
 * while Shelley (Italian (Italy)) produces usable Italian pronunciation.
 */

export type EveraVoiceLanguageCode = "it-IT" | "en-US" | "fr-FR";

export const EVERA_VOICE_LANGUAGES: Array<{
  code: EveraVoiceLanguageCode;
  label: string;
  available: boolean;
}> = [
  { code: "it-IT", label: "Italiano", available: true },
  { code: "en-US", label: "English (prossimamente)", available: false },
  { code: "fr-FR", label: "Français (prossimamente)", available: false },
];

/** Primary language for Evera in Phase 1B. */
export const EVERA_DEFAULT_LANG: EveraVoiceLanguageCode = "it-IT";

const FEMALE_HINTS =
  /female|donna|woman|zira|elsa|federica|alice|paola|silvia|sofia|giulia|emma|lucia|sara|chiara|valentina|shelley|sandy|flo|microsoft.+ita|google.+italiano|italiano.+female|italian.+female/i;

const MALE_HINTS =
  /male|uomo|man|diego|luca|marco|giorgio|thomas|david|reed|rocko|grandpa|eddy|italian.+male|italiano.+male/i;

/** macOS novelty personas to avoid by default (except Shelley, validated in diagnostics). */
const AVOID_NOVELTY_HINTS =
  /^(eddy|flo|grandma|grandpa|reed|rocko|sandy)\b/i;

const NATURAL_HINTS =
  /natural|neural|premium|enhanced|online|wavenet|studio|google|microsoft|eloquence/i;

const YOUNG_HINTS = /young|giovane|soft|warm|calda|gentle|light/i;

/** Preferred Evera Italian female voice on Apple (validated via /debug/speech). */
export function isShelleyItalian(voice: SpeechSynthesisVoice) {
  return (
    isItalianLang(voice.lang) && /^shelley\b/i.test(voice.name.trim())
  );
}

function langPrefix(code: string) {
  return code.toLowerCase().split("-")[0] ?? code.toLowerCase();
}

export function isItalianLang(lang: string) {
  const normalized = lang.toLowerCase().replace("_", "-");
  return normalized === "it" || normalized.startsWith("it-");
}

/** Voices whose lang matches the requested language family (e.g. it / it-IT / it_IT). */
export function filterVoicesByLanguage(
  voices: SpeechSynthesisVoice[],
  language: EveraVoiceLanguageCode,
): SpeechSynthesisVoice[] {
  const wanted = langPrefix(language);
  return voices.filter((voice) => {
    const normalized = voice.lang.toLowerCase().replace("_", "-");
    return (
      normalized === language.toLowerCase() ||
      normalized.startsWith(`${wanted}-`) ||
      normalized === wanted
    );
  });
}

export function scoreItalianFemaleVoice(voice: SpeechSynthesisVoice): number {
  const name = voice.name.trim();
  let score = 0;

  if (voice.lang.toLowerCase().replace("_", "-") === "it-it") score += 8;
  else if (langPrefix(voice.lang) === "it") score += 5;

  if (FEMALE_HINTS.test(name)) score += 12;
  if (MALE_HINTS.test(name)) score -= 20;
  if (AVOID_NOVELTY_HINTS.test(name)) score -= 30;

  if (NATURAL_HINTS.test(name)) score += 6;
  if (YOUNG_HINTS.test(name)) score += 2;

  if (voice.localService) score += 2;
  if (voice.default) score += 1;

  // Shelley validated as correct Italian pronunciation on English macOS.
  if (isShelleyItalian(voice)) score += 80;
  // Alice is often tagged it-IT but can still sound English on en macOS.
  if (/^alice$/i.test(name)) score += 5;

  return score;
}

/**
 * Re-bind a picked voice from a fresh getVoices() list.
 * Stale SpeechSynthesisVoice objects are a common Chrome/Safari failure mode
 * that silently falls back to the default English voice.
 */
export function rebindVoice(
  voices: SpeechSynthesisVoice[],
  target: SpeechSynthesisVoice,
): SpeechSynthesisVoice | null {
  return (
    voices.find((voice) => voice.voiceURI === target.voiceURI) ??
    voices.find(
      (voice) => voice.name === target.name && isItalianLang(voice.lang),
    ) ??
    null
  );
}

/**
 * Picks the best Italian female voice for Evera.
 * Returns null if no Italian voice exists. Never returns an English voice.
 * Default preference: Shelley (Italian), then other Italian female voices.
 */
export function pickEveraItalianVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI: string | null,
): SpeechSynthesisVoice | null {
  const allItalian = filterVoicesByLanguage(voices, "it-IT");
  if (allItalian.length === 0) return null;

  const shelley = allItalian.find(isShelleyItalian) ?? null;

  if (preferredURI) {
    const preferred =
      allItalian.find((voice) => voice.voiceURI === preferredURI) ??
      allItalian.find((voice) => voice.name === preferredURI);
    if (preferred && isItalianLang(preferred.lang)) {
      // Migrate away from Alice when Shelley is available (diagnostic result).
      if (shelley && /^alice$/i.test(preferred.name.trim())) {
        return shelley;
      }
      return preferred;
    }
  }

  if (shelley) return shelley;

  const pool = allItalian.filter(
    (voice) => !AVOID_NOVELTY_HINTS.test(voice.name.trim()),
  );
  const ranked = [...(pool.length > 0 ? pool : allItalian)].sort(
    (a, b) => scoreItalianFemaleVoice(b) - scoreItalianFemaleVoice(a),
  );

  const best = ranked[0];
  if (!best) return null;

  const nonMale = ranked.find((voice) => !MALE_HINTS.test(voice.name));
  return nonMale ?? best;
}

/**
 * Prepare spoken text for Italian TTS.
 * Do NOT use "Èvera": many Italian voices parse it as "è Vera" and drop the brand.
 * "Évera" (acute) keeps the first-syllable stress without the verb "è".
 */
export function prepareEveraSpeechText(text: string): string {
  // Accented forms first: JS \b does not treat È/É as word chars.
  return text
    .replace(/[ÈÉèé]vera/gi, "Évera")
    .replace(/\bEvera\b/gi, "Évera");
}

export const EVERA_VOICE_PREVIEW_TEXT =
  "Ciao, sono Évera, la tua personal trainer digitale. Oggi lavoreremo insieme sulla tua forza e sul tuo benessere. Sei pronta? Iniziamo!";

export const ITALIAN_VOICE_MISSING_MESSAGE =
  "Nessuna voce italiana è installata su questo dispositivo. Evera non userà una voce inglese: attiva o scarica una voce italiana nelle impostazioni di sistema (Accessibilità / Voce / Text-to-Speech), poi ricarica la pagina.";
