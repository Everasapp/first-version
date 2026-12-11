# EverasFit — Audit funzionale e stato di avanzamento

**Data:** 11 dicembre 2026  
**Ambito:** worktree `everas-fit/` (branch feature EverasFit)  
**Metodo:** audit statico del codice + documentazione esistente + esito dei test unitari già presenti + problemi riportati dal test personale di Marina.  
**Vincoli rispettati:** nessun commit/push/deploy; nessun collegamento Supabase/Vercel; nessuna modifica al codice applicativo in questa fase (solo questo documento).

> Legenda stati: **Completata e testata** · **Implementata ma non completamente testata** · **Parzialmente implementata** · **Non implementata** · **Presenza di bug**

---

## 1. Stato reale dell’applicazione (sintesi)

EverasFit è un PWA locale (Next.js + OpenNext Cloudflare) con:

- onboarding e profilo su `localStorage`;
- Adaptive Training Engine con **tre cicli da 7 sessioni** (Beginner / Intermediate / Advanced);
- sessione guidata con voce Evera (Web Speech), metronomo Web Audio, timer hold/recupero;
- Progressi collegati allo **storico reale** locale;
- reminder locali + Service Worker (con limiti noti su app chiusa / iOS).

**Non è ancora un prodotto “chiuso” sul piano allenamento:**  
validazione professionale delle sessioni assente; laterality (due lati) assente; musica di sottofondo assente; misurazioni / alimentazione / idratazione assenti o solo UI demo; alcune etichette UI restano ancorate a “Beginner” anche a livello Intermediate.

**Stima avanzamento globale prodotto (motivata):** ~**58–65%** rispetto a un MVP allenamento completo (engine + UX sessione + progressi + profilo), escludendo nutrizione/idratazione/misurazioni e validazione clinica.

---

## 2. Livelli di allenamento

### 2.1 Cosa è realmente implementato

| Livello | Ciclo 7 sessioni | File |
|---------|------------------|------|
| Beginner | Sì (7 template) | `src/fitness/engine/sessions/beginner/*` |
| Intermediate | Sì (7 template) | `src/fitness/engine/sessions/intermediate/index.ts` |
| Advanced | Sì (7 template) | `src/fitness/engine/sessions/advanced/index.ts` |

Routing livello → template: `src/fitness/engine/sessions/registry.ts` → `getSessionTemplateForLevel`.

Usato da:

- `planUpcomingWorkouts` / `describeCycleProgress` (`schedule.ts`)
- `resolveNextSessionForProfile` (`engine/index.ts`)
- Home dashboard (`dashboard.ts`)
- Prep allenamento primario (`session/buildQueue.ts`)

**Non esiste un catalogo esercizi separato per Intermediate/Advanced.**  
Esiste un catalogo condiviso (`catalog/exercises.ts` + `beginner-extended.ts`). I livelli differiscono per **composizione slot + override volume** (serie/rip/recupero), non per librerie di movimenti dedicate.

### 2.2 Differenze concrete (esempio Sessione 0 — Total Body A)

| | Beginner | Intermediate | Advanced |
|---|----------|--------------|----------|
| Nome | Total Body A | Total Body A · Intermedio | Total Body A · Avanzato |
| Main tipici | chair-squat, wall-pushup, row, curl, lateral-raise, glute-bridge, calf, dead-bug (da `TOTAL_BODY_BEGINNER`) | sit-to-stand, wall-pushup, row, glute-bridge, lateral-raise, calf, dead-bug, woodchop | low-step-up, wall-pushup, row, hip-hinge, glute-bridge, lateral-raise, curl, woodchop, calf |
| Volume tipico main | default catalogo (~1 serie, rip da esercizio) | `setsOverride: 2`, `repsOverride: 10`, `restSecOverride: 50` | `setsOverride: 3`, `repsOverride: 12`, `restSecOverride: 40` |
| Adaptation rules | +5s rest | −5s rest; +1 rip se età 18–39 | −10s rest; +1 set |

File regole: `src/fitness/engine/adaptation/rules.ts`, applicazione: `adaptation/apply.ts`.

### 2.3 Perché Marina può vedere “gli stessi esercizi e le stesse immagini”

Cause tecniche (priorità **alta** / UX):

