import { describe, expect, it } from "vitest";
import { resolveDemoPlayback } from "../demoPlayback";
import type { SessionPhase } from "../types";

describe("resolveDemoPlayback", () => {
  it("keeps poster during Evera intro and countdown", () => {
    for (const phase of [
      "exercise_intro",
      "exercise_explain",
      "countdown",
      "welcome",
    ] as SessionPhase[]) {
      expect(resolveDemoPlayback(phase, false)).toBe("poster");
      expect(resolveDemoPlayback(phase, true)).toBe("poster");
    }
  });

  it("plays only while the work timer is active", () => {
    expect(resolveDemoPlayback("active_hold", false)).toBe("playing");
    expect(resolveDemoPlayback("active_reps", false)).toBe("playing");
  });

  it("freezes on session pause during work", () => {
    expect(resolveDemoPlayback("active_hold", true)).toBe("frozen");
    expect(resolveDemoPlayback("active_reps", true)).toBe("frozen");
  });

  it("freezes during rest and side switch", () => {
    expect(resolveDemoPlayback("rest", false)).toBe("frozen");
    expect(resolveDemoPlayback("side_switch", false)).toBe("frozen");
    expect(resolveDemoPlayback("confirm_reps", false)).toBe("frozen");
  });
});
