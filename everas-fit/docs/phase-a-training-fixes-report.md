# Fase A — Correzioni critiche del Training Engine

**Data:** 11 dicembre 2026  
**Stato:** completata in codice e test automatici; in attesa di approvazione prima della Fase B.  
**Vincoli rispettati:** nessun commit/push/deploy; nessun Supabase/Vercel; nessun servizio a pagamento; localhost:3001; storico e profili preservati.

---

## Bug risolti

| Problema | Fix |
|---|---|
| Lateralità assente / “Cambia lato” solo copy | Protocollo centralizzato + fase `side_switch` (10s, configurabile) + lavoro completo per lato |
| Timer assente su ripetizioni | Chrome sessione: tempo totale, serie, metrica fase, lato; rip + metronomo insieme |
| Confirm reps sempre a 8 | `ConfirmRepsPanel` inizializzato da `confirmedReps` / reps pianificate (remount per esercizio/serie) |
| `exercise_explain` inutilizzata | Fase usata dopo intro, prima del countdown (annuncio lato se sequenziale) |
| Countdown non riprende dopo pausa | `togglePause` riparte da `countdownValue` residuo via `startCountdown(gen, fromValue)` |
| Annunci duplicati / audio post-uscita | `cancelFlow` + `flowGen` su pausa countdown / unmount / abort; stop voce centralizzato |
| `BILATERAL_FACTOR = 1.15` generico | Rimosso; durata da lati reali + switch + intro/countdown stimati |
| Label Beginner hardcoded in hub/home | Anteprime e badge usano `prep.levelLabel` / livello profilo; secondary mobility = template livello index 6 |
| Adattamento età/advanced stacking | Nessun `+reps` da età &lt;40; nessun `+sets` automatico Advanced; volume da template |
| Progressi volume duplicato / lati inventati | `muscleWork` preferisce `sides` / `durationSecCompleted`; legacy senza inventare lati |

---

## File modificati / creati

**Nuovi**
- `src/fitness/laterality.ts`
- `src/fitness/session/sessionLaterality.ts`
- `src/fitness/__tests__/laterality-duration.test.ts`
- `src/fitness/progress/__tests__/muscleWork-sides.test.ts`
- `src/fitness/engine/adaptation/__tests__/rules-no-age-stack.test.ts`
- `docs/phase-a-training-fixes-report.md` (questo file)

**Aggiornati (principali)**
- `src/fitness/types.ts` — laterality, `SessionSideLog`, fasi `side_switch` / live fields
- `src/fitness/engine/duration.ts`
- `src/fitness/engine/adaptation/rules.ts`, `compose.ts`
- `src/fitness/session/buildQueue.ts`, `useWorkoutSession.ts`, `sessionSpeech.ts` (intro già allineata)
- `src/components/fitness/GuidedWorkoutSession.tsx`
- `src/components/dashboard/HomeDashboard.tsx`, `GoalCard.tsx` (già a livello profilo)
- `app/allenamento/page.tsx`, `app/profilo/page.tsx` (key editor)
- `src/fitness/progress/muscleWork.ts`
- `tsconfig.json` (include Tipi Next; build pulita richiede `.next` coerente)

---

## Esercizi classificati per lateralità

Fonte: `src/fitness/laterality.ts` (`listLateralityCatalog`).

### bilateral_simultaneous (32)
cd-chest-open, cd-full-body-soft-stretch, cd-gentle-spine-stretch, cd-hamstring-hinge, ex-calf-raise-support, ex-cat-cow, ex-chair-squat, ex-db-curl, ex-db-curl-bodyweight, ex-db-row, ex-db-row-bodyweight, ex-glute-bridge, ex-lateral-raise, ex-lateral-raise-bodyweight, ex-pelvic-tilt, ex-scapular-retraction, ex-seated-cat-cow, ex-seated-leg-extension, ex-seated-leg-extension-bodyweight, ex-seated-overhead-press-bodyweight, ex-seated-overhead-press-light, ex-seated-posture-scapular, ex-seated-thoracic-opener, ex-sit-to-stand, ex-soft-balance-sway, ex-standing-hip-hinge, ex-thoracic-opener, ex-wall-pushup, wu-arm-mobility, wu-hinge-prep, wu-march-place, wu-shoulder-circles

### unilateral_sequential (14)
cd-figure-four, cd-quad-stretch, cd-upper-trap-stretch, ex-ankle-circles-seated, ex-hip-flexor-stretch, ex-side-lying-abduction, ex-side-plank-knees, ex-single-leg-balance-support, ex-standing-hip-flexor, ex-standing-world-greatest-mod, ex-suitcase-hold, ex-suitcase-hold-bodyweight, ex-world-greatest-modified, wu-ankle-mobility

### alternating (5)
ex-dead-bug-easy, ex-low-step-up, ex-standing-woodchop-light, wu-hip-mobility, wu-step-touch

### contralateral (1)
ex-bird-dog — due bouts sequenziali (pattern dx/sx) con pausa cambio

### none (2)
cd-breathing, wu-neck-release