1. **Reuse intenzionale del catalogo:** Intermediate/Advanced riusano molti `exerciseId` Beginner → **stessa `imagePath` / `imageKey`**. Cambiare livello non genera nuove foto.
2. **Etichette UI legacy:** `GoalCard` stampa ancora `Ciclo Beginner · sessione N/7` anche in live mode (`GoalCard.tsx`), indipendente dal livello profilo.
3. **Copy Home** ancora “Total Body Beginner” in fallback/anteprima (`HomeDashboard.tsx`, `dashboard.ts` messaggi demo).
4. **Seconda sessione giornaliera (mobilità)** in `buildQueue.ts` usa ancora **`getBeginnerSessionByIndex(6)`** hardcoded, non il mobility del livello corrente (mentre `planSecondaryMobilitySlot` in `schedule.ts` usa già `getSessionTemplateForLevel(..., 6)`).
5. **Standing mobility compose:** `adaptation/compose.ts` applica `BEGINNER_SESSION_07_MOBILITY_STANDING_SLOTS` a **tutti** i livelli quando preferisce la traccia in piedi/seduta.
6. **Allenamento hub UI legacy:** `app/allenamento/page.tsx` mostra ancora copy/badge **Ciclo Beginner · N/7**, settimane **X/12** e lista `TOTAL_BODY_BEGINNER.progression` / `mainExercises` settings, mentre la coda guidata segue il livello se il profilo esiste.
7. Toast Home: *“Adaptive Training Engine **Beginner** attivo”* anche con profilo Intermediate/Advanced (`HomeDashboard.tsx`).
8. Possibile **profilo non salvato** dopo cambio livello (mitigato dalla barra Salva sticky).
9. Tutte le sessioni restano `status: "pending_professional_validation"` — anteprima, non programma certificato.
10. Cambio livello in Profilo **preserva** `nextSessionIndexByLevel` (non resetta il cursore del nuovo livello — può partire da indice già avanzato se si era allenata su quel livello prima).

### 2.4 Fallback Beginner

- **Primario:** registry instrada correttamente Intermediate/Advanced; il ramo default è solo Beginner (atteso).
- **Residui beginner:**
  - secondary mobility in `buildQueue.ts` → `getBeginnerSessionByIndex(6)`;
  - standing mobility slots in `compose.ts` → sempre beginner standing track;
  - hub Allenamento + toast Home ancora copy TBB/Beginner.
- **Programma legacy:** `TOTAL_BODY_BEGINNER` + `syncProgramSettings` restano bridge TBB; progression bands 12 settimane **non** guidano Intermediate/Advanced.
- **Senza profilo:** `buildLegacyQueue` → solo Total Body Beginner.

### 2.5 Immagini: riuso vs da creare

**Già presenti (48/48 chiavi; scan catalogo ~54 esercizi con `assetReady: false` = 0):** `public/placeholders/exercises/*.jpg` + `READY_EXERCISE_IMAGE_KEYS` in `visuals.ts`.  
Doc: `docs/missing-exercise-images.md`, `docs/exercise-image-anomalies.md` (formati non tutti 16:9).

**Riusabili tra livelli:** quasi tutte, finché gli `exerciseId` coincidono.  
**Stesso `imageKey` su più ID** (varianti carico/corpo libero o prep+main): row, curl, lateral-raise, hip-hinge, seated-leg-extension, overhead-press, suitcase-hold — quindi Intermediate/Advanced **riusano le stesse foto** anche quando lo slot cambia solo il volume.

**Da creare (se Intermediate/Advanced devono “sembrare” diversi):**  
nuovi esercizi o varianti visuali dedicate (es. progressioni squat, push-up da terra, affondi, plank completo, carico maggiore) **non** presenti come ID distinti nel catalogo.  
Anatomiche Progressi (8/8): `public/placeholders/anatomy/muscle-*.jpg` — OK.

### 2.6 Verdetto livelli

| Domanda | Risposta |
|---------|----------|
| Livelli implementati? | Sì, tre cicli da 7 |
| Cataloghi esercizi diversi? | No — catalogo unico |
| Cambio livello recepito dal engine? | Sì (se salvato nel profilo) |
| Cambiano serie/rip/recuperi? | Sì (override + adaptation) |
| Cambiano sempre esercizi e immagini? | Solo in parte; overlap elevato |
| Solo rename UI? | No sul motore; sì su alcune stringhe UI |

