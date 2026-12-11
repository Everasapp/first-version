const UNITS = [
  "zero",
  "uno",
  "due",
  "tre",
  "quattro",
  "cinque",
  "sei",
  "sette",
  "otto",
  "nove",
  "dieci",
  "undici",
  "dodici",
  "tredici",
  "quattordici",
  "quindici",
  "sedici",
  "diciassette",
  "diciotto",
  "diciannove",
] as const;

const TENS = [
  "",
  "",
  "venti",
  "trenta",
  "quaranta",
  "cinquanta",
  "sessanta",
  "settanta",
  "ottanta",
  "novanta",
] as const;

/** Spoken Italian for small integers (0–120), for rest / countdown cues. */
export function secondsToItalian(value: number): string {
  const n = Math.round(value);
  if (n < 0) return String(n);
  if (n < 20) return UNITS[n] ?? String(n);
  if (n < 100) {
    const ten = Math.floor(n / 10);
    const unit = n % 10;
    if (unit === 0) return TENS[ten] ?? String(n);
    const stem = TENS[ten] ?? "";
    // venti + uno → ventuno (drop trailing vowel)
    const join = unit === 1 || unit === 8 ? stem.slice(0, -1) : stem;
    return `${join}${UNITS[unit]}`;
  }
  if (n === 100) return "cento";
  if (n < 120) return `cento${secondsToItalian(n - 100)}`;
  return String(n);
}
