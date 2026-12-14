# Audit immagini esercizi — EverasFit

**Data:** 14 dicembre 2026  
**Ambito:** solo audit (nessuna modifica a Training Engine, nessuna cancellazione asset, nessun deploy)  
**Fonti:** `src/fitness/catalog/exercises.ts`, `src/fitness/catalog/beginner-extended.ts`, `src/fitness/visuals.ts`, sessioni beginner/intermediate/advanced, `public/placeholders/exercises/`  
**Obiettivo:** 100% copertura fotografica corretta dell’intero catalogo

---

## 1. Inventario catalogo

### 1.1 Totali

| Voce | N |
|------|---|
| Esercizi nel catalogo (`EXERCISE_CATALOG`) | **60** |
| Chiavi `ExerciseImageKey` in `visuals.ts` | **54** |
| Chiavi in `READY_EXERCISE_IMAGE_KEYS` | **54** |
| File WebP su disco | **63** |
| File SVG legacy (tutti con WebP gemello) | **15** |
| Sessioni beginner / intermediate / advanced | 7 / 7 / 7 |

> Il catalogo è tipizzato soprattutto `difficulty: "beginner"` (55), con 4 intermediate e 1 advanced. Intermediate/Advanced **riusano** gli stessi ID in sessione con volume diverso: la copertura “per livello di allenamento” sotto usa sia il campo `difficulty` sia l’uso nelle sessioni.

### 1.2 Per fase

| Fase | N | ID |
|------|---|-----|
| Riscaldamento (`warmup`) | 8 | `wu-march-place`, `wu-shoulder-circles`, `wu-arm-mobility`, `wu-hip-mobility`, `wu-ankle-mobility`, `wu-hinge-prep`, `wu-step-touch`, `wu-neck-release` |
| Main | 44 | (resto del catalogo) |
| Defaticamento (`cooldown`) | 8 | `cd-chest-open`, `cd-quad-stretch`, `cd-hamstring-hinge`, `cd-breathing`, `cd-figure-four`, `cd-upper-trap-stretch`, `cd-gentle-spine-stretch`, `cd-full-body-soft-stretch` |

### 1.3 Per attrezzatura (tag catalogo; un esercizio può avere più tag)

| Attrezzatura | Occorrenze tag | Note |
|--------------|----------------|------|
| Corpo libero / `none` | 22 | Include varianti BW e mobilità |
| Sedia / `chair` | 27 | Molto presente in Beginner |
| Tappetino / `mat` | 18 | |
| Manubri / `dumbbells` | 8 | |
| Parete / `wall` | 4 | |
| Supporto / `support` | 2 | |
| **Elastici / `bands`** | **0** | Non esiste `bands` in `EquipmentId` del catalogo fitness. Asset Pallof con elastico è su disco ma **non catalogato**. |

### 1.4 Mobilità / equilibrio (raggruppamento funzionale)

**Mobilità (warmup + main + cooldown correlati):**  
`wu-arm-mobility`, `wu-hip-mobility`, `wu-ankle-mobility`, `wu-neck-release`, `ex-cat-cow`, `ex-seated-cat-cow`, `ex-thoracic-opener`, `ex-seated-thoracic-opener`, `ex-hip-flexor-stretch`, `ex-standing-hip-flexor`, `ex-world-greatest-modified`, `ex-standing-world-greatest-mod`, `ex-ankle-circles-seated`, stretch cooldown (`cd-*`).

**Equilibrio / core stabilità:**  
`ex-dead-bug-easy`, `ex-bird-dog`, `ex-single-leg-balance-support`, `ex-side-plank-knees`, `ex-pelvic-tilt`, `ex-suitcase-hold` (+ BW), `ex-standing-woodchop-light`, `ex-soft-balance-sway`, `ex-db-farmer-march`.

### 1.5 Inventario completo (ID → immagine)

