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
  | "standing-world-greatest-mod"
  | "single-leg-rdl-free"
  | "renegade-row-modified"
  | "tempo-squat-bodyweight"
  | "side-plank-hip-dip"
  | "single-leg-hip-thrust"
  | "arnold-press"
  | "pike-pushup"
  | "bulgarian-split-squat-assist";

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
const EXERCISE_VIDEO_BASE = "/videos/exercises";

/**
 * Demo videos (H.264 MP4) — keyed by exercise ID, active on Beginner / Intermediate /
 * Advanced whenever that ID appears in the session queue (`resolveExerciseVideoSrc`
 * ignores level). Bodyweight clips are never mapped onto chair/support variants.
 * WebP stays as poster / fallback inside ExerciseDemoMedia.
 */
export const EXERCISE_DEMO_VIDEO_BY_ID: Readonly<Record<string, string>> = {
  // Warmups (same IDs on Beginner / Intermediate / Advanced)
  "wu-march-place": `${EXERCISE_VIDEO_BASE}/warmup-march.mp4`,
  "wu-step-touch": `${EXERCISE_VIDEO_BASE}/step-touch.mp4`,
  "wu-shoulder-circles": `${EXERCISE_VIDEO_BASE}/warmup-shoulders.mp4`,
  "wu-hip-mobility": `${EXERCISE_VIDEO_BASE}/warmup-hips.mp4`,
  "wu-arm-mobility": `${EXERCISE_VIDEO_BASE}/warmup-arms.mp4`,
  // Main bodyweight demos
  "ex-bodyweight-squat": `${EXERCISE_VIDEO_BASE}/bodyweight-squat.mp4`,
  "ex-tempo-squat-bodyweight": `${EXERCISE_VIDEO_BASE}/bodyweight-squat.mp4`,
  "ex-reverse-lunge-bodyweight": `${EXERCISE_VIDEO_BASE}/reverse-lunge.mp4`,
  "ex-lateral-lunge": `${EXERCISE_VIDEO_BASE}/lateral-lunge.mp4`,
  "ex-standing-hip-abduction": `${EXERCISE_VIDEO_BASE}/standing-hip-abduction.mp4`,
  "ex-calf-raise-bodyweight": `${EXERCISE_VIDEO_BASE}/calf-raise-bodyweight.mp4`,
  // Intermediate upper (supported DB row / incline push-up / kickback)
  "ex-incline-pushup-counter": `${EXERCISE_VIDEO_BASE}/incline-pushup-counter.mp4`,
  "ex-db-row": `${EXERCISE_VIDEO_BASE}/dumbbell-row.mp4`,
  "ex-tricep-kickback": `${EXERCISE_VIDEO_BASE}/tricep-kickback.mp4`,
  // Intermediate mains (bridge march / lateral raise / dead bug / woodchop)
  "ex-glute-bridge-march": `${EXERCISE_VIDEO_BASE}/glute-bridge-march.mp4`,
  "ex-lateral-raise": `${EXERCISE_VIDEO_BASE}/lateral-raise.mp4`,
  "ex-dead-bug-extended": `${EXERCISE_VIDEO_BASE}/dead-bug-extended.mp4`,
  "ex-standing-woodchop-light": `${EXERCISE_VIDEO_BASE}/standing-woodchop-light.mp4`,
  // Cool-down stretches (cd-breathing stays image-only until clip arrives)
  "cd-chest-open": `${EXERCISE_VIDEO_BASE}/chest-open.mp4`,
  "cd-quad-stretch": `${EXERCISE_VIDEO_BASE}/quad-stretch.mp4`,
  "cd-hamstring-hinge": `${EXERCISE_VIDEO_BASE}/hamstring-hinge.mp4`,
  "cd-figure-four": `${EXERCISE_VIDEO_BASE}/figure-four.mp4`,
  "cd-upper-trap-stretch": `${EXERCISE_VIDEO_BASE}/upper-trap-stretch.mp4`,
  "cd-gentle-spine-stretch": `${EXERCISE_VIDEO_BASE}/gentle-spine-stretch.mp4`,
  "cd-full-body-soft-stretch": `${EXERCISE_VIDEO_BASE}/full-body-soft-stretch.mp4`,
};

/** @deprecated Use EXERCISE_DEMO_VIDEO_BY_ID — warmup subset kept for existing tests. */
export const INTERMEDIATE_WARMUP_VIDEO_BY_ID: Readonly<Record<string, string>> = {
  "wu-march-place": EXERCISE_DEMO_VIDEO_BY_ID["wu-march-place"]!,
  "wu-step-touch": EXERCISE_DEMO_VIDEO_BY_ID["wu-step-touch"]!,
  "wu-shoulder-circles": EXERCISE_DEMO_VIDEO_BY_ID["wu-shoulder-circles"]!,
  "wu-hip-mobility": EXERCISE_DEMO_VIDEO_BY_ID["wu-hip-mobility"]!,
  "wu-arm-mobility": EXERCISE_DEMO_VIDEO_BY_ID["wu-arm-mobility"]!,
};

/** Resolve demo video for any level when the exercise has a mapped asset. */
export function resolveExerciseVideoSrc(
  exerciseId: string,
  _level: "beginner" | "intermediate" | "advanced" | null | undefined,
  catalogVideoSrc?: string | null,
): string | undefined {
  return EXERCISE_DEMO_VIDEO_BY_ID[exerciseId] ?? catalogVideoSrc ?? undefined;
}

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
  "single-leg-rdl-free",
  "renegade-row-modified",
  "tempo-squat-bodyweight",
  "side-plank-hip-dip",
  "single-leg-hip-thrust",
  "arnold-press",
  "pike-pushup",
  "bulgarian-split-squat-assist",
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
  "single-leg-rdl-free": `${EXERCISE_IMAGE_BASE}/single-leg-rdl-free.webp`,
  "renegade-row-modified": `${EXERCISE_IMAGE_BASE}/renegade-row-modified.webp`,
  "tempo-squat-bodyweight": `${EXERCISE_IMAGE_BASE}/tempo-squat-bodyweight.webp`,
  "side-plank-hip-dip": `${EXERCISE_IMAGE_BASE}/side-plank-hip-dip.webp`,
  "single-leg-hip-thrust": `${EXERCISE_IMAGE_BASE}/single-leg-hip-thrust.webp`,
  "arnold-press": `${EXERCISE_IMAGE_BASE}/arnold-press.webp`,
  "pike-pushup": `${EXERCISE_IMAGE_BASE}/pike-pushup.webp`,
  "bulgarian-split-squat-assist": `${EXERCISE_IMAGE_BASE}/bulgarian-split-squat-assist.webp`,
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
