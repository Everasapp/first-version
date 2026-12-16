# Audit difficoltà livelli — EverasFit (analisi sola, pre-implementazione)

**Data:** 14 dicembre 2026  
**Ambito:** 21 sessioni (7× Beginner / Intermediate / Advanced), catalogo, Adaptive Training Engine  
**Vincoli rispettati:** nessun cambio codice, nessuna rigenerazione programmi utente, nessun deploy  
**Runtime:** Cloudflare Free invariato  

---

## Verdetto

La differenziazione **esiste nei template** (soprattutto Intermediate vs Beginner dopo B.2), ma **Advanced non è ancora un percorso davvero avanzato** per tre ragioni strutturali:

1. **Nei blocchi main Advanced restano molti esercizi di catalogo `difficulty: beginner`** (rematore/curl/lateral raise, ponte bilaterale, sit-to-stand, woodchop, equilibrio assistito, calf raise, bird-dog, pelvic tilt, soft balance, ecc.).
2. **Senza manubri / elastici** `pickVariant` sostituisce sistematicamente i pattern “caricati” con **varianti bodyweight Beginner** (o addirittura con equilibrio assistito / woodchop / press seduto leggero).
3. **`durationFit`** con preferenza 30–35 min **taglia serie (spesso 3→1) e accessori**, quindi anche gli esercizi Advanced “veri” arrivano con volume troppo basso e sembrano facili.

Età e menopausa **non** declassano il livello né riducono serie/ripetizioni per età; possono però **aggiungere** complementi Beginner (equilibrio assistito, sit-to-stand su core, stretch) e spostare la mobilità su traccia standing — effetto collaterale di “ammorbidimento”, non un downgrade di livello.

Esercizi **esclusivi Advanced** nel main oggi: solo **5**  
`ex-assisted-split-squat`, `ex-floor-pushup`, `ex-single-leg-rdl-support`, `ex-dead-bug-full`, `ex-side-plank-feet`  
(nota: `assisted-split-squat` è ancora classificato `difficulty: beginner` nel catalogo).

---

## 1. Inventario completo delle 21 sessioni

Legenda volumi:

- Beginner: di solito **default catalogo** (tipicamente 1×8, rest 45–75s) se non overridden.
- Intermediate mainDefaults tipici: **2×10 rest 50** (S2: 3×10 rest 55; S6: 2×12 rest 40; core/mobility: override per slot).
- Advanced mainDefaults tipici: **3×12 rest 40** (S6: 3×12 rest 35; core/mobility: override per slot).
- Warmup/cooldown: quasi sempre 1 set a **durata** (45–60s), rest basso; **condivisi** tra i livelli.

Fallback engine rilevanti (vedi §3):

| Condizione | Effetto tipico |
|------------|----------------|
| Nessun manubrio (`loadScale = 0`) | Ogni esercizio con `suggestedLoadKg` → `simplifiedVariantId` (spesso BW beginner) |
| Nessun elastico | Pallof → woodchop |
| Durata preferita troppo corta vs stima template | Riduzione serie → rimozione accessori main → taglio warmup/cooldown |
| 50+ / menopausa + priorità | Può **inserire** equilibrio assistito / sit-to-stand (core) / stretch; non cambia il livello |

### 1.1 Beginner — 7 sessioni

#### B1 · Total Body A · main focus total-body

| Fase | Esercizio | Diff. catalogo | Muscoli | Attrezzi | Serie×rep / durata | Recupero |
|------|-----------|----------------|---------|----------|--------------------|----------|
| WU | Marcia sul posto | beginner | cardio, gambe | — | 60s | 15s |
| WU | Circonduzioni spalle | beginner | spalle | — | 45s | 10s |
| WU | Mobilità braccia | beginner | spalle | — | 45s | 10s |
| WU | Mobilità anche | beginner | mobilità, glutei | chair | 45s | 10s |
| WU | Mobilità caviglie | beginner | mobilità, polpacci | chair | 45s | 10s |
| Main | Squat alla sedia | beginner | gambe, glutei | chair | 1×8 | 75s |
| Main | Push-up alla parete | beginner | petto, spalle | wall | 1×8 | 75s |
| Main | Rematore con manubri | beginner | schiena | dumbbells, chair | 1×8 | 75s |
| Main | Curl con manubri | beginner | bicipiti | dumbbells | 1×8 | 60s |
| Main | Sollevamenti laterali | beginner | spalle | dumbbells | 1×8 | 60s |
| Main | Ponte glutei | beginner | glutei | mat | 1×8 | 60s |
| Main | Calf raise con appoggio | beginner | polpacci | support/chair | 1×8 | 45s |
| Main | Dead bug semplificato | beginner | core | mat | 1×8 | 60s |
| CD | Apertura petto / quad / hamstring / breath | beginner | mobilità | misti | 45–60s | 0–5s |