**Stato modulo livelli:** Parzialmente implementata / **Presenza di bug** (UI + secondary mobility + overlap percettivo).

**% avanzamento stimata moduli livelli:** **70%** — cicli e routing ci sono; differenziazione percettiva e validazione professionali no.

---

## 3. Esercizi unilaterali e bilaterali

### 3.1 Stato

**Non implementato** come flusso di sessione strutturato.

Nel codice **non** esistono:

- tipi `side` / `laterality` / `unilateralProtocol`;
- fasi `side_a` → `side_switch` → `side_b`;
- annunci vocali dedicati “lato destro / sinistro / cambia lato”;
- raddoppio automatico della durata stimata per entrambi i lati;
- logging storico per lato (serie/rip per side).

Alcuni testi catalogo invitano a cambiare lato **dentro lo stesso slot** (es. step-touch destra/sinistra, stretching “cambia lato”), ma è **istruzione statica**, non orchestrazione Evera. Il lato viene al massimo letto **una volta** nell’intro (`sessionSpeech.ts` → `buildExerciseIntroParts`), non tra lato A e B.

Esempi unilaterali *di fatto* nel catalogo (senza protocollo lati):  
`ex-side-lying-abduction`, `ex-single-leg-balance-support`, `ex-low-step-up`, `ex-suitcase-hold`, `ex-standing-woodchop-light`, `ex-hip-flexor-stretch`, `cd-quad-stretch`, ecc.

**Mismatch hold + “Cambia lato”:** esercizi a tempo con copy “Cambia lato” (`ex-hip-flexor-stretch`, `cd-quad-stretch`, `ex-single-leg-balance-support`, `ex-suitcase-hold`, …) eseguono **un solo** `active_hold` per set — nessun split timer / pausa / secondo lato.

**Durata stimata:** `src/fitness/engine/duration.ts` applica `BILATERAL_FACTOR = 1.15` a **tutti** gli item a ripetizioni (overhead medio), non per esercizio; i hold **non** vengono raddoppiati. Gap già notato in `docs/phase-2b3-report.md`.

**Storico:** `SessionExerciseLog` senza campo lato; i hold loggano `1` (non i secondi né i due lati).

### 3.2 Impatto

| Aspetto | Stato |
|---------|--------|
| Annuncio lato | Solo eventuale testo in intro; non mid-esercizio |
| Timer/rip per lato | Assente |
| Pausa cambio posizione | Assente (solo rest tra serie/esercizi) |
| Voce cambio lato | Assente in fase attiva |
| Durata sessione include entrambi i lati | Solo fattore globale 1.15 sulle rip; hold no |
| Storico per lato | No |

**Priorità:** **Critica** per sicurezza/qualità UX su equilibrio, step-up, abduction, woodchop, stretching unilaterale.

**% avanzamento:** **5%** (solo copy occasionale).

---

## 4. Timer e ripetizioni

### 4.1 Cosa mostra l’UI (`GuidedWorkoutSession.tsx`)

Griglia fissa: **Serie** | **metrica centrale** | **Carico**.

| Fase | Metrica centrale | Tempo visibile? |
|------|------------------|-----------------|
| `active_reps` | `spokenRep/reps` | **No** (solo rip, non secondi nel ciclo rip) |
| `active_hold` | countdown `holdRemainingSec` | Sì (rimanente) |
| `rest` | countdown `restRemainingSec` | Sì (rimanente) |
| `countdown` | 3-2-1 | Sì (valore) |
| Intro / explain / confirm / feedback | — / messaggio | Nessun timer esercizio continuo |
| Sessione intera | — | **Nessun clock elapsed globale** sempre visibile |

Warmup/cooldown sono slot in coda: se `durationSec` → hold; se `reps` → reps. Non c’è UI distinta “riscaldamento”.

### 4.2 Motore (`useWorkoutSession.ts`)

