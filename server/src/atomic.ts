/**
 * Atomic multi-step mutations (card 30). The Space DB surface evidenced in
 * this codebase family is `db.batch([...])` (see Ily-dev actions): one
 * batch is one transaction — all statements land or none do. Every
 * multi-row mutation here therefore builds its full statement list first
 * and submits it as a single batch, instead of awaiting writes one by one
 * (where a mid-write failure left a partial import / half-applied spec).
 *
 * `planImportOps` is the pure, testable description of an import's write
 * order; actions.ts maps ops to Drizzle statements 1:1.
 */
export type ImportOp =
  | { op: "delete-edges" }
  | { op: "delete-records" }
  | { op: "upsert-record"; id: string }
  | { op: "upsert-edge"; id: string }
  | { op: "log-change" };

export function planImportOps(
  mode: "merge" | "replace",
  recordIds: string[],
  edgeIds: string[],
): ImportOp[] {
  const ops: ImportOp[] = [];
  if (mode === "replace") ops.push({ op: "delete-edges" }, { op: "delete-records" });
  for (const id of recordIds) ops.push({ op: "upsert-record", id });
  for (const id of edgeIds) ops.push({ op: "upsert-edge", id });
  ops.push({ op: "log-change" });
  return ops;
}

export interface BatchDb {
  batch: (statements: unknown[]) => Promise<unknown>;
}

/**
 * Submit statements as ONE batch. An empty list is a no-op (some drivers
 * reject empty batches). If the batch throws, nothing was applied and the
 * error propagates — callers must not report partial success.
 */
export async function runBatch(db: BatchDb, statements: unknown[]): Promise<void> {
  if (statements.length === 0) return;
  await db.batch(statements);
}