**Fallback tipici:** senza DB → rematore/curl/lateral BW.

#### B2 · Gambe e glutei

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Marcia, hip, ankle, hinge-prep | beginner | — | misti | 45–60s | 10–15s |
| Main | Squat alla sedia | beginner | gambe, glutei | chair | 1×8 | 75s |
| Main | Ponte glutei | beginner | glutei | mat | 1×8 | 60s |
| Main | Estensione gamba seduta | beginner | gambe | chair (+DB opz.) | 1×8 | 60s |
| Main | Calf raise appoggio | beginner | polpacci | support | 1×8 | 45s |
| Main | Abduzione anca laterale | beginner | glutei | mat | 1×8 | 45s |
| Main | Hip hinge in piedi | beginner | glutei, gambe | — | 1×8 | 60s |
| CD | Quad / hamstring / figure-4 / breath | beginner | mobilità | misti | 40–60s | 0–5s |

#### B3 · Upper Body

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Marcia, spalle, braccia | beginner | — | — | 45–60s | 10–15s |
| Main | Push-up parete | beginner | petto, spalle | wall | 1×8 | 75s |
| Main | Rematore DB | beginner | schiena | dumbbells | 1×8 | 75s |
| Main | Curl DB | beginner | bicipiti | dumbbells | 1×8 | 60s |
| Main | Lateral raise | beginner | spalle | dumbbells | 1×8 | 60s |
| Main | Retrazione scapolare | beginner | schiena | — | 1×10 | 45s |
| Main | Press overhead seduto leggero | beginner | spalle | chair, dumbbells | 1×8 | 60s |
| CD | Petto / trapezio / breath | beginner | mobilità | — | 30–60s | 0–5s |

#### B4 · Core, postura ed equilibrio

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Marcia, hip, ankle | beginner | — | misti | 45–60s | 10–15s |
| Main | Dead bug easy | beginner | core | mat | 1×8 | 60s |
| Main | Bird-dog | beginner | core, schiena | mat | 1×6 | 45s |
| Main | Equilibrio monopodalico + supporto | beginner | gambe, core | chair, mat | 2×25s | 30s |
| Main | Postura seduta scapolare | beginner | schiena, core | chair | 1×8 | 20s |
| Main | Side plank ginocchia | beginner | core | mat | 2×20s | 40s |
| Main | Pelvic tilt | beginner | core | mat | 1×8 | 30s |
| CD | Spine stretch / breath | beginner | mobilità | mat/chair | 50–60s | 0–5s |

#### B5 · Total Body B

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Marcia, spalle, hip, braccia | beginner | — | misti | 45–60s | 10–15s |
| Main | Sit-to-stand | beginner | gambe, glutei | chair | 1×8 | 75s |
| Main | Ponte glutei | beginner | glutei | mat | 1×8 | 60s |
| Main | Push-up parete | beginner | petto, spalle | wall | 1×8 | 75s |
| Main | Retrazione scapolare | beginner | schiena | — | 1×10 | 45s |
| Main | Lateral raise | beginner | spalle | dumbbells | 1×8 | 60s |
| Main | Curl DB | beginner | bicipiti | dumbbells | 1×8 | 60s |
| Main | Bird-dog | beginner | core, schiena | mat | 1×6 | 45s |
| Main | Estensione gamba seduta | beginner | gambe | chair | 1×8 | 60s |
| CD | Petto / quad / breath | beginner | mobilità | misti | 45–60s | 0–5s |

#### B6 · Forza funzionale

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Marcia, hip, spalle, step-touch | beginner | — | — | 45–60s | 10–15s |
| Main | Sit-to-stand | beginner | gambe, glutei | chair | 1×8 | 75s |
| Main | Push-up parete | beginner | petto, spalle | wall | 1×8 | 75s |
| Main | Ponte glutei | beginner | glutei | mat | 1×8 | 60s |
| Main | Suitcase hold | beginner | core, schiena | dumbbells | 2×25s | 45s |
| Main | Step-up basso | beginner | gambe, glutei | — / other | 1×6 | 60s |
| Main | Dead bug easy | beginner | core | mat | 1×8 | 60s |
| Main | Woodchop light | beginner | core | — | 1×8 | 45s |
| CD | Quad / petto / breath | beginner | mobilità | misti | 45–60s | 0–5s |

#### B7 · Mobilità e recupero

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest |
|------|-----------|-------|---------|----------|------|------|
| WU | Collo, spalle, hip, ankle | beginner | mobilità | misti | 40–45s | 5–10s |
| Main | Cat-cow | beginner | mobilità, schiena | mat | 50s | 10s |
| Main | Apertura toracica | beginner | mobilità, petto | mat | 40s | 10s |
| Main | Stretch flessori anca | beginner | mobilità, glutei | mat | 40s | 10s |
| Main | World's greatest mod. | beginner | mobilità, glutei | mat | 35s | 15s |
| Main | Circonduzioni caviglia seduta | beginner | mobilità | chair | 30s | 5s |
| Main | Soft balance sway | beginner | core, gambe | wall/chair | 35s | 10s |
| CD | Full-body soft / breath | beginner | mobilità | — | 50–60s | 0–5s |

