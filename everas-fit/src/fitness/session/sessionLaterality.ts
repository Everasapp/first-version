import { resolveLaterality, type LateralityResolved } from "../laterality";
import type { LiveSessionState, ResolvedExercise, SessionSideLog } from "../types";

export function lateralityForItem(item: ResolvedExercise): LateralityResolved {
  return resolveLaterality(item.definition.id, {
    laterality: item.definition.laterality,
    sideSwitchSec: item.definition.sideSwitchSec,
    sideLabels: item.definition.sideLabels,
  });
}

export function currentSideLabel(state: LiveSessionState, lat: LateralityResolved): string {
  return state.sideIndex === 0 ? lat.sideLabels.first : lat.sideLabels.second;
}

export function currentSideId(state: LiveSessionState, lat: LateralityResolved) {
  return state.sideIndex === 0 ? lat.sideIds.first : lat.sideIds.second;
}

export function appendSideLog(
  state: LiveSessionState,
  lat: LateralityResolved,
  payload: {
    completed: boolean;
    skipped: boolean;
    actualReps: number | null;
    durationSecCompleted: number | null;
  },
): LiveSessionState["logs"] {
  const logs = [...state.logs];
  const entry = { ...(logs[state.exerciseIndex] ?? {
    exerciseId: "",
    plannedSets: 0,
    completedSets: 0,
    plannedReps: null,
    actualReps: [] as number[],
    loadKg: null,
    skipped: false,
    feedback: null,
    notes: null,
  }) };
  const side: SessionSideLog = {
    setIndex: state.setIndex,
    side: currentSideId(state, lat),
    labelIt: currentSideLabel(state, lat),
    completed: payload.completed,
    skipped: payload.skipped,
    actualReps: payload.actualReps,
    durationSecCompleted: payload.durationSecCompleted,
  };
  const sides = [...(entry.sides ?? [])].filter(
    (s) => !(s.setIndex === side.setIndex && s.side === side.side),
  );
  sides.push(side);
  entry.sides = sides;
  if (payload.durationSecCompleted != null) {
    entry.durationSecCompleted =
      (entry.durationSecCompleted ?? 0) + payload.durationSecCompleted;
  }
  logs[state.exerciseIndex] = entry;
  return logs;
}

export function sideAnnounceMessage(lat: LateralityResolved, sideIndex: number): string {
  const label = sideIndex === 0 ? lat.sideLabels.first : lat.sideLabels.second;
  const clock = sideIndex === 0 ? lat.clockLabels.first : lat.clockLabels.second;
  return `Partiamo dal ${label}. ${clock}.`;
}

export function sideSwitchMessage(lat: LateralityResolved): string {
  return `Primo lato concluso. Cambia posizione: prepara il ${lat.sideLabels.second}. Hai ${lat.sideSwitchSec} secondi.`;
}

/** Mid-hold continuous flip (no pause timer). */
export function continuousSideChangeMessage(lat: LateralityResolved): string {
  return `Cambio, passa al lato sinistro. ${lat.sideLabels.second}.`;
}

export function clockSideLabel(lat: LateralityResolved, sideIndex: number): "DESTRA" | "SINISTRA" {
  return sideIndex === 0 ? lat.clockLabels.first : lat.clockLabels.second;
}
