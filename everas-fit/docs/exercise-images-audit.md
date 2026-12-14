# Audit immagini esercizi — EverasFit (post Fase B.2)

**Data:** 14 dicembre 2026  
**Ambito:** catalogo + sessioni Beg/Int/Adv + asset WebP dopo integrazione B.2  
**Runtime:** Cloudflare Free invariato; profili/storico utenti non migrati

---

## 1. Riepilogo copertura

| Metrica | Valore |
|---------|--------|
| Esercizi nel catalogo | **73** |
| Con WebP mappato e presente | **73 (100%)** |
| Con immagine corretta (movimento + attrezzatura) | **73 (100%)** |
| Immagini mancanti (nessun file) | **0** |
| WebP orfani su disco | **0** |
| Chiavi in `READY_EXERCISE_IMAGE_KEYS` | **72** |
| imageKey uniche usate | **71** (+ `cooldown-stretch` ready ma non usata da esercizi) |

### Per campo `difficulty`

| Livello | Esercizi | Foto corrette | % |
|---------|----------|---------------|---|
| Beginner | 55 | 55 | 100% |
| Intermediate | 14 | 14 | 100% |
| Advanced | 4 | 4 | 100% |

### Per uso nelle sessioni (ID unici)

| Ciclo | ID unici | Note differenziazione |
|-------|----------|------------------------|
| Beginner | 44 | Baseline accessibile (chair squat, wall push-up, dead-bug easy, side plank ginocchia) |
| Intermediate | 52 | squat-touch, incline push, bridge march, RDL light, reverse lunge, dead-bug extended, Pallof, thread-the-needle, 90/90 |
| Advanced | 49 | floor push-up, split squat, RDL monopodalico, ponte unilaterale, dead-bug full, side plank piedi, farmer march |

---

## 2. Fase B.2 — 13 esercizi richiesti

| ID | IT | EN | Diff. | Attrezzi | Sessioni | imageKey | Foto OK |
|----|----|----|-------|----------|----------|----------|---------|
| ex-squat-touch-chair | Squat a tocco sedia | Chair-touch squat | intermediate | chair | Int 1 | squat-touch-chair | Sì |
| ex-incline-pushup-counter | Push-up inclinato | Incline push-up | intermediate | chair | Int 1,3,5,6 | incline-pushup-counter | Sì |
| ex-glute-bridge-march | Ponte glutei con marcia | Glute bridge march | intermediate | mat | Int 1,6 | glute-bridge-march | Sì |
| ex-db-rdl-light | RDL con manubri leggeri | Light dumbbell RDL | intermediate | dumbbells | Int 2,6 | db-rdl-light | Sì |
| ex-single-leg-glute-bridge | Ponte glutei unilaterale | Single-leg glute bridge | intermediate | mat | Int 2; Adv 2,5 | single-leg-glute-bridge | Sì |
| ex-reverse-lunge-support | Affondo indietro con supporto | Supported reverse lunge | intermediate | chair | Int 2,6; Adv 2 | reverse-lunge-support | Sì |
| ex-dead-bug-extended | Dead bug esteso | Extended dead bug | intermediate | mat | Int 4 | dead-bug-extended | Sì |
| ex-pallof-press-hold | Pallof press in tenuta | Pallof press hold | intermediate | **bands**+mat | Int 4,6; Adv 4,6 | pallof-press-hold | Sì |
| ex-thread-the-needle | Thread the needle | Thread the needle | intermediate | mat | Int 7; Adv 7 | thread-the-needle | Sì |
| ex-90-90-hip | Stretch anca 90/90 | 90/90 hip stretch | intermediate | mat | Int 7; Adv 7 | hip-90-90 | Sì |
| ex-single-leg-rdl-support | RDL monopodalico con supporto | Single-leg RDL with support | advanced | chair+mat | Adv 1,2,6 | single-leg-rdl-support | Sì |
| ex-dead-bug-full | Dead bug completo | Full dead bug | advanced | mat | Adv 4,6 | dead-bug-full | Sì |
| ex-side-plank-feet | Side plank sui piedi | Side plank on feet | advanced | mat | Adv 4 | side-plank-feet | Sì |

### Pallof / elastici