**Nota B7:** senza mat (o priorità autonomia 40–50+) → varianti standing/seated dove definite (`standingVariantId`).

---

### 1.2 Intermediate — 7 sessioni

Volumi main di default: **2×10 rest 50** salvo diversa indicazione.

#### I1 · Total Body A · Intermedio

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. | Rest | Note fallback |
|------|-----------|-------|---------|----------|------|------|---------------|
| WU | Marcia, step-touch, spalle, hip, braccia | beginner | — | misti | 45–60s | 10–15s | — |
| Main | Squat a tocco sedia | **int** | gambe, glutei | chair | 2×10 | 50s | simp → sit-to-stand |
| Main | Push-up inclinato | **int** | petto, spalle | chair | 2×10 | 50s | simp → wall push-up |
| Main | Rematore DB | beginner | schiena | dumbbells | 2×10 | 50s | no DB → BW |
| Main | Ponte glutei + marcia | **int** | glutei, core | mat | 2×10 | 50s | simp → ponte |
| Main | Lateral raise | beginner | spalle | dumbbells | 2×10 | 50s | no DB → BW |
| Main | Calf raise appoggio | beginner | polpacci | support | 2×10 | 50s | — |
| Main | **Dead bug easy** | beginner | core | mat | 2×10 | 50s | troppo facile per Int |
| Main | Woodchop light | beginner | core | — | 2×10 | 50s | — |
| CD | Petto / quad / breath | beginner | mobilità | misti | 45–60s | 0–5s | — |

#### I2 · Gambe e glutei · Intermedio (3×10 rest 55)

| Main | Diff. | Attrezzi | Vol. | Fallback |
|------|-------|----------|------|----------|
| Step-up basso | beginner | — | 3×10 | → sit-to-stand (simplified) |
| RDL manubri light | **int** | dumbbells | 3×10 | no DB → hip hinge |
| Ponte unilaterale | **int** | mat | 3×10 | → ponte |
| Abduzione laterale | beginner | mat | 3×10 | — |
| Reverse lunge + supporto | **int** | chair | 3×10 | → sit-to-stand |
| Calf raise | beginner | support | 3×10 | — |
| Suitcase hold | beginner | dumbbells | 3×10 + 25s hold* | no DB → BW |

\*Il template applica `mainDefaults` anche a hold; la durata catalogo resta 25s.

#### I3 · Upper Body · Intermedio

| Main | Diff. | Attrezzi | Vol. | Fallback |
|------|-------|----------|------|----------|
| Push-up inclinato | **int** | chair | 2×10 | → wall |
| Rematore DB | beginner | dumbbells | 2×10 | → BW |
| Half-kneeling DB press | **int** | dumbbells, mat | 2×10 | no DB → press seduto light → BW |
| Kickback tricipiti | **int** | dumbbells | 2×10 | **nessun** noEq (resta kickback) |
| Curl / lateral | beginner | dumbbells | 2×10 | → BW |
| Retrazione scapolare | beginner | — | 2×10 | — |
| Suitcase hold | beginner | dumbbells | 2×10 | → BW |

#### I4 · Core e stabilità · Intermedio

| Main | Diff. | Vol. | Fallback |
|------|-------|------|----------|
| Dead bug esteso | **int** | 3×8 rest 40 | → dead-bug easy |
| Bird-dog | beginner | 3×8 rest 40 | — |
| Pallof press hold | **int** | 2×25s rest 40 | no bands → woodchop |
| **Side plank ginocchia** | beginner | 2×30s | — |
| Equilibrio monopodalico + supporto | beginner | 2×35s | — |
| Postura seduta | beginner | 2×12 | — |
| Woodchop | beginner | 2×10 | — |

#### I5 · Total Body B · Intermedio

Main: step-up, **ponte bilaterale (beg)**, incline push, rematore, lateral, curl, bird-dog, estensione gamba — volume 2×10. Molto overlap con Beginner B5 a volume maggiore.

#### I6 · Forza funzionale · Intermedio (2×12 rest 40)

| Main | Diff. | Problema |
|------|-------|----------|
| **Sit-to-stand** | beginner | Pattern Beginner in main Int |
| Reverse lunge + supporto | int | ok |
| Incline push | int | ok |
| RDL light | int | no DB → hinge |
| Pallof | int | no bands → woodchop |
| Suitcase | beginner | no DB → BW |
| Bridge march | int | ok |
| Farmer march | int | no DB → **equilibrio assistito** |

