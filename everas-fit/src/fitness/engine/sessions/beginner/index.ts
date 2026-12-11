import type { TrainingSessionTemplate } from "../../types";
import { BEGINNER_SESSION_01_TOTAL_BODY_A } from "./session-01-total-body-a";
import { BEGINNER_SESSION_02_LOWER_BODY } from "./session-02-lower-body";
import { BEGINNER_SESSION_03_UPPER_BODY } from "./session-03-upper-body";
import { BEGINNER_SESSION_04_CORE_BALANCE } from "./session-04-core-balance";
import { BEGINNER_SESSION_05_TOTAL_BODY_B } from "./session-05-total-body-b";
import { BEGINNER_SESSION_06_FUNCTIONAL } from "./session-06-functional";
import { BEGINNER_SESSION_07_MOBILITY } from "./session-07-mobility";

/** Seven Beginner cycle templates (index 0–6). Session 1 ready; 2–7 draft pending approval. */
export const BEGINNER_SESSIONS: TrainingSessionTemplate[] = [
  BEGINNER_SESSION_01_TOTAL_BODY_A,
  BEGINNER_SESSION_02_LOWER_BODY,
  BEGINNER_SESSION_03_UPPER_BODY,
  BEGINNER_SESSION_04_CORE_BALANCE,
  BEGINNER_SESSION_05_TOTAL_BODY_B,
  BEGINNER_SESSION_06_FUNCTIONAL,
  BEGINNER_SESSION_07_MOBILITY,
];

export function getBeginnerSessionByIndex(index: number): TrainingSessionTemplate {
  const normalized = ((index % 7) + 7) % 7;
  return BEGINNER_SESSIONS[normalized]!;
}

export {
  BEGINNER_SESSION_01_TOTAL_BODY_A,
  BEGINNER_SESSION_02_LOWER_BODY,
  BEGINNER_SESSION_03_UPPER_BODY,
  BEGINNER_SESSION_04_CORE_BALANCE,
  BEGINNER_SESSION_05_TOTAL_BODY_B,
  BEGINNER_SESSION_06_FUNCTIONAL,
  BEGINNER_SESSION_07_MOBILITY,
};
