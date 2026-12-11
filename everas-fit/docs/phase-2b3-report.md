# Report Fase 2B.3 — Integrazione finale Beginner

**Stato:** implementata localmente. Nessun commit / push / deploy. Non dichiarata validazione professionale.

## Funzionalità implementate in 2B.3

- Prep sessione con meta engine (nome, n°/7, livello, durata, muscoli, attrezzatura, carichi, alternative, accessori) + intro vocale + **«Sono pronta, iniziamo!»**
- Annuncio attrezzatura al cambio blocco (warmup / main / cooldown)
- Pulsante **Dolore** + fine sessione senza aumento intensità
- Feedback fine sessione (Troppo facile / Giusto / Impegnativo / Troppo difficile) + esercizi problematici, poi riepilogo e salvataggio storico
- Frequenza **1–7** giorni + custom; **1 o 2 sessioni/giorno** con orari indipendenti; seconda = mobilità (non avanza il ciclo)
- Resume sessione interrotta (`everasfit-live-session-v1`) + scarta
- Idempotenza storico per `session.id`
- Dashboard live (aderenza settimanale reale, minuti, giorni missed, seconda sessione); niente calorie inventate
- Immagini: `object-contain`; catalogo READY completo; anomalie documentate

## Già presenti e verificate

- Adaptive Engine Beginner (7 sessioni, composizione età/fase, recovery overlay ≥4 gg, rotazione ciclica)
- Layout allenamento fixed top / scroll bottom, safe area
- Voce Evera, conteggio, timer, pausa, skip, confirm reps
- Persistenza profilo locale (no Supabase)

## Anomalie immagini (nessuna generazione autonoma)

Vedi `docs/exercise-image-anomalies.md`: nessuna a 1280×720; 2 asset ~3:2 (`hip-flexor-stretch`, `standing-hip-flexor`); diptych 2:1 ok con contain; `soft-balance-sway` visualmente più “abduzione” che oscillazione.

## File principali toccati

- `src/fitness/session/useWorkoutSession.ts`, `buildQueue.ts`, `livePersistence.ts`
- `src/components/fitness/GuidedWorkoutSession.tsx`
- `src/fitness/types.ts`, `storage.ts`, `dashboard.ts`
- `src/profile/types.ts`, `labels.ts`, `validation.ts`, `defaults.ts`, `storage.ts`, `syncProgramSettings.ts`
- `src/components/profile/ProfileEditor.tsx`, `onboarding/OnboardingWizard.tsx`
- `src/components/dashboard/HomeDashboard.tsx`, `GoalCard.tsx`
- `src/demo/dashboard.ts`, `app/progressi/page.tsx`, `app/allenamento/page.tsx`
- `next.config.ts` (`allowedDevOrigins`)
- `docs/exercise-image-anomalies.md`, `docs/missing-exercise-images.md`, questo report
- Test: `src/fitness/engine/__tests__/beginner-engine.test.ts`

## Test eseguiti realmente

| Test | Esito |
|------|--------|
| Vitest engine (13) | Pass |
| `tsc --noEmit` | Pass (dopo clean `.next`) |
| ESLint | Pass |
| `next build` | Pass |
| `npm run cf-build` (OpenNext) | Pass (warning EPERM log wrangler in sandbox; bundle `.open-next/worker.js` generato) |
| Browser localhost:3001 | Hub + prep «Total Body A» + «Sono pronta» verificati; resume/scarta UI ok |
| Browser 7 sessioni end-to-end | **Non eseguito** (solo smoke prep) |
| Viewport iPhone 13 / Android / PWA standalone | **Non eseguito** (layout già con safe-area CSS; da verificare a mano) |
| Frequenza 1–7 + 2 sessioni/giorno UI | Codice + editor aggiornati; smoke UI frequenza non completo |

## Bug / residui

- Hub elenco esercizi ancora basato su `settings.mainExercises` legacy (titolo/durata ora da engine)
- Nessuna route `/calendario` dedicata (strip settimanale in Home)
- Cambio lato bilaterale: non c’è fase esplicita “cambia lato” (dipende da testo esercizio / due set)
- Asset `soft-balance-sway` e 2 non-16:9 da sostituire a mano
- Validazione professionale **non** dichiarata

## Stato 7 sessioni Beginner

Template + immagini + engine: **completi**. Flusso guidato UI: **integrato**. Walkthrough browser completo S1–S7: **in sospeso**.

## Incomplete / prossimi (prima di 2C)

- Test manuale completo delle 7 sessioni + dual daily + giorni saltati
- QA viewport mobile/tablet/PWA
- Eventuale allineamento hub list agli esercizi risolti dall’engine
- Sostituzione asset anomali da Marina

**Attesa approvazione** prima di Fase 2C Intermediate / Advanced.