#### I7 · Mobilità attiva · Intermedio

Cat-cow, thoracic, **thread-the-needle (int)**, hip flexor, **90/90 (int)**, world's greatest, **soft balance sway (beg)**, ankle circles — 2× ~35–45s. Differenza vs Beg: thread + 90/90 + volume 2 set; soft balance resta beginner.

---

### 1.3 Advanced — 7 sessioni

Volumi main di default: **3×12 rest 40** (prima di `durationFit`).

#### A1 · Total Body A · Avanzato

| Fase | Esercizio | Diff. | Muscoli | Attrezzi | Vol. template | Fallback no-DB / no-bands |
|------|-----------|-------|---------|----------|---------------|---------------------------|
| WU | Stesso set Int (marcia… braccia) | beginner | — | misti | 45–60s | — |
| Main | Split squat assistito | **catalogo beginner** | gambe, glutei | chair, mat | 3×12 | resta (no load); simp → sit-to-stand se low-impact |
| Main | Push-up a terra | **advanced** | petto, spalle | mat | 3×12 | → knee push-up se low-impact |
| Main | Rematore DB | beginner | schiena | dumbbells | 3×12 | → **rematore senza pesi** |
| Main | RDL monopodalico + supporto | **advanced** | glutei, gambe | chair, mat | 3×12 | simp → hip hinge |
| Main | **Ponte glutei bilaterale** | beginner | glutei | mat | 3×12 | — |
| Main | Lateral raise | beginner | spalle | dumbbells | 3×12 | → **senza pesi** |
| Main | Curl DB | beginner | bicipiti | dumbbells | 3×12 | → **senza pesi** |
| Main | Woodchop light | beginner | core | — | 3×12 | — |
| Main | Calf raise appoggio | beginner | polpacci | support | 3×12 | — |
| CD | Petto / quad / breath | beginner | mobilità | misti | 45–60s | — |

#### A2 · Gambe e glutei · Avanzato

| Main | Diff. | Vol. | Criticità |
|------|-------|------|-----------|
| Split squat assistito | beginner (tag) | 3×12 | ok come pattern, tag sbagliato |
| RDL monopodalico | advanced | 3×12 | ok |
| Ponte unilaterale | intermediate | 3×12 | ok (già in Int) |
| Abduzione laterale | beginner | 3×12 | troppo semplice in Adv main |
| Reverse lunge + supporto | intermediate | 3×12 | già in Int; Adv dovrebbe progressire |
| Calf raise | beginner | 3×12 | accessorio debole |
| Suitcase | beginner | 3×12 | no DB → BW |
| **Sit-to-stand** | beginner | 3×12 | **troppo semplice in Adv main** |

#### A3 · Upper Body · Avanzato

| Main | Diff. | Criticità |
|------|-------|-----------|
| Floor push-up | advanced | ok |
| Rematore / curl / lateral | beginner | no DB → BW beginner |
| Half-kneeling press | intermediate | no DB → **press seduto light (beg)** |
| Kickback | intermediate | senza noEq; con DB ok |
| Retrazione scapolare | beginner | troppo “activation” per Adv main |
| Suitcase | beginner | no DB → BW |
| Woodchop | beginner | filler beginner |

#### A4 · Core e stabilità · Avanzato

| Main | Diff. | Vol. | Criticità |
|------|-------|------|-----------|
| Dead bug full | advanced | 3×10 | ok |
| Bird-dog | beginner | 3×10 | troppo facile |
| Side plank piedi | advanced | 3×25s | ok |
| Pallof | intermediate | 3×25s | no bands → woodchop |
| Equilibrio + supporto | beginner | 3×40s | troppo facilitato |
| Postura seduta | beginner | 2×12 | non Adv |
| Pelvic tilt | beginner | 2×15 | non Adv |
| *(compose 50+/bone)* | Sit-to-stand | beginner | può essere **aggiunto** in main |

#### A5 · Total Body B · Avanzato

Step-up (beg), ponte unilaterale (int), floor push (adv), rematore/curl/lateral (beg), half-kneeling press (int), bird-dog (beg), farmer march (int → no DB = equilibrio assistito).

#### A6 · Forza funzionale · Avanzato (3×12 rest 35)

Split, farmer march, floor push, RDL monopodalico, Pallof, **woodchop (duplicato potenziale se no bands)**, ponte bilaterale, dead-bug full, calf raise.

Senza DB+bands risolto tipicamente in: split, **equilibrio assistito**, floor push, RDL, **woodchop×2**, ponte, dead-bug full — profilo “Adv” collassa.

#### A7 · Mobilità attiva · Avanzato

Quasi identica a Intermediate (thread + 90/90), con hold leggermente più lunghi e **soft balance + equilibrio assistito** al posto degli ankle circles. Soft balance in main Adv è **troppo facilitato** (ok come chiusura soft, non come stimolo Adv).

