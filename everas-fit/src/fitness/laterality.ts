/**
 * Laterality protocol for EverasFit catalog exercises.
 *
 * Unilateral sequential (hold/timer): catalog duration is **per side**.
 * One continuous cronometro = duration × 2; mid-point flips DESTRA → SINISTRA
 * without a separate side_switch pause.
 *
 * Unilateral sequential (reps): two sequential bouts; immediate side change
 * (no mid-set rest / countdown). Alternating / contralateral = single bout.
 */

export type LateralityProtocol =
  | "bilateral_simultaneous"
  | "unilateral_sequential"
  | "alternating"
  | "contralateral"
  | "none";

export type SideId = "right" | "left";

export type LateralityResolved = {
  protocol: LateralityProtocol;
  /** How many sequential side bouts (1 or 2). */
  sequentialSides: 1 | 2;
  sideSwitchSec: number;
  sideLabels: { first: string; second: string };
  sideIds: { first: SideId; second: SideId };
  /** Compact timer labels. */
  clockLabels: { first: "DESTRA"; second: "SINISTRA" };
  /**
   * Catalog `durationSec` / `reps` are defined per side when true.
   * Always true for unilateral_sequential.
   */
  durationIsPerSide: boolean;
};

/** Legacy metadata only — live flow uses immediate side change (0s). */
const DEFAULT_SWITCH_SEC = 0;

/** Per-exercise classification — do not blanket-double every movement. */
const BY_ID: Record<
  string,
  {
    protocol: LateralityProtocol;
    sideSwitchSec?: number;
    sideLabels?: { first: string; second: string };
  }
> = {
  // —— Simultaneous bilateral / no side ——
  "wu-march-place": { protocol: "bilateral_simultaneous" },
  "wu-shoulder-circles": { protocol: "bilateral_simultaneous" },
  "wu-arm-mobility": { protocol: "bilateral_simultaneous" },
  "wu-hinge-prep": { protocol: "bilateral_simultaneous" },
  "wu-neck-release": { protocol: "none" },
  "ex-chair-squat": { protocol: "bilateral_simultaneous" },
  "ex-wall-pushup": { protocol: "bilateral_simultaneous" },
  "ex-knee-pushup": { protocol: "bilateral_simultaneous" },
  "ex-floor-pushup": { protocol: "bilateral_simultaneous" },
  "ex-pushup-tempo": { protocol: "bilateral_simultaneous" },
  "ex-db-curl": { protocol: "bilateral_simultaneous" },
  "ex-db-curl-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-db-curl-tempo-bw": { protocol: "bilateral_simultaneous" },
  "ex-lateral-raise": { protocol: "bilateral_simultaneous" },
  "ex-lateral-raise-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-lateral-raise-pause-bw": { protocol: "bilateral_simultaneous" },
  "ex-glute-bridge": { protocol: "bilateral_simultaneous" },
  "ex-calf-raise-support": { protocol: "bilateral_simultaneous" },
  "ex-calf-raise-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-bodyweight-squat": { protocol: "bilateral_simultaneous" },
  "ex-standing-hip-hinge": { protocol: "bilateral_simultaneous" },
  "ex-seated-leg-extension": { protocol: "bilateral_simultaneous" },
  "ex-seated-leg-extension-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-sit-to-stand": { protocol: "bilateral_simultaneous" },
  "ex-scapular-retraction": { protocol: "bilateral_simultaneous" },
  "ex-seated-overhead-press-light": { protocol: "bilateral_simultaneous" },
  "ex-seated-overhead-press-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-seated-posture-scapular": { protocol: "bilateral_simultaneous" },
  "ex-pelvic-tilt": { protocol: "bilateral_simultaneous" },
  "ex-cat-cow": { protocol: "bilateral_simultaneous" },
  "ex-seated-cat-cow": { protocol: "bilateral_simultaneous" },
  "ex-thoracic-opener": { protocol: "bilateral_simultaneous" },
  "ex-seated-thoracic-opener": { protocol: "bilateral_simultaneous" },
  "ex-soft-balance-sway": { protocol: "bilateral_simultaneous" },
  "cd-chest-open": { protocol: "bilateral_simultaneous" },
  "cd-hamstring-hinge": { protocol: "bilateral_simultaneous" },
  "cd-gentle-spine-stretch": { protocol: "bilateral_simultaneous" },
  "cd-full-body-soft-stretch": { protocol: "bilateral_simultaneous" },
  "cd-breathing": { protocol: "none" },

  // —— Alternating within the set (no duration ×2) ——
  "wu-hip-mobility": { protocol: "alternating" },
  "wu-step-touch": { protocol: "alternating" },
  "ex-dead-bug-easy": { protocol: "alternating" },
  "ex-standing-woodchop-light": {
    protocol: "alternating",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-low-step-up": {
    protocol: "alternating",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },

  // —— Contralateral / continuous alternation within one bout ——
  "ex-bird-dog": { protocol: "contralateral" },

  // —— Unilateral sequential (one side, then the other; no mid-set rest) ——
  "ex-db-row": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-db-row-bodyweight": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-db-row-tempo-bw": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-suitcase-march-bodyweight": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "tenuta a destra", second: "tenuta a sinistra" },
  },
  "ex-bird-dog-hold": {
    protocol: "unilateral_sequential",
    sideLabels: {
      first: "braccio destro + gamba sinistra",
      second: "braccio sinistro + gamba destra",
    },
  },
  "ex-single-leg-balance-reach": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-bulgarian-split-squat-assist": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra avanti", second: "gamba sinistra avanti" },
  },
  "ex-tempo-squat-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-single-leg-rdl-free": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-single-leg-hip-thrust": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-pike-pushup": { protocol: "bilateral_simultaneous" },
  "ex-renegade-row-modified": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-arnold-press": { protocol: "bilateral_simultaneous" },
  "ex-side-plank-hip-dip": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "fianco destro", second: "fianco sinistro" },
  },
  "ex-tricep-kickback": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-assisted-split-squat": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra avanti", second: "gamba sinistra avanti" },
  },
  "ex-half-kneeling-db-press": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-db-farmer-march": {
    protocol: "alternating",
    sideLabels: { first: "ginocchio destro", second: "ginocchio sinistro" },
  },
  "ex-squat-touch-chair": { protocol: "bilateral_simultaneous" },
  "ex-incline-pushup-counter": { protocol: "bilateral_simultaneous" },
  "ex-glute-bridge-march": {
    protocol: "alternating",
    sideLabels: { first: "ginocchio destro", second: "ginocchio sinistro" },
  },
  "ex-db-rdl-light": { protocol: "bilateral_simultaneous" },
  "ex-single-leg-glute-bridge": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-reverse-lunge-support": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra avanti", second: "gamba sinistra avanti" },
  },
  "ex-reverse-lunge-bodyweight": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra avanti", second: "gamba sinistra avanti" },
  },
  "ex-lateral-lunge": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-standing-hip-abduction": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-dead-bug-extended": {
    protocol: "alternating",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-pallof-press-hold": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "ancoraggio a destra", second: "ancoraggio a sinistra" },
  },
  "ex-thread-the-needle": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "braccio destro", second: "braccio sinistro" },
  },
  "ex-side-plank-feet": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "fianco destro", second: "fianco sinistro" },
  },
  "ex-90-90-hip": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-single-leg-rdl-support": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-dead-bug-full": {
    protocol: "alternating",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-single-leg-balance-support": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-side-plank-knees": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "fianco destro", second: "fianco sinistro" },
  },
  "wu-ankle-mobility": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "piede destro", second: "piede sinistro" },
  },
  "ex-side-lying-abduction": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "fianco destro", second: "fianco sinistro" },
  },
  "cd-figure-four": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "cd-upper-trap-stretch": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-suitcase-hold": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-suitcase-hold-bodyweight": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "lato destro", second: "lato sinistro" },
  },
  "ex-hip-flexor-stretch": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-standing-hip-flexor": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "cd-quad-stretch": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-world-greatest-modified": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-standing-world-greatest-mod": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-ankle-circles-seated": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "caviglia destra", second: "caviglia sinistra" },
  },
};

