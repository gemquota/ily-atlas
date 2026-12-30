import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import seedData from "./seed.json";
import { applyChangeSpecToData, type SpecRec, type SpecEdge } from "./changeSpec";
import { applyDarkRoomReportToData } from "./darkRoomReport";
import { validateImport, RECORD_STATUSES } from "./importValidation";
import { runBatch, type BatchDb } from "./atomic";

const S = (max = 4000) => z.string().max(max).default("");
export const recordSchema = z.object({
  id: z.string().trim().min(1).max(180),
  type: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(300),
  parentId: S(180), area: S(200), zone: S(200), stage: S(200), destination: S(200), scene: S(200),
  order: z.number().int().min(-100000).max(1000000).default(0),
  status: z.string().max(60).default("unknown/needs-audit"),
  role: z.enum(["transit","stage","retention-loop","unlock","system","placeholder",""]).default(""),
  summary: S(6000), entryGate: S(3000), completionGate: S(3000),
  minTaps: z.number().int().min(0).max(100000).nullable().default(null),
  minActions: z.number().int().min(0).max(100000).nullable().default(null),
  variable: S(4000), duration: S(300), failure: S(4000), persistence: S(4000),
  rewards: S(2000), dependencies: S(2000), source: S(2000), verification: S(2000), notes: S(6000),
  tags: z.array(z.string().max(80)).max(40).default([]),
  x: z.number().min(-5000).max(10000).default(0), y: z.number().min(-5000).max(10000).default(0),
  extra: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.string().default(""), updatedAt: z.string().default(""),
});
export const edgeSchema = z.object({
  id: z.string().trim().min(1).max(220), fromId: z.string().min(1).max(180), toId: z.string().min(1).max(180),
  kind: z.string().min(1).max(60), label: S(300), status: z.string().max(60).default("implemented-unverified"),
});
type Rec = z.infer<typeof recordSchema>;
type Edge = z.infer<typeof edgeSchema>;