---

## 2. Esercizi troppo semplici in Advanced (focus)

### 2.1 Checklist richiesta — presenza in Advanced

| Pattern “troppo semplice” | In Adv template? | Dove | Giudizio |
|---------------------------|------------------|------|----------|
| Squat alla sedia | **No** (non in Adv) | — | ok |
| Sit-to-stand | **Sì** | A2 **main** | **non legittimo** |
| Push-up alla parete | **No** (Adv usa floor / Int incline) | — | ok in template; compare solo via fallback low-impact |
| Rematore senza pesi | Non nel template; **sì a runtime** se no DB | A1/A3/A5 main | **problema attrezzatura** |
| Curl senza pesi | idem | A1/A3/A5 | **problema attrezzatura** |
| Lateral raise senza pesi | idem | A1/A3/A5 | **problema attrezzatura** |
| Press senza pesi / press seduto light | Runtime no DB da half-kneeling | A3/A5 | **problema attrezzatura** |
| Dead bug semplificato | **No** in Adv (usa full); ma `simplifiedVariantId` → easy | — | ok in template; attenzione low-impact |
| Side plank ginocchia | **No** in Adv (usa feet); simp → knees | A4 | ok in template |
| Equilibrio eccessivamente facilitato | **Sì** | A4, A7 main; + compose 50+; + farmer→balance no DB | **non adeguato come main Adv** |

### 2.2 Altri Beginner ancora in Advanced **main** (non solo warmup)

| ID | Sessioni Adv | Note |
|----|--------------|------|
| `ex-glute-bridge` | A1, A6 | Dovrebbe essere unilaterale / march / hip thrust BW |
| `ex-db-row`, `ex-db-curl`, `ex-lateral-raise` | A1, A3, A5 | Catalogo beginner; stessi di Beg |
| `ex-calf-raise-support` | A1, A2, A6 | Accessorio beg |
| `ex-standing-woodchop-light` | A1, A3, A6 | Filler beg; duplica Pallof senza bands |
| `ex-bird-dog` | A4, A5 | Progressione Adv assente |
| `ex-scapular-retraction` | A3 | Activation, non Adv strength |
| `ex-seated-posture-scapular` | A4 | Postura beg |
| `ex-pelvic-tilt` | A4 | Motilità pelvica beg |
| `ex-soft-balance-sway` | A7 | Equilibrio soft beg |
| `ex-single-leg-balance-support` | A4, A7 | Supporto beg |
| `ex-low-step-up` | A5 | Beg pattern |
| `ex-side-lying-abduction` | A2 | Beg glute isolation |
| `ex-sit-to-stand` | A2 | **Critico** |
| `ex-assisted-split-squat` | A1, A2, A6 | Pattern utile ma **tag beginner** e simplified→sit-to-stand |

### 2.3 Warmup legittimamente “facili”

Marcia, step-touch, circonduzioni, mobilità anche/caviglie/braccia: **ok** a tutti i livelli. Non contano come mancanza di differenziazione.

---

## 3. Verifica Training Engine — cause del feeling “troppo Beginner”

| Ipotesi | Esito | Evidenza |
|---------|-------|----------|
| Template troppo simili | **Parzialmente vero** | Solo 5 esercizi main esclusivi Adv; overlap Beg∩Int∩Adv ampio (row, curl, lateral, bridge, woodchop, bird-dog, sit-to-stand, …) |
| Classificazione difficoltà catalogo errata | **Vero** | `ex-assisted-split-squat` = beginner; row/curl/lateral = beginner ma usati in Adv; mancanza di varianti Adv BW |
| Fallback automatici verso Beginner | **Vero (forte)** | `loadScale=0` → simplified; bands → woodchop; farmer → equilibrio assistito; half-kneeling → press seduto light |
| Attrezzatura utente | **Molto probabile in test reale** | Profilo senza dumbbells rende Adv “BW beginner + pochi hard” |
| Durata sessione | **Vero** | Template Adv stimati 35–48';; preferenza 30/35 → `durationFit` taglia a 1 serie e rimuove slot |
| Obiettivi personali | **Debole su scelta esercizi** | Cambiano rest ±5s e note; non sostituiscono Adv→Beg |
| Programmi vecchi non aggiornati | **Improbabile come lista esercizi frozen** | Le sessioni si risolvono a runtime da template correnti + indice `nextSessionIndexByLevel`. L’indice e lo storico restano; il contenuto segue il codice deployato |
| Cache / sync versione precedente | **Possibile UX** | Service worker / tab vecchia può servire JS precedente finché non refresh; i dati profilo non “congelano” la lista esercizi |
| Età / menopausa → Beginner | **Non come downgrade di livello** | Nessun `setsDelta`/`repsDelta` da età; `preferLowImpact` solo su pain/too_hard. Però 50+/menopausa **aggiungono** equilibrio assistito / sit-to-stand (core) / stretch e preferiscono standing mobility → sensazione più “facile” |

