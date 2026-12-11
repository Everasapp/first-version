# Evera Voice — Fase 1B

## Stack

- Browser **Web Speech API** (`speechSynthesis` / `SpeechSynthesisUtterance`)
- Lingua iniziale: `it-IT`
- Nessun TTS a pagamento, nessuna API esterna
- Preferenze salvate in `localStorage` (`everasfit-evera-audio-prefs`)

## Componenti

- `EveraVoiceService` — coda unica, pause/resume/stop/repeat, mapping eventi → stati UI
- `EveraVoiceOrb` — sfera brand turquoise/violet (CSS only)
- `EveraAssistant` — varianti `compact` | `standard` | `workout`
- Preferenze in Profilo → “La tua personal trainer”

## Stati UI

`idle` · `preparing` · `speaking` · `paused` · `muted` · `error`

Niente stato Listening (nessun microfono in questa fase).

La pulsazione dell’orb durante `speaking` è CSS, **non** una waveform reale.

## Limitazioni note (Web Speech)

| Ambiente | Comportamento tipico |
|---|---|
| Safari / iOS | Richiede gesto utente per avviare; può fermarsi con schermo bloccato o app in background |
| Chrome Android | Generalmente più stabile; voci dipendono dal sistema |
| Desktop | Voci installate sul SO; qualità variabile |

Sempre disponibile il testo a schermo.

## Futuro

Il servizio è pensato per istruzioni, countdown, ripetizioni temporizzate, recupero, musica con ducking e eventuale TTS professionale — senza riproduzioni sovrapposte.
