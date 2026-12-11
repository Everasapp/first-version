# Indice di lavoro muscolare (EverasFit)

Indicatore **indicativo e non clinico** del volume di lavoro per macroarea, derivato dallo storico locale.

## Cosa non è

- Non misura l’attivazione EMG o il carico fisiologico reale.
- Non inventa carichi, tempi o set mancanti.
- Non confonde forza con stretching / mobilità / respirazione.
- L’intensità percepita resta separata (feedback utente).

## Tipologie esercizio

| Tipo | Criterio (catalogo) | Contribuisce alle barre forza |
|------|---------------------|-------------------------------|
| `strength` | `phaseRole === "main"` e muscoli ≠ solo mobilità | Sì |
| `hold` | `executionMode === "timer"` o solo durata | Sì (convertito) |
| `mobility` | `phaseRole` warmup/cooldown, o `primaryMuscles` include `mobilita` | No (escluso dalle barre) |

## Unità di volume (per esercizio completato, non saltato)

1. **Ripetizioni**  
   `repVolume = somma(actualReps)`  
   Se `actualReps` è vuoto ma `completedSets > 0`, usa `completedSets × (plannedReps ?? 0)` solo se `plannedReps` è noto; altrimenti `completedSets` (1 unità per set).

2. **Carico**  
   `loadFactor = loadKg` se registrato, altrimenti `1` (unità adimensionale — **non** stima del peso corporeo).

3. **Timer / tenuta**  
   Se l’esercizio è a tempo e non ci sono ripetizioni:  
   `repVolume = max(1, round(defaultDurationSec / 8)) × completedSets`  
   (circa 8 secondi ≈ 1 unità). Se `defaultDurationSec` manca, usa `completedSets` soltanto.

4. **Volume grezzo**  
   `raw = repVolume × loadFactor`

## Distribuzione sui muscoli

- Primari: ciascuno riceve `raw / n_primary`
- Secondari: ciascuno riceve `(raw × 0.35) / n_secondary`
- Macroaree (UI):

| Macroarea | MuscleGroup catalogo |
|-----------|----------------------|
| Spalle | `spalle` |
| Petto | `petto` |
| Schiena | `schiena` |
| Braccia | `bicipiti` |
| Addome e core | `core` |
| Glutei | `glutei` |
| Cosce | `gambe` |
| Polpacci | `polpacci` |

`mobilita` e `cardio-leggero` non entrano nelle otto barre.

## Livelli UI (relativi al periodo)

Sia `max` il massimo score tra le 8 macroaree nel periodo filtrato.

| Stato | Condizione | Colore |
|-------|------------|--------|
| Non allenato | score = 0 | grigio scuro |
| Leggero | 0 < score ≤ 25% di max | grigio chiaro |
| Moderato | 25% < score ≤ 60% di max | violetto |
| Alto | score > 60% di max | turchese |

Se `max = 0`, tutte restano «Non allenato».

## Modifica regole

File da editare:

- `src/fitness/progress/muscleWork.ts` — costanti `SECONDARY_SHARE`, `TIMER_SEC_PER_UNIT`, soglie livello
- `src/fitness/progress/macroAreas.ts` — elenco macroaree e path asset

Aggiornare questo documento se si cambiano le costanti.