### 3.1 Catena fallback senza manubri (rilevante per Adv a corpo libero)

```
ex-db-row                    → ex-db-row-bodyweight
ex-db-curl                   → ex-db-curl-bodyweight
ex-lateral-raise             → ex-lateral-raise-bodyweight
ex-half-kneeling-db-press    → ex-seated-overhead-press-light (poi BW se serve)
ex-db-rdl-light              → ex-standing-hip-hinge
ex-db-farmer-march           → ex-single-leg-balance-support   ← collasso di difficoltà
ex-suitcase-hold             → ex-suitcase-hold-bodyweight
ex-pallof-press-hold         → ex-standing-woodchop-light      (no bands)
ex-tricep-kickback           → (nessun noEq) resta kickback
```

**Conclusione:** Advanced **non ha una ladder a corpo libero**. Senza DB l’utente Advanced riceve gli stessi BW di Beginner, più pochi pattern hard (floor push, RDL monopodalico, dead-bug full, side plank feet, split).

### 3.2 Simulazione risoluzione (preferredMinutes ≈ 35)

- **Adv + DB + bands:** pattern template rispettati; volume già ridotto da durationFit (spesso 1–2 serie residue).
- **Adv senza DB:** rematori/curl/lateral/press → BW beginner; farmer → equilibrio; Pallof → woodchop; sit-to-stand può comparire da compose su core.
- **Adv 50+ menopause_post + DB:** nessun taglio intensità per età; priorità balance/mobility/bone → possibili insert complementari beginner.

---

## 4. Obiettivo di differenziazione (target prodotto)

| Livello | Intento | Cosa manca oggi |
|---------|---------|-----------------|
| **Beginner** | Tecnica, supporti, intensità moderata | Adeguato come baseline |
| **Intermediate** | Resistenza, coordinazione, varietà B.2 | Ancora molti slot beg (dead-bug easy, sit-to-stand in I6, side plank knees, soft balance) |
| **Advanced** | Complessità, stabilità, controllo, progressione carico **o** progressione BW | Troppi beg in main; fallback BW non Adv; volume erosso da durationFit |

Regole proposte (per approvazione, **non implementate**):

1. In Advanced **main** vietare sit-to-stand, wall push-up, dead-bug easy, side plank knees, soft balance, pelvic tilt, postura seduta come stimolo primario.
2. Per ogni esercizio carico-dipendente, definire **variante Advanced a corpo libero** (non la stessa BW Beginner).
3. Farmer / Pallof senza attrezzi → alternative Adv (es. suitcase BW lungo + marcia ginocchio alto; anti-rotazione a braccia tese / dead-bug full extra), **non** equilibrio assistito.
4. Age/menopause: solo composizione complementare **opzionale**, mai sostituzione di pattern Adv con Beg.
5. durationFit: proteggere almeno 2 serie sui pattern primari Adv prima di tagliare accessori.

---

## 5. Confronto finale — 7 sessioni × 3 livelli

### 5.1 Tabella comparativa (solo **main**)