- **Hold:** tick metronomo ogni secondo + decremento `holdRemainingSec`.
- **Reps:** intervallo 1s con battito; ogni `secondsPerRep` avanza rip e TTS numero.
- **Rest:** loop async 1s, annunci 10s / 5–1, tick, messaggio fine recupero.
- **Pausa:** ferma effetti; ripresa non sempre ripristina il punto fine dei cue rest (rischio drift — da verificare in E2E).
- **Ducking:** metronomo abbassato mentre Evera parla (`setMetronomeSpeakingDuck`).

### 4.3 Problemi rispetto alla richiesta Marina

| Richiesta | Stato |
|-----------|--------|
| Tempo trascorso/rimanente **sempre** visibile | **Parziale** — manca su reps e su fasi non-timer |
| Contatore rip quando previsto | OK in `active_reps` / confirm |
| Sync voce–timer | Parziale (hold/rest buoni; su reps voce sul confine rip, non ogni secondo) |
| Battito recupero | OK |
| Fine recupero annunciata | OK |
| Durata complessiva | Stimata in prep; non clock live |
| Pausa / ripresa | Reps/hold/rest si fermano; **countdown non riprende** se messo in pausa a metà |
| Conteggi duplicati | Auto-log + `confirmReps` sovrascrive in modo idempotente; **bug:** input conferma rip default `8` non sincronizzato a `spokenRep` (`GuidedWorkoutSession.tsx`) |
| Fase `exercise_explain` | Presente nei tipi/UI skip, **mai impostata** dal hook sessione |

**Priorità:** **Alta** (chiarezza tempo durante le rip + sync conferma rip).  
**% avanzamento timer/UX sessione:** **55%**.

---

## 5. Musica di sottofondo

### 5.1 Stato

**Non implementata.**

Preferenze audio attuali (`src/lib/evera/types.ts`):

- volume voce Evera;
- metronomo on/off + volume;
- **nessun** `musicEnabled` / `musicVolume` / player BGM.

Ducking esiste solo voce↔metronomo, non musica.

UI Profilo: “Preferenze musicali — In arrivo” (`app/profilo/page.tsx`).

### 5.2 Valutazione di fattibilità (senza implementare)

| Vincolo | Nota |
|---------|------|
| Una traccia loop locale in `/public/audio/` | Fattibile, zero servizi a pagamento |
| Ducking su speech | Estendere pattern già usato dal metronomo |
| Pausa sessione ferma musica | Da collegare a `live.paused` |
| Fine sessione stop | Su `summary` / exit |
| Sync BPM ↔ cadenza esercizio | Possibile in soft mode (non forzare stesso BPM a tutti gli esercizi); complessità media |
| Safari / iPhone / PWA | Autoplay audio bloccato senza gesture; AudioContext suspend; mix Web Speech + HTMLAudio richiede unlock utente; background tab spesso sospende — vedi anche `docs/pwa-limitations.md` |
| Copyright | Solo asset originali / licenza esplicita fornita da Marina |

**Priorità prodotto:** **Media** (dopo laterality + timer sempre visibile + fix livelli UI).  
**% avanzamento:** **0%**.

---

## 6. Sezione Progressi

File chiave: `app/progressi/page.tsx`, `src/components/progress/*`, `src/fitness/progress/*`, `docs/muscle-work-index.md`.

| Funzione | Stato | Collegata allo storico reale? |
|----------|-------|-------------------------------|
| Filtri Settimana / Mese / Totale | Implementata | Sì |
| % sessioni completate vs programmate | Implementata (clip a “oggi”, soglia ≥50%) | Sì + schedule profilo |
| Completate / programmate / minuti | Implementata | Sì |
| Principali vs recupero | Implementata | Sì (`sessionKind`) |
| % ultima sessione | Implementata | Sì |
| 8 macroaree + barre livelli | Implementata | Sì (da log esercizi + catalogo) |
| Immagini anatomiche ufficiali | Presenti (8 JPG) | Asset statici |
| Dettaglio espandibile macroarea | Implementata | Sì |
| Indice lavoro (non clinico) | Implementata + documentata | Sì; non inventa carichi |
| Intensità percepita distinta | Sì (non entra nelle barre; insights usano pain/too_hard) | Feedback storico |
| Empty state senza demo | Implementata | Sì |
| Test unitari progress | Presenti (`muscleWork.test.ts`) | — |

