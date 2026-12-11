/**
 * Pure decisions for unilateral sequential side completion.
 * Used by the session engine and by E2E-style tests (no React).
 */

import type { LateralityResolved } from "../laterality";
import { sideSwitchMessage } from "./sessionLaterality";

export type SideCompleteDecision =
  | {
      kind: "immediate_side_change";
      nextSideIndex: number;
      /** Voice line for the change. */
      changeMessage: string;
      /** Must be 0 — no rest, countdown, or confirm between sides. */
      restSecBetweenSides: 0;
      /** Set counter must NOT advance. */
      setIndexAdvances: false;
      /** Music must keep playing across the change. */
      keepMusicPlaying: true;
      /** Must not enter the timed side_switch phase. */
      enterTimedSideSwitch: false;
      /** Must not run a prep countdown before the second side. */
      startPrepCountdown: false;
    }
  | {
      kind: "next_set_immediate";
      nextSetIndex: number;
      /** No rest / countdown between sets — continuous sequence. */
      restSecBetweenSets: 0;
      startPrepCountdown: false;
      setIndexAdvances: true;
      keepMusicPlaying: true;
    }
  | {
      kind: "exercise_complete";
      /** Rest before the next exercise only (if any). */
      restSecBeforeNextExercise: number;
      setIndexAdvances: true;
    };

export function decideAfterSideComplete(input: {
  protocol: LateralityResolved["protocol"];
  sideIndex: number;
  sidesTotal: number;
  setIndex: number;
  sets: number;
  restSec: number;
  continuousHold: boolean;
  lat: LateralityResolved;
  /** True when another exercise follows in the session queue. */
  moreExercises?: boolean;
}): SideCompleteDecision {
  const sequential = input.protocol === "unilateral_sequential";
  const moreSides =
    sequential &&
    !input.continuousHold &&
    input.sideIndex + 1 < input.sidesTotal;

  if (moreSides) {
    return {
      kind: "immediate_side_change",
      nextSideIndex: input.sideIndex + 1,
      changeMessage: sideSwitchMessage(input.lat),
      restSecBetweenSides: 0,
      setIndexAdvances: false,
      keepMusicPlaying: true,
      enterTimedSideSwitch: false,
      startPrepCountdown: false,
    };
  }

  const moreSets = input.setIndex + 1 < input.sets;
  if (moreSets) {
    return {
      kind: "next_set_immediate",
      nextSetIndex: input.setIndex + 1,
      restSecBetweenSets: 0,
      startPrepCountdown: false,
      setIndexAdvances: true,
      keepMusicPlaying: true,
    };
  }

  const rest =
    input.moreExercises && input.restSec > 0 ? input.restSec : 0;
  return {
    kind: "exercise_complete",
    restSecBeforeNextExercise: rest,
    setIndexAdvances: true,
  };
}