| Focus | Beginner | Intermediate | Advanced | Condivisi problematici | Esclusivi / progressioni | Adv troppo semplici | Sostituzioni consigliate |
|-------|----------|--------------|----------|------------------------|--------------------------|---------------------|--------------------------|
| **1 Total Body A** | chair squat, wall push, row, curl, lateral, bridge, calf, dead-bug easy | squat-touch, incline push, row, bridge-march, lateral, calf, **dead-bug easy**, woodchop | split, **floor push**, row, **SL-RDL**, **bridge bilat**, lateral, curl, woodchop, calf | row, curl, lateral, bridge, calf, woodchop | Adv: floor push, SL-RDL, split; Int: squat-touch, incline, bridge-march | bridge bilat, row/curl/lateral beg, woodchop, calf | Bridge → unilaterale o march; upper → row/pike/decline BW Adv; woodchop → anti-rotazione Adv |
| **2 Lower** | chair squat, bridge, leg ext, calf, abduction, hinge | step-up, RDL light, SL bridge, abduction, reverse lunge, calf, suitcase | split, SL-RDL, SL bridge, abduction, reverse lunge, calf, suitcase, **sit-to-stand** | abduction, calf, suitcase; reverse lunge Int=Adv | Adv: SL-RDL, split; Int: RDL light | **sit-to-stand**, abduction, calf | Sit-to-stand → goblet/pause split o Bulgarian assistito; abduction → clam+hold / side plank hip |
| **3 Upper** | wall push, row, curl, lateral, scapular, OH press light | incline, row, half-kneeling press, kickback, curl, lateral, scapular, suitcase | floor push, row, half-kneeling, kickback, curl, lateral, scapular, suitcase, woodchop | row, curl, lateral, scapular, suitcase | Adv: floor push; Int: incline | scapular, woodchop, BW fallbacks | Scapular → Y-T-W o row isometric Adv; press → pike / wall-handstand prep |
| **4 Core** | dead-bug easy, bird-dog, SL balance+, posture, side plank knees, pelvic tilt | dead-bug ext, bird-dog, Pallof, **side plank knees**, SL balance+, posture, woodchop | dead-bug full, bird-dog, **side plank feet**, Pallof, SL balance+, posture, pelvic tilt | bird-dog, balance+, posture | Adv: full + feet; Int: extended + Pallof | bird-dog, balance+, posture, pelvic tilt | Bird-dog → bird-dog slow / opposite hold; balance → SL free / eyes closed / reach; pelvic → dead-bug full volume |
| **5 Total Body B** | sit-to-stand, bridge, wall push, scapular, lateral, curl, bird-dog, leg ext | step-up, **bridge**, incline, row, lateral, curl, bird-dog, leg ext | step-up, SL bridge, floor push, row, half-kneeling, lateral, curl, bird-dog, farmer | step-up, row, lateral, curl, bird-dog | Adv: floor push, SL bridge, farmer; Int: incline | step-up beg, bird-dog, BW fallbacks | Step-up → higher step / reverse lunge walking; bird-dog → full dead-bug |
| **6 Functional** | sit-to-stand, wall push, bridge, suitcase, step-up, dead-bug easy, woodchop | **sit-to-stand**, reverse lunge, incline, RDL, Pallof, suitcase, bridge-march, farmer | split, farmer, floor push, SL-RDL, Pallof, woodchop, **bridge**, dead-bug full, calf | woodchop, bridge; farmer/Pallof dipendono da attrezzi | Adv: floor, SL-RDL, full; Int: march, reverse lunge | bridge, calf, woodchop, farmer→balance | Bridge → march/unilaterale; farmer no-DB → high-knee march + suitcase BW lungo |
| **7 Mobility** | cat-cow, thoracic, hip flexor, WGS, ankle, soft balance | + thread, 90/90, soft balance, ankle (2 set) | ≈ Int + soft balance + **SL balance+** (hold +) | quasi tutto | Int/Adv: thread, 90/90 | soft balance + SL balance+ come “main Adv” | Soft balance → SL reach / tandem eyes soft; tenere thread/90/90 |

### 5.2 Metriche overlap (ID unici nel **main**)

| Set | Conteggio | Commento |
|-----|-----------|----------|
| Beginner main unici | 28 | Baseline |
| Intermediate main unici | 35 | +B.2 |
| Advanced main unici | 33 | Pochi davvero nuovi |
| Beg ∩ Int ∩ Adv | 19 | Troppo alti (include row, curl, lateral, bridge, sit-to-stand, woodchop, …) |
| Solo Advanced | **5** | Insufficiente |
| Solo Intermediate | 5 | squat-touch, incline, bridge-march, RDL light, dead-bug extended |
| Adv main ancora `difficulty: beginner` | **21 ID** | Include split (mis-tag) + filler |

### 5.3 Nuovi esercizi consigliati (corpo libero Advanced incluso)

Proposte di catalogo (da approvare prima di implementare):

| ID proposto | Ruolo | Livello | Attrezzi | Sostituisce |
|-------------|-------|---------|----------|-------------|
| `ex-bulgarian-split-squat-assist` | Lower Adv | advanced | chair | sit-to-stand / split troppo “beg” |
| `ex-pause-squat-bodyweight` | Lower Adv BW | advanced | — | squat-touch troppo Int |
| `ex-knee-pushup-slow` già esiste path | — | — | — | tenere knee solo come fallback pain |
| `ex-pike-pushup` | Spalle Adv BW | advanced | mat | half-kneeling / press BW beg |
| `ex-pushup-tempo` o `ex-decline-pushup-feet-elevated` | Petto Adv | advanced | chair, mat | volume floor monotono |
| `ex-inverted-row-table` o `ex-prone-y-raise` | Schiena Adv BW | advanced | table/mat | rematore BW beg |
| `ex-diamond-pushup` / `ex-bench-dip-chair` | Tricipiti BW | advanced | chair | kickback senza DB |
| `ex-glute-bridge-march-slow` già Int | — | — | — | usare in Adv al posto del ponte bilat |
| `ex-hip-thrust-shoulders-elevated` | Glutei Adv | advanced | chair, mat | ponte beg |
| `ex-bird-dog-hold-long` | Core Adv | advanced | mat | bird-dog beg |
| `ex-dead-bug-hollow` | Core Adv | advanced | mat | già vicino a full |
| `ex-side-plank-reach` / `ex-side-plank-hip-dip` | Core Adv | advanced | mat | progressione feet |
| `ex-single-leg-balance-reach` | Equilibrio Adv | advanced | — | soft sway / balance+ |
| `ex-high-knee-march-suitcase-bw` | Funzionale BW | advanced | — | farmer senza DB |
| `ex-anti-rotation-press-bw` | Core BW | advanced | — | Pallof senza bands (meglio del solo woodchop) |

