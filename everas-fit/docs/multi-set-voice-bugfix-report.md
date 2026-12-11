# Report — voce Evera silenziosa dalla 2ª serie

**Data:** 2026-12-11  
**Contesto:** test produzione, livello intermedio, unilaterale a ripetizioni (es. abduzione laterale / pattern braccio-gamba), 10 reps × 2 serie.

---

## Causa effettiva

Tre fattori si sommavano dopo la 1ª serie:

1. **`speak()` poteva restare in pending per sempre** se Web Speech (Safari/Chrome) accettava l’utterance ma non emetteva `onend`/`onerror` dopo molte `cancel()` (conteggio reps + recupero). Le catene `await speak` in `prepareNextSet` / countdown si bloccavano → Evera non annunciava più la serie successiva.
2. **`startCountdown(gen)` riusava la generation del set/rest**: se `flowGen` veniva incrementato nel frattempo, il countdown abortiva in silenzio.
3. **L’effetto `rest` dipendeva da `prepareNextSet` / `openExercise`**: un cambio d’identità dei callback poteva cancellare il recupero in corso e lasciare lo stato vocale incoerente. Inoltre `restCueRef.finishing` restava `true` dopo il recupero, rischiando di impedire i recuperi successivi.

La musica non era coinvolta e **non è stata modificata**.

---

## Correzioni

| Area | Fix |
|---|---|
| `voice-service` | Watchdog timeout su utterance bloccate; keep-alive pause/resume; `resetEngine()` tra segmenti |
| `prepareNextSet` | Reset vocale + annuncio serie; **countdown con generation fresca**; reinizializza side/reps |
| `openExercise` / side switch | Stesso reset + countdown fresco |
| Rest effect | Dipende solo da `phase`/`paused`; callback via ref; `finishing` azzerato prima del prossimo set |
| Conferma | `confirm_reps` a ogni serie; annuncio “esercizio completato” a fine ultima serie |
| Test | `multi-set-voice.test.ts` (piano cue multi-serie unilaterali/bilaterali/hold) + resetEngine |

Durate, programmi e asset musicali: **invariati**.

---

## Verifiche

| Check | Esito |
|---|---|
| Vitest | **68/68** |
| `tsc --noEmit` | OK |
| Contratto unilaterale 2×10 | 2× `set_start`, 2× `confirm_reps`, 2× side switch, 4 blocchi rep (10/lato) |
| Bilaterali / alternating multi-set | `set_start` + `confirm_reps` per ogni serie |
| Hold unilaterali | `side_change` continuo, no pause switch |

---

## Criticità residue

- QA manuale consigliata su Safari iOS dopo 2+ serie unilaterali (TTS di sistema resta il punto debole).
- Esercizi bilaterali in catalogo eseguiti “a un braccio” dall’utente non diventano unilaterali automaticamente (es. curl a due manubri resta bilaterale).