| ID | IT | EN | Diff. | Fase | Equipment | imageKey | File OK |
|----|----|----|-------|------|-----------|----------|---------|
| wu-march-place | Marcia sul posto | March in place | beginner | warmup | none | warmup-march | Sì |
| wu-shoulder-circles | Circonduzioni delle spalle | Shoulder circles | beginner | warmup | none | warmup-shoulders | Sì |
| wu-arm-mobility | Mobilità delle braccia | Arm mobility | beginner | warmup | none | warmup-arms | Sì |
| wu-hip-mobility | Mobilità delle anche | Hip mobility | beginner | warmup | chair+none | warmup-hips | Sì |
| wu-ankle-mobility | Mobilità delle caviglie | Ankle mobility | beginner | warmup | chair+none | warmup-ankles | Sì |
| wu-hinge-prep | Prep hinge a corpo libero | Bodyweight hinge prep | beginner | warmup | none | standing-hip-hinge | Sì (condivisa) |
| wu-step-touch | Step-touch | Step touch | beginner | warmup | none | step-touch | Sì |
| wu-neck-release | Rilascio collo | Neck release | beginner | warmup | none+chair | neck-release | Sì |
| ex-chair-squat | Squat alla sedia | Chair squat | beginner | main | chair | squat-chair | Sì |
| ex-wall-pushup | Push-up alla parete | Wall push-up | beginner | main | wall | wall-pushup | Sì |
| ex-knee-pushup | Push-up sulle ginocchia | Knee push-up | intermediate | main | mat | knee-pushup | Sì |
| ex-floor-pushup | Push-up a terra | Floor push-up | advanced | main | mat | floor-pushup | Sì |
| ex-db-row | Rematore con manubri | Dumbbell row | beginner | main | dumbbells+chair | dumbbell-row | Sì |
| ex-db-row-bodyweight | Rematore senza pesi | Bodyweight row pattern | beginner | main | none | dumbbell-row | **No — condivide foto con manubrio** |
| ex-db-curl | Curl con manubri | Dumbbell curl | beginner | main | dumbbells | dumbbell-curl | Sì |
| ex-db-curl-bodyweight | Curl senza pesi | Bodyweight curl pattern | beginner | main | none | dumbbell-curl | **No — condivide foto con manubrio** |
| ex-lateral-raise | Sollevamenti laterali | Lateral raise | beginner | main | dumbbells | lateral-raise | Sì |
| ex-lateral-raise-bodyweight | Sollevamenti laterali senza pesi | Bodyweight lateral raise | beginner | main | none | lateral-raise | **No — condivide foto con manubrio** |
| ex-glute-bridge | Ponte glutei | Glute bridge | beginner | main | mat | glute-bridge | Sì |
| ex-calf-raise-support | Sollevamento sulle punte | Supported calf raise | beginner | main | support+chair | calf-raise | Sì |
| ex-dead-bug-easy | Dead bug semplificato | Simplified dead bug | beginner | main | mat | dead-bug | Sì (B.2 aggiornata) |
| ex-standing-hip-hinge | Hip hinge in piedi | Standing hip hinge | beginner | main | none | standing-hip-hinge | Sì |
| ex-seated-leg-extension | Estensione gamba da seduta | Seated leg extension | beginner | main | chair | seated-leg-extension | Sì |
| ex-seated-leg-extension-bodyweight | Estensione gamba senza carico | Seated leg extension BW | beginner | main | chair | seated-leg-extension | Sì (condivisione legittima) |
| ex-sit-to-stand | Sit-to-stand | Sit to stand | beginner | main | chair | sit-to-stand | Sì |
| ex-side-lying-abduction | Abduzione anca laterale | Side-lying hip abduction | beginner | main | mat | side-lying-abduction | Sì |
| ex-scapular-retraction | Retrazione scapolare | Scapular retraction | beginner | main | none | scapular-retraction | Sì |
| ex-seated-overhead-press-light | Press overhead seduto | Seated overhead press light | beginner | main | chair+dumbbells | seated-overhead-press | Sì |
| ex-seated-overhead-press-bodyweight | Press overhead senza pesi | Seated OH press BW | beginner | main | chair | seated-overhead-press | **No — condivide foto con manubri** |
| ex-bird-dog | Bird dog | Bird dog | beginner | main | mat | bird-dog | Sì |
| ex-single-leg-balance-support | Equilibrio monopodalico + reach | Single-leg balance reach | beginner | main | chair+mat | single-leg-balance | Sì (B.2) |
| ex-seated-posture-scapular | Postura seduta scapolare | Seated posture scapular | beginner | main | chair | seated-posture-scapular | Sì |
| ex-side-plank-knees | Side plank | Side plank | beginner | main | mat | side-plank-knees | **Mismatch ID/foto (piedi, non ginocchia)** |
| ex-pelvic-tilt | Pelvic tilt | Pelvic tilt | beginner | main | mat | pelvic-tilt | Sì |
| ex-suitcase-hold | Suitcase hold | Suitcase hold | beginner | main | dumbbells | suitcase-hold | Sì |
| ex-suitcase-hold-bodyweight | Suitcase hold senza carico | Suitcase hold BW | beginner | main | none | suitcase-hold | **No — condivide foto con manubrio** |
| ex-low-step-up | Step-up basso | Low step-up | beginner | main | none | low-step-up | Sì |
| ex-standing-woodchop-light | Woodchop in piedi | Standing woodchop light | beginner | main | none | standing-woodchop | Sì |
| ex-cat-cow | Cat-cow | Cat cow | beginner | main | mat | cat-cow | Sì |
| ex-seated-cat-cow | Cat-cow da seduta | Seated cat cow | beginner | main | chair | seated-cat-cow | Sì |
| ex-thoracic-opener | Apertura toracica | Thoracic opener | beginner | main | mat | thoracic-opener | Sì |
| ex-seated-thoracic-opener | Apertura toracica da seduta | Seated thoracic opener | beginner | main | chair | seated-thoracic-opener | Sì |
| ex-hip-flexor-stretch | Stretch flessori anca | Hip flexor stretch | beginner | main | mat | hip-flexor-stretch | Sì |
| ex-standing-hip-flexor | Stretch flessori in piedi | Standing hip flexor | beginner | main | chair+wall | standing-hip-flexor | Sì |
| ex-world-greatest-modified | World's greatest modificato | World's greatest modified | beginner | main | mat | world-greatest-modified | Sì |
| ex-standing-world-greatest-mod | Apertura in affondo in piedi | Standing WG modified | beginner | main | chair+wall | standing-world-greatest-mod | Sì |
| ex-ankle-circles-seated | Circonduzioni caviglia | Seated ankle circles | beginner | main | chair | ankle-circles-seated | Sì |
| ex-soft-balance-sway | Oscillazione soft | Soft balance sway | beginner | main | none+wall+chair | soft-balance-sway | **No — movimento sbagliato** |
| ex-assisted-split-squat | Split squat con supporto | Assisted split squat | beginner | main | chair+mat | assisted-split-squat | Sì (B.2) |
| ex-tricep-kickback | Kickback tricipiti | Dumbbell triceps kickback | intermediate | main | dumbbells+chair | tricep-kickback | Sì (B.2) |
| ex-half-kneeling-db-press | Military press half-kneeling | Half-kneeling DB press | intermediate | main | dumbbells+mat | half-kneeling-db-press | Sì (B.2) |
| ex-db-farmer-march | Marcia con manubri | Dumbbell farmer march | intermediate | main | dumbbells+mat | db-farmer-march | Sì (B.2) |
| cd-chest-open | Apertura del petto | Chest opener | beginner | cooldown | none | cooldown-chest | Sì |
| cd-quad-stretch | Allungamento coscia ant. | Gentle quad stretch | beginner | cooldown | chair+support | cooldown-quad | Sì |
| cd-hamstring-hinge | Allungamento posteriori | Gentle hamstring stretch | beginner | cooldown | chair+none | cooldown-hamstring | Sì |
| cd-breathing | Respirazione di chiusura | Closing breathwork | beginner | cooldown | none+chair | cooldown-breath | Sì |
| cd-figure-four | Stretch figure-4 | Figure-four glute stretch | beginner | cooldown | mat+chair | figure-four-stretch | Sì |
| cd-upper-trap-stretch | Stretch trapezio | Upper trap stretch | beginner | cooldown | none | upper-trap-stretch | Sì |
| cd-gentle-spine-stretch | Stretch colonna | Gentle spine stretch | beginner | cooldown | mat+chair | gentle-spine-stretch | Sì |
| cd-full-body-soft-stretch | Stretch total body soft | Full body soft stretch | beginner | cooldown | none+chair | full-body-soft-stretch | Sì |

