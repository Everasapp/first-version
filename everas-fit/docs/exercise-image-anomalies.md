# Anomalie grafiche immagini esercizi — Fase 2B.3

**Policy:** nessuna nuova immagine generata automaticamente. Solo segnalazione.

## Verifica catalogo

| Controllo | Esito |
|-----------|--------|
| Chiavi in `READY_EXERCISE_IMAGE_KEYS` | 48/48 |
| File JPG presenti | 48/48 (1:1) |
| `PREVIEW_FALLBACK` | vuoto |
| 404 attesi | nessuno |
| Peso > 250 KB | nessuno (tutti ~86–138 KB) |

## Formato vs standard 1280×720

Nessuna immagine è a **1280×720**. Risoluzioni rilevate:

| Pattern | Count | Note |
|---------|-------|------|
| 1024×576 (16:9) | maggioranza | Accettabile in UI con `object-contain` |
| 1024×512 (2:1) | ~11 | Diptych più larghi; possibile letterboxing verticale |
| 1024×577 | pochi | Quasi 16:9 |
| **1024×682 (~3:2)** | **2** | **Fuori 16:9** — rischio crop se si usasse `object-cover` |

### Fuori 16:9 (da revisionare a mano)

1. `hip-flexor-stretch.jpg` — 1024×682
2. `standing-hip-flexor.jpg` — 1024×682

### Diptych 2:1 (visibili intere con `object-contain`, bande sopra/sotto)

`ankle-circles-seated`, `cat-cow`, `full-body-soft-stretch`, `seated-cat-cow`, `seated-thoracic-opener`, `soft-balance-sway`, `standing-woodchop`, `standing-world-greatest-mod`, `thoracic-opener`, `world-greatest-modified`, …

## Mitigazione UI

In `GuidedWorkoutSession` l’immagine usa **`object-contain`** (non `object-cover`) per evitare deformazioni e tagli delle sequenze a 2/3 pose.

## Nota su soft-balance-sway

L’asset installato mostra un bilanciamento con abduzione laterale della gamba; il testo esercizio parla di oscillazione con piedi a terra. Valutare sostituzione futura senza generare asset in automatico.
