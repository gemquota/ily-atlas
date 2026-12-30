import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Migration tests (card 30) on a disposable in-memory DB, never app.db. */
const DRIZZLE = join(import.meta.dir, "..", "..", "drizzle");
const files = readdirSync(DRIZZLE).filter((f) => f.endsWith(".sql")).sort();

function apply(db: Database, file: string) {
  for (const stmt of readFileSync(join(DRIZZLE, file), "utf8").split("--> statement-breakpoint"))
    if (stmt.trim()) db.exec(stmt);
}
const tables = (db: Database) =>
  (db.query("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[])
    .map((r) => r.name);

describe("drizzle migrations", () => {
  test("fresh install: all migrations apply, core tables + role column exist", () => {
    expect(files.length).toBe(3);
    const db = new Database(":memory:");
    for (const f of files) apply(db, f);
    for (const t of ["records", "edges", "changes", "views", "meta"])
      expect(tables(db)).toContain(t);
    const cols = (db.query("PRAGMA table_info(records)").all() as { name: string }[]).map((r) => r.name);
    expect(cols).toContain("role");
    db.close();
  });
  test("upgrade: record written before role migration survives it", () => {
    const db = new Database(":memory:");
    apply(db, files[0]!); apply(db, files[1]!);
    db.exec("INSERT INTO records (id, type, title, created_at, updated_at) VALUES ('r1', 'Scene', 'Kept', 0, 0)");
    apply(db, files[2]!);
    const row = db.query("SELECT title, role FROM records WHERE id='r1'").get() as { title: string; role: string };
    expect(row).toEqual({ title: "Kept", role: "" });
    db.close();
  });
  test("rollback: failed write in a transaction leaves prior state intact", () => {
    const db = new Database(":memory:");
    for (const f of files) apply(db, f);
    db.exec("INSERT INTO records (id, type, title, created_at, updated_at) VALUES ('r1', 'Scene', 'Original', 0, 0)");
    expect(() => db.transaction(() => {
      db.exec("DELETE FROM records");
      db.exec("INSERT INTO records (id, type, title) VALUES ('r1', 'Scene', 'A', 0, 0), ('r1', 'Scene', 'B', 0, 0)");
    })()).toThrow();
    const row = db.query("SELECT title FROM records WHERE id='r1'").get() as { title: string };
    expect(row.title).toBe("Original");
    db.close();
  });
});