### 1.6 Esercizi in catalogo ma fuori dalle 21 sessioni

Solo varianti / standing-seated alternate (fallback engine):  
`ex-db-row-bodyweight`, `ex-db-curl-bodyweight`, `ex-lateral-raise-bodyweight`, `ex-seated-leg-extension-bodyweight`, `ex-seated-overhead-press-bodyweight`, `ex-suitcase-hold-bodyweight`, `ex-seated-cat-cow`, `ex-seated-thoracic-opener`, `ex-standing-hip-flexor`, `ex-standing-world-greatest-mod`.

---

## 2. Verifica immagini

### 2.1 Controlli automatici

| Controllo | Esito |
|-----------|--------|
| Riferimenti a file inesistenti | **0** — ogni `EXERCISE_IMAGE_PATHS` ha WebP su disco |
| `PREVIEW_FALLBACK` | vuoto |
| `assetReady` false | **0** / 60 |
| Chiavi in visuals senza WebP | **0** |
| File non WebP usati dal catalogo | **0** (solo SVG legacy residuali) |
| WebP orfani (su disco, non in `visuals.ts`) | **9** |
| Chiave ready non usata da alcun esercizio | `cooldown-stretch` |
| Duplicati di imageKey intenzionali | 7 gruppi (vedi sotto) |