function requireOwner(ctx: Ctx) {
  // Missing viewer is never trusted (signed-out guests have none either);
  // only an explicit owner flag passes. Spoofed/truthy shapes fail.
  if (!ctx.viewer || ctx.viewer.isOwner !== true) throw new Error("Owner-only: this Atlas can be edited only by its owner.");
}
type Db = ReturnType<Ctx["db"]>;
/** One batch = one transaction: multi-step mutations land whole or not at all. */
const batchAll = (db: Db, stmts: unknown[]) => runBatch(db as unknown as BatchDb, stmts);
function toRec(r: typeof schema.records.$inferSelect): Rec {
  let tags: string[] = []; let extra: Record<string, unknown> = {};
  // Corrupt stored JSON fails loudly naming the record; silently
  // substituting []/{} would disguise data loss as empty state.
  try { tags = JSON.parse(r.tags); } catch { throw new Error(`Corrupt stored tags JSON on record ${r.id}; original preserved, repair before continuing.`); }
  try { extra = JSON.parse(r.extra); } catch { throw new Error(`Corrupt stored extra JSON on record ${r.id}; original preserved, repair before continuing.`); }
  return { id: r.id, type: r.type, title: r.title, parentId: r.parentId, area: r.area, zone: r.zone, stage: r.stage,
    destination: r.destination, scene: r.scene, order: r.ord, status: r.status, role: (r.role ?? "") as Rec["role"], summary: r.summary,
    entryGate: r.entryGate, completionGate: r.completionGate, minTaps: r.minTaps, minActions: r.minActions,
    variable: r.variable, duration: r.duration, failure: r.failure, persistence: r.persistence, rewards: r.rewards,
    dependencies: r.dependencies, source: r.source, verification: r.verification, notes: r.notes,
    tags: Array.isArray(tags) ? tags.map(String) : [], x: r.x, y: r.y, extra,
    createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() };
}
function toRow(r: Rec) {
  return { id: r.id, type: r.type, title: r.title, parentId: r.parentId, area: r.area, zone: r.zone, stage: r.stage,
    destination: r.destination, scene: r.scene, ord: r.order, status: r.status, role: r.role, summary: r.summary,
    entryGate: r.entryGate, completionGate: r.completionGate, minTaps: r.minTaps, minActions: r.minActions,
    variable: r.variable, duration: r.duration, failure: r.failure, persistence: r.persistence, rewards: r.rewards,
    dependencies: r.dependencies, source: r.source, verification: r.verification, notes: r.notes,
    tags: JSON.stringify(r.tags), x: r.x, y: r.y, extra: JSON.stringify(r.extra), updatedAt: new Date() };
}
function changeStmt(db: Db, kind: string, recordId: string, summary: string, before: unknown, after: unknown) {
  return db.insert(schema.changes).values({
    kind, recordId, summary, beforeJson: before == null ? "" : JSON.stringify(before),
    afterJson: after == null ? "" : JSON.stringify(after) });
}
async function logChange(ctx: Ctx, kind: string, recordId: string, summary: string, before: unknown, after: unknown) {
  await changeStmt(ctx.db<typeof schema>(), kind, recordId, summary, before, after);
}
async function allRecords(ctx: Ctx): Promise<Rec[]> {
  const rows = await ctx.db<typeof schema>().select().from(schema.records).orderBy(asc(schema.records.ord), asc(schema.records.id));
  return rows.map(toRec);
}
async function allEdges(ctx: Ctx): Promise<Edge[]> {
  const rows = await ctx.db<typeof schema>().select().from(schema.edges).orderBy(asc(schema.edges.id));
  return rows.map((e) => ({ id: e.id, fromId: e.fromId, toId: e.toId, kind: e.kind, label: e.label, status: e.status }));
}
function validate(records: Rec[], edges: Edge[]): string[] {
  return validateImport(records, edges);
}
async function seed(ctx: Ctx, forceArg: boolean, canUpgrade: boolean) {
  let force = forceArg;
  const db = ctx.db<typeof schema>();
  const existing = await db.select({ id: schema.records.id }).from(schema.records).limit(1);
  if (existing.length && !force) {
    // Upgrade a pristine seed (no user changes/views yet) to the current
    // seed. Never touch an edited Atlas.
    if (!canUpgrade) return { seeded: false, records: 0, edges: 0 };
    const userChanges = (await db.select().from(schema.changes)).filter((c) => c.kind !== "seed");
    const userViews = await db.select().from(schema.views).limit(1);
    if (userChanges.length || userViews.length) return { seeded: false, records: 0, edges: 0 };
    force = true;
  }
  const data = seedData as unknown as { records: unknown[]; edges: unknown[] };
  const recs = data.records.map((r) => recordSchema.parse(r));
  const eds = data.edges.map((e) => edgeSchema.parse(e));
  const seedIssues = validateImport(recs, eds);
  if (seedIssues.length) throw new Error(`Seed rejected: ${seedIssues.slice(0, 5).join("; ")}`);
  const stmts: unknown[] = [];
  if (force) stmts.push(db.delete(schema.edges), db.delete(schema.records));
  for (let i = 0; i < recs.length; i += 50) stmts.push(db.insert(schema.records).values(recs.slice(i, i + 50).map(toRow)));
  for (let i = 0; i < eds.length; i += 50) stmts.push(db.insert(schema.edges).values(eds.slice(i, i + 50).map((e) => ({ ...e, updatedAt: new Date() }))));
  stmts.push(changeStmt(db, "seed", "", `Seeded ${recs.length} records / ${eds.length} edges from ILY source`, null, null));
  await batchAll(db, stmts);
  ctx.invalidateQueries();
  return { seeded: true, records: recs.length, edges: eds.length };
}
/** Statements restoring one change snapshot; caller batches them with the undone-flag update so undo/redo is atomic. */
function snapshotStmts(db: Db, kind: string, json: string): unknown[] {
  if (kind.startsWith("record")) {
    if (!json) return [];
    const snap = JSON.parse(json) as Rec | null;
    const del = (snap as unknown as { deleted?: string })?.deleted;
    if (del) return [db.delete(schema.records).where(eq(schema.records.id, del))];
    if (snap) { const r = recordSchema.parse(snap);
      return [db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) })]; }
  } else if (kind.startsWith("edge")) {
    if (!json) return [];
    const snap = JSON.parse(json) as Edge | { deleted: string };
    if ("deleted" in snap && snap.deleted) return [db.delete(schema.edges).where(eq(schema.edges.id, snap.deleted))];
    const e = edgeSchema.parse(snap);
    return [db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
      .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } })];
  } else if (kind === "bulk-status") {
    if (!json) return [];
    const arr = JSON.parse(json) as { id: string; status: string }[];
    return arr.map((a) => db.update(schema.records).set({ status: a.status, updatedAt: new Date() }).where(eq(schema.records.id, a.id)));
  }
  return [];
}

