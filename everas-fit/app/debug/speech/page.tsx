"use client";

/**
 * Temporary Web Speech API diagnostic page.
 * Independent from EveraVoiceService — use to isolate Italian pronunciation issues.
 * Route: /debug/speech
 */

import { useCallback, useEffect, useMemo, useState } from "react";

const SAMPLE =
  "Ciao, sono Évera, la tua personal trainer digitale. Oggi lavoreremo insieme sulla tua forza e sul tuo benessere. Sei pronta? Iniziamo!";

const PREFS_KEY = "everasfit-evera-audio-prefs";

type VoiceInfo = {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
  default: boolean;
};

type RunLog = {
  id: number;
  label: string;
  requested: {
    mode: string;
    voiceName: string | null;
    voiceLang: string | null;
    voiceURI: string | null;
    utteranceLangBeforeSpeak: string;
  };
  observedOnStart: {
    utteranceLang: string;
    voiceName: string | null;
    voiceLang: string | null;
    voiceURI: string | null;
    speechSynthesisSpeaking: boolean;
    speechSynthesisPaused: boolean;
  } | null;
  mismatch: string[];
  error: string | null;
  ended: boolean;
};

function toInfo(voice: SpeechSynthesisVoice): VoiceInfo {
  return {
    name: voice.name,
    lang: voice.lang,
    voiceURI: voice.voiceURI,
    localService: voice.localService,
    default: voice.default,
  };
}

function isItalian(lang: string) {
  const n = lang.toLowerCase().replace("_", "-");
  return n === "it" || n.startsWith("it-");
}