### 2.2 Condivisioni imageKey

| imageKey | Esercizi | Giudizio |
|----------|----------|----------|
| `standing-hip-hinge` | `wu-hinge-prep`, `ex-standing-hip-hinge` | OK — stesso pattern hinge |
| `seated-leg-extension` | extension + BW | OK — stesso movimento sedia, senza carico evidente |
| `dumbbell-row` | row DB + BW | **Da sostituire** per BW |
| `dumbbell-curl` | curl DB + BW | **Da sostituire** per BW |
| `lateral-raise` | raise DB + BW | **Da sostituire** per BW |
| `seated-overhead-press` | press DB + BW | **Da sostituire** per BW |
| `suitcase-hold` | hold DB + BW | **Da sostituire** per BW |

### 2.3 Immagini da sostituire (contenuto errato / mismatch)

1. **`soft-balance-sway.webp`** — il catalogo chiede oscillazione con piedi a terra; la foto mostra abduzione laterale della gamba. Set anche fuori standard (pavimento legno chiaro / arredi diversi).
2. **`side-plank-knees.webp`** — ID e nome file implicano ginocchia; la foto B.2 mostra side plank **sui piedi**. Il copy permette entrambe le regressioni, ma key/file mentono.
3. Varianti BW che mostrano manubri (5 esercizi sopra).

### 2.4 Formato vs standard 1024×576 (16:9)

| Stato | N | File |
|-------|---|------|
| Esatto 1024×576 | 49 | maggioranza |
| Quasi 16:9 (1024×577) | 2 | `gentle-spine-stretch`, `pelvic-tilt` |
| 2:1 (1024×512) | 10 | `ankle-circles-seated`, `cat-cow`, `full-body-soft-stretch`, `seated-cat-cow`, `seated-thoracic-opener`, `soft-balance-sway`, `standing-woodchop`, `standing-world-greatest-mod`, `thoracic-opener`, `world-greatest-modified` |
| ~3:2 (1024×682) | 2 | `hip-flexor-stretch`, `standing-hip-flexor` |

Le 12 fuori 16:9 sono **candidati a ri-scatto/re-crop**, non “mancanti”. Priorità sotto a contenuto errato.

### 2.5 WebP presenti ma non usati (orfani)

| File | Piano Fase B (`new-exercise-images-required.md`) | In catalogo? |
|------|--------------------------------------------------|--------------|
| `squat-touch-chair.webp` | #1 `ex-squat-touch-chair` | No |
| `incline-pushup-counter.webp` | #2 | No |
| `glute-bridge-march.webp` | #3 | No |
| `db-rdl-light.webp` | #4 | No |
| `single-leg-glute-bridge.webp` | #5 | No |
| `reverse-lunge-support.webp` | #6 | No |
| `dead-bug-extended.webp` | #7 | No (sessioni usano `ex-dead-bug-easy`) |
| `pallof-press-hold.webp` | #8 (elastico) | No |
| `thread-the-needle.webp` | #9 | No |

Queste **non richiedono nuova generazione**: vanno collegate quando si espande il catalogo Int/Adv. Verificate presenti e in stile EverasFit.

### 2.6 Verifica Fase B.2 — elenco 21 (senza presumere integrazione)

