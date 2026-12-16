# Confronto livelli post Fase B.3 P0/P1 — EverasFit

**Data:** 14 dicembre 2026  
**Ambito:** implementazione P0/P1 (engine + template); P2 solo lista definitiva (non integrata)  
**Deploy:** non eseguito  
**Cloudflare Free / storico utenti:** preservati  

---

## Verdetto

Advanced non collassa più su pattern Beginner in main. Senza manubri/elastici usa progressioni a corpo libero (tempo row/curl/lateral, suitcase march, bird-dog hold, push-up a tempo, SL-RDL). `durationFit` preferisce **meno esercizi con ≥2 serie** invece di 1 serie su tutto. Età/menopausa non declassano il livello.

Test: **77/77** passati.

---

## 1. Cosa è cambiato (P0/P1)

| Area | Intervento |
|------|------------|
| Template Advanced | Rimossi sit-to-stand, wall push, dead-bug easy, side plank knees, soft balance, pelvic tilt, postura seduta, woodchop filler, ponte bilaterale, equilibrio assistito dal **main** |
| Template Intermediate | I1 dead-bug extended; I5 bridge-march + dead-bug extended; I6 squat-touch al posto di sit-to-stand |
| Catalogo | Split squat ritaggato intermediate; nuove progressioni BW (riuso foto esistenti) |
| Fallback attrezzatura | Mappa level-aware: Advanced → varianti Adv BW, non Beginner |
| `durationFit` | Prima taglia warmup e slot main; protegge 2 serie; solo dopo scende a 1 serie |
| `compose` | Bone/balance per Advanced → split / reach (non sit-to-stand / balance+support) |
| Profilo | Conferma già presente: cambio livello/attrezzatura aggiorna sessioni future; `nextSessionIndexByLevel` + storico restano |

---

## 2. Confronto main delle 21 sessioni

### Sessione 1 — Total Body A

| Livello | Main |
|---------|------|
| Beginner | chair squat, wall push, row, curl, lateral, bridge, calf, dead-bug easy |
| Intermediate | squat-touch, incline push, row, bridge-march, lateral, calf, **dead-bug extended**, woodchop |
| Advanced | **split**, **push-up tempo**, row, **SL-RDL**, **SL bridge**, half-kneeling press, **dead-bug full** |

### Sessione 2 — Lower

| Livello | Main |
|---------|------|
| Beginner | chair squat, bridge, leg ext, calf, abduction, hinge |
| Intermediate | step-up, RDL light, SL bridge, abduction, reverse lunge, calf, suitcase |
| Advanced | split, **SL-RDL**, SL bridge, reverse lunge, **bridge-march**, suitcase, calf |

### Sessione 3 — Upper

| Livello | Main |
|---------|------|
| Beginner | wall push, row, curl, lateral, scapular, OH press light |
| Intermediate | incline, row, half-kneeling, kickback, curl, lateral, scapular, suitcase |
| Advanced | **push-up tempo**, row, half-kneeling, kickback, lateral, curl, **bird-dog hold** |

### Sessione 4 — Core

| Livello | Main |
|---------|------|
| Beginner | dead-bug easy, bird-dog, balance+, posture, side plank knees, pelvic tilt |
| Intermediate | dead-bug extended, bird-dog, Pallof, side plank knees, balance+, posture, woodchop |
| Advanced | **dead-bug full**, **bird-dog hold**, **side plank feet**, Pallof, **balance reach**, **suitcase march BW** |

### Sessione 5 — Total Body B

| Livello | Main |
|---------|------|
| Beginner | sit-to-stand, bridge, wall push, scapular, lateral, curl, bird-dog, leg ext |
| Intermediate | step-up, **bridge-march**, incline, row, lateral, curl, **dead-bug extended**, suitcase |
| Advanced | reverse lunge, SL bridge, **floor push**, row, half-kneeling, farmer, **dead-bug full** |

### Sessione 6 — Functional

| Livello | Main |
|---------|------|
| Beginner | sit-to-stand, wall push, bridge, suitcase, step-up, dead-bug easy, woodchop |
| Intermediate | **squat-touch**, reverse lunge, incline, RDL, Pallof, suitcase, bridge-march, farmer |
| Advanced | split, farmer, **push-up tempo**, **SL-RDL**, Pallof, bridge-march, **dead-bug full** |

### Sessione 7 — Mobility

| Livello | Main |
|---------|------|
| Beginner | cat-cow, thoracic, hip flexor, WGS, ankle, soft balance |
| Intermediate | + thread, 90/90, soft balance, ankle (2 set) |
| Advanced | thread, 90/90, WGS, **bird-dog hold**, **balance reach** (niente soft balance in main) |

---

## 3. Metriche overlap (main)

| Metrica | Prima (audit) | Dopo P0/P1 |
|---------|---------------|------------|
| Solo Advanced | 5 | **9** (`split`, `bird-dog-hold`, `dead-bug-full`, `floor-pushup`, `pushup-tempo`, `side-plank-feet`, `balance-reach`, `SL-RDL`, `suitcase-march-bw`) |
| Beg ∩ Adv (main) | 19+ | **9** (row/curl/lateral/suitcase/calf + mobilità condivisa legittima) |
| Sit-to-stand / wall push / dead-bug easy in Adv main | presenti | **0** |

Warmup/cooldown restano semplici e condivisi — voluto.

---

## 4. Fallback Advanced senza attrezzatura (esempio @35 min)

| Sessione | Risoluzione tipica (no DB, no bands) |
|----------|--------------------------------------|
| A1 | split, push-up tempo, **row tempo BW**, SL-RDL, SL bridge (≥2 serie) |
| A3 | push-up tempo, row tempo, **lateral pause BW** (press), push-up tempo (kickback), lateral pause |
| A4 | dead-bug full, bird-dog hold, side plank feet, bird-dog hold (Pallof), reach, suitcase march |
| A6 | split, **suitcase march**, push-up tempo, SL-RDL, bird-dog hold, bridge-march |

Niente rematore/curl “Beginner senza pesi” come unico stimolo Advanced.

---

## 5. Cambio livello / attrezzatura e storico

- Le sessioni si risolvono a **runtime** da template + profilo (`resolveTrainingSession`).
- In ProfileEditor, salvataggio con cambio livello/attrezzatura/obiettivi/durata: conferma esplicita; **preserva** `nextSessionIndexByLevel`, `interruptedSession`, storico workout.
- Nessuna migrazione distruttiva; Cloudflare Free invariato.

---

## 6. P2 — stato

Lista definitiva: [`docs/fase-b3-exercise-candidates.md`](./fase-b3-exercise-candidates.md)  
**17 nuovi WebP** candidati; 4 richieste già coperte da P0.  
**Non integrati**, nessuna foto placeholder generata. Deploy non eseguito.
