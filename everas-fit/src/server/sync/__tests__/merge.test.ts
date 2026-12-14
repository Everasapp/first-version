import { describe, expect, it } from "vitest";
import { mergeEntityLists, pickNewerJson } from "../merge";

describe("sync merge", () => {
  it("unions workouts by id without dropping either side", () => {
    const { merged, conflicts } = mergeEntityLists(
      [
        { id: "a", endedAt: "2026-01-02T10:00:00.000Z", status: "completed" },
        { id: "b", endedAt: "2026-01-03T10:00:00.000Z", status: "completed" },
      ],
      [
        { id: "a", endedAt: "2026-01-02T09:00:00.000Z", status: "partial" },
        { id: "c", endedAt: "2026-01-01T10:00:00.000Z", status: "completed" },
      ],
    );
    expect(merged.map((item) => item.id).sort()).toEqual(["a", "b", "c"]);
    expect(merged.find((item) => item.id === "a")?.status).toBe("completed");
    expect(conflicts).toContain("a");
  });

  it("picks newer JSON stamp for profile", () => {
    const pick = pickNewerJson(
      '{"name":"Local"}',
      "2026-02-01T00:00:00.000Z",
      '{"name":"Remote"}',
      "2026-01-01T00:00:00.000Z",
    );
    expect(pick.json).toContain("Local");
    expect(pick.conflict).toBe(true);
  });
});