| # | File previsto | Stato file | Stato integrazione catalogo/sessioni |
|---|---------------|------------|--------------------------------------|
| 1 | squat-touch-chair | WebP orfano | Non catalogato |
| 2 | incline-pushup-counter | WebP orfano | Non catalogato |
| 3 | glute-bridge-march | WebP orfano | Non catalogato |
| 4 | db-rdl-light | WebP orfano | Non catalogato |
| 5 | single-leg-glute-bridge | WebP orfano | Non catalogato |
| 6 | reverse-lunge-support | WebP orfano | Non catalogato |
| 7 | dead-bug-extended | WebP orfano | Non catalogato |
| 8 | pallof-press-hold | WebP orfano | Non catalogato |
| 9 | thread-the-needle | WebP orfano | Non catalogato |
| 10 | hip-90-90 | **File assente** | Non catalogato |
| 11 | db-triceps-kickback | Come `tricep-kickback.webp` | `ex-tricep-kickback` ✅ |
| 12 | split-squat-support | Come `assisted-split-squat.webp` | `ex-assisted-split-squat` ✅ |
| 13 | knee-pushup | `knee-pushup.webp` | `ex-knee-pushup` ✅ |
| 14 | full-pushup | Come `floor-pushup.webp` | `ex-floor-pushup` ✅ |
| 15 | single-arm-db-row | Come `dumbbell-row.webp` | `ex-db-row` ✅ |
| 16 | single-leg-rdl-support | **File assente** | Non catalogato (non confondere con `single-leg-balance`) |
| 17 | half-kneeling-press | Come `half-kneeling-db-press.webp` | `ex-half-kneeling-db-press` ✅ |
| 18 | dead-bug-full | **File assente** | Non catalogato |
| 19 | side-plank-feet-short | Assente come nome; foto piedi su `side-plank-knees.webp` | Solo `ex-side-plank-knees` (naming errato) |
| 20 | single-leg-reach-support | Come `single-leg-balance.webp` | `ex-single-leg-balance-support` ✅ |
| 21 | farmer-march-inplace | Come `db-farmer-march.webp` | `ex-db-farmer-march` ✅ |

**Sintesi B.2:** 9 asset pronti ma non collegati; 8 collegati (con rename); 3 file ancora assenti (`hip-90-90`, `single-leg-rdl-support`, `dead-bug-full`); 1 caso naming (`side-plank-feet` vs `side-plank-knees`).

---

## 3. Standard fotografico EverasFit (da rispettare per ogni nuovo scatto)

- Stessa trainer bionda, coda/ponytail  
- Canotta blu scuro con dettagli lilla / verde acqua (o set coordinato già in uso)  
- Leggings coordinati, scarpe bianche  
- Tappetino viola  
- Ambientazione: parete scura, piante, pannelli legno, rack manubri  
- Due posizioni affiancate: iniziale | finale  
- Formato orizzontale **16:9**, preferito **1024 × 576**  
- Nessun testo, freccia, logo, watermark  
- Export finale **WebP** via `npm run optimize:images`  
- Path: `public/placeholders/exercises/{imageKey}.webp`  
- Registrazione in `visuals.ts` (`ExerciseImageKey` + `READY_EXERCISE_IMAGE_KEYS` + `EXERCISE_IMAGE_PATHS`)

---

## 4. Immagini ancora da generare / sostituire (elenco prioritario)

Solo voci che richiedono **nuovo scatto** (o ri-scatto). Numerazione unica, senza duplicati.  
Le 9 orfane B.2 **non** sono in questo elenco.

### Priorità P0 — errore di contenuto (catalogo attuale)

#### 1. `ex-soft-balance-sway` — Oscillazione soft in equilibrio / Soft balance sway

| Campo | Valore |
|-------|--------|
| Livello | Beginner (sessioni Intermediate/Advanced mobilità) |
| File WebP | `soft-balance-sway.webp` |
| Attrezzatura | Nessuna (opzionale sedia/parete per appoggio leggero) |
| Posizione iniziale | In piedi sul tappetino viola, piedi alla larghezza delle anche, braccia rilassate ai fianchi, sguardo avanti. Entrambi i piedi restano a contatto col suolo. |
| Posizione finale | Stesso setup: piccolo trasferimento di peso in avanti (o laterale), talloni/avampiedi ancora a terra, busto eretto. **Non** sollevare una gamba in abduzione. |
| Inquadratura | Frontale 3/4, piedi e tappetino interi |
| Priorità | **P0** |
| Motivo | Foto attuale = lateral leg raise; set non standard |

#### 2. `ex-db-row-bodyweight` — Rematore senza pesi / Bodyweight row pattern

| Campo | Valore |
|-------|--------|
| Livello | Beginner (variante no-equipment) |
| File WebP | `dumbbell-row-bodyweight.webp` (nuova key consigliata) |
| Attrezzatura | Nessuna (mano anteriore su sedia ok) |
| Posizione iniziale | Busto inclinato, schiena lunga, una mano sulla sedia, braccio di lavoro disteso verso il pavimento **a mano vuota** (pugno rilassato o aperta). |
| Posizione finale | Gomito portato indietro verso l’anca, scapola retratta, ancora senza manubrio. |
| Inquadratura | Laterale lato braccio di lavoro |
| Priorità | **P0** |
| Motivo | Oggi riusa `dumbbell-row.webp` con manubrio |