ID non mappati esplicitamente → default `bilateral_simultaneous` (1 bout). Switch lato default **10s**.

---

## Flusso unilaterale (implementato)

1. Intro vocale: «Ora passiamo a… Ti spiego come eseguirlo.»  
2. Fase `exercise_explain` + annuncio lato 1  
3. Countdown → lavoro lato 1  
4. Fine lato → `side_switch` (battito + countdown)  
5. Annuncio lato 2 → countdown → lavoro  
6. Conferma ripetizioni (se a rip) oppure rest/next  
7. Skip lato → registrato `skipped: true` in `SessionSideLog`

---

## Durata sessioni — impatto

- Unilaterali/controlaterali: lavoro ×2 lati + `sideSwitchSec × sets`  
- Alternati/bilaterali: **nessun** raddoppio  
- Overhead: intro ~22s + countdown × (lati × serie)  
- Stime minuti in prep/hub più realistiche per stretching unilaterale e hold a lato

---

## Impatto Progressi

- Nuove sessioni: `sides[]` + `durationSecCompleted` nello storico locale  
- Indice muscolare: usa secondi/reps per lato se presenti  
- Sessioni legacy: volume da `actualReps` / hold pianificato × serie — **nessun lato inventato**  
- Cooldown/mobilità restano esclusi dalle barre forza come prima

---

## Proposta tecnica musica (Fase C — non implementata)

| Requisito | Proposta free-tier |
|---|---|
| Traccia strumentale loop | Asset locale Web Audio / HTMLAudioElement (royalty-free self-hosted in `/public/audio`) |
| Volume indipendente | Preferenza profilo `musicVolume` separata da voce/metronomo |
| Ducking voce | GainNode: durante `speak`/`speakSequence` abbassa musica ~−12 dB, restore on end |
| Pausa/ripresa sync | Stesso `live.paused` / `cancelFlow` del motore sessione |
| iOS / Android / PWA | Unlock AudioContext su gesture (come metronomo); nessun autoplay silente; preferire un singolo loop corto |
| Nessun servizio a pagamento | No Spotify/Apple Music API; solo file locale o licenza CC0 |

---

## Risultati test

### Automatici (eseguiti)
| Check | Esito |
|---|---|
| Vitest | **47/47 passed** (laterality, duration, adaptation, muscle-work sides, engine, voice, schedule) |
| `tsc --noEmit` | OK (dopo clean `.next` se conflitti `LayoutProps` da `.next/dev`) |
| ESLint | OK — 0 errori (4 warning preesistenti unused) |
| `next build` | OK |
| `npm run cf-build` (OpenNext) | OK (Worker in `.open-next/`) |

### Walkthrough browser (smoke su localhost:3001)
Eseguito in browser Cursor:

- [x] Hub Allenamento: livello profilo, durata stimata ~44 min (senza BILATERAL_FACTOR)
- [x] Prep + intro voce «Ora passiamo a… Ti spiego come eseguirlo.»
- [x] Timer sessione sempre visibile (elapsed + serie + metrica fase)
- [x] Unilaterale `Mobilità delle caviglie`: badge **piede destro · 1/2**, metrica **Lato 1/2**, pulsante **Salta lato**, countdown attivo
- [ ] Ripetizioni bilaterali fino a conferma reps (smoke parziale)
- [ ] Unilaterale a rip completo + side_switch 10s
- [ ] Alternato / controlaterale end-to-end
- [ ] Pausa in countdown e in recupero + resume
- [ ] Ripristino sessione
- [ ] Cambio livello → prossima sessione
- [ ] Seconda sessione giornaliera
- [ ] Storico + Progressi dopo sessione completa
- [ ] Allenamento completo Beginner / Intermediate / Advanced

### Solo su device fisici (non eseguiti qui)
- Qualità voce italiana + ducking futuro  
- Layout iPhone SE / Android piccoli  
- Background audio / lock screen PWA  
- Drift timer sotto thermal throttling prolungato  

---

## Criticità residue

1. Walkthrough UI/voce end-to-end ancora da firmare su device.  
2. `tsconfig` può ri-includere `.next/dev/types` dopo `next build`/`dev` → se compare `Duplicate identifier LayoutProps`, `rm -rf .next` e rebuild.  
3. Musica non implementata (solo proposta).  
4. Fase B (differenziazione asset/copy livelli) **non avviata**.  
5. Hold unilaterali saltano la conferma rip e vanno a rest/next: corretto per timer; verificare UX in walkthrough.

---

## Roadmap aggiornata

| Fase | Contenuto | Stato |
|---|---|---|
| **A** | Lateralità, timer, voce, bug motore, durata reale, storico lati, livelli UI, adaptation, mobile, proposta musica, test | **Completata in codice — attende approvazione Marina** |
| **B** | Differenziazione livelli (asset, copy, densità percepita) | In attesa |
| **C** | Player musica loop + ducking | In attesa (dopo B o secondo priorità) |

**Prossimo passo:** approvazione Marina della Fase A prima di qualsiasi lavoro Fase B. Nessun deploy effettuato.
