import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import seedData from "./seed.json";
import { applyChangeSpecToData, type SpecRec, type SpecEdge } from "./changeSpec";
import { applyDarkRoomReportToData } from "./darkRoomReport";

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
  if (!ctx.viewer || !ctx.viewer.isOwner) throw new Error("Owner-only: this Atlas can be edited only by its owner.");
}
function toRec(r: typeof schema.records.$inferSelect): Rec {
  let tags: string[] = []; let extra: Record<string, unknown> = {};
  try { tags = JSON.parse(r.tags); } catch { /* keep */ }
  try { extra = JSON.parse(r.extra); } catch { /* keep */ }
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
async function logChange(ctx: Ctx, kind: string, recordId: string, summary: string, before: unknown, after: unknown) {
  await ctx.db<typeof schema>().insert(schema.changes).values({
    kind, recordId, summary, beforeJson: before == null ? "" : JSON.stringify(before),
    afterJson: after == null ? "" : JSON.stringify(after) });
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
  const issues: string[] = []; const ids = new Set<string>();
  for (const r of records) { if (ids.has(r.id)) issues.push(`Duplicate id: ${r.id}`); ids.add(r.id); }
  for (const r of records) if (r.parentId && !ids.has(r.parentId)) issues.push(`Orphan: ${r.id} parent ${r.parentId} missing`);
  for (const e of edges) { if (!ids.has(e.fromId)) issues.push(`Broken edge ${e.id}: from ${e.fromId} missing`);
    if (!ids.has(e.toId)) issues.push(`Broken edge ${e.id}: to ${e.toId} missing`); }
  const parent = new Map(records.map((r) => [r.id, r.parentId]));
  for (const r of records) { const seen = new Set<string>(); let cur: string | undefined = r.id;
    while (cur) { if (seen.has(cur)) { issues.push(`Cycle through ${r.id}`); break; } seen.add(cur); cur = parent.get(cur) || undefined; } }
  return [...new Set(issues)].slice(0, 200);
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
  if (force) { await db.delete(schema.edges); await db.delete(schema.records); }
  for (let i = 0; i < recs.length; i += 50) await db.insert(schema.records).values(recs.slice(i, i + 50).map(toRow));
  for (let i = 0; i < eds.length; i += 50) await db.insert(schema.edges).values(eds.slice(i, i + 50).map((e) => ({ ...e, updatedAt: new Date() })));
  await logChange(ctx, "seed", "", `Seeded ${recs.length} records / ${eds.length} edges from ILY source`, null, null);
  ctx.invalidateQueries();
  return { seeded: true, records: recs.length, edges: eds.length };
}
async function applySnapshot(ctx: Ctx, kind: string, json: string) {
  const db = ctx.db<typeof schema>();
  if (kind.startsWith("record")) {
    if (!json) return;
    const snap = JSON.parse(json) as Rec | null;
    // snapshot carries the record to restore, or {deleted:id}
    const del = (snap as unknown as { deleted?: string })?.deleted;
    if (del) { await db.delete(schema.records).where(eq(schema.records.id, del)); return; }
    if (snap) { const r = recordSchema.parse(snap);
      await db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) }); }
  } else if (kind.startsWith("edge")) {
    if (!json) return;
    const snap = JSON.parse(json) as Edge | { deleted: string };
    if ("deleted" in snap && snap.deleted) { await db.delete(schema.edges).where(eq(schema.edges.id, snap.deleted)); return; }
    const e = edgeSchema.parse(snap);
    await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
      .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
  } else if (kind === "bulk-status") {
    if (!json) return;
    const arr = JSON.parse(json) as { id: string; status: string }[];
    for (const a of arr) await db.update(schema.records).set({ status: a.status, updatedAt: new Date() }).where(eq(schema.records.id, a.id));
  }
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
      for (const e of edges) if (!nextEdgeIds.has(e.id))
        await db.delete(schema.edges).where(eq(schema.edges.id, e.id));
      for (const r of records) if (!nextRecIds.has(r.id))
        await db.delete(schema.records).where(eq(schema.records.id, r.id));
      let changed = 0;
      for (const r of nextRecs) {
        if (beforeRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      for (const e of nextEdges) {
        if (beforeEdge.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      const summary = changed || out.report.removed
        ? `Change spec applied: ${out.report.records} records / ${out.report.edges} edges ` +
          `(+${out.report.added} new, −${out.report.removed} shadow duplicates, ` +
          `${out.report.boilerplateStripped} boilerplate fields stripped, ` +
          `${out.report.undefinedFixed} undefined. summaries fixed). ` +
          `Checks: ${out.report.checks.join("; ")}. Atlas only — ILY runtime unchanged.`
        : `Change spec already applied: ${out.report.records} records / ${out.report.edges} edges. Checks: ${out.report.checks.join("; ")}.`;
      await db.insert(schema.meta).values({ key: "change_spec_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      if (changed || out.report.removed)
        await logChange(ctx, "change-spec", "", summary, null, null);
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
          await db.insert(schema.records).values(toRow(next))
            .onConflictDoUpdate({ target: schema.records.id, set: toRow(next) });
        }
      }
      await db.insert(schema.meta).values({ key: "semantic_rework_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      const summary = renamed
        ? `Semantic rework applied: Dark World now contains the Region The Dark Room (${renamed} records renamed). Atlas only — ILY runtime unchanged.`
        : "Semantic rework already in the data: Dark World contains The Dark Room.";
      if (renamed) await logChange(ctx, "semantic-rework", "", summary, null, null);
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
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "dark_room_report_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "dark-room-report", "area-dark-room", out.summary, null, null);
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
      const dropRecord = async (id: string) => {
        await db.delete(schema.records).where(eq(schema.records.id, id)); removedRecords++; };
      const dropEdge = async (id: string) => {
        await db.delete(schema.edges).where(eq(schema.edges.id, id)); removedEdges++; };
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
            await db.insert(schema.records).values(toRow(merged))
              .onConflictDoUpdate({ target: schema.records.id, set: toRow(merged) });
        }
        for (const e of edges.filter((e) => e.fromId === pz.id)) {
          const dup = edges.some((x) => x.id !== e.id && x.fromId === scene.id && x.kind === e.kind && x.toId === e.toId);
          if (dup) await dropEdge(e.id);
          else {
            await db.update(schema.edges).set({ fromId: scene.id, updatedAt: new Date() })
              .where(eq(schema.edges.id, e.id));
            e.fromId = scene.id;
          }
        }
        for (const e of edges.filter((e) => e.toId === pz.id)) await dropEdge(e.id);
        await dropRecord(pz.id); byId.delete(pz.id);
      }
      // Route records restating a route-to leg, with no unique fields.
      for (const rt of records.filter((r) => r.type === "Route" && !r.entryGate && !r.completionGate && !r.notes)) {
        if (!edges.some((e) => e.kind === "route-to" && (e.label === rt.title || e.fromId === rt.id))) continue;
        for (const e of edges.filter((e) => e.fromId === rt.id || e.toId === rt.id)) await dropEdge(e.id);
        await dropRecord(rt.id); byId.delete(rt.id);
      }
      // Contains edges that merely restate parentId.
      for (const e of edges.filter((e) => e.kind === "contains" && byId.get(e.toId)?.parentId === e.fromId))
        await dropEdge(e.id);
      const summary = removedRecords || removedEdges
        ? `Removed ${removedRecords} shadow duplicate records and ${removedEdges} duplicate edges.`
        : "No shadow duplicates found.";
      await logChange(ctx, "dedupe", "", summary, null, null);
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
      const issues = validate(next, await allEdges(ctx)).filter((i) => i.startsWith("Cycle"));
      if (issues.length) throw new Error(issues[0]);
      await db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      await logChange(ctx, "record-upsert", r.id, `${before ? "Edited" : "Added"} ${r.type} “${r.title}”`,
        before ?? { deleted: r.id }, r);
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
      await db.delete(schema.records).where(eq(schema.records.id, args.id));
      await logChange(ctx, "record-delete", args.id, `Deleted ${before?.type ?? "record"} “${before?.title ?? args.id}”`, before, { deleted: args.id });
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  upsertEdge: defineAction({
    description: "Creates or updates one relationship edge between records.",
    request: z.object({ edge: edgeSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>(); const e = args.edge;
      const before = (await allEdges(ctx)).find((x) => x.id === e.id) ?? null;
      await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
        .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      await logChange(ctx, "edge-upsert", e.id, `${before ? "Edited" : "Added"} edge ${e.fromId} —${e.kind}→ ${e.toId}`, before ?? { deleted: e.id }, e);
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
      await db.delete(schema.edges).where(eq(schema.edges.id, args.id));
      await logChange(ctx, "edge-delete", args.id, `Deleted edge ${before?.fromId ?? ""} → ${before?.toId ?? args.id}`, before, { deleted: args.id });
      ctx.invalidateQueries(); return { ok: true };
    },
  }),
  bulkStatus: defineAction({
    description: "Sets the implementation status of many records at once.",
    request: z.object({ ids: z.array(z.string()).max(1000), status: z.string().max(60) }),
    response: z.object({ ok: z.boolean(), count: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const records = await allRecords(ctx);
      const before = records.filter((r) => args.ids.includes(r.id)).map((r) => ({ id: r.id, status: r.status }));
      for (const id of args.ids) await db.update(schema.records).set({ status: args.status, updatedAt: new Date() }).where(eq(schema.records.id, id));
      await logChange(ctx, "bulk-status", "", `Status → ${args.status} for ${args.ids.length} records`, before,
        args.ids.map((id) => ({ id, status: args.status })));
      ctx.invalidateQueries(); return { ok: true, count: args.ids.length };
    },
  }),
  importData: defineAction({
    description: "Imports records and edges from Atlas JSON, merging by id or replacing everything.",
    request: z.object({ records: z.array(recordSchema).max(5000), edges: z.array(edgeSchema).max(10000),
      mode: z.enum(["merge", "replace"]).default("merge") }),
    response: z.object({ ok: z.boolean(), records: z.number(), edges: z.number(), issues: z.array(z.string()) }),
    async handler(ctx, args) {
      requireOwner(ctx); const db = ctx.db<typeof schema>();
      const issues = validate(args.records, args.edges);
      if (issues.some((i) => i.startsWith("Duplicate") || i.startsWith("Cycle")))
        throw new Error(`Import rejected: ${issues.find((i) => i.startsWith("Duplicate") || i.startsWith("Cycle"))}`);
      if (args.mode === "replace") { await db.delete(schema.edges); await db.delete(schema.records); }
      for (let i = 0; i < args.records.length; i += 50)
        for (const r of args.records.slice(i, i + 50))
          await db.insert(schema.records).values(toRow(r)).onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      for (const e of args.edges)
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      await logChange(ctx, "import", "", `Imported (${args.mode}) ${args.records.length} records / ${args.edges.length} edges`, null, null);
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
      await applySnapshot(ctx, c.kind, c.beforeJson);
      await db.update(schema.changes).set({ undone: 1 }).where(eq(schema.changes.id, c.id));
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
      await applySnapshot(ctx, c.kind, c.afterJson);
      await db.update(schema.changes).set({ undone: 0 }).where(eq(schema.changes.id, c.id));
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
