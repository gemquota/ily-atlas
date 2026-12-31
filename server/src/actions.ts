import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import seedData from "./seed.json";
import { applyChangeSpecToData, type SpecRec, type SpecEdge } from "./changeSpec";
import { applyDarkRoomReportToData } from "./darkRoomReport";
import { applyIlyUpdate0193ToData } from "./ilyUpdate0193";
import { applyIlyUpdate0194ToData } from "./ilyUpdate0194";
import { applyIlyUpdate0195ToData } from "./ilyUpdate0195";
import { applyIlyUpdate0196ToData } from "./ilyUpdate0196";
import { applyPlannedExpansionToData } from "./plannedExpansion";
import { applyTinyPlanetToData } from "./tinyPlanetUpdate";
import { applyTerrariumToData } from "./terrariumUpdate";
import { applyIlyUpdate0197ToData } from "./ilyUpdate0197";
import { applyIlyUpdate0198ToData } from "./ilyUpdate0198";
import { applyPlannedWorldsToData } from "./plannedWorlds";
import { applyIlyUpdate0199ToData } from "./ilyUpdate0199";
import { applyIlyUpdate01910ToData } from "./ilyUpdate01910";
import { applyIlyUpdate01911ToData } from "./ilyUpdate01911";
import { applyIlyUpdate01912ToData } from "./ilyUpdate01912";
import { applyIlyUpdate01913ToData } from "./ilyUpdate01913";
import { applyIlyUpdate01914ToData } from "./ilyUpdate01914";
import { applyIlyUpdate01915ToData } from "./ilyUpdate01915";
import { applyIlyUpdate01916ToData } from "./ilyUpdate01916";
import { applyIlyUpdate01917ToData } from "./ilyUpdate01917";
import { applyWorldBalanceToData } from "./worldBalance";
import { applyStorySyncToData, mergeStoryLines, type StoryLine, type StorySyncReport } from "./storySync";
import { applyKafkaHousePlanToData } from "./kafkaHousePlan";
import { applyMetaphorPlanToData } from "./metaphorPlan";
import { applyChainCorrectionToData } from "./chainCorrection";
import { applyAliceWorldToData } from "./aliceWorld";
import { applyIlyUpdate01918ToData } from "./ilyUpdate01918";
import { applyIlyUpdate01920ToData } from "./ilyUpdate01920";
import { applyIlyUpdate01921ToData } from "./ilyUpdate01921";
import { applyIlyUpdate01922ToData } from "./ilyUpdate01922";
import { applyIlyUpdate01923ToData } from "./ilyUpdate01923";
import { applyIlyUpdate01924ToData } from "./ilyUpdate01924";
import { applyStageTwoReorgToData } from "./stageTwoReorg";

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

const storyLineSchema = z.object({
  id: z.string().trim().min(1).max(180),
  stageId: z.string().trim().min(1).max(180),
  set: z.string().trim().min(1).max(120).default("Manual"),
  setOrder: z.number().int().min(-1000).max(1000).default(0),
  order: z.number().int().min(-100000).max(1000000).default(0),
  text: z.string().trim().min(1).max(6000),
  triggerKind: z.string().max(60).default("manual"),
  triggerValue: z.number().min(-1000000).max(1000000).default(0),
  phase: z.string().max(200).default(""),
  sceneTitle: z.string().max(300).default(""),
  sceneId: z.string().max(180).default(""),
  sourceRef: z.string().max(2000).default("Pasted narration sync (Story tab)"),
});
const storySyncResponse = z.object({ ok: z.boolean(), added: z.number(),
  updated: z.number(), conflicts: z.number(), missing: z.number(),
  summary: z.string(), checks: z.array(z.string()) });
