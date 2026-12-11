import type { LateralityResolved } from "../laterality";
import { isContinuousUnilateralHold } from "../laterality";
import {
  continuousSideChangeMessage,
  sideAnnounceMessage,
  sideSwitchMessage,
} from "./sessionLaterality";
import { restEndMessage, restStartMessage } from "./sessionSpeech";

export type VoicePlanItem = {
  exerciseId: string;
  sets: number;
  reps: number | null;
  durationSec: number | null;
  restSec: number;
  laterality: LateralityResolved;
};

/**
 * Expected Evera announcement *kinds* across all sets for regression tests.
 * Does not drive the live session — documents the required multi-set voice contract.
 */
export type VoiceCueKind =
  | "set_start"
  | "side_start"
  | "countdown"
  | "rep"
  | "side_change"
  | "side_switch_pause"
  | "confirm_reps"
  | "rest_start"
  | "rest_end"
  | "exercise_done";

export function buildMultiSetVoiceCuePlan(item: VoicePlanItem): VoiceCueKind[] {
  const cues: VoiceCueKind[] = [];
  const sequential = item.laterality.protocol === "unilateral_sequential";
  const continuous = isContinuousUnilateralHold(item.laterality.protocol, item);
  const sides = sequential ? 2 : 1;

  for (let set = 0; set < item.sets; set += 1) {
    cues.push("set_start");
    if (sequential) cues.push("side_start");
    cues.push("countdown");

    if (continuous) {
      cues.push("side_change");
    } else if (item.reps != null) {
      for (let side = 0; side < sides; side += 1) {
        if (side > 0) {
          cues.push("side_switch_pause");
          cues.push("side_start");
          cues.push("countdown");
        }
        cues.push("rep");
      }
      cues.push("confirm_reps");
    } else if (sequential && !continuous) {
      // duration per side with pause (legacy path; holds now continuous)
      for (let side = 0; side < sides; side += 1) {
        if (side > 0) {
          cues.push("side_switch_pause");
          cues.push("side_start");
          cues.push("countdown");
        }
      }
    }

    const moreSets = set + 1 < item.sets;
    if (moreSets || item.restSec > 0) {
      cues.push("rest_start");
      cues.push("rest_end");
    }
  }

  cues.push("exercise_done");
  return cues;
}

export function setStartMessage(setIndex: number, sets: number, nameIt: string): string {
  return `Serie ${setIndex + 1} di ${sets}. ${nameIt}. Preparati.`;
}

export function confirmRepsMessage(): string {
  return "Conteggio guidato concluso. Dimmi quante ripetizioni hai completato davvero.";
}

export function exerciseCompleteMessage(nameIt: string): string {
  return `Esercizio ${nameIt} completato.`;
}

/** Sanity helpers used by session + tests. */
export function expectedSideChangeCopy(lat: LateralityResolved): string {
  return continuousSideChangeMessage(lat);
}

export function expectedSideAnnounce(lat: LateralityResolved, sideIndex: number): string {
  return sideAnnounceMessage(lat, sideIndex);
}

export function expectedSideSwitch(lat: LateralityResolved): string {
  return sideSwitchMessage(lat);
}

export function expectedRestStart(sec: number): string {
  return restStartMessage(sec);
}

export function expectedRestEnd(moreSets: boolean): string {
  return restEndMessage(moreSets);
}
