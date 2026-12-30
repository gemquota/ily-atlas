import { describe, expect, test } from "bun:test";
import { planImportOps, runBatch } from "./atomic";

describe("planImportOps", () => {
  test("replace deletes edges then records before upserts, log last", () => {
    expect(planImportOps("replace", ["a", "b"], ["e1"])).toEqual([
      { op: "delete-edges" }, { op: "delete-records" },
      { op: "upsert-record", id: "a" }, { op: "upsert-record", id: "b" },
      { op: "upsert-edge", id: "e1" }, { op: "log-change" },
    ]);
  });
  test("merge never deletes", () => {
    expect(planImportOps("merge", ["a"], []).map((o) => o.op))
      .toEqual(["upsert-record", "log-change"]);
  });
});

describe("runBatch", () => {
  test("submits all statements as a single batch call", async () => {
    const calls: unknown[][] = [];
    await runBatch({ batch: async (s) => { calls.push(s); } }, ["s1", "s2", "s3"]);
    expect(calls).toEqual([["s1", "s2", "s3"]]);
  });
  test("empty statement list does not call batch", async () => {
    let called = false;
    await runBatch({ batch: async () => { called = true; } }, []);
    expect(called).toBe(false);
  });
  test("mid-batch failure propagates; no partial-success path", async () => {
    // Fake driver with batch-transaction semantics: applies to a copy and
    // only commits if every statement succeeds.
    const committed: string[] = ["original"];
    const db = {
      batch: async (stmts: unknown[]) => {
        const working = [...committed];
        for (const s of stmts as string[]) {
          if (s === "BOOM") throw new Error("injected failure");
          working.push(s);
        }
        committed.splice(0, committed.length, ...working);
      },
    };
    await expect(runBatch(db, ["delete-all", "BOOM", "insert"]))
      .rejects.toThrow("injected failure");
    expect(committed).toEqual(["original"]); // original state intact
  });
});