async function persistStorySync(ctx: Ctx, out: StorySyncReport,
  before: Rec[], kind: string): Promise<z.infer<typeof storySyncResponse>> {
  const db = ctx.db<typeof schema>();
  const nextRecs = out.records.map((r) => recordSchema.parse(r));
  const beforeMap = new Map(before.map((r) =>
    [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
  let changed = 0;
  for (const r of nextRecs) {
    if (beforeMap.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
    changed++;
    await db.insert(schema.records).values(toRow(r))
      .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
  }
  await db.insert(schema.meta).values({ key: "story_sync_applied", value: "2026-12-30" })
    .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
  if (changed) await logChange(ctx, kind, "stage-1-opening-approach", out.summary, null, null);
  ctx.invalidateQueries();
  return { ok: true, added: out.added, updated: changed,
    conflicts: out.conflicts, missing: out.missing,
    summary: out.summary, checks: out.checks };
}

const viewSchema = z.object({ id: z.string(), name: z.string(), config: z.string() });
const changeSchema = z.object({ id: z.number(), kind: z.string(), recordId: z.string(),
  summary: z.string(), undone: z.boolean(), createdAt: z.string() });
async function atlasExtras(ctx: Ctx, records?: Rec[], edges?: Edge[]) {
  const db = ctx.db<typeof schema>();
  const [views, changes, recs, eds] = await Promise.all([
    db.select().from(schema.views).orderBy(asc(schema.views.name)),
    db.select().from(schema.changes).orderBy(desc(schema.changes.id)).limit(80),
    records ? Promise.resolve(records) : allRecords(ctx),
    edges ? Promise.resolve(edges) : allEdges(ctx),
  ]);
  return { views: views.map((v) => ({ id: v.id, name: v.name, config: v.config })),
    changes: changes.map((c) => ({ id: c.id, kind: c.kind, recordId: c.recordId,
      summary: c.summary, undone: c.undone === 1, createdAt: c.createdAt.toISOString() })),
    issues: validate(recs, eds) };
}

export const Actions = {
  /* Startup split (2026-12-30): the map reveals on records+edges
   * alone; saved views / recent changes / validation issues are a
   * secondary request that must never hold the loading state. */
  getAtlasCore: defineAction({
    description: "Loads every Atlas record and edge (the startup payload the map reveals on).",
    request: z.object({}),
    response: z.object({ records: z.array(recordSchema), edges: z.array(edgeSchema),
      isOwner: z.boolean() }),
    async handler(ctx) {
      const [records, edges] = await Promise.all([allRecords(ctx), allEdges(ctx)]);
      return { records, edges, isOwner: !!ctx.viewer && ctx.viewer.isOwner };
    },
  }),
  getAtlasExtras: defineAction({
    description: "Loads saved views, recent changes and validation issues (secondary; never blocks the map).",
    request: z.object({}),
    response: z.object({ views: z.array(viewSchema), changes: z.array(changeSchema),
      issues: z.array(z.string()) }),
    async handler(ctx) {
      // Saved views, change history and validation issues are dev
      // surfaces: recipients get the Atlas, not the workshop.
      if (!ctx.viewer || !ctx.viewer.isOwner)
        return { views: [], changes: [], issues: [] };
      return atlasExtras(ctx); },
  }),
  getAll: defineAction({
    description: "Loads every Atlas record, edge, saved view and recent change, plus validation issues.",
    request: z.object({}),
    response: z.object({ records: z.array(recordSchema), edges: z.array(edgeSchema),
      views: z.array(viewSchema), changes: z.array(changeSchema),
      issues: z.array(z.string()), isOwner: z.boolean() }),
    async handler(ctx) {
      const [records, edges] = await Promise.all([allRecords(ctx), allEdges(ctx)]);
      const isOwner = !!ctx.viewer && ctx.viewer.isOwner;
      const extras = isOwner ? await atlasExtras(ctx, records, edges)
        : { views: [], changes: [], issues: [] };
      return { records, edges, ...extras, isOwner };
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
    description: "Applies the 2026-12-29 ILY Atlas Change Specification plus verified completion audit (Core 77% / Pearl 35% / Systems 50% / Optional 0% / Total 40%, 10 of 23 at 0% Planned) and the Dark Room build report to the Atlas only; idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), records: z.number(), edges: z.number(),
      added: z.number(), removed: z.number(), summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // The Dark Room report is chained here as well.
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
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
      // Chain the Dark Room build report (evidence + ✅ blockers on
      // Dark World / The Dark Room / Transit 0, +4 mechanics); it is
      // marker-guarded and insert-if-absent, so user edits survive.
      const dr = applyDarkRoomReportToData(nextRecs as SpecRec[]);
      const drRecs = dr.records.map((r) => recordSchema.parse(r));
      const specRec = new Map(nextRecs.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of drRecs) {
        if (specRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      const totalRecords = drRecs.length;
      const summary = changed || out.report.removed
        ? `Change spec + completion audit applied: ${totalRecords} records / ${out.report.edges} edges ` +
          `(+${out.report.added + dr.added} new incl. ${dr.added} Dark Room mechanics, ` +
          `−${out.report.removed} shadow duplicates, ` +
          `${out.report.boilerplateStripped} boilerplate fields stripped, ` +
          `${out.report.undefinedFixed} undefined. summaries fixed). ` +
          `Audit: Core 77% · Pearl 35% · Systems 50% · Optional 0% · Total 40% (10/23 at 0% Planned); ` +
          `Dark World / Transit 0 stay implemented-unverified at 90% (moto + ripple blockers intact). ` +
          `Checks: ${out.report.checks.join("; ")}. Atlas only — ILY runtime unchanged.`
        : `Change spec + completion audit already applied: ${totalRecords} records / ${out.report.edges} edges. Checks: ${out.report.checks.join("; ")}.`;
      await db.insert(schema.meta).values({ key: "change_spec_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      await db.insert(schema.meta).values({ key: "completion_audit_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      await db.insert(schema.meta).values({ key: "dark_room_report_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      if (changed || out.report.removed)
        await logChange(ctx, "change-spec", "", summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, records: totalRecords, edges: out.report.edges,
        added: out.report.added + dr.added, removed: out.report.removed, summary, checks: out.report.checks };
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
  applyIlyUpdate0193: defineAction({
    description: "Applies the ILY vD:0.19.3 update to the Atlas only: Dark Room owner ◎ Target rings toggle (in-scene pill + Dev), outer 75% ring brighter/thicker 10/2.5 dash, ring holes 20% open (was 40%), solid-line ripples, NAV drawer now Dev → Navigation with standalone NAV removed, and the Atlas-owned group for material removed from ILY (Navigation Tree taxonomy, Graph/ProgressionMap + authoring, Overview/Terminology, Stage 2–5 audits, Generate connector/crossroad, refinement editor, planned Spine/puzzles, Dev sidebar items, ProgressionPanel/Map). First world stays implemented-unverified, not ✅: moto check owed, ripple wavefront not visually verified. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate0193ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_0193_applied", value: "vD:0.19.3 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.3 2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-0193", "area-dark-room", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate0194: defineAction({
    description: "Applies the ILY vD:0.19.4 update to the Atlas only: Dark World opening messages redistributed 3/6/12 → 6/6/9 (red dot 6 lines progress 1–38, orb 6 at 39–112, podium 9 at 151–270, 3 lines between phases, 24 total preserved), Reset 1–20 warped with the same mapping, message decay A and cumulative 5.00 progress/message unchanged; exact per-line thresholds were not relayed and are flagged for re-audit, not invented. First world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate0194ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_0194_applied", value: "vD:0.19.4 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.4 2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-0194", "stage-1-opening-approach", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate0195: defineAction({
    description: "Applies the ILY vD:0.19.5 update to the Atlas only: Dark Room ripples bounce off the invisible target rings (360-ray trace, holes pass, rings never drawn unless ◎ toggle), total path including bounces capped at ¼ phone height, solid line; physics model verified, moto visual bounce unverified, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate0195ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_0195_applied", value: "vD:0.19.5 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.5 2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-0195", "mech-tap-ripples", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate0196: defineAction({
    description: "Applies the ILY vD:0.19.6 update to the Atlas only: Dark Room ripples slowed 260→160px/s (~1.3s full path), target-ring holes doubled 20%→40% open (7.2° per hole, reversing the vD:0.19.3 tightening); bounce, invisible rings and the ¼-phone-height path cap unchanged; moto visual check owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate0196ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_0196_applied", value: "vD:0.19.6 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.6 2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-0196", "mech-tap-ripples", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyPlannedExpansion: defineAction({
    description: "Expands the planned content in the Atlas only (2026-12-29): every optional Stage (2B, Transit 2, Rhythm, Echo, Radio, Orbit, Paper Boat, Robot, Transit 3) gains a Place, Steps, tap detail and a mechanic with gates/target taps/failure/persistence/rewards; Wonderland, the Pearl arrival resolve, Frame/Photo + Note/Wave menu slots, Collection Book, the seven connector gate types and the deferred Spine are expanded likewise. All new records stay planned-proposed/deferred at 0% Planned on the Concept map, never blocking Cut Line A/B. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      let edges = await allEdges(ctx);
      if (!records.length) { await seed(ctx, false, false);
        records = await allRecords(ctx); edges = await allEdges(ctx); }
      const out = applyPlannedExpansionToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const nextEdges = out.edges.map((e) => edgeSchema.parse(e));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const beforeEdge = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const r of nextRecs) {
        if (beforeRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      for (const e of nextEdges) {
        if (beforeEdge.get(e.id) === JSON.stringify(e)) continue;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "planned_expansion_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      if (out.added || out.updated || out.edgesAdded)
        await logChange(ctx, "planned-expansion", "", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyTinyPlanetUpdate: defineAction({
    description: "Applies the Tiny Planet update to the Atlas only (2026-12-29): World 3 is the Tiny Planet and its Region is the Kafka House (Astral Region renamed The Astral Plane, inset pseudo-Worlds collapsed into Tiny Planet); the Terrarium becomes another unlock — a revisitable garden growing a plant for every Stage and for Collection Log things; quiz and coupon Steps are started as retention Steps between Stages; every Step gains a torn picture fragment (piece of a random photo) for the Photo Album object she gets eventually. All new records planned-proposed, metadata only for photos. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      let edges = await allEdges(ctx);
      if (!records.length) { await seed(ctx, false, false);
        records = await allRecords(ctx); edges = await allEdges(ctx); }
      const out = applyTinyPlanetToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const nextEdges = out.edges.map((e) => edgeSchema.parse(e));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const beforeEdge = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const r of nextRecs) {
        if (beforeRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      for (const e of nextEdges) {
        if (beforeEdge.get(e.id) === JSON.stringify(e)) continue;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "tiny_planet_update_applied", value: "2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-29" } });
      if (out.added || out.updated || out.edgesAdded)
        await logChange(ctx, "tiny-planet-update", "area-inside-the-heart", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyTerrarium0197Update: defineAction({
    description: "Applies the Terrarium correction plus the ILY vD:0.19.7 update to the Atlas only (2026-12-29): the Region formerly stored as Organ Zones is the Terrarium — the rainforest interior entered shrunk from the Kafka House Lab in Stage 3A, initially a virtually penetrable rainforest when entered, with the organ-themed Places inside it and the revisitable Terrarium Garden as its later tended state; and Dark Room ripples slowed 160→100px/s, thinner/fainter, a lone ripple virtually transparent greyscale, crowd colour/opacity ~38% saturation at 6 and 95% at 12+ draining back to grey, moto visual owed so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const terrarium = applyTerrariumToData(records as SpecRec[]);
      const out = applyIlyUpdate0197ToData(terrarium.records);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (beforeRec.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "terrarium_0197_applied", value: "vD:0.19.7 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.7 2026-12-29" } });
      const summary = changed
        ? `${terrarium.summary} ${out.summary}`
        : "Terrarium correction + ILY vD:0.19.7 update already in the data (Region = Terrarium, initially virtually penetrable rainforest; ripples 100px/s thinner/fainter, lone virtually transparent greyscale, crowd ~38% saturation at 6 / 95% at 12+ draining grey); first world remains implemented-unverified (not ✅) pending moto visual check.";
      if (changed)
        await logChange(ctx, "terrarium-0197-update", "zone-organ", summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: 0, updated: changed, summary };
    },
  }),
  applyIlyUpdate0198: defineAction({
    description: "Applies the ILY vD:0.19.8 update to the Atlas only: Dark Room shimmers are crumpled faceted rainbow leaves/paper (5–9 faces, 3D tumble, specular shading, life 8–13s travelling to the top, cap 520) and ripples are 10x slower at 10px/s (~21s full path, cap 36); moto FPS/look check owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate0198ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_0198_applied", value: "vD:0.19.8 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.8 2026-12-29" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-0198", "mech-rainbow-sparkles", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyPlannedWorlds: defineAction({
    description: "Applies the planned-worlds expansion plus the ILY vD:0.19.9 update to the Atlas only (2026-12-29): seven planned example Worlds — Moon Pool Caves → Nano Volcano (volcanic microorganisms) → Tiny Limit (abstract limit of physics) → Astral Plane 2: Electric Boogaloo pocket universe (wormhole linking the two universes) → Galactic World (huge-scale puzzles), and the Bleak Wasteland expanded into a World that goes to the Robot World — each with 2 Regions × 5 Places, at least 2 Steps between every pair of consecutive Places, example contents throughout, and sealed return-Regions (Deep Cave, Beyond the Limit, Boogaloo Deep, Far Bleak) inaccessible until a different World unlocks the path back; plus vD:0.19.9 (shimmers smaller/fainter at half frequency spreading full width at top, cube room no rotation/roll, 7 rings diameters 1.5/13.75/26/38.25/50.5/62.75/75% awards +3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1 mean 1.39 vs 1.46, 50/50 gaps every 10% alternating adjacent offset, moto owed so the first world stays implemented-unverified, not ✅). All planned-world content is planned-proposed example design on the Concept map; Cut Lines A/B unmoved. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      let edges = await allEdges(ctx);
      if (!records.length) { await seed(ctx, false, false);
        records = await allRecords(ctx); edges = await allEdges(ctx); }
      const worlds = applyPlannedWorldsToData(records as SpecRec[], edges as SpecEdge[]);
      const out = applyIlyUpdate0199ToData(worlds.records);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const nextEdges = worlds.edges.map((e) => edgeSchema.parse(e));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const beforeEdge = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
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
      await db.insert(schema.meta).values({ key: "planned_worlds_0199_applied", value: "vD:0.19.9 2026-12-29" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.9 2026-12-29" } });
      const summary = changed ? `${worlds.summary} ${out.summary}`
        : "Planned worlds + ILY vD:0.19.9 update already in the data (7 planned Worlds, 2 Regions × 5 Places, ≥2 Steps between Places, sealed return-Regions, wormhole linking the two universes; shimmers smaller/fainter half frequency full-width top, cube room no rotation/roll, 7 rings 1.5–75% awards +3…+0.1 mean 1.39 vs 1.46, 50/50 gaps every 10%); first world remains implemented-unverified (not ✅) pending moto check.";
      if (changed)
        await logChange(ctx, "planned-worlds-0199", "area-pw-moon-pool-caves", summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: worlds.added, updated: worlds.updated + out.updated, summary };
    },
  }),
  applyIlyUpdate01910: defineAction({
    description: "Applies the ILY vD:0.19.10 update to the Atlas only (2026-12-30): target rings halved 7 to 4 (diameters 1.5/26/50.5/75%, awards +3/+1.1/+0.5/+0.2, mean 1.41, gaps 2.5 every 7.5 tiled 13, 32.5% open), sidebar FPS always visible for the owner, rings toggle moved, instant full reset for the owner; moto rail owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01910ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01910_applied", value: "vD:0.19.10 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.10 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01910", "mech-accuracy-rings", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01911: defineAction({
    description: "Applies the ILY vD:0.19.11 update to the Atlas only (2026-12-30): taps <350ms apart merge into one ripple held at minimum radius, charge thickness ×4, colour 95, brightness ×2.4, speed 10→60px/s, combo-bar colour plus a tether to the border; moto streak visual owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01911ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01911_applied", value: "vD:0.19.11 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.11 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01911", "mech-tap-ripples", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01912: defineAction({
    description: "Applies the ILY vD:0.19.12 update to the Atlas only (2026-12-30): ripple tether removed (superseding the vD:0.19.11 combo-bar tether), bar shimmer highest→bottom with release-timer hold 350–1600ms by bar height and speed ×1.5 max, frozen satellites at 20 combo +1 every further 20 cap 5, Astral space FX (stardust, orbital rings, moonlets, nebula dust, comets, pulsar diffraction) as a new mechanic under Transit 1.1; moto owed, so the first world and Astral Interior stay implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01912ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01912_applied", value: "vD:0.19.12 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.12 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01912", "mech-tap-ripples", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01913: defineAction({
    description: "Applies the ILY vD:0.19.13 update to the Atlas only (2026-12-30): shimmers share a current flow and burst as ribbons, FPS work is allocation-free with adaptive resolution and an uncapped explosion (new mech-fps-performance under Transit 0.1; which loop/explosion and the adaptive-resolution range were not relayed, shimmer cap 520 not stated changed), bench shimmer 5.34→1.18ms recorded as a bench result with no device/scene/count; moto FPS owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01913ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01913_applied", value: "vD:0.19.13 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.13 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01913", "mech-rainbow-sparkles", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01914: defineAction({
    description: "Applies the ILY vD:0.19.14 update to the Atlas only (2026-12-30): satellites per-ripple streak fix (bug and any threshold change not relayed; 20/+20/cap 5 carry forward), shimmer 2 passes brighter iridescent (cap 520, shared current flow and ribbon bursts carry forward), red dot +60 to total 340 bouncing in the bottom half with rainbow/hint, second centre pixel grows and merges across progress 98–130 (new mech-second-centre-pixel under Transit 0.1), messages every 18 (unit and relation to the 24-line distribution/decay/resets not relayed, flagged for re-audit); moto FPS/sequence owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01914ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01914_applied", value: "vD:0.19.14 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.14 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01914", "mech-second-centre-pixel", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01915: defineAction({
    description: "Applies the ILY vD:0.19.14 update to the Atlas only (2026-12-30): satellites per-ripple streak fix (bug and any threshold change not relayed; 20/+20/cap 5 carry forward), shimmer 2 passes brighter iridescent (cap 520, shared current flow and ribbon bursts carry forward), red dot +60 to total 340 bouncing in the bottom half with rainbow/hint, second centre pixel grows and merges across progress 98–130 (new mech-second-centre-pixel under Transit 0.1), messages every 18 (unit and relation to the 24-line distribution/decay/resets not relayed, flagged for re-audit); moto FPS/sequence owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01915ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01915_applied", value: "vD:0.19.14 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.14 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01915", "mech-second-centre-pixel", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01916: defineAction({
    description: "Applies the ILY vD:0.19.14 update to the Atlas only (2026-12-30): satellites per-ripple streak fix (bug and any threshold change not relayed; 20/+20/cap 5 carry forward), shimmer 2 passes brighter iridescent (cap 520, shared current flow and ribbon bursts carry forward), red dot +60 to total 340 bouncing in the bottom half with rainbow/hint, second centre pixel grows and merges across progress 98–130 (new mech-second-centre-pixel under Transit 0.1), messages every 18 (unit and relation to the 24-line distribution/decay/resets not relayed, flagged for re-audit); moto FPS/sequence owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01916ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01916_applied", value: "vD:0.19.14 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.14 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01916", "mech-second-centre-pixel", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyIlyUpdate01917: defineAction({
    description: "Applies the ILY vD:0.19.17 update to the Atlas only (2026-12-30): all four mechanisms give a progress bonus — bounce 8, bar 10, frozen 10, charge 8, max 36 (8+10+10+8 = 36, combined ceiling by arithmetic); base progress ×0.81 with pacing preserved at 241 taps. Bonus units, cap-vs-rate-vs-per-event meaning, triggers, the base the ×0.81 scales and the 241-tap endpoint were not relayed and are flagged, not invented; moto checks still owed, so the first world stays implemented-unverified, not ✅. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01917ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01917_applied", value: "vD:0.19.17 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.17 2026-12-30" } });
      if (out.added || out.updated)
        await logChange(ctx, "ily-update-01917", "mech-tap-ripples", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyWorldBalance: defineAction({
    description: "Applies the 2026-12-30 world-balance rework to the Atlas only: every Region holds 2–5 Stages and every World 2–4 Regions, Worlds whose Regions carry more Stages have fewer Regions so totals stay roughly equal — World 1 Dark World 2 Regions [2,2] = 4 Stages (~40% of the 10.25-Stage average of Worlds 3–10), World 2 Astral Interior 2 [3,3] = 6 (~60%), Tiny Planet 4 [3,3,2,2] = 10, Moon Pool Caves 3 [4,3,4] = 11, Nano Volcano 4 [2,2,2,3] = 9, Tiny Limit 3 [4,4,5] = 13, Astral Plane 2 4 [2,2,2,2] = 8, Galactic 3 [4,4,4] = 12, Bleak Wasteland 4 [3,2,3,2] = 10, Robot 3 [3,3,3] = 9 (rest 70–130%). Existing Stages subdivide into decimal codes (T0.1/T0.2, 1.1/1.2, T1.1–T1.6, 2A.1–2A.3, 9.1–9.11, RW.1–RW.9) keeping their ids; Dark World gains The Surgery Theatre Region and the Astral Interior The Fork of Rose & Pearl around existing content (statuses inherited, no new implemented content claimed); planned Worlds gain Regions with 5 example Places each, at least 2 Steps between Places, a torn fragment per Step and a Terrarium Garden plant per Stage, all planned-proposed; sealed return-Regions, wormhole and Cut Lines unmoved. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(), summary: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      let edges = await allEdges(ctx);
      if (!records.length) { await seed(ctx, false, false);
        records = await allRecords(ctx); edges = await allEdges(ctx); }
      const out = applyWorldBalanceToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const nextEdges = out.edges.map((e) => edgeSchema.parse(e));
      const beforeRec = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      const beforeEdge = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      const nextEdgeIds = new Set(nextEdges.map((e) => e.id));
      let changed = 0;
      for (const e of edges) if (!nextEdgeIds.has(e.id)) {
        await db.delete(schema.edges).where(eq(schema.edges.id, e.id)); changed++;
      }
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
      await db.insert(schema.meta).values({ key: "world_balance_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed)
        await logChange(ctx, "world-balance", "area-dark-room", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: out.updated, summary: out.summary };
    },
  }),
  applyStorySync: defineAction({
    description: "Syncs ILY narration into the Atlas Story tab from the bundled ILY source snapshot (2026-12-30): 294 opening lines (Original 24 + Reset 1–20 decay to 4, fresh progress thresholds of 340) under Transit 0.1 plus 11 Beat narrations under their Stages, one Narration record per line parented to its Stage. Unedited lines adopt ILY changes; Atlas edits (text/order/enabled) are preserved and conflicts reported; lines vanished from ILY are flagged, never deleted. Idempotent, owner-only, Atlas only.",
    request: z.object({}),
    response: storySyncResponse,
    async handler(ctx): Promise<z.infer<typeof storySyncResponse>> {
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      return persistStorySync(ctx, applyStorySyncToData(records as SpecRec[]),
        records, "story-sync");
    },
  }),
  syncStoryLines: defineAction({
    description: "Syncs narration lines pasted/exported from ILY (same line shape as the Story tab JSON export) into the Atlas with the same merge rules as applyStorySync: unedited lines adopt, Atlas edits preserved, conflicts reported, vanished lines flagged not deleted. Owner-only, Atlas only.",
    request: z.object({ lines: z.array(storyLineSchema).min(1).max(5000),
      origin: z.string().trim().min(1).max(200).default("pasted ILY narration") }),
    response: storySyncResponse,
    async handler(ctx, args): Promise<z.infer<typeof storySyncResponse>> {
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      return persistStorySync(ctx,
        mergeStoryLines(records as SpecRec[], args.lines as StoryLine[], args.origin),
        records, "story-sync-paste");
    },
  }),
  applyKafkaHousePlan: defineAction({
    description: "Applies the Kafka House plan (2026-12-30) to the Atlas only: stage start for 2A.1 (door taller than the house → Heart-Seed beat → over-long corridor), first puzzle Permit Door (3 taps, rules are literal) then Forced Perspective (4, apparent size becomes real) as first true illusion, illusion taxonomy across Ames/Necker/Penrose/transform/loop/lab, impossible floorplan, per-room illusion/verb/solution, stage minimum taps 2A.2=13 and 2A.3=24, plus 10 planned narration lines in the Story tab (planned-proposed, not in ILY). Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyKafkaHousePlanToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "kafka_house_plan_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed) await logChange(ctx, "kafka-house-plan", "dest-kafka-house", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyMetaphorPlan: defineAction({
    description: "Applies metaphor exploration to the Atlas only: theme/metaphor/meaning/intent on every Stage record (extra.metaphor) — authored readings for the 27 playable/menu stages, planned-draft readings for the 72 planned-World stages; existing entries (user edits) never overwritten. Shown and editable in Story → Metaphors. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyMetaphorPlanToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "metaphor_plan_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed) await logChange(ctx, "metaphor-plan", "stage-1-opening-approach", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyStoryBundle: defineAction({
    description: "Applies the full Story bundle to the Atlas in one pass: narration sync from the ILY snapshot (366 lines, vD:0.19.18 cues + exportStory registry), Kafka House plan (stage start, first puzzle, illusion taxonomy, 10 planned lines), metaphor exploration (theme/metaphor/meaning/intent on all Stages) and the chain correction (Terrarium → Caldera Minima → The Tiny Temple → wormhole back into space), Alice in Wonderland world between Terrarium and Caldera Minima (Stage AW.1, Cheshire Grin item, planned narration + metaphor; chain rerouted Terrarium → Alice → Caldera, gameplay numbering untouched) ILY vD:0.19.18 (Shimmer Prism upgrades 6×3, astral signs stacking, rainforest 120 / Caldera 90 / Temple 90, Lil' Lava Lamp, earn-rate deviation flagged pending Dayne) and ILY vD:0.19.20 (soft caps + milestones, base 2.07/0.76/0.35/0.14, avg 0.81/1.05/1.36/2.00 at 10/100/200/400, reference 195, flash off, ball bounce 0/1/2/3, Prism all layers) and ILY vD:0.19.21 (soft ceilings +200/100 zero +300/200 max Prism, base 1.80/0.66/0.30/0.12, avg 0.69/1.07/1.43/2.00 at 10/100/200/400, reference 186, Shimmer 1.50 bonus-progress each, hold throw ball at other dot) and ILY vD:0.19.22 (dot 0.9px pop 14 full 96, ball perspective + three hoops lit 2.70 / unlit 1.80 / dot 1.80, Prism hidden behind rainbow sparkle unlock, prism talent tree) and ILY vD:0.19.23 (ball bonus hoops 47% width shrink 20%/cycle both scored ball gone 20s flat +0.25/hoop no Shimmer, Prism Lens 5 reveals tree + earning values with lens icon/gold border, Wonderland 90 psychedelic tapper between rainforest and Caldera) and ILY vD:0.19.24 (instructions removed, orbit dot 36deg/tap, hoops at the very top, perspective slow x0.55 ceiling/x1.14 floor, streak Lens only, Lens dev default owner). Idempotent, preserves Atlas edits, owner-only. Declared as the post-submit action so the Story tab ships populated.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const story = applyStorySyncToData(records as SpecRec[]);
      const kafka = applyKafkaHousePlanToData(story.records);
      const metaphor = applyMetaphorPlanToData(kafka.records);
      const chain = applyChainCorrectionToData(metaphor.records,
        await allEdges(ctx) as SpecEdge[]);
      const alice = applyAliceWorldToData(chain.records, chain.edges);
      const v01918 = applyIlyUpdate01918ToData(alice.records);
      const v01920 = applyIlyUpdate01920ToData(v01918.records);
      const v01921 = applyIlyUpdate01921ToData(v01920.records);
      const v01922 = applyIlyUpdate01922ToData(v01921.records);
      const v01923 = applyIlyUpdate01923ToData(v01922.records, alice.edges);
      const v01924 = applyIlyUpdate01924ToData(v01923.records);
      const stageTwo = applyStageTwoReorgToData(v01924.records, v01923.edges);
      const nextRecs = stageTwo.records.map((r) => recordSchema.parse(r));
      const nextEdges = stageTwo.edges.map((e) => edgeSchema.parse(e));
      const beforeEdges = new Map((await allEdges(ctx)).map((e) =>
        [e.id, JSON.stringify(e)]));
      for (const e of nextEdges) {
        if (beforeEdges.get(e.id) === JSON.stringify(e)) continue;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      for (const key of ["story_sync_applied", "kafka_house_plan_applied", "metaphor_plan_applied"])
        await db.insert(schema.meta).values({ key, value: "2026-12-30" })
          .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      const summary = [story.summary, kafka.summary, metaphor.summary, chain.summary, alice.summary, v01918.summary, v01920.summary, v01921.summary, v01922.summary, v01923.summary, v01924.summary, stageTwo.summary].join(" ");
      if (changed) await logChange(ctx, "story-bundle", "stage-1-opening-approach", summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: story.added + kafka.added + chain.added + alice.added + v01918.added + v01920.added + v01921.added + v01922.added + v01923.added + v01924.added + stageTwo.added,
        updated: changed, summary,
        checks: [...story.checks, ...kafka.checks, ...metaphor.checks, ...chain.checks, ...alice.checks, ...v01918.checks, ...v01920.checks, ...v01921.checks, ...v01922.checks, ...v01923.checks, ...v01924.checks, ...stageTwo.checks] };
    },
  }),
  applyChainCorrection: defineAction({
    description: "Applies the chain correction (2026-12-30) to the Atlas only: Terrarium leads to Caldera Minima (microscopic volcano world, renamed from Nano Volcano), which leads to The Tiny Temple (new Stage 10.10 with Place, Steps, Temple Bell item, garden plant, planned narration, metaphor), wormhole back into space (Astral Plane 2); Tiny Limit becomes a Temple branch, Moon Pool a post-Finale branch. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const edges = await allEdges(ctx);
      const out = applyChainCorrectionToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      const beforeEdges = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const e of out.edges.map((x) => edgeSchema.parse(x))) {
        if (beforeEdges.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "chain_correction_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed) await logChange(ctx, "chain-correction", "area-pw-nano-volcano", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyAliceWorld: defineAction({
    description: "Adds the Alice in Wonderland world (2026-12-30) to the Atlas only, between Terrarium and Caldera Minima in the chain, Item Map and Story: Area + Wonderland Region + Stage AW.1 (metaphor entry) + The Rabbit Hole Place with 2 Steps, tap detail and torn fragments + Cheshire Grin item (Atlas-proposed name) + garden plant + 3 planned narration lines; chain rerouted Terrarium → Alice → Caldera Minima and the direct Terrarium → Caldera edge retired. Promoted from the Stage 3A Wonderland expansion, which stays as the doorway. Gameplay-map World numbering/balance/tessellation untouched. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const edges = await allEdges(ctx);
      const out = applyAliceWorldToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      const beforeEdges = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const e of out.edges.map((x) => edgeSchema.parse(x))) {
        if (beforeEdges.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "alice_world_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed) await logChange(ctx, "alice-world", "area-alice-in-wonderland", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01918: defineAction({
    description: "Records ILY vD:0.19.18 in the Atlas only: Shimmer Prism upgrades 6x3 (6 branches, 3 tiers, costs 5/15/40, 360 to max), narration in every stage + exportStory (story snapshot regenerated, 366 lines / 21 stages; planned Kafka/Temple lines retired as superseded), astral tapper signs stacking (10 signs, +1% each to +10%), chain rainforest 120 / Caldera Minima 90 / Tiny Temple 90 / wormhole, Lil' Lava Lamp item for Caldera Minima. Earn rate implemented 1 bonus-progress = 1 Shimmer — deviation pending Dayne, flagged not approved. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01918ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01918_applied", value: "2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01918", "system-shimmer-prism", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01920: defineAction({
    description: "Records ILY vD:0.19.20 in the Atlas only: soft caps + streak milestones replace the vD:0.19.17 hard caps (no maximum bonus; bounce +8% +1%/10 consecutive hits uncapped, bar +1%/16 to +10% at 160 then +1%/20 streak taps past 160, frozen +2% each scoring uncapped, charge +1%/2 to +8% knee then diminishing sqrt returns; milestones x1.25/x1.5/x2 at 50/100/200, not minting Shimmer), base awards 2.07/0.76/0.35/0.14, sustained first-ring avg 0.81/1.05/1.36/2.00 at 10/100/200/400, reference run 195 taps vs 241.1 old flat, flash off (no screen flash on tap), ball bounce reaction 0/1/2/3 by tap distance, Prism upgrades + Shimmer earning in all tapper layers (dark room, astral, rainforest, Caldera Minima, Tiny Temple). Earn-rate deviation still pending Dayne; moto checks owed, first world stays implemented-unverified, not live. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Owner-only: a missing viewer is not proof of a trusted
      // post-submit task (signed-out guests have no viewer either),
      // so no viewerless path may rewrite the Atlas.
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01920ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01920_applied", value: "vD:0.19.20 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.20 2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01920", "mech-accuracy-rings", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01921: defineAction({
    description: "Records ILY vD:0.19.21 in the Atlas only: soft ceilings replace uncapped soft caps (exponential saturation; zero upgrades +200% roaming / +100% late = bounce 100 + bar 34 + frozen 33 + charge 33, max Prism +300% / +200% with bar/frozen/charge ceilings 68/66/66 and smaller taus; signs/lamp +10% each on top; milestones x1.25/x1.5/x2 at 50/100/200 unchanged), base awards 1.80/0.66/0.30/0.12 (keyboard 0.60), sustained first-ring avg 0.69/1.07/1.43/2.00 at 10/100/200/400, reference run 186 taps vs 241.1 old flat, Shimmer recalibrated 1.50 bonus-progress each, hold throw ball at other dot (catch hold 160ms or drag 14px, follows finger with aim line, fling max 2600px/s, direct hit scores bullseye + bounce). Moto checks owed, first world stays implemented-unverified, not live. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01921ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01921_applied", value: "vD:0.19.21 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.21 2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01921", "mech-accuracy-rings", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01922: defineAction({
    description: "Records ILY vD:0.19.22 in the Atlas only: smaller slower initial dot (0.9px radius, red pinking with growth, pops out as the roaming ball at progress 14 still tiny ~4px, full orb + pink at progress 96); ball perspective (depth scale x1.14 near floor, x1.00 centre line, x0.62 high, x0.55 ceiling) with three hoops above the midline as the throw target that matters — through the lit hoop base 2.70 (half again a bullseye), unlit hoop 1.80, direct hit on the other dot 1.80, one score per throw, lit hoop moves on after a score; Prism hidden at first (no pill/panel) behind one extra-bright rainbow sparkle that appears once the first Shimmer gathers — tapping it unlocks the Prism (persisted server-side) and opens the prism talent tree (six branches x three icon nodes, alternate outer nodes joined into two triangles). Moto checks owed, first world stays implemented-unverified, not live. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01922ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01922_applied", value: "vD:0.19.22 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.22 2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01922", "system-shimmer-prism", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01923: defineAction({
    description: "Records ILY vD:0.19.23 in the Atlas only: ball as bonus extra (tap the unlocked ball 10 times, two big hoops rotate in from off screen at 47% of screen width each tilted -18/+18 degrees, throw through both — each glows and disappears — ball gone 20s, repeat with hoops 20% smaller each cycle; flat +0.25 progress/hoop and +0.12 direct dot hit, no combo/streak/Shimmer, dot tapping stays the earner; supersedes vD:0.19.22 lit 2.70 / unlit 1.80), Prism renamed just Prism with the Lens centre upgrade (5 Shimmer: next-only tree until fitted, then lens icon + gold aperture border, full tree + earning values revealed), Wonderland 90 psychedelic tapper between the Terrarium Rainforest (120) and Caldera Minima (90) — rabbit hole / tea party / queen's garden, Cheshire grin target, Alice World records implemented-unverified, Cheshire Grin item name still Atlas-proposed. Moto checks owed, nothing implemented-live. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const edges = await allEdges(ctx);
      const out = applyIlyUpdate01923ToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      const beforeEdges = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const e of out.edges.map((x) => edgeSchema.parse(x))) {
        if (beforeEdges.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01923_applied", value: "vD:0.19.23 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.23 2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01923", "system-shimmer-prism", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyIlyUpdate01924: defineAction({
    description: "Records ILY vD:0.19.24 in the Atlas only: approach instruction text removed — a glowing dot orbits the ball stepping 36 degrees (10% of a circle) per counted tap, ten taps complete the orbit and rotate the hoops in, orbit resets each cycle; hoops at the very top (top edge 18px on screen, centre y 57.75 @390x844, superseding y 0.30 H; entrance/shrink/flat +0.25/ball gone 20s carry forward); thrown ball shrinks and slows with perspective (apparent-time x0.55 ceiling, x0.62 high, x1.00 centre, x1.14 floor, reach unchanged); streak/milestone shows only through the Lens (dark-room pill, astral hint, chain-tapper status — milestones still pay unseen); Lens on by default for the owner during development (unpersisted/uncharged, labelled dev-default, non-owners earn it normally, set false for release). Moto checks owed, nothing implemented-live. Idempotent, owner-only.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      requireOwner(ctx);
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const out = applyIlyUpdate01924ToData(records as SpecRec[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      await db.insert(schema.meta).values({ key: "ily_update_01924_applied", value: "vD:0.19.24 2026-12-30" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "vD:0.19.24 2026-12-30" } });
      if (changed) await logChange(ctx, "ily-update-01924", "system-shimmer-prism", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
    },
  }),
  applyStageTwoReorg: defineAction({
    description: "Applies the Stage-2 reorganisation (2026-12-31) to the Atlas only: World 2 organised like World 1 — The Astral Plane first half (Transit 1.1/1.2 consolidated, six planned star-sign Steps so it runs about as long as The Dark Room + Revelation) and the Kafka House filling the other half (Stage 2A.1/2A.2, Lab as stage end gating into World 3 Tiny Planet); explicit fork to Kafka House (2A rose) or Barren Wasteland (2B pearl, Bleak Wasteland World); duplicate Kafka House / Heart-Seed / Fork / inset Regions merged and retired, never deleted. Idempotent, owner-only (apply from Export); canonical geography in the client already merges the duplicate Regions on un-migrated data.",
    request: z.object({}),
    response: z.object({ ok: z.boolean(), added: z.number(), updated: z.number(),
      summary: z.string(), checks: z.array(z.string()) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let records = await allRecords(ctx);
      if (!records.length) { await seed(ctx, false, false); records = await allRecords(ctx); }
      const edges = await allEdges(ctx);
      const out = applyStageTwoReorgToData(records as SpecRec[], edges as SpecEdge[]);
      const nextRecs = out.records.map((r) => recordSchema.parse(r));
      const before = new Map(records.map((r) => [r.id, JSON.stringify({ ...r, createdAt: "", updatedAt: "" })]));
      let changed = 0;
      for (const r of nextRecs) {
        if (before.get(r.id) === JSON.stringify({ ...r, createdAt: "", updatedAt: "" })) continue;
        changed++;
        await db.insert(schema.records).values(toRow(r))
          .onConflictDoUpdate({ target: schema.records.id, set: toRow(r) });
      }
      const beforeEdges = new Map(edges.map((e) => [e.id, JSON.stringify(e)]));
      for (const e of out.edges.map((x) => edgeSchema.parse(x))) {
        if (beforeEdges.get(e.id) === JSON.stringify(e)) continue;
        changed++;
        await db.insert(schema.edges).values({ ...e, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.edges.id, set: { ...e, updatedAt: new Date() } });
      }
      await db.insert(schema.meta).values({ key: "stage_two_reorg_applied", value: "2026-12-31" })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: "2026-12-31" } });
      if (changed) await logChange(ctx, "stage-two-reorg", "zone-heart-seed-house", out.summary, null, null);
      ctx.invalidateQueries();
      return { ok: true, added: out.added, updated: changed,
        summary: out.summary, checks: out.checks };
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