#### 3. `ex-db-curl-bodyweight` — Curl senza pesi / Bodyweight curl pattern

| Campo | Valore |
|-------|--------|
| Livello | Beginner |
| File WebP | `dumbbell-curl-bodyweight.webp` |
| Attrezzatura | Nessuna |
| Posizione iniziale | In piedi, gomiti al corpo, avambracci lungo i fianchi, mani vuote (pugno soft). |
| Posizione finale | Flessione dei gomiti portando le mani verso le spalle, senza pesi. |
| Inquadratura | Frontale 3/4 |
| Priorità | **P0** |

#### 4. `ex-lateral-raise-bodyweight` — Sollevamenti laterali senza pesi / Bodyweight lateral raise

| Campo | Valore |
|-------|--------|
| Livello | Beginner |
| File WebP | `lateral-raise-bodyweight.webp` |
| Attrezzatura | Nessuna |
| Posizione iniziale | In piedi, braccia lungo i fianchi, mani vuote. |
| Posizione finale | Braccia aperte lateralmente fino all’altezza delle spalle (o poco sotto), palmi verso il basso, senza manubri. |
| Inquadratura | Frontale |
| Priorità | **P0** |

#### 5. `ex-seated-overhead-press-bodyweight` — Press overhead seduto senza pesi / Seated overhead press bodyweight

| Campo | Valore |
|-------|--------|
| Livello | Beginner |
| File WebP | `seated-overhead-press-bodyweight.webp` |
| Attrezzatura | Sedia |
| Posizione iniziale | Seduta eretta, mani all’altezza delle spalle (come se tenesse manubri ma **senza pesi**), gomiti sotto le mani. |
| Posizione finale | Braccia distese verso l’alto sopra la testa, senza carichi. |
| Inquadratura | Frontale 3/4, sedia intera |
| Priorità | **P0** |

#### 6. `ex-suitcase-hold-bodyweight` — Suitcase hold senza carico / Suitcase hold bodyweight

| Campo | Valore |
|-------|--------|
| Livello | Beginner |
| File WebP | `suitcase-hold-bodyweight.webp` |
| Attrezzatura | Nessuna |
| Posizione iniziale | In piedi eretta, un braccio lungo il fianco come se tenesse una valigia, mano vuota, spalle basse. |
| Posizione finale | Stessa postura in hold (isometria): tronco anti-inclinazione, senza manubrio. Opzionale secondo frame con cambio lato. |
| Inquadratura | Frontale 3/4 |
| Priorità | **P0** |

#### 7. `ex-side-plank-knees` — Side plank (ginocchia) / Side plank on knees

| Campo | Valore |
|-------|--------|
| Livello | Beginner (+ Int/Adv) |
| File WebP | `side-plank-knees.webp` (sostituire) **oppure** rinominare l’attuale in `side-plank-feet.webp` e creare questa |
| Attrezzatura | Tappetino |
| Posizione iniziale | Sul fianco, avambraccio a terra (gomito sotto spalla), **ginocchia piegate** impilate, fianchi a terra, mano libera sul fianco. |
| Posizione finale | Bacino sollevato: linea testa–anche–ginocchia; ginocchia restano a terra (regressione). |
| Inquadratura | Frontale / 3/4 lungo il corpo |
| Priorità | **P0** |
| Motivo | Foto attuale = piedi stack; allineare ID e copy Beginner |

> Se si preferisce tenere la foto piedi: creare key `side-plank-feet`, aggiornare catalogo Advanced, e scattare comunque la versione ginocchia per Beginner. In entrambi i casi serve **almeno uno** scatto ginocchia.

---

### Priorità P1 — gap Fase B.2 ancora senza file (per espansione Int/Adv)

#### 8. `ex-90-90-hip` (previsto) — Stretch anca 90/90 / 90/90 hip stretch

| Campo | Valore |
|-------|--------|
| Livello | Intermediate + Advanced |
| File WebP | `hip-90-90.webp` |
| Attrezzatura | Tappetino |
| Posizione iniziale | Seduta a terra in 90/90 (ginocchio anteriore e posteriore a ~90°), busto alto. |
| Posizione finale | Lieve hinge del busto sul fianco anteriore, schiena lunga, senza collasso. |
| Inquadratura | Alto 3/4 frontale |
| Priorità | **P1** |