**Limiti noti**

- Indice **indicativo**, non EMG.
- Mobilità esclusa dalle barre forza (corretto per brief).
- Periodo “Totale” su sessioni programmate è approssimato.
- Empty state solo se `history.length === 0` (non se il periodo filtrato è vuoto).
- Con schedule vuoto e sessioni fatte, % completamento può risultare 100% (`completion.ts`).
- Macroarea Braccia mappa solo `bicipiti` (nessun gruppo tricipiti nel tipo `MuscleGroup`).
- Non E2E browser certificato in questo audit.

**Stato:** **Implementata ma non completamente testata** (copertura unitaria OK, QA prodotto incompleta).  
**% avanzamento Progressi:** **85%**.

---

## 7. Audit generale per modulo

| Modulo | Stato | % | Motivazione breve |
|--------|-------|---|-------------------|
| Onboarding | Implementata ma non completamente testata | 80 | Wizard completo; overwrite profilo da welcome OK; QA dispositivi limitata |
| Profilo + personalizzazione | Implementata ma non completamente testata | 80 | Editor + Salva sticky; schedule 0–2/giorno |
| Adaptive Training Engine (core) | Parzialmente implementata | 65 | 21 sessioni + adaptation; pending validation |
| Beginner cycle | Implementata ma non completamente testata | 75 | 7 sessioni; overlap immagini; no validazione pro |
| Intermediate cycle | Parzialmente implementata | 60 | 7 sessioni + volume; overlap esercizi/immagini; UI “Beginner” |
| Advanced cycle | Parzialmente implementata | 55 | Come Intermediate, densità maggiore; meno QA |
| Calendario / Allenamento | Parzialmente implementata | 60 | Prep + sessione guidata; calendario “Fase 3” ancora accennato |
| Frequenza 1–14 sessioni/sett. | Implementata ma non completamente testata | 85 | `WeekScheduleEditor` + planner recovery |
| Reminder + snooze | Implementata ma non completamente testata | 70 | Locale + SW actions; limiti OS |
| Notifiche app chiusa | Parzialmente implementata / bug piattaforma | 35 | Nessun push server; iOS/Safari inaffidabile — `docs/pwa-limitations.md` |
| Immagini esercizi | Completata e testata (asset) | 90 | 48/48; anomalie aspect ratio documentate |
| Layout / scroll mobile sessione | Implementata ma non completamente testata | 75 | Scroll image+metrics; sticky chrome |
| Avatar + voce Evera | Implementata ma non completamente testata | 70 | TTS + rate; qualità voce dipende dal device |
| Audio timer / metronomo | Parzialmente implementata | 55 | Hold/rest/reps tick; manca tempo UI su reps; no BGM |
| Laterality due lati | Non implementata | 5 | — |
| Progressi + storico | Implementata ma non completamente testata | 85 | Vedi §6 |
| Persistenza locale | Completata e testata (unit/storage) | 85 | Profile + history + prefs; no sync cloud (voluto) |
| Alimentazione / proteine | Non implementata | 0 | Solo copy futuro |
| Idratazione | Non implementata | 0 | Solo frase in summary TTS |
| Misurazioni corporee | Non implementata (UI placeholder) | 10 | `MeasurementCard` / reminder demo, no storage misure |
| PWA / offline | Parzialmente implementata | 50 | Manifest+SW shell; offline limitato |
| Cloudflare Workers | Completata e testata (deploy precedenti) | 85 | `wrangler` + OpenNext; ultimo deploy su richiesta |
| Supabase | Non collegato (corretto) | n/a | Assente |
| Musica sottofondo | Non implementata | 0 | — |

---

## 8. Problemi identificati (per priorità)

### Critica

1. **Flusso unilaterale assente** — rischio incompletezza esercizio (un solo lato) e durata sottostimata.  
   *File:* `useWorkoutSession.ts`, tipi sessione, catalogo.
2. **Percezione “stesso programma” Beginner vs Intermediate** — overlap esercizi/immagini + label “Ciclo Beginner”.  
   *File:* `GoalCard.tsx`, `HomeDashboard.tsx`, `intermediate/index.ts`, catalogo.

### Alta

