import { describe, expect, test } from "bun:test";
import { validateImport } from "./importValidation";

const rec = (id: string, parentId = "", status = "planned-proposed") => ({ id, parentId, status });
const edge = (id: string, fromId: string, toId: string) => ({ id, fromId, toId });

describe("validateImport", () => {
  test("clean payload passes", () => {
    expect(validateImport([rec("a"), rec("b", "a")], [edge("e1", "a", "b")])).toEqual([]);
  });
  test("duplicate record and edge ids rejected", () => {
    const issues = validateImport([rec("a"), rec("a")], [edge("e", "a", "a"), edge("e", "a", "a")]);
    expect(issues).toContain("Duplicate id: a");
    expect(issues).toContain("Duplicate edge id: e");
  });
  test("orphan parent and broken edge endpoints rejected", () => {
    const issues = validateImport([rec("b", "ghost")], [edge("e", "b", "ghost2")]);
    expect(issues.some((i) => i.startsWith("Orphan:"))).toBe(true);
    expect(issues.some((i) => i.startsWith("Broken edge"))).toBe(true);
  });
  test("merge mode may reference pre-existing records", () => {
    expect(validateImport([rec("b", "existing")], [edge("e", "existing", "b")], new Set(["existing"]))).toEqual([]);
  });
  test("parent cycle rejected", () => {
    expect(validateImport([rec("a", "b"), rec("b", "a")], []).some((i) => i.startsWith("Cycle"))).toBe(true);
    expect(validateImport([rec("a", "a")], []).some((i) => i.startsWith("Cycle"))).toBe(true);
  });
  test("invalid status rejected, known statuses pass", () => {
    expect(validateImport([rec("a", "", "done-ish")], []).some((i) => i.startsWith("Invalid status"))).toBe(true);
    expect(validateImport([rec("a", "", "implemented-live")], [])).toEqual([]);
  });
});
