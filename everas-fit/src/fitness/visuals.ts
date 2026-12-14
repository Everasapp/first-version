/**
 * Exercise visual mapping — official EverasFit assets under /public/placeholders/exercises/
 * Missing keys resolve via preview fallback until Marina supplies the final WebP.
 */

export type ExerciseImageKey =
  | "warmup-march"
  | "warmup-shoulders"
  | "warmup-arms"
  | "warmup-hips"
  | "warmup-ankles"
  | "squat-chair"
  | "squat-touch-chair"
  | "wall-pushup"
  | "incline-pushup-counter"
  | "knee-pushup"
  | "floor-pushup"
  | "dumbbell-row"
  | "dumbbell-row-bodyweight"
  | "tricep-kickback"
  | "assisted-split-squat"
  | "half-kneeling-db-press"
  | "db-farmer-march"
  | "dumbbell-curl"
  | "dumbbell-curl-bodyweight"
  | "lateral-raise"
  | "lateral-raise-bodyweight"
  | "glute-bridge"
  | "glute-bridge-march"
  | "single-leg-glute-bridge"
  | "db-rdl-light"
  | "reverse-lunge-support"
  | "calf-raise"
  | "dead-bug"
  | "cooldown-chest"
  | "cooldown-quad"
  | "cooldown-hamstring"
  | "cooldown-stretch"
  | "cooldown-breath"
  /** Shared by hinge-prep warmup and standing hip hinge (identical hinge position). */
  | "standing-hip-hinge"
  | "sit-to-stand"
  | "side-lying-abduction"
  | "figure-four-stretch"
  | "seated-leg-extension"
  | "scapular-retraction"
  | "seated-overhead-press"
  | "seated-overhead-press-bodyweight"
  | "upper-trap-stretch"
  | "bird-dog"
  | "single-leg-balance"
  | "seated-posture-scapular"
  | "side-plank-knees"
  | "side-plank-feet"
  | "single-leg-rdl-support"
  | "dead-bug-extended"
  | "dead-bug-full"
  | "thread-the-needle"
  | "hip-90-90"
  | "pallof-press-hold"
  | "pelvic-tilt"
  | "gentle-spine-stretch"
  | "step-touch"
  | "suitcase-hold"
  | "suitcase-hold-bodyweight"
  | "low-step-up"
  | "standing-woodchop"
  | "neck-release"
  | "cat-cow"
  | "thoracic-opener"
  | "hip-flexor-stretch"
  | "world-greatest-modified"
  | "ankle-circles-seated"
  | "soft-balance-sway"
  | "full-body-soft-stretch"
  | "seated-cat-cow"
  | "seated-thoracic-opener"
  | "standing-hip-flexor"
  | "standing-world-greatest-mod";

export type ExerciseVisualCategory =
  | "warmup"
  | "lower-body"
  | "upper-push"
  | "upper-pull"
  | "shoulders"
  | "glutes"
  | "calves"
  | "core"
  | "cooldown";

export type BodyFocus =
  | "hips"
  | "shoulders"
  | "arms"
  | "legs"
  | "chest"
  | "back"
  | "glutes"
  | "calves"
  | "core"
  | "full-body"
  | "breath";

const EXERCISE_IMAGE_BASE = "/placeholders/exercises";

/** Keys that already have official WebP files on disk. */
export const READY_EXERCISE_IMAGE_KEYS = new Set<ExerciseImageKey>([
  "warmup-march",
  "warmup-shoulders",
  "warmup-arms",
  "warmup-hips",
  "warmup-ankles",
  "squat-chair",
  "squat-touch-chair",
  "wall-pushup",
  "incline-pushup-counter",
  "knee-pushup",
  "floor-pushup",
  "dumbbell-row",
  "dumbbell-row-bodyweight",
  "tricep-kickback",
  "assisted-split-squat",
  "half-kneeling-db-press",
  "db-farmer-march",
  "dumbbell-curl",
  "dumbbell-curl-bodyweight",
  "lateral-raise",
  "lateral-raise-bodyweight",
  "glute-bridge",
  "glute-bridge-march",
  "single-leg-glute-bridge",
  "db-rdl-light",
  "reverse-lunge-support",
  "calf-raise",
  "dead-bug",
  "cooldown-chest",
  "cooldown-quad",
  "cooldown-hamstring",
  "cooldown-stretch",
  "cooldown-breath",
  "standing-hip-hinge",
  "sit-to-stand",
  "side-lying-abduction",
  "seated-leg-extension",
  "figure-four-stretch",
  "scapular-retraction",
  "seated-overhead-press",
  "seated-overhead-press-bodyweight",
  "upper-trap-stretch",
  "bird-dog",
  "single-leg-balance",
  "seated-posture-scapular",
  "side-plank-knees",
  "side-plank-feet",
  "single-leg-rdl-support",
  "dead-bug-extended",
  "dead-bug-full",
  "thread-the-needle",
  "hip-90-90",
  "pallof-press-hold",
  "pelvic-tilt",
  "gentle-spine-stretch",
  "step-touch",
  "suitcase-hold",
  "suitcase-hold-bodyweight",
  "low-step-up",
  "neck-release",
  "world-greatest-modified",
  "ankle-circles-seated",
  "hip-flexor-stretch",
  "soft-balance-sway",
  "thoracic-opener",
  "cat-cow",
  "standing-world-greatest-mod",
  "standing-hip-flexor",
  "seated-thoracic-opener",
  "seated-cat-cow",
  "full-body-soft-stretch",
  "standing-woodchop",
]);