export const Actions = {
  getAll: defineAction({
    description: "Loads every Atlas record, edge, saved view and recent change, plus validation issues.",
    request: z.object({}),
    response: z.object({ records: z.array(recordSchema), edges: z.array(edgeSchema),
      views: z.array(z.object({ id: z.string(), name: z.string(), config: z.string() })),
      changes: z.array(z.object({ id: z.number(), kind: z.string(), recordId: z.string(), summary: z.string(), undone: z.boolean(), createdAt: z.string() })),
      issues: z.array(z.string()), isOwner: z.boolean() }),
    async handler(ctx) {
      const [records, edges] = await Promise.all([allRecords(ctx), allEdges(ctx)]);
      const db = ctx.db<typeof schema>();
      const views = await db.select().from(schema.views).orderBy(asc(schema.views.name));
      const changes = await db.select().from(schema.changes).orderBy(desc(schema.changes.id)).limit(80);
      return { records, edges, views: views.map((v) => ({ id: v.id, name: v.name, config: v.config })),
        changes: changes.map((c) => ({ id: c.id, kind: c.kind, recordId: c.recordId, summary: c.summary, undone: c.undone === 1, createdAt: c.createdAt.toISOString() })),
        issues: validate(records, edges), isOwner: !!ctx.viewer && ctx.viewer.isOwner };
    },
  }),
  seedAtlas: defineAction({
    description: "Seeds the Atlas from the ILY source snapshot when empty (force replaces all records).",
    request: z.object({ force: z.boolean().default(false) }),
    response: z.object({ seeded: z.boolean(), records: z.number(), edges: z.number() }),
    async handler(ctx, args) {
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either).
      requireOwner(ctx);
      return seed(ctx, args.force, true);
    },
  }),
  applyChangeSpec: defineAction({
    description: "Applies the 2026-12-29 ILY Atlas Change Specification (hygiene, role + Transit/Stage renumbering, fork split, diegetic menu/retention/cut-line systems, proposed records) to the Atlas only, in Section 8 order; idempotent.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), records: z.number(), edges: z.number(),
      added: z.number(), removed: z.number(), summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      // Owner-only (guests have no viewer; missing viewer != trusted task).
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const edges = await allEdges(ctx);
      const out = applyChangeSpecToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const nextEdges = out.edges.map((e) => edgeSchema.parse(e));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const beforeEdge = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      const nextRecIds = new Set(nextRecs.map((r) => r.id));
      const nextEdgeIds = new Set(nextEdges.map((e) => e.id));
      const stmts: unknown[] = [];
      for (const e of edges) if (!nextEdgeIds.has(e.id))
        stmts.push(db.delete(schema.edges).where(eq(schema.edges.id, e.id)));
      for (const r of records) if (!nextRecIds.has(r.id))
        stmts.push(db.delete(schema.records).where(eq(schema.records.id, r.id)));
      let changed = 0;
      for (const r of nextRecs) {
        if (beforeRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        stmts.push(db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) }));
      }
      for (const e of nextEdges) {
        if (beforeEdge.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        stmts.push(db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } }));
      }
      const summary = changed || out.report.removed
        ? `Change spec applied: ${out.report.records} records / ${out.report.edges} edges ` +
          `(+${out.report.added} new, −${out.report.removed} shadow duplicates, ` +
          `${out.report.boilerplateStripped} boilerplate fields stripped, ` +
          `${out.report.undefinedFixed} undefined. summaries fixed). ` +
          `Checks: ${out.report.checks.join("; ")}. Atlas only — ILY runtime unchanged.`
        : `Change spec already applied: ${out.report.records} records / ${out.report.edges} edges. Checks: ${out.report.checks.join("; ")}.`;
      stmts.push(db.insert(schema.meta).values({ key: "change_spec_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } }));
      if (changed || out.report.removed)
        stmts.push(changeStmt(db, "change-spec", "", summary, null, null));
      await batchAll(db, stmts);
      ctx.invalidateQueries();
      return { ok: true, records: out.report.records, edges: out.report.edges,
        added: out.report.added, removed: out.report.removed, summary, checks: out.report.checks };
    },
  }),
  applySemanticRework: defineAction({
    description: "Applies the 2026-12-29 semantic rework to stored data: the World formerly stored as “The Dark Room” becomes Dark World containing the Region The Dark Room (area field + World record renamed; Region title, ids, parents and prose otherwise untouched). Idempotent.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), renamed: z.number(), summary: z.string() }),
    async handler(ctx) {
      // Owner-only, same as applyChangeSpec.
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      let renamed = 0;
      const stmts: unknown[] = [];
      for (const r of records) {
        const next = { ...r };
        if (next.area === "The Dark Room") next.area = "Dark World";
        if (next.id === "area-dark-room" && next.title === "The Dark Room") {
          next.title = "Dark World";
          if (next.summary === "World layer: The Dark Room.")
            next.summary = "World layer: Dark World — contains the Region The Dark Room.";
        }
        if (next.id === "zone-dark-room" && next.summary === "Zone cluster within The Dark Room.")
          next.summary = "Region inside Dark World: the room the journey starts in.";
        if (JSON.stringify(next) !== JSON.stringify(r)) {
          renamed++;
          stmts.push(db.insert(schema.records).values(toRow(next))
            .onConflictDoUpdate({ target: schema.records.id, set: toRow(next) }));
        }
      }
      const summary = renamed
        ? `Semantic rework applied: Dark World now contains the Region The Dark Room (${renamed} records renamed). Atlas only — ILY runtime unchanged.`
        : "Semantic rework already in the data: Dark World contains The Dark Room.";
      stmts.push(db.insert(schema.meta).values({ key: "semantic_rework_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } }));
      if (renamed) stmts.push(changeStmt(db, "semantic-rework", "", summary, null, null));
      await batchAll(db, stmts);
      ctx.invalidateQueries();
      return { ok: true, renamed, summary };
    },
  }),
  applyDarkRoomReport: defineAction({
    description: "Applies the 2026-12-29 ILY Dark Room build report: adds tap-flash/sparkle/hold-growth/ripple mechanic records and records audit evidence plus the exact ✅ blockers (moto check owed, ripple wavefront not visually verified) on Dark World, The Dark Room and Transit 0 — status stays implemented-unverified, not implemented-live. Idempotent.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      // Owner-only, same as applyChangeSpec.
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyDarkRoomReportToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const stmts: unknown[] = [];
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        stmts.push(db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) }));
      }
      stmts.push(db.insert(schema.meta).values({ key: "dark_room_report_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } }));
      if (out.added || out.updated)
        stmts.push(changeStmt(db, "dark-room-report", "area-dark-room", out.summary, null, null));
      await batchAll(db, stmts);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  dedupeAtlas: defineAction({
    description: "Removes shadow duplicate records (Puzzle/Message restating their Scene, Route records restating route lines, contains edges restating parents), merging puzzle gates/tone into the Scene and retargeting award edges.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), removedRecords: z.number(), removedEdges: z.number(), summary: z.string() }),
    async handler(ctx) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const records = await allRecords(ctx); const edges = await allEdges(ctx);
      const byId = new Map(records.map((r) => [r.id, r]));
      let removedRecords = 0, removedEdges = 0;
      const stmts: unknown[] = [];
      const dropped = new Set<string>();
      const dropRecord = (id: string) => {
        if (dropped.has("r:" + id)) return; dropped.add("r:" + id);
        stmts.push(db.delete(schema.records).where(eq(schema.records.id, id))); removedRecords++; };
      const dropEdge = (id: string) => {
        if (dropped.has("e:" + id)) return; dropped.add("e:" + id);
        stmts.push(db.delete(schema.edges).where(eq(schema.edges.id, id))); removedEdges++; };
      // Puzzle/Message whose summary exactly matches a Scene under the same
      // parent are shadows of that Scene; merge puzzle-only fields first.
      for (const pz of records.filter((r) => r.type === "Puzzle" || r.type === "Message")) {
        const scene = records.find((r) => r.type === "Scene" && r.summary === pz.summary &&
          (pz.type === "Message" || r.parentId === pz.parentId));
        if (!scene) continue;
        if (pz.type === "Puzzle") {
          const merged = { ...scene };
          if (!merged.completionGate && pz.completionGate) merged.completionGate = pz.completionGate;
          const tone = /Tone: ([^.]+)/.exec(pz.notes)?.[1];
          if (tone && !merged.notes.includes(tone)) merged.notes = `${merged.notes} Tone: ${tone}.`.trim();
          if (JSON.stringify(merged) !== JSON.stringify(scene))
            stmts.push(db.insert(schema.records).values(toRow(merged))
              .onConflictDoUpdate({ target: schema.records.id, set: toRow(merged) }));
        }
        for (const e of edges.filter((e) => e.fromId === pz.id)) {
          const dup = edges.some((x) => x.id !== e.id && x.fromId === scene.id && x.kind === e.kind && x.toId === e.toId);
          if (dup) dropEdge(e.id);
          else {
            stmts.push(db.update(schema.edges).set({ fromId: scene.id, updatedAt: new Date() })
              .where(eq(schema.edges.id, e.id)));
            e.fromId = scene.id;
          }
        }
        for (const e of edges.filter((e) => e.toId === pz.id)) dropEdge(e.id);
        dropRecord(pz.id); byId.delete(pz.id);
      }
      // Route records restating a route-to leg, with no unique fields.
      for (const rt of records.filter((r) => r.type === "Route" && !r.entryGate && !r.completionGate && !r.notes)) {
        if (!edges.some((e) => e.kind === "route-to" && (e.label === rt.title || e.fromId === rt.id))) continue;
        for (const e of edges.filter((e) => e.fromId === rt.id || e.toId === rt.id)) dropEdge(e.id);
        dropRecord(rt.id); byId.delete(rt.id);
      }
      // Contains edges that merely restate parentId.
      for (const e of edges.filter((e) => e.kind === "contains" && byId.get(e.toId)?.parentId === e.fromId))
        dropEdge(e.id);
      const summary = removedRecords || removedEdges
        ? `Removed ${removedRecords} shadow duplicate records and ${removedEdges} duplicate edges.`
        : "No shadow duplicates found.";
      stmts.push(changeStmt(db, "dedupe", "", summary, null, null));
      await batchAll(db, stmts);
      ctx.invalidateQueries();
      return { ok: true, removedRecords, removedEdges, summary };
    },
  }),
  upsertRecord: defineAction({
    description: "Creates or updates one Atlas record, rejecting parent cycles.",
    request: z.object({ record: recordSchema }),
    response: z.object({ ok: z.boolean(), issues: z.array(z.string()) }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>(); const r = args.record;
      const records = await allRecords(ctx);
      const before = records.find((x) => x.id === r.id) ?? null;
      const next = before ? records.map((x) => (x.id === r.id ? r : x)) : [...records, r];
      const issues = validate(next, await allEdges(ctx))
        .filter((i) => i.startsWith("Cycle") || i.startsWith(`Invalid status: ${r.id} `));
      if (issues.length) throw new Error(issues[0]);
      await batchAll(db, [
        db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) }),
        changeStmt(db, "record-upsert", r.id, `${before ? "Edited" : "Added"} ${r.type} “${r.title}”`,
          before ?? { deleted: r.id }, r),
      ]);
      ctx.invalidateQueries();
      return { ok: true, issues: validate(next, await allEdges(ctx)) };
    },
  }),
  deleteRecord: defineAction({
    description: "Deletes one record (children keep a dangling parent flagged by validation until reparented).",
    request: z.object({ id: z.string().min(1) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const before = (await allRecords(ctx)).find((x) => x.id === args.id) ?? null;
      await batchAll(db, [
        db.delete(schema.records).where(eq(schema.records.id, args.id)),
        changeStmt(db, "record-delete", args.id, `Deleted ${before?.type ?? "record"} “${before?.title ?? args.id}”`, before, { deleted: args.id }),
      ]);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  upsertEdge: defineAction({
    description: "Creates or updates one relationship edge between records.",
    request: z.object({ edge: edgeSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>(); const e = args.edge;
      const known = new Set((await allRecords(ctx)).map((r) => r.id));
      if (!known.has(e.fromId) || !known.has(e.toId))
        throw new Error(`Broken edge ${e.id}: endpoint ${!known.has(e.fromId) ? e.fromId : e.toId} missing`);
      const before = (await allEdges(ctx)).find((x) => x.id === e.id) ?? null;
      await batchAll(db, [
        db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } }),
        changeStmt(db, "edge-upsert", e.id, `${before ? "Edited" : "Added"} edge ${e.fromId} —${e.kind}→ ${e.toId}`, before ?? { deleted: e.id }, e),
      ]);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteEdge: defineAction({
    description: "Deletes one relationship edge.",
    request: z.object({ id: z.string().min(1) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const before = (await allEdges(ctx)).find((x) => x.id === args.id) ?? null;
      await batchAll(db, [
        db.delete(schema.edges).where(eq(schema.edges.id, args.id)),
        changeStmt(db, "edge-delete", args.id, `Deleted edge ${before?.fromId ?? ""} → ${before?.toId ?? args.id}`, before, { deleted: args.id }),
      ]);
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  bulkStatus: defineAction({
    description: "Sets the implementation status of many records at once.",
    request: z.object({ ids: z.array(z.string()).max(1000), status: z.string().max(60) }),
    response: z.object({ ok: z.boolean(), count: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      if (!(RECORD_STATUSES as readonly string[]).includes(args.status))
        throw new Error(`Invalid status: ${JSON.stringify(args.status)} (known: ${RECORD_STATUSES.join(", ")})`);
      const records = await allRecords(ctx);
      const existing = new Set(records.map((r) => r.id));
      const ids = [...new Set(args.ids)].filter((id) => existing.has(id));
      const before = records.filter((r) => ids.includes(r.id)).map((r) => ({ id: r.id, status: r.status }));
      await batchAll(db, [
        ...ids.map((id) => db.update(schema.records).set({ status: args.status, updatedAt: new Date() }).where(eq(schema.records.id, id))),
        changeStmt(db, "bulk-status", "", `Status → ${args.status} for ${ids.length} records`, before,
          ids.map((id) => ({ id, status: args.status }))),
      ]);
      ctx.invalidateQueries(); return { ok: true, count: ids.length };
    },
  }),
  importData: defineAction({
    description: "Imports records and edges from Atlas JSON, merging by id or replacing everything.",
    request: z.object({ records: z.array(recordSchema).max(5000), edges: z.array(edgeSchema).max(10000),
      mode: z.enum(["merge", "replace"]).default("merge") }),
    response: z.object({ ok: z.boolean(), records: z.number(), edges: z.number(), issues: z.array(z.string()) }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      // Pre-write validation: reject the whole import before any row is
      // touched. Merge imports may reference records already in the DB.
      const knownIds = args.mode === "merge"
        ? new Set((await allRecords(ctx)).map((r) => r.id)) : new Set<string>();
      const issues = validateImport(args.records, args.edges, knownIds);
      if (issues.length)
        throw new Error(`Import rejected: ${issues.slice(0, 5).join("; ")}${issues.length > 5 ? ` (+${issues.length - 5} more)` : ""}`);
      // Atomic write: deletes + upserts + change log in ONE batch, so a
      // mid-write failure leaves the previous Atlas intact (planImportOps
      // in atomic.ts is the tested write order).
      const stmts: unknown[] = [];
      if (args.mode === "replace") stmts.push(db.delete(schema.edges), db.delete(schema.records));
      for (const r of args.records)
        stmts.push(db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) }));
      for (const e of args.edges)
        stmts.push(db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } }));
      stmts.push(changeStmt(db, "import", "", `Imported (${args.mode}) ${args.records.length} records / ${args.edges.length} edges`, null, null));
      await batchAll(db, stmts);
      ctx.invalidateQueries();
      return { ok: true, records: args.records.length, edges: args.edges.length, issues };
    },
  }),
  undo: defineAction({
    description: "Undoes the most recent Atlas change.",
    request: z.object({}), response: z.object({ ok: z.boolean(), summary: z.string() }),
    async handler(ctx) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.changes).where(eq(schema.changes.undone, 0)).orderBy(desc(schema.changes.id)).limit(20);
      const c = rows.find((r) => ["record-upsert", "record-delete", "edge-upsert", "edge-delete", "bulk-status"].includes(r.kind));
      if (!c) return { ok: false, summary: "Nothing to undo." };
      await batchAll(db, [...snapshotStmts(db, c.kind, c.beforeJson),
        db.update(schema.changes).set({ undone: 1 }).where(eq(schema.changes.id, c.id))]);
      ctx.invalidateQueries(); return { ok: true, summary: `Undid: ${c.summary}` };
    },
  }),
  redo: defineAction({
    description: "Redoes the most recently undone Atlas change.",
    request: z.object({}), response: z.object({ ok: z.boolean(), summary: z.string() }),
    async handler(ctx) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.changes).where(eq(schema.changes.undone, 1)).orderBy(desc(schema.changes.id)).limit(1);
      const c = rows[0]; if (!c) return { ok: false, summary: "Nothing to redo." };
      await batchAll(db, [...snapshotStmts(db, c.kind, c.afterJson),
        db.update(schema.changes).set({ undone: 0 }).where(eq(schema.changes.id, c.id))]);
      ctx.invalidateQueries(); return { ok: true, summary: `Redid: ${c.summary}` };
    },
  }),
  saveView: defineAction({
    description: "Saves a named filter/layer view inside the Atlas.",
    request: z.object({ id: z.string().min(1).max(120), name: z.string().trim().min(1).max(120), config: z.string().max(8000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      await ctx.db<typeof schema>().insert(schema.views).values(args)
        .onConflictDoUpdate({ target: schema.views.id, set: { name: args.name, config: args.config } });
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  deleteView: defineAction({
    description: "Deletes a saved view.",
    request: z.object({ id: z.string().min(1) }), response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      await ctx.db<typeof schema>().delete(schema.views).where(eq(schema.views.id, args.id));
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
} satisfies ActionsModule;