#### 9. `ex-single-leg-rdl-support` (previsto) — RDL monopodalico con supporto / Single-leg RDL with support

| Campo | Valore |
|-------|--------|
| Livello | Advanced |
| File WebP | `single-leg-rdl-support.webp` |
| Attrezzatura | Sedia (± manubrio leggero opzionale; preferire 1 manubrio leggero se distinto da reach) |
| Posizione iniziale | In piedi su una gamba, mano leggera sulla sedia, altra mano con manubrio (o vuota), gamba libera leggermente dietro. |
| Posizione finale | Hip hinge: busto verso il pavimento, gamba libera estesa indietro, schiena neutra, supporto sedia. |
| Inquadratura | Laterale puro |
| Priorità | **P1** |
| Nota | Non riusare `single-leg-balance.webp` (è un reach Warrior-III-like, non RDL caricato) |

#### 10. `ex-dead-bug-full` (previsto) — Dead bug completo / Full dead bug

| Campo | Valore |
|-------|--------|
| Livello | Advanced |
| File WebP | `dead-bug-full.webp` |
| Attrezzatura | Tappetino |
| Posizione iniziale | Supina, braccia a soffitto, gambe tabletop 90°. |
| Posizione finale | Braccio e gamba controlaterali **quasi a terra** (tallone e mano vicini al mat) senza perdere la lombare a terra. ROM chiaramente > `dead-bug` e `dead-bug-extended`. |
| Inquadratura | Laterale / 3/4 alto |
| Priorità | **P1** |

---

### Priorità P2 — ri-scatto formato 16:9 (stesso esercizio, aspect corretto)

Ri-scattare o re-crop a **1024×576** mantenendo lo stesso movimento. Se il re-crop non taglia arti/attrezzi, basta ottimizzazione; altrimenti nuovo scatto.

| # | ID esercizio | File | Problema attuale |
|---|--------------|------|------------------|
| 11 | ex-hip-flexor-stretch | hip-flexor-stretch.webp | 1024×682 (~3:2) |
| 12 | ex-standing-hip-flexor | standing-hip-flexor.webp | 1024×682 (~3:2) |
| 13 | ex-ankle-circles-seated | ankle-circles-seated.webp | 1024×512 (2:1) |
| 14 | ex-cat-cow | cat-cow.webp | 1024×512 |
| 15 | cd-full-body-soft-stretch | full-body-soft-stretch.webp | 1024×512 |
| 16 | ex-seated-cat-cow | seated-cat-cow.webp | 1024×512 |
| 17 | ex-seated-thoracic-opener | seated-thoracic-opener.webp | 1024×512 |
| 18 | ex-standing-woodchop-light | standing-woodchop.webp | 1024×512 |
| 19 | ex-standing-world-greatest-mod | standing-world-greatest-mod.webp | 1024×512 |
| 20 | ex-thoracic-opener | thoracic-opener.webp | 1024×512 |
| 21 | ex-world-greatest-modified | world-greatest-modified.webp | 1024×512 |

> `#1 soft-balance` in P0 sostituisce già anche il 2:1 di `soft-balance-sway`.

---

## 5. Riepilogo copertura

### 5.1 Catalogo (60 esercizi)

| Metrica | N | % |
|---------|---|---|
| Totale esercizi | 60 | 100% |
| Con file WebP mappato e presente | 60 | **100%** |
| Con immagine **corretta** (movimento + attrezzatura coerenti) | **53** | **88,3%** |
| Con immagine da sostituire (contenuto) | **7** | 11,7% |
| Con soli problemi di aspect ratio (ma contenuto ok) | 11* | — |
| Immagini mancanti (nessun file) per ID catalogo | **0** | 0% |

\* Escluso `soft-balance-sway` già in “da sostituire”; inclusa la lista P2.

**Dettaglio “da sostituire” (7):**  
`ex-soft-balance-sway`, `ex-db-row-bodyweight`, `ex-db-curl-bodyweight`, `ex-lateral-raise-bodyweight`, `ex-seated-overhead-press-bodyweight`, `ex-suitcase-hold-bodyweight`, `ex-side-plank-knees`.

### 5.2 Per campo `difficulty` del catalogo

| Livello | Esercizi | File presente | Contenuto corretto | % corretto |
|---------|----------|---------------|--------------------|------------|
| Beginner | 55 | 55 | 48 | **87,3%** |
| Intermediate | 4 | 4 | 4 | **100%** |
| Advanced | 1 | 1 | 1 | **100%** |