/**
 * Temporary visual stand-ins for development previews only.
 * Not a claim that the movements are identical — UI should label "Anteprima sviluppo".
 */
const PREVIEW_FALLBACK: Partial<Record<ExerciseImageKey, ExerciseImageKey>> = {};

export const EXERCISE_IMAGE_PATHS: Record<ExerciseImageKey, string> = {
  "warmup-march": `${EXERCISE_IMAGE_BASE}/warmup-march.webp`,
  "warmup-shoulders": `${EXERCISE_IMAGE_BASE}/warmup-shoulders.webp`,
  "warmup-arms": `${EXERCISE_IMAGE_BASE}/warmup-arms.webp`,
  "warmup-hips": `${EXERCISE_IMAGE_BASE}/warmup-hips.webp`,
  "warmup-ankles": `${EXERCISE_IMAGE_BASE}/warmup-ankles.webp`,
  "squat-chair": `${EXERCISE_IMAGE_BASE}/squat-chair.webp`,
  "squat-touch-chair": `${EXERCISE_IMAGE_BASE}/squat-touch-chair.webp`,
  "wall-pushup": `${EXERCISE_IMAGE_BASE}/wall-pushup.webp`,
  "incline-pushup-counter": `${EXERCISE_IMAGE_BASE}/incline-pushup-counter.webp`,
  "knee-pushup": `${EXERCISE_IMAGE_BASE}/knee-pushup.webp`,
  "floor-pushup": `${EXERCISE_IMAGE_BASE}/floor-pushup.webp`,
  "dumbbell-row": `${EXERCISE_IMAGE_BASE}/dumbbell-row.webp`,
  "dumbbell-row-bodyweight": `${EXERCISE_IMAGE_BASE}/dumbbell-row-bodyweight.webp`,
  "tricep-kickback": `${EXERCISE_IMAGE_BASE}/tricep-kickback.webp`,
  "assisted-split-squat": `${EXERCISE_IMAGE_BASE}/assisted-split-squat.webp`,
  "half-kneeling-db-press": `${EXERCISE_IMAGE_BASE}/half-kneeling-db-press.webp`,
  "db-farmer-march": `${EXERCISE_IMAGE_BASE}/db-farmer-march.webp`,
  "dumbbell-curl": `${EXERCISE_IMAGE_BASE}/dumbbell-curl.webp`,
  "dumbbell-curl-bodyweight": `${EXERCISE_IMAGE_BASE}/dumbbell-curl-bodyweight.webp`,
  "lateral-raise": `${EXERCISE_IMAGE_BASE}/lateral-raise.webp`,
  "lateral-raise-bodyweight": `${EXERCISE_IMAGE_BASE}/lateral-raise-bodyweight.webp`,
  "glute-bridge": `${EXERCISE_IMAGE_BASE}/glute-bridge.webp`,
  "glute-bridge-march": `${EXERCISE_IMAGE_BASE}/glute-bridge-march.webp`,
  "single-leg-glute-bridge": `${EXERCISE_IMAGE_BASE}/single-leg-glute-bridge.webp`,
  "db-rdl-light": `${EXERCISE_IMAGE_BASE}/db-rdl-light.webp`,
  "reverse-lunge-support": `${EXERCISE_IMAGE_BASE}/reverse-lunge-support.webp`,
  "calf-raise": `${EXERCISE_IMAGE_BASE}/calf-raise.webp`,
  "dead-bug": `${EXERCISE_IMAGE_BASE}/dead-bug.webp`,
  "cooldown-chest": `${EXERCISE_IMAGE_BASE}/cooldown-chest.webp`,
  "cooldown-quad": `${EXERCISE_IMAGE_BASE}/cooldown-quad.webp`,
  "cooldown-hamstring": `${EXERCISE_IMAGE_BASE}/cooldown-hamstring.webp`,
  "cooldown-stretch": `${EXERCISE_IMAGE_BASE}/cooldown-stretch.webp`,
  "cooldown-breath": `${EXERCISE_IMAGE_BASE}/cooldown-breath.webp`,
  "standing-hip-hinge": `${EXERCISE_IMAGE_BASE}/standing-hip-hinge.webp`,
  "sit-to-stand": `${EXERCISE_IMAGE_BASE}/sit-to-stand.webp`,
  "side-lying-abduction": `${EXERCISE_IMAGE_BASE}/side-lying-abduction.webp`,
  "figure-four-stretch": `${EXERCISE_IMAGE_BASE}/figure-four-stretch.webp`,
  "seated-leg-extension": `${EXERCISE_IMAGE_BASE}/seated-leg-extension.webp`,
  "scapular-retraction": `${EXERCISE_IMAGE_BASE}/scapular-retraction.webp`,
  "seated-overhead-press": `${EXERCISE_IMAGE_BASE}/seated-overhead-press.webp`,
  "seated-overhead-press-bodyweight": `${EXERCISE_IMAGE_BASE}/seated-overhead-press-bodyweight.webp`,
  "upper-trap-stretch": `${EXERCISE_IMAGE_BASE}/upper-trap-stretch.webp`,
  "bird-dog": `${EXERCISE_IMAGE_BASE}/bird-dog.webp`,
  "single-leg-balance": `${EXERCISE_IMAGE_BASE}/single-leg-balance.webp`,
  "seated-posture-scapular": `${EXERCISE_IMAGE_BASE}/seated-posture-scapular.webp`,
  "side-plank-knees": `${EXERCISE_IMAGE_BASE}/side-plank-knees.webp`,
  "side-plank-feet": `${EXERCISE_IMAGE_BASE}/side-plank-feet.webp`,
  "single-leg-rdl-support": `${EXERCISE_IMAGE_BASE}/single-leg-rdl-support.webp`,
  "dead-bug-extended": `${EXERCISE_IMAGE_BASE}/dead-bug-extended.webp`,
  "dead-bug-full": `${EXERCISE_IMAGE_BASE}/dead-bug-full.webp`,
  "thread-the-needle": `${EXERCISE_IMAGE_BASE}/thread-the-needle.webp`,
  "hip-90-90": `${EXERCISE_IMAGE_BASE}/hip-90-90.webp`,
  "pallof-press-hold": `${EXERCISE_IMAGE_BASE}/pallof-press-hold.webp`,
  "pelvic-tilt": `${EXERCISE_IMAGE_BASE}/pelvic-tilt.webp`,
  "gentle-spine-stretch": `${EXERCISE_IMAGE_BASE}/gentle-spine-stretch.webp`,
  "step-touch": `${EXERCISE_IMAGE_BASE}/step-touch.webp`,
  "suitcase-hold": `${EXERCISE_IMAGE_BASE}/suitcase-hold.webp`,
  "suitcase-hold-bodyweight": `${EXERCISE_IMAGE_BASE}/suitcase-hold-bodyweight.webp`,
  "low-step-up": `${EXERCISE_IMAGE_BASE}/low-step-up.webp`,
  "standing-woodchop": `${EXERCISE_IMAGE_BASE}/standing-woodchop.webp`,
  "neck-release": `${EXERCISE_IMAGE_BASE}/neck-release.webp`,
  "cat-cow": `${EXERCISE_IMAGE_BASE}/cat-cow.webp`,
  "thoracic-opener": `${EXERCISE_IMAGE_BASE}/thoracic-opener.webp`,
  "hip-flexor-stretch": `${EXERCISE_IMAGE_BASE}/hip-flexor-stretch.webp`,
  "world-greatest-modified": `${EXERCISE_IMAGE_BASE}/world-greatest-modified.webp`,
  "ankle-circles-seated": `${EXERCISE_IMAGE_BASE}/ankle-circles-seated.webp`,
  "soft-balance-sway": `${EXERCISE_IMAGE_BASE}/soft-balance-sway.webp`,
  "full-body-soft-stretch": `${EXERCISE_IMAGE_BASE}/full-body-soft-stretch.webp`,
  "seated-cat-cow": `${EXERCISE_IMAGE_BASE}/seated-cat-cow.webp`,
  "seated-thoracic-opener": `${EXERCISE_IMAGE_BASE}/seated-thoracic-opener.webp`,
  "standing-hip-flexor": `${EXERCISE_IMAGE_BASE}/standing-hip-flexor.webp`,
  "standing-world-greatest-mod": `${EXERCISE_IMAGE_BASE}/standing-world-greatest-mod.webp`,
};

export function isExerciseImageReady(imageKey: ExerciseImageKey): boolean {
  return READY_EXERCISE_IMAGE_KEYS.has(imageKey);
}

/** Path used in UI: official file if ready, otherwise temporary preview stand-in. */
export function resolveExerciseImagePath(imageKey: ExerciseImageKey): string {
  if (READY_EXERCISE_IMAGE_KEYS.has(imageKey)) {
    return EXERCISE_IMAGE_PATHS[imageKey];
  }
  const fallback = PREVIEW_FALLBACK[imageKey];
  if (fallback) return EXERCISE_IMAGE_PATHS[fallback];
  return EXERCISE_IMAGE_PATHS["cooldown-stretch"];
}

/** Canonical target path Marina should supply (even while preview fallback is shown). */
export function canonicalExerciseImagePath(imageKey: ExerciseImageKey): string {
  return EXERCISE_IMAGE_PATHS[imageKey];
}