3. **Timer non sempre visibile** durante ripetizioni (e fasi non-hold).  
   *File:* `GuidedWorkoutSession.tsx`, `useWorkoutSession.ts`.
4. **Secondary mobility** ancora ancorata a Beginner in `buildQueue.ts` mentre planner schedule usa il livello.
5. **Sessioni tutte `pending_professional_validation`** — non dichiarabili “complete” clinicamente.
6. **Notifiche con app killata** inaffidabili senza push nativo (atteso, ma gap prodotto).

### Media

7. Copy legacy “Total Body Beginner” / “Ciclo Beginner” in Home, GoalCard e hub Allenamento (lista esercizi legacy vs coda engine).  
8. Musica assente (richiesta prodotto).  
9. Misurazioni / nutrizione / idratazione assenti.  
10. Aspect ratio immagini (2 fuori 16:9) — `docs/exercise-image-anomalies.md`.  
11. Progression bands 12 settimane TBB non integrate nel ciclo livello Intermediate/Advanced.  
12. Conferma ripetizioni: campo numerico default `8` non allineato al conteggio guidato.  
13. Countdown non riprendibile dopo pausa.

### Bassa

14. Preferenze musicali placeholder in Profilo.  
15. Soft-balance-sway: possibile mismatch testo/immagine (doc anomalie).  
16. Test E2E browser incompleti rispetto al brief utente.  
17. Edge Progressi (empty per periodo / % con schedule vuoto).

---

## 9. Cause tecniche (riepilogo)

| Sintomo utente | Causa |
|----------------|-------|
| Stessi esercizi/immagini tra livelli | Catalogo condiviso + stessi `imageKey`; poche varianti visuali Intermediate |
| Label Beginner con profilo Intermediate | Stringa hard-coded in `GoalCard` |
| Cambio livello “non cambia nulla” | Possibile non-save; oppure overlap reale degli ID |
| Un solo lato allenato | Nessun protocollo laterality nel session engine |
| Manca il tempo su alcuni esercizi | UI metrica = rip O timer, mai entrambi; su reps solo rip |
| Niente musica | Feature non sviluppata |
| Reminder assenti a telefono spento/tab kill | Limite Web Notifications / iOS senza push server |

---

## 10. File interessati (mappa)

| Area | Percorsi |
|------|----------|
| Livelli | `engine/sessions/{beginner,intermediate,advanced}`, `sessions/registry.ts`, `adaptation/rules.ts`, `compose.ts`, `schedule.ts`, `buildQueue.ts` |
| UI livelli | `GoalCard.tsx`, `HomeDashboard.tsx`, `dashboard.ts`, `app/allenamento/page.tsx` |
| Sessione | `useWorkoutSession.ts`, `GuidedWorkoutSession.tsx` |
| Catalogo / immagini | `catalog/exercises.ts`, `beginner-extended.ts`, `visuals.ts`, `public/placeholders/exercises/` |
| Progressi | `app/progressi/page.tsx`, `components/progress/*`, `fitness/progress/*` |
| Audio | `lib/evera/*`, `lib/audio/metronomeTick.ts` |
| Reminder / PWA | `lib/notifications/workoutReminder.ts`, `public/sw.js`, `docs/pwa-limitations.md` |
| Profilo | `components/profile/ProfileEditor.tsx`, `WeekScheduleEditor.tsx`, `profile/storage.ts` |

---

## 11. Funzionalità mancanti (backlog chiaro)

1. Protocollo laterality completo + storico per lato.  
2. Clock tempo (trascorso e/o rimanente) sempre in UI durante ogni esercizio attivo.  
3. Differenziazione Intermediate/Advanced (esercizi e/o asset dedicati) oltre al volume.  
4. Allineamento UI al livello reale (niente “Ciclo Beginner” fisso).  
5. Secondary mobility per livello.  
6. Musica loop + mixer volumi + ducking.  
7. Misurazioni corporee persistenti.  
8. Alimentazione / proteine / idratazione.  
9. Validazione professionale sessioni.  
10. Push/reminder affidabili (se in scope futuro — implica decisioni piattaforma).

---

## 12. Immagini ancora necessarie