- `equipment` include `bands`.
- Se il profilo **non** ha `bands`, `pickVariant` sostituisce con `ex-standing-woodchop-light`.
- Test automatico: `intermediate-engine.test.ts` → “substitutes woodchop for Pallof when bands are missing”.

### Side plank

- `ex-side-plank-knees` → `side-plank-knees.webp` (Beginner / Intermediate)
- `ex-side-plank-feet` → `side-plank-feet.webp` (Advanced)
- Immagini **separate** e non condivise.

---

## 3. Verifica P0 (7 immagini correttive)

| File | Integrato | Esercizio | Senza manubri |
|------|-----------|-----------|---------------|
| soft-balance-sway.webp | Sì | ex-soft-balance-sway | N/A |
| dumbbell-row-bodyweight.webp | Sì | ex-db-row-bodyweight | Sì |
| dumbbell-curl-bodyweight.webp | Sì | ex-db-curl-bodyweight | Sì |
| lateral-raise-bodyweight.webp | Sì | ex-lateral-raise-bodyweight | Sì |
| seated-overhead-press-bodyweight.webp | Sì | ex-seated-overhead-press-bodyweight | Sì |
| suitcase-hold-bodyweight.webp | Sì | ex-suitcase-hold-bodyweight | Sì |
| side-plank-knees.webp | Sì | ex-side-plank-knees | N/A |

Condivisione legittima rimasta: `seated-leg-extension` (stesso movimento sedia con/senza carico).

---

## 4. Inventario per categoria (sintesi)

| Categoria | Esempi |
|-----------|--------|
| Riscaldamento | wu-march, shoulders, arms, hips, ankles, hinge-prep, step-touch, neck |
| Defaticamento | cd-chest, quad, hamstring, breath, figure-four, trap, spine, full-body soft |
| Mobilità | cat-cow, thoracic, thread-the-needle, hip-flexor, 90/90, world-greatest, soft-balance |
| Equilibrio / core | dead-bug easy/extended/full, bird-dog, side plank knees/feet, Pallof, suitcase, farmer march |
| Corpo libero | wall/knee/floor push-up, bridge, hinge, varianti BW |
| Manubri | row, curl, lateral raise, RDL light, kickback, half-kneeling press, farmer march |
| Elastici | Pallof press hold (solo con bands) |
| Sedia / supporti | sit-to-stand, squat-touch, reverse lunge, split squat, RDL support, incline push |

---

## 5. Standard fotografico (invariato)

Trainer bionda · outfit navy/teal/lilla · scarpe bianche · tappetino viola · set palestra (parete scura, piante, legno) · diptych iniziale/finale · 16:9 · 1024×576 preferito · WebP via `npm run optimize:images` · nessun testo/logo.

---

## 6. Immagini ancora da generare / sostituire

### Mancanti (file assenti per ID catalogo)

**Nessuna.**

### Da sostituire (contenuto errato)

**Nessuna P0/P1 aperta.**

### Qualità formato (opzionale P2 — aspect non 16:9)

Alcuni asset storici restano 1024×512 o 1024×682 (`hip-flexor-stretch`, `standing-hip-flexor`, cat-cow, thoracic, woodchop, ecc.). Non bloccano la copertura: candidati a ri-scatto/re-crop quando conviene.

### Asset ready non usato

- `cooldown-stretch.webp` — chiave ready, nessun esercizio collegato (fallback legacy).

---

## 7. Checklist funzionale B.2

| Controllo | Esito |
|-----------|--------|
| Catalogo + visuals.ts aggiornati | OK |
| Movimento / immagine / cue Evera allineati | OK (brief catalogo) |
| Laterality + cambio lato | OK (`laterality.ts` + test unilaterali) |
| Durata preferita utente | OK (`durationFit` invariato) |
| Storico / programmi esistenti | OK (solo slot template Int/Adv) |
| Cloudflare Free | OK |
| Pallof solo con elastici | OK + test |
| Plank ginocchia ≠ piedi | OK |
| P0 bodyweight senza manubri | OK |

---

## 8. Ordine lavoro residuo (non bloccante)

1. (Opzionale) Ri-scatti aspect ratio P2  
2. (Opzionale) Collegare o rimuovere `cooldown-stretch`  
3. Validazione professionale sessioni Int/Adv  

**Copertura fotografica corretta catalogo: 100% (73/73).**
