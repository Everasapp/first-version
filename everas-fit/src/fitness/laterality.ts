/**
 * Laterality protocol for EverasFit catalog exercises.
 * Unilateral sequential = full work on side 1, switch pause, full work on side 2.
 * Alternating / contralateral = single bout; sides alternate within the set (no duration doubling).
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
};

const DEFAULT_SWITCH_SEC = 10;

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
  "ex-db-row": { protocol: "bilateral_simultaneous" },
  "ex-db-row-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-db-curl": { protocol: "bilateral_simultaneous" },
  "ex-db-curl-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-lateral-raise": { protocol: "bilateral_simultaneous" },
  "ex-lateral-raise-bodyweight": { protocol: "bilateral_simultaneous" },
  "ex-glute-bridge": { protocol: "bilateral_simultaneous" },
  "ex-calf-raise-support": { protocol: "bilateral_simultaneous" },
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

  // —— Contralateral pattern (counted as one bout; announce alternate) ——
  "ex-bird-dog": { protocol: "contralateral" },

  // —— Unilateral sequential (full bout per side) ——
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
  "ex-single-leg-balance-support": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "gamba destra", second: "gamba sinistra" },
  },
  "ex-side-plank-knees": {
    protocol: "unilateral_sequential",
    sideLabels: { first: "fianco destro", second: "fianco sinistro" },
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
  const sequential =
    protocol === "unilateral_sequential" || protocol === "contralateral";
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
    sideSwitchSec: Math.max(5, Math.min(30, switchSec)),
    sideLabels: labels,
    sideIds: { first: "right", second: "left" },
  };
}

export function lateralityNeedsSequentialSides(protocol: LateralityProtocol): boolean {
  return protocol === "unilateral_sequential" || protocol === "contralateral";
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