const LEG_LABELS = { first: "gamba destra", second: "gamba sinistra" };

export function resolveLaterality(
  exerciseId: string,
  overrides?: {
    laterality?: LateralityProtocol;
    sideSwitchSec?: number | null;
    sideLabels?: { first: string; second: string } | null;
  },
): LateralityResolved {
  const mapped = BY_ID[exerciseId];
  const protocol =
    overrides?.laterality ?? mapped?.protocol ?? "bilateral_simultaneous";
  const sequential = protocol === "unilateral_sequential";
  const labels =
    overrides?.sideLabels ??
    mapped?.sideLabels ??
    (sequential ? LEG_LABELS : { first: "lato destro", second: "lato sinistro" });
  const switchSec =
    overrides?.sideSwitchSec ??
    mapped?.sideSwitchSec ??
    DEFAULT_SWITCH_SEC;

  return {
    protocol,
    sequentialSides: sequential ? 2 : 1,
    // Hands-free: allow 0. Clamp only when a timed switch is explicitly requested.
    sideSwitchSec: Math.max(0, Math.min(30, switchSec)),
    sideLabels: labels,
    sideIds: { first: "right", second: "left" },
    clockLabels: { first: "DESTRA", second: "SINISTRA" },
    durationIsPerSide: sequential,
  };
}

export function lateralityNeedsSequentialSides(protocol: LateralityProtocol): boolean {
  return protocol === "unilateral_sequential";
}

/** Hold/timer unilateral: one cronometro spanning both sides (no mid pause). */
export function isContinuousUnilateralHold(
  protocol: LateralityProtocol,
  item: { durationSec: number | null; reps: number | null },
): boolean {
  return (
    protocol === "unilateral_sequential" &&
    item.durationSec != null &&
    item.durationSec > 0 &&
    item.reps == null
  );
}

export function listLateralityCatalog(): Array<{
  id: string;
  protocol: LateralityProtocol;
}> {
  return Object.entries(BY_ID).map(([id, value]) => ({
    id,
    protocol: value.protocol,
  }));
}

export { DEFAULT_SWITCH_SEC };