### 5.4 Nuove immagini da generare (nome file esatto WebP)

Solo se si approvano i nuovi esercizi / varianti Adv BW (nessun placeholder generico):

| File | Esercizio |
|------|-----------|
| `bulgarian-split-squat-assist.webp` | Affondo bulgaro assistito |
| `pause-squat-bodyweight.webp` | Squat in pausa a corpo libero |
| `pike-pushup.webp` | Pike push-up |
| `decline-pushup-feet-elevated.webp` | Push-up declinato (piedi su sedia) |
| `prone-y-raise.webp` | Y-raise prono (schiena BW) |
| `inverted-row-table.webp` | Rematore invertito al tavolo *(se approvato sicurezzawise)* |
| `bench-dip-chair.webp` | Dip tricipiti alla sedia |
| `hip-thrust-shoulders-elevated.webp` | Hip thrust spalle elevate |
| `bird-dog-hold-long.webp` | Bird-dog in tenuta lunga |
| `side-plank-hip-dip.webp` | Side plank con hip dip |
| `single-leg-balance-reach.webp` | Equilibrio monopodalico con reach |
| `high-knee-march-suitcase-bw.webp` | Marcia ginocchio alto + suitcase BW |
| `anti-rotation-press-bw.webp` | Anti-rotazione a corpo libero |

**Immagini già presenti da riusare** (nessuna nuova):  
`floor-pushup`, `single-leg-rdl-support`, `dead-bug-full`, `side-plank-feet`, `glute-bridge-march`, `single-leg-glute-bridge`, `assisted-split-squat`, varianti `*-bodyweight.webp` (ma vanno **riclassificate / non usate come unico Adv**).

### 5.5 Nessuna nuova foto richiesta solo per “fix naming”

- `assisted-split-squat.webp` esiste; serve **retarget difficulty** nel catalogo, non nuovo scatto.
- Side plank knees vs feet già separate — ok.

---

## 6. Raccomandazioni prioritarie (in attesa di approvazione)

### P0 — Correggere Advanced “che sembra Beginner”

1. **Rimuovere da Adv main:** sit-to-stand, ponte bilaterale, woodchop come filler, pelvic tilt, postura seduta, soft balance, equilibrio *con supporto* come stimolo primario.
2. **Fallback no-DB Adv:** non puntare a `*-bodyweight` Beginner / `single-leg-balance-support` / `seated-overhead-press-light`; introdurre varianti Adv BW (tabella §5.3).
3. **Ritagare** `ex-assisted-split-squat` almeno a `intermediate` (o advanced) e rivedere `simplifiedVariantId` (non sit-to-stand per utenti Adv).
4. **Proteggere volume Adv** in `durationFit` (min 2 serie sui primari) oppure template Adv più corti ma più densi, allineati a 30–40 min.

### P1 — Intermediate cleanup

5. Sostituire dead-bug easy in I1 con extended; togliere sit-to-stand da I6; valutare side plank knees → feet o longer knees solo se obiettivo stabilità introduttiva.

### P2 — Age / menopausa

6. Complementi 50+/bone: ok aggiungere **dopo** i pattern Adv, non sostituirli; evitare sit-to-stand su utenti Advanced (preferire split / step-up alto).

### Non fare (per ora)

- Non rigenerare in blocco lo storico utenti.
- Non abbassare Advanced per età.
- Non generare placeholder generici.
- Non deployare finché non c’è approvazione esplicita.

---

## 7. Come riprodurre l’audit

Template:  
`src/fitness/engine/sessions/{beginner,intermediate,advanced}/`  

Risoluzione:  
`resolveTrainingSession` → `composeSessionSlots` → `pickVariant` → `fitQueueToPreferredMinutes`  

Catalogo difficoltà / fallback:  
`src/fitness/catalog/exercises.ts`, `beginner-extended.ts`  

Regole età:  
`adaptation/rules.ts`, `priorities.ts` (nessun auto-downgrade livello).

---

## 8. Stato

| Voce | Stato |
|------|-------|
| Analisi 21 sessioni | Completata |
| Cause engine | Completata |
| Report | Questo file |
| Modifiche codice | **Non eseguite** (in attesa approvazione) |
| Deploy | **Non eseguito** |
| Cloudflare Free | Invariato |

**Prossimo passo:** tua approvazione su scope P0/P1 (e lista nuovi esercizi/immagini) prima di qualsiasi implementazione.