export default function SpeechDebugPage() {
  const [supported] = useState(() =>
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined",
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [logs, setLogs] = useState<RunLog[]>([]);
  const [prefsRaw, setPrefsRaw] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [navigatorLang] = useState(() =>
    typeof navigator !== "undefined" ? navigator.language : "",
  );
  const [navigatorLanguages] = useState(() =>
    typeof navigator !== "undefined" ? [...navigator.languages] : [],
  );

  const refreshVoices = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    setVoices([...window.speechSynthesis.getVoices()]);
  }, []);

  const refreshPrefs = useCallback(() => {
    if (typeof window === "undefined") return;
    setPrefsRaw(window.localStorage.getItem(PREFS_KEY));
  }, []);

  useEffect(() => {
    if (!supported) return;

    const onVoices = () => refreshVoices();
    window.speechSynthesis.addEventListener("voiceschanged", onVoices);
    const timer = window.setTimeout(() => {
      refreshVoices();
      refreshPrefs();
    }, 0);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
      window.clearTimeout(timer);
      window.speechSynthesis.cancel();
    };
  }, [refreshPrefs, refreshVoices, supported]);

  const italianVoices = useMemo(
    () => voices.filter((voice) => isItalian(voice.lang)),
    [voices],
  );

  const alice = useMemo(
    () =>
      italianVoices.find((voice) => /^alice$/i.test(voice.name.trim())) ?? null,
    [italianVoices],
  );

  const stop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
  };

  const clearPrefs = () => {
    window.localStorage.removeItem(PREFS_KEY);
    refreshPrefs();
  };

  const speakDiagnostic = (opts: {
    label: string;
    mode: "alice-direct" | "lang-only" | "named-voice";
    voice: SpeechSynthesisVoice | null;
    forceLang: string | null;
  }) => {
    if (!supported) return;

    window.speechSynthesis.cancel();

    const id = runId + 1;
    setRunId(id);

    window.setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(SAMPLE);

      if (opts.voice) {
        utterance.voice = opts.voice;
      }
      if (opts.forceLang) {
        utterance.lang = opts.forceLang;
      }

      const requested = {
        mode: opts.mode,
        voiceName: opts.voice?.name ?? null,
        voiceLang: opts.voice?.lang ?? null,
        voiceURI: opts.voice?.voiceURI ?? null,
        utteranceLangBeforeSpeak: utterance.lang,
      };

      const mismatch: string[] = [];
      if (opts.voice && utterance.voice?.voiceURI !== opts.voice.voiceURI) {
        mismatch.push(
          `voice URI changed before speak: wanted ${opts.voice.voiceURI}, got ${utterance.voice?.voiceURI ?? "null"}`,
        );
      }
      if (opts.forceLang && utterance.lang !== opts.forceLang) {
        mismatch.push(
          `lang changed before speak: wanted ${opts.forceLang}, got ${utterance.lang}`,
        );
      }
      if (
        opts.mode !== "lang-only" &&
        utterance.voice &&
        !isItalian(utterance.voice.lang)
      ) {
        mismatch.push(
          `non-Italian voice bound before speak: ${utterance.voice.name} (${utterance.voice.lang})`,
        );
      }

      const entry: RunLog = {
        id,
        label: opts.label,
        requested,
        observedOnStart: null,
        mismatch,
        error: null,
        ended: false,
      };

      utterance.onstart = () => {
        const observed = {
          utteranceLang: utterance.lang,
          voiceName: utterance.voice?.name ?? null,
          voiceLang: utterance.voice?.lang ?? null,
          voiceURI: utterance.voice?.voiceURI ?? null,
          speechSynthesisSpeaking: window.speechSynthesis.speaking,
          speechSynthesisPaused: window.speechSynthesis.paused,
        };
        const startMismatch = [...mismatch];
        if (
          opts.voice &&
          observed.voiceURI !== opts.voice.voiceURI
        ) {
          startMismatch.push(
            `onstart voice URI mismatch: wanted ${opts.voice.voiceURI}, got ${observed.voiceURI}`,
          );
        }
        if (
          opts.forceLang &&
          observed.utteranceLang &&
          observed.utteranceLang !== opts.forceLang
        ) {
          startMismatch.push(
            `onstart lang mismatch: wanted ${opts.forceLang}, got ${observed.utteranceLang}`,
          );
        }
        if (observed.voiceLang && !isItalian(observed.voiceLang) && opts.mode !== "lang-only") {
          startMismatch.push(
            `onstart non-Italian voice: ${observed.voiceName} (${observed.voiceLang})`,
          );
        }
        if (
          opts.mode === "lang-only" &&
          observed.voiceLang &&
          !isItalian(observed.voiceLang)
        ) {
          startMismatch.push(
            `lang-only mode resolved to non-Italian voice: ${observed.voiceName} (${observed.voiceLang})`,
          );
        }

        setLogs((prev) => [
          {
            ...entry,
            observedOnStart: observed,
            mismatch: startMismatch,
          },
          ...prev,
        ]);
      };

      utterance.onerror = (event) => {
        setLogs((prev) => {
          const existing = prev.find((item) => item.id === id);
          if (!existing) {
            return [
              { ...entry, error: event.error, ended: true },
              ...prev,
            ];
          }
          return prev.map((item) =>
            item.id === id ? { ...item, error: event.error, ended: true } : item,
          );
        });
      };

      utterance.onend = () => {
        setLogs((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ended: true } : item,
          ),
        );
      };

      // If onstart never fires quickly, still record pre-speak state.
      setLogs((prev) => [entry, ...prev.filter((item) => item.id !== id)]);

      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
      window.speechSynthesis.speak(utterance);
    }, 120);
  };

  return (
    <main className="min-h-dvh bg-[#0B1026] px-4 py-8 text-[#F4F7FF]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#22D3C5]">
            Diagnostica temporanea
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Web Speech API · italiano
          </h1>
          <p className="text-sm leading-relaxed text-[#A4AEC4]">
            Pagina indipendente da EveraVoiceService. Serve a isolare se il
            problema è del motore vocale del browser/macOS o dell&apos;app.
          </p>
          <p className="text-sm text-[#A4AEC4]">
            Route: <code className="text-[#22D3C5]">/debug/speech</code>
          </p>
        </header>

        <section className="space-y-2 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4 text-sm">
          <h2 className="font-bold">Ambiente</h2>
          <ul className="space-y-1 text-[#A4AEC4]">
            <li>speechSynthesis: {supported ? "disponibile" : "non disponibile"}</li>
            <li>navigator.language: {navigatorLang || "-"}</li>
            <li>navigator.languages: {navigatorLanguages.join(", ") || "-"}</li>
            <li>voci totali: {voices.length}</li>
            <li>voci italiane: {italianVoices.length}</li>
            <li>
              Alice trovata:{" "}
              {alice
                ? `${alice.name} / ${alice.lang} / ${alice.voiceURI}`
                : "no"}
            </li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={refreshVoices}
              className="rounded-full border border-[rgb(255_255_255_/_15%)] px-3 py-2 text-xs font-semibold"
            >
              Ricarica voci
            </button>
            <button
              type="button"
              onClick={stop}
              className="rounded-full border border-[rgb(255_255_255_/_15%)] px-3 py-2 text-xs font-semibold"
            >
              Stop audio
            </button>
            <button
              type="button"
              onClick={refreshPrefs}
              className="rounded-full border border-[rgb(255_255_255_/_15%)] px-3 py-2 text-xs font-semibold"
            >
              Rileggi localStorage
            </button>
            <button
              type="button"
              onClick={clearPrefs}
              className="rounded-full border border-[rgb(248_113_113_/_40%)] px-3 py-2 text-xs font-semibold text-[#F87171]"
            >
              Cancella preferenze Evera
            </button>
          </div>
        </section>

        <section className="space-y-2 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4 text-sm">
          <h2 className="font-bold">localStorage ({PREFS_KEY})</h2>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-[rgb(11_16_38_/_80%)] p-3 text-xs text-[#A4AEC4]">
            {prefsRaw ?? "(vuoto / assente)"}
          </pre>
        </section>

        <section className="space-y-3 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4">
          <h2 className="text-sm font-bold">Test di controllo</h2>
          <p className="text-xs text-[#A4AEC4]">Testo: {SAMPLE}</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={!alice}
              onClick={() =>
                speakDiagnostic({
                  label: "Alice diretta + lang it-IT",
                  mode: "alice-direct",
                  voice: alice,
                  forceLang: "it-IT",
                })
              }
              className="rounded-full bg-[linear-gradient(135deg,#22D3C5_0%,#8B5CF6_100%)] px-4 py-2.5 text-sm font-semibold text-[#0B1026] disabled:opacity-40"
            >
              1. Ascolta Alice it-IT (diretta)
            </button>
            <button
              type="button"
              onClick={() =>
                speakDiagnostic({
                  label: "Solo utterance.lang = it-IT",
                  mode: "lang-only",
                  voice: null,
                  forceLang: "it-IT",
                })
              }
              className="rounded-full border border-[rgb(255_255_255_/_15%)] px-4 py-2.5 text-sm font-semibold"
            >
              2. Ascolta solo lang it-IT
            </button>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4">
          <h2 className="text-sm font-bold">
            Tutte le voci italiane ({italianVoices.length})
          </h2>
          {italianVoices.length === 0 ? (
            <p className="text-sm text-[#F87171]">
              Nessuna voce con lang italiano trovata su questo dispositivo.
            </p>
          ) : (
            <ul className="space-y-2">
              {italianVoices.map((voice) => (
                <li
                  key={voice.voiceURI}
                  className="flex flex-col gap-2 rounded-xl border border-[rgb(255_255_255_/_8%)] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm">
                    <p className="font-semibold">{voice.name}</p>
                    <p className="text-xs text-[#A4AEC4]">
                      lang={voice.lang} · local={String(voice.localService)} ·
                      default={String(voice.default)}
                    </p>
                    <p className="break-all text-[11px] text-[#6B7280]">
                      URI: {voice.voiceURI}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakDiagnostic({
                        label: `Voce: ${voice.name}`,
                        mode: "named-voice",
                        voice,
                        forceLang: "it-IT",
                      })
                    }
                    className="rounded-full border border-[rgb(34_211_197_/_40%)] px-4 py-2 text-xs font-semibold text-[#22D3C5]"
                  >
                    Ascolta
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold">Log riproduzioni</h2>
            <button
              type="button"
              onClick={() => setLogs([])}
              className="text-xs font-semibold text-[#A4AEC4]"
            >
              Pulisci log
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="text-sm text-[#A4AEC4]">Nessun test ancora eseguito.</p>
          ) : (
            <ul className="space-y-3">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-[rgb(255_255_255_/_8%)] bg-[rgb(11_16_38_/_70%)] p-3 text-xs"
                >
                  <p className="font-semibold text-sm">
                    #{log.id} · {log.label}
                  </p>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[#A4AEC4]">
                    {JSON.stringify(
                      {
                        requested: log.requested,
                        observedOnStart: log.observedOnStart,
                        mismatch: log.mismatch,
                        error: log.error,
                        ended: log.ended,
                      },
                      null,
                      2,
                    )}
                  </pre>
                  {log.mismatch.length > 0 ? (
                    <p className="mt-2 font-semibold text-[#F87171]">
                      Possibile sovrascrittura rilevata
                    </p>
                  ) : log.observedOnStart ? (
                    <p className="mt-2 font-semibold text-[#22D3C5]">
                      Voce/lang allineati a quanto richiesto (secondo onstart)
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2 rounded-2xl border border-[rgb(255_255_255_/_10%)] bg-[rgb(21_29_53_/_90%)] p-4 text-sm">
          <h2 className="font-bold">Tutte le voci del sistema (riepilogo)</h2>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-[rgb(11_16_38_/_80%)] p-3 text-[11px] text-[#A4AEC4]">
            {JSON.stringify(voices.map(toInfo), null, 2)}
          </pre>
        </section>
      </div>
    </main>
  );
}