### 5.3 Per uso nelle sessioni (ID unici referenziati)

| Ciclo | ID unici | File presente | Nota |
|-------|----------|---------------|------|
| Beginner 7 sessioni | 44 | 44 (100%) | Alcune immagini condivise/errate tra i 7 da sostituire |
| Intermediate 7 sessioni | 46 | 46 (100%) | Stesso pool; non usa ancora gli orfani B.2 |
| Advanced 7 sessioni | 43 | 43 (100%) | Idem |

### 5.4 Asset disco vs catalogo

| Voce | N |
|------|---|
| WebP totali su disco | 63 |
| Path in `EXERCISE_IMAGE_PATHS` (tutti con file) | 54 |
| Chiavi in `READY_EXERCISE_IMAGE_KEYS` | 54 |
| imageKey uniche usate dal catalogo | 53 |
| Key ready non usata da esercizi | 1 — `cooldown-stretch` |
| WebP orfani (non in `visuals.ts`) | 9 |
| SVG legacy (con WebP gemello) | 15 |

### 5.5 Copertura complessiva “corretta” (target 100%)

| | |
|--|--|
| Copertura file | **100%** (60/60) |
| Copertura fotografica **corretta** | **88,3%** (53/60) |
| Gap a 100% corretto sul catalogo attuale | **7 scatti P0** |
| Gap piano B.2 (file mancanti futuri) | **3 scatti P1** |
| Gap qualità formato | **11 ri-scatti P2** (opzionali ma consigliati) |

---

## 6. Ordine di lavoro consigliato (una alla volta)

1. soft-balance-sway  
2. dumbbell-row-bodyweight  
3. dumbbell-curl-bodyweight  
4. lateral-raise-bodyweight  
5. seated-overhead-press-bodyweight  
6. suitcase-hold-bodyweight  
7. side-plank-knees (vera versione ginocchia)  
8. hip-90-90  
9. single-leg-rdl-support  
10. dead-bug-full  
11–21. ri-scatti aspect ratio (lista P2)

**Non generare di nuovo** le 9 orfane B.2: sono già su disco; vanno solo catalogate/collegate in un passo codice successivo (fuori da questo audit).

---

## 7. Note operative

- Dopo ogni batch: `npm run optimize:images`, poi aggiornare `visuals.ts` + `imageKey` negli esercizi.  
- SVG in `public/placeholders/exercises/*.svg` sono residui; il runtime usa solo WebP.  
- Elastici: unico asset Pallof; manca ancora `bands` come `EquipmentId` catalogo.  
- Sessioni Int/Adv non usano ancora squat-touch, incline push-up, RDL, reverse lunge, glute-bridge-march, Pallof, thread-the-needle, dead-bug-extended: copertura sessioni “differenziata” Fase B resta incompleta a livello di selezione esercizi (non di file orphan).

---

*Fine audit iniziale.*

---

## 8. Aggiornamento P0 (14/12/2026)

Integrate le 7 foto corrette (varianti a corpo libero + side plank ginocchia + soft-balance-sway). P0 catalogo chiusa.

## 9. Batch sostituzioni + P1 asset (14/12/2026)

Sostituite/aggiornate in WebP e registrate in `visuals.ts`:

| File | Catalogo attuale |
|------|------------------|
| `single-leg-balance.webp` | `ex-single-leg-balance-support` |
| `db-farmer-march.webp` | `ex-db-farmer-march` |
| `floor-pushup.webp` | `ex-floor-pushup` |
| `knee-pushup.webp` | `ex-knee-pushup` |
| `tricep-kickback.webp` | `ex-tricep-kickback` |
| `assisted-split-squat.webp` | `ex-assisted-split-squat` |
| `dumbbell-row.webp` | `ex-db-row` |
| `half-kneeling-db-press.webp` | `ex-half-kneeling-db-press` |
| `side-plank-feet.webp` | pronto (Advanced futuro) |
| `single-leg-rdl-support.webp` | pronto (P1, esercizio non ancora in catalogo) |
| `dead-bug-full.webp` | pronto (P1) |
| `dead-bug-extended.webp` | pronto (P1) |
| `thread-the-needle.webp` | pronto (P1) |
| `hip-90-90.webp` | pronto (P1) |
| `pallof-press-hold.webp` | pronto (P1, elastico) |

P1 file gap chiuso; collegamento sessioni Int/Adv resta passo codice successivo.