| Tipo | Necessità |
|------|-----------|
| Esercizi catalogo attuale | **Nessuna mancante** (48/48) |
| Revisioni qualità | `hip-flexor-stretch`, `standing-hip-flexor` (aspect); eventuale sostituzione `soft-balance-sway` |
| Nuove per Intermediate/Advanced distintivi | **Da definire** se si aggiungono nuovi `exerciseId` (affondi, push-up pavimento, ecc.) |
| Anatomiche Progressi | Complete (8/8) |
| Musica | N/A immagini; serve **file audio** licenziato/originale |

---

## 13. Test realmente eseguiti (questo audit)

| Test | Esito |
|------|--------|
| Lettura codice / routing livelli | OK — registry e planner primario allineati |
| Confronto composizione Intermediate vs Beginner vs Advanced | OK — differenze volume + alcuni swap esercizi |
| Inventario immagini esercizi / anatomiche | OK — file presenti |
| Presenza protocollo laterality / BGM / misure | Assenti (confermato da grep) |
| Vitest engine/progress (suite già in repo) | Presenti; non ri-eseguita integralmente in questo turno di sola documentazione |
| E2E browser dispositivo Marina | Non ripetuto qui; i bug da lei segnalati sono accolti come evidenza prodotto |
| Deploy / commit | Non eseguiti (vincolo) |

---

## 14. Roadmap aggiornata e ordine consigliato

### Fase A — Correzioni critiche UX allenamento (prima di nuove feature)
1. Protocollo **due lati** (voce + timer + pausa cambio + storico).  
2. **Tempo sempre visibile** (reps + hold + rest + elapsed sessione opzionale).  
3. Fix UI livello (`GoalCard`, copy Home) + secondary mobility per livello.  

### Fase B — Differenziazione livelli
4. Ampliare catalogo Intermediate/Advanced (o varianti) dove oggi c’è solo volume.  
5. Asset immagini solo per i nuovi movimenti.  
6. Allineare stimoli carico/recupero e messaggi Evera al livello.

### Fase C — Audio immersivo
7. Traccia musicale unica loop + preferenze volume indipendenti + ducking.  
8. QA Safari/iPhone/Android/PWA su unlock audio.

### Fase D — Progressi & fiducia dati
9. Hardening Progressi (QA E2E filtri, edge empty, dual session).  
10. Eventuale raffinamento regole lavoro muscolare.

### Fase E — Corpo / lifestyle (dopo core training)
11. Misurazioni persistenti.  
12. Idratazione / proteine (se ancora in scope prodotto).

### Fase F — Affidabilità piattaforma
13. Strategia reminder (accettare limiti web **oppure** piano nativo/push — decisione esplicita).  
14. Validazione professionale sessioni prima di claim marketing.

---

## 15. Percentuali modulo (visione d’insieme)

| Area | % | Perché non 100 |
|------|---|----------------|
| Profilo / onboarding | 80 | QA multi-device limitata |
| Engine livelli | 70 | Overlap + UI + validation |
| Sessione guidata | 55 | Laterality + timer UI |
| Progressi | 85 | QA E2E incompleta |
| Reminder/PWA | 45 | Limiti OS / offline |
| Lifestyle (cibo/acqua/misure) | 5 | Quasi assente |
| Audio musica | 0 | Assente |
| **Prodotto MVP allenamento** | **~60** | Usabile in anteprima, non “chiuso” |

---

## 16. Conclusione

EverasFit **non** è fermo al solo Beginner sul motore: Intermediate e Advanced esistono e cambiano densità/alcuni esercizi.  
Tuttavia l’esperienza percepita può restare “uguale” per **riuso di immagini/ID** e **bug di copy UI**, e l’allenamento resta incompleto su **due lati** e su **visibilità del tempo** — esattamente i punti emersi dal test personale.

**Aggiornamento 11/12/2026:** Fase A implementata — report in `docs/phase-a-training-fixes-report.md`.  
**Aggiornamento 11/12/2026 (sera):** Fase B.1 (solo progettazione) — `docs/phase-b-level-differentiation.md` + piani Int/Adv + brief 20 immagini. Programmi non ancora modificati.  
**Prossimo passo:** approvazione composizioni B.1 → poi B.2 implementazione.

---

*Documento generato come deliverable di audit. Nessuna modifica applicativa effettuata in questa fase.*
