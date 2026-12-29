/* ILY Atlas Change Specification (uploaded 2026-12-29,
 * workspace/user/files/Ily_Atlas_Change_Spec_0_xcxc.md), applied to the
 * Atlas only, in its Section 8 execution order:
 *   1. Section 2 hygiene   2. role + Section 1 renumber/dedupe/demote
 *   3. Section 3 edges     4. Sections 4-6 systems
 *   5. Section 7 proposed  6. verification checks
 * Runtime items (reload contract, menu unlocks, fork split) are recorded
 * as implementation instructions / audit flags on the records — Atlas
 * edits are not ILY runtime changes.
 * Pure + idempotent: the same transform regenerates seed.json at build
 * time and migrates the live Atlas via the applyChangeSpec action, so a
 * pristine seed, an edited Atlas and a fresh install converge. */
export interface SpecRec {
  id: string; type: string; title: string; parentId: string;
  area: string; zone: string; stage: string; destination: string; scene: string;
  order: number; status: string; role: string;
  summary: string; entryGate: string; completionGate: string;
  minTaps: number | null; minActions: number | null;
  variable: string; duration: string; failure: string; persistence: string;
  rewards: string; dependencies: string; source: string; verification: string; notes: string;
  tags: string[]; x: number; y: number;
  extra: Record<string, unknown>; createdAt: string; updatedAt: string;
}
export interface SpecEdge {
  id: string; fromId: string; toId: string; kind: string; label: string; status: string;
}
export interface SpecReport {
  records: number; edges: number; added: number; removed: number;
  boilerplateStripped: number; undefinedFixed: number; checks: string[];
}

const SPEC = "Change spec 2026-12-29";
const BOILER = /accuracy target: centred circles 75\/15\/7\.5\/3\/1\.5% of scene width award 0\.1\/0\.5\/1\/2\/3 progress, outside 75% awards 0; required progress decays with deaths, triple 30: d\(1\)=30%, d\(r\)=d\(r−1\)×\(1−30%×0\.7\^\(r−2\)\), totals carried unrounded, no floor \(Resets 1–20: [^)]*\)\.?/g;
const BOILER_KEEP = new Set(["stage-1-opening-approach", "mech-accuracy-rings", "mech-triple-30"]);
const UNDEFINED_BEATS = [
  "beat-rainbow-bloom-explosion-1", "beat-rainbow-bloom-explosion-2",
  "beat-rainbow-bloom-white-1", "beat-rainbow-bloom-really-1",
  "beat-rainbow-bloom-really-2", "beat-rainbow-bloom-really-3",
];
/* Tray geometry shared with client/src/atlas.ts (TRAY y=1480). */
export const TRAY_Y = 1480;
const questionXY = (i: number) => ({ x: 100 + (i % 14) * 108, y: 1760 + Math.floor(i / 14) * 64 });
const couponXY = (i: number) => ({ x: 100 + (i % 14) * 108, y: 1960 + Math.floor(i / 14) * 64 });

function appendNote(r: SpecRec, marker: string, text: string) {
  if (!r.notes.includes(text) && !r.notes.includes(marker)) r.notes = `${r.notes}${r.notes ? "\n" : ""}${text}`;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
function blank(partial: Partial<SpecRec> & { id: string; type: string; title: string }): SpecRec {
  return {
    parentId: "", area: "", zone: "", stage: "", destination: "", scene: "",
    order: 9999, status: "planned-proposed", role: "", summary: "", entryGate: "",
    completionGate: "", minTaps: null, minActions: null, variable: "", duration: "",
    failure: "", persistence: "", rewards: "", dependencies: "", source: SPEC,
    verification: "Atlas instruction only — not implemented in ILY; needs ILY builder + moto g57 verification.",
    notes: "", tags: [], x: 100, y: TRAY_Y + 110, extra: {}, createdAt: "", updatedAt: "",
    ...partial,
  };
}

export function applyChangeSpecToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): { records: SpecRec[]; edges: SpecEdge[]; report: SpecReport } {
  const records: SpecRec[] = inputRecords.map((r) => ({
    ...r, role: r.role ?? "", tags: [...r.tags], extra: { ...r.extra },
  }));
  let edges: SpecEdge[] = inputEdges.map((e) => ({ ...e }));
  const byId = () => new Map(records.map((r) => [r.id, r]));
  let added = 0, removed = 0, boilerplateStripped = 0, undefinedFixed = 0;
  const upsertNew = (rec: SpecRec) => {
    if (!records.some((r) => r.id === rec.id)) { records.push(rec); added++; }
  };
  const upsertEdge = (e: SpecEdge) => {
    const i = edges.findIndex((x) => x.id === e.id);
    if (i >= 0) edges[i] = { ...edges[i], ...e }; else edges.push(e);
  };

  /* ---- Section 8.1 / Section 2: hygiene ---- */
  for (const r of records) {
    if (!BOILER_KEEP.has(r.id)) {
      for (const f of ["notes", "summary", "variable", "failure", "persistence", "verification"] as const) {
        if (BOILER.test(r[f])) {
          boilerplateStripped++;
          r[f] = r[f].replace(BOILER, "").replace(/\s{2,}/g, " ").trim();
        }
        BOILER.lastIndex = 0;
      }
    }
    if (UNDEFINED_BEATS.includes(r.id) && r.summary.includes("undefined.")) {
      r.summary = `${r.title}. Timed Revelation phase; no input required and extra taps are ignored.`;
      undefinedFixed++;
    }
    /* Any other literal undefined. leakage is repaired the same way. */
    if (r.summary.startsWith("undefined.")) {
      r.summary = `${r.title}. ${r.summary.replace(/^undefined\.\s*/, "")}`.trim();
      undefinedFixed++;
    }
  }

  /* ---- Section 8.2 / Section 1: dedupe mirrors, role, renumber ---- */
  /* 1.3 canonical owners: Scene owns puzzle/message content (gates/tone
   * merged in), route-to edges own route legs (Route records removed),
   * parentId owns hierarchy (contains edges restating it removed). */
  {
    const m = byId();
    const drop = new Set<string>();
    for (const pz of records.filter((r) => r.type === "Puzzle" || r.type === "Message")) {
      const scene = records.find((r) => r.type === "Scene" && r.summary === pz.summary &&
        (pz.type === "Message" || r.parentId === pz.parentId));
      if (!scene) continue;
      if (pz.type === "Puzzle") {
        if (!scene.completionGate && pz.completionGate) scene.completionGate = pz.completionGate;
        const tone = /Tone: ([^.]+)/.exec(pz.notes)?.[1];
        if (tone && !scene.notes.includes(tone)) scene.notes = `${scene.notes} Tone: ${tone}.`.trim();
      }
      for (const e of edges.filter((e) => e.fromId === pz.id)) e.fromId = scene.id;
      drop.add(pz.id);
    }
    for (const rt of records.filter((r) => r.type === "Route" && !r.entryGate && !r.completionGate && !r.notes)) {
      if (edges.some((e) => e.kind === "route-to" && (e.label === rt.title || e.fromId === rt.id)))
        drop.add(rt.id);
    }
    if (drop.size) {
      removed += drop.size;
      for (let i = records.length - 1; i >= 0; i--)
        if (drop.has(records[i]!.id)) records.splice(i, 1);
      const seenEdge = new Set<string>();
      edges = edges.filter((e) => {
        if (drop.has(e.fromId) || drop.has(e.toId)) return false;
        const k = `${e.fromId}|${e.kind}|${e.toId}`;
        if (seenEdge.has(k)) return false;
        seenEdge.add(k);
        return true;
      });
    }
    const m2 = byId(); void m;
    edges = edges.filter((e) => !(e.kind === "contains" && m2.get(e.toId)?.parentId === e.fromId));
  }
  /* 1.4 beat-sequence (interaction order) is distinct from route-to
   * (spatial travel): rename the beat-to-beat precedes edges. */
  for (const e of edges) if (e.kind === "precedes") e.kind = "beat-sequence";

  /* 1.2 alternating Calm Transit (A-side) / Active Stage (B-side). */
  const CHAPTERS: Record<string, Partial<SpecRec>> = {
    "stage-1-opening-approach": { title: "Transit 0 — Opening Approach (calm prologue)", stage: "Transit 0", role: "transit", order: 13 },
    "stage-2-revelation": { title: "Transit 0 — Revelation (title bloom)", stage: "Transit 0", role: "transit", order: 14 },
    "stage-3-surgery": { title: "Stage 1 — Surgery / Operating Theatre", stage: "Stage 1 · Surgery", role: "stage", order: 15 },
    "stage-4-astral-navigation": { title: "Transit 1 — Astral Plane Prefix + Fork", stage: "Transit 1", role: "transit", order: 16 },
    "stage-5-the-nested-world": { title: "Stage 2A — Tiny Planet House = The Kafka House (+ Lab basement)", stage: "Stage 2A", role: "stage", order: 17 },
    "stage-6-organ-zones-house": { title: "Placeholder — Organ Zones & House (old Stage 6)", stage: "Placeholder · Organ Zones & House", role: "placeholder", status: "deferred", order: 20 },
    "stage-7-reef-memories-coupons": { title: "Placeholder — Reef & Memories (old Stage 7; Quiz/Coupon/Collection Log moved to the retention loop)", stage: "Placeholder · Reef & Memories", role: "placeholder", status: "deferred", order: 21 },
    "stage-8-finale": { title: "Placeholder — Finale (old Stage 8; Endless Garden hub retained for Cut Line A)", stage: "Placeholder · Finale", role: "placeholder", status: "deferred", order: 22 },
  };
  const GATE_LABELS: Record<string, string> = {
    "stage-1-opening-approach": "T0", "stage-3-surgery": "S1",
    "stage-4-astral-navigation": "T1", "stage-5-the-nested-world": "2A",
    "stage-3a-terrarium-wonderland": "3A", "stage-6-organ-zones-house": "6",
    "stage-7-reef-memories-coupons": "7", "stage-8-finale": "8",
  };
  for (const [id, patch] of Object.entries(CHAPTERS)) {
    const r = records.find((x) => x.id === id);
    if (r) Object.assign(r, patch);
  }
  upsertNew(blank({
    id: "stage-3a-terrarium-wonderland", type: "Stage",
    title: "Stage 3A — Wonderland / Terrarium Rainforest",
    parentId: "zone-heart-seed-house", area: "Inside the Heart", zone: "Heart-Seed & Tiny House",
    stage: "Stage 3A", role: "stage", order: 18, status: "in-progress/building",
    summary: "Terrarium Rainforest plus its Wonderland expansion, entered through the Lab basement shrink-ray transition at the end of Stage 2A. Final active stage of Cut Line A.",
    entryGate: "Complete Stage 2A's Lab basement transition (shrink ray).",
    completionGate: "Reach the garden gate / simple Finale–Endless Garden hub (Cut Line A completion).",
    notes: `${SPEC}: split out of old Stage 5 (The Nested World) so Stage 2A is the house and Stage 3A is the terrarium/Wonderland. Atlas record only — ILY runtime unchanged.`,
    tags: ["stage", "stage-3a", "cut-line-a"], x: 905, y: 772,
    extra: { gateLabel: "3A", cutLine: "A" },
  }));

  /* Chapter membership + stage-field remap, by destination ancestor so
   * nested rooms (Lab basement inside the Kafka House) keep spatial
   * world/zone fields while progression follows order + chapterId. */
  const DEST_CHAPTER: Record<string, { chapterId: string; stage: string; role: string }> = {
    "dest-planet-house": { chapterId: "stage-5-the-nested-world", stage: "Stage 2A", role: "stage" },
    "dest-heart-seed": { chapterId: "stage-5-the-nested-world", stage: "Stage 2A", role: "stage" },
    "dest-kafka-house": { chapterId: "stage-5-the-nested-world", stage: "Stage 2A", role: "stage" },
    "dest-lab": { chapterId: "stage-5-the-nested-world", stage: "Stage 2A", role: "stage" },
    "dest-terrarium": { chapterId: "stage-3a-terrarium-wonderland", stage: "Stage 3A", role: "stage" },
  };
  const OLD_STAGE: Record<string, { chapterId: string; stage: string; role: string }> = {
    "Opening Approach": { chapterId: "stage-1-opening-approach", stage: "Transit 0", role: "transit" },
    "Revelation": { chapterId: "stage-2-revelation", stage: "Transit 0", role: "transit" },
    "Surgery": { chapterId: "stage-3-surgery", stage: "Stage 1 · Surgery", role: "stage" },
    "Astral Navigation": { chapterId: "stage-4-astral-navigation", stage: "Transit 1", role: "transit" },
    "The Nested World": { chapterId: "stage-5-the-nested-world", stage: "Stage 2A", role: "stage" },
    "Organ Zones & House": { chapterId: "stage-6-organ-zones-house", stage: "Placeholder · Organ Zones & House", role: "" },
    "Reef, Memories & Coupons": { chapterId: "stage-7-reef-memories-coupons", stage: "Placeholder · Reef & Memories", role: "" },
    "Finale": { chapterId: "stage-8-finale", stage: "Placeholder · Finale", role: "" },
  };
  const ancestorDest = (r: SpecRec): string => {
    const m = byId(); let cur: SpecRec | undefined = r; const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      if (cur.type === "Destination") return cur.id;
      seen.add(cur.id); cur = m.get(cur.parentId);
    }
    return "";
  };
  const STAGE_BY_ID: Record<string, { chapterId: string; stage: string; role: string }> = {
    "stage-1-opening-approach": OLD_STAGE["Opening Approach"]!,
    "stage-2-revelation": OLD_STAGE["Revelation"]!,
    "stage-3-surgery": OLD_STAGE["Surgery"]!,
    "stage-4-astral-navigation": OLD_STAGE["Astral Navigation"]!,
    "stage-5-the-nested-world": OLD_STAGE["The Nested World"]!,
    "stage-3a-terrarium-wonderland": { chapterId: "stage-3a-terrarium-wonderland", stage: "Stage 3A", role: "stage" },
    "stage-6-organ-zones-house": OLD_STAGE["Organ Zones & House"]!,
    "stage-7-reef-memories-coupons": OLD_STAGE["Reef, Memories & Coupons"]!,
    "stage-8-finale": OLD_STAGE["Finale"]!,
  };
  const ancestorStage = (r: SpecRec): string => {
    const m = byId(); let cur: SpecRec | undefined = r; const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      if (cur.type === "Stage") return cur.id;
      seen.add(cur.id); cur = m.get(cur.parentId);
    }
    return "";
  };
  const stripStagePrefix = (s: string) => s.replace(/^Stage\s+\d+\s*[—–-]\s*/i, "").trim();
  for (const r of records) {
    if (r.type === "Question" || r.type === "Coupon") continue; /* Section 5 */
    const dest = DEST_CHAPTER[ancestorDest(r)];
    const mapped = dest ?? STAGE_BY_ID[ancestorStage(r)] ?? OLD_STAGE[r.stage] ?? OLD_STAGE[stripStagePrefix(r.stage)];
    if (mapped && r.type !== "Stage") {
      r.stage = mapped.stage;
      r.extra.chapterId = mapped.chapterId;
      if (!r.role) r.role = mapped.role;
    }
    if (r.type === "Stage") {
      r.extra.chapterId = r.id;
      if (GATE_LABELS[r.id]) r.extra.gateLabel = GATE_LABELS[r.id];
    }
  }
  /* Destination parents follow their chapter (progression), while
   * area/zone stay spatial containment. */
  const reparent = (id: string, parentId: string) => {
    const r = records.find((x) => x.id === id); if (r) r.parentId = parentId;
  };
  reparent("dest-planet-house", "stage-5-the-nested-world");
  reparent("dest-terrarium", "stage-3a-terrarium-wonderland");

  /* 1.5/1.6 placeholder + privacy metadata. */
  const spine = records.find((r) => r.id === "dest-spine");
  if (spine) { spine.status = "deferred"; spine.role = "placeholder";
    appendNote(spine, "placeholder (old Stage 6)", `${SPEC}: deferred / role placeholder (old Stage 6 content); dashed spur off the trail, never a Cut Line A/B gate.`); }
  for (const r of records) {
    const locked = ["photo-slot-5", "photo-slot-6"].includes(r.id) ||
      /explicit-gated/i.test(`${r.summary} ${r.tags.join(" ")}`);
    if (locked && r.type === "Photo/Fragment") {
      addTags(r, "explicit-gated", "locked", "metadata-only", "deliberate-open");
      r.extra = { ...r.extra, explicitGated: true, deliberateOpen: true, metadataOnly: true };
      if (!/metadata only/i.test(r.summary))
        r.summary = `${r.summary} Explicit-gated: Atlas holds locked metadata only, never the image; deliberate open required in ILY.`.trim();
    }
  }
  for (const id of ["stage-6-organ-zones-house", "stage-7-reef-memories-coupons", "stage-8-finale"]) {
    const r = records.find((x) => x.id === id);
    if (r) appendNote(r, "placeholder chapter grouping",
      `${SPEC}: deferred / role placeholder chapter grouping. Existing implemented content under it is retained and stays on the drawn trail, but it is post-Cut-Line expansion content and must never block finishing Cut Line A or B. Atlas grouping only — ILY runtime unchanged.`);
  }

  /* ---- Section 8.3 / Section 3: structural progression edits ---- */
  const get = (id: string) => records.find((r) => r.id === id);
  const rose = get("scene-astral-plane-astral-rose");
  const pearl = get("scene-astral-plane-astral-pearl");
  const merge = get("scene-astral-plane-astral-merge");
  const fork = get("scene-astral-plane-astral-fork");
  if (rose) { rose.title = "Transit 1A — Rose Route (branch)"; rose.role = "transit";
    rose.extra = { ...rose.extra, branchLabel: "1A rose → Stage 2A", cutLine: "A" };
    appendNote(rose, "Transit 1A", `${SPEC}: Transit 1A (Rose Route). Resolves through the 24-orbit-star arrival into Stage 2A only; it no longer merges with the Pearl route.`); }
  if (pearl) { pearl.title = "Transit 1B — Pearl Route (branch)"; pearl.role = "transit";
    pearl.extra = { ...pearl.extra, branchLabel: "1B pearl → Stage 2B", cutLine: "B" };
    appendNote(pearl, "Transit 1B", `${SPEC}: Transit 1B (Pearl Route). Diverges to Stage 2B (Bleak Minimalistic Wasteland) via its own arrival resolve; the forced merge into the tiny-planet approach is removed.`); }
  if (merge) { merge.title = "Transit 1A arrival resolve — tiny-planet approach (24 orbit stars)";
    merge.role = "transit"; merge.extra = { ...merge.extra, cutLine: "A" };
    merge.summary = "Arrival resolve exclusively for Transit 1A (Rose) → Stage 2A: 24 orbit stars while the destination resolves into the tiny planet and little house. The Pearl route does not merge here any more.";
    appendNote(merge, "arrival resolve exclusively", `${SPEC}: re-scoped from shared fork merge to the Transit 1A → Stage 2A arrival resolve. Atlas instruction — ILY runtime still merges both branches until a builder implements the split.`); }
  if (fork) { fork.title = "Transit 1 fork (Crossroad)"; fork.role = "transit";
    fork.summary = "Transit 1's fork: Transit 1A Rose (blooming petal-stars) diverges to Stage 2A, Transit 1B Pearl (pearls on expanding rings) diverges to Stage 2B — no forced merge. Revisit is re-anchored here via the Star Map, so both 1A → 2A and 1B → 2B can be experienced on one save without replaying Stage 1 (Surgery).";
    appendNote(fork, "revisit re-anchored", `${SPEC}: revisit logic re-anchored at this fork node via the Star Map (Tier 1 view-only, Tier 2 fast travel). Atlas instruction only.`); }
  /* Break the forced merge; wire the divergent paths. */
  edges = edges.filter((e) => !(e.kind === "merges-into" &&
    ["scene-astral-plane-astral-rose", "scene-astral-plane-astral-pearl"].includes(e.fromId)));
  upsertNew(blank({
    id: "scene-pearl-arrival-resolve", type: "Scene",
    title: "Transit 1B arrival resolve — wasteland approach (placeholder)",
    parentId: "dest-astral-plane", area: "The Astral Interior", zone: "Astral Plane & Tiny Planet",
    stage: "Transit 1", destination: "The Astral Plane", scene: "Transit 1B arrival resolve",
    order: 105, role: "transit",
    summary: "Placeholder arrival-resolve moment at the end of Transit 1B (Pearl) → Stage 2B, mirroring the Rose route's 24-orbit-star resolve into Stage 2A. Design owed; must not block Cut Line A.",
    notes: `${SPEC}: new planned-proposed arrival resolve for the Pearl path. Atlas instruction only — not in ILY.`,
    tags: ["scene", "arrival-resolve", "cut-line-b"], x: 1470, y: 130,
    extra: { offTrail: true, cutLine: "B", chapterId: "stage-4-astral-navigation" },
  }));
  upsertEdge({ id: "e-merges-into-rose-arrival-resolve", fromId: "scene-astral-plane-astral-rose",
    toId: "scene-astral-plane-astral-merge", kind: "merges-into",
    label: "Transit 1A arrival resolve", status: "planned-proposed" });
  upsertEdge({ id: "e-route-to-pearl-arrival-resolve", fromId: "scene-astral-plane-astral-pearl",
    toId: "scene-pearl-arrival-resolve", kind: "route-to",
    label: "Transit 1B → its own arrival resolve (no forced merge)", status: "planned-proposed" });
  upsertEdge({ id: "e-route-to-merge-planet-house", fromId: "scene-astral-plane-astral-merge",
    toId: "dest-planet-house", kind: "route-to",
    label: "Transit 1A → Stage 2A", status: "planned-proposed" });
  for (const e of edges) {
    if (e.kind === "branch-of" && e.toId === "scene-astral-plane-astral-rose") e.label = "Transit 1A rose";
    if (e.kind === "branch-of" && e.toId === "scene-astral-plane-astral-pearl") e.label = "Transit 1B pearl";
    if (e.kind === "route-to" && e.fromId === "dest-astral-plane" && e.toId === "dest-planet-house")
      e.label = "Transit 1A (rose) → Stage 2A only; Transit 1B (pearl) diverges to Stage 2B";
    if (e.kind === "route-to" && e.fromId === "dest-lab" && e.toId === "dest-terrarium")
      e.label = "Lab basement exit transition → Stage 3A";
    if (e.kind === "route-to" && e.fromId === "dest-terrarium" && e.toId === "dest-garden")
      e.label = "post-Cut-Line-A placeholder content (not required to finish)";
    if (e.kind === "shortcut-to" && e.fromId === "item-starmap-shortcut")
      e.label = "Star Map revisit anchor: Transit 1 fork";
  }
  upsertEdge({ id: "e-revisit-from-fork-rose", fromId: "scene-astral-plane-astral-fork",
    toId: "scene-astral-plane-astral-rose", kind: "revisit-from",
    label: "Star Map revisit: 1A → 2A without replaying Stage 1", status: "planned-proposed" });
  upsertEdge({ id: "e-revisit-from-fork-pearl", fromId: "scene-astral-plane-astral-fork",
    toId: "scene-astral-plane-astral-pearl", kind: "revisit-from",
    label: "Star Map revisit: 1B → 2B without replaying Stage 1", status: "planned-proposed" });

  /* 3.2 fold Tiny Planet House + Kafka House + Lab into Stage 2A. */
  const planet = get("dest-planet-house"), kafka = get("dest-kafka-house"),
    lab = get("dest-lab"), heartSeed = get("dest-heart-seed"), terrarium = get("dest-terrarium");
  if (planet) appendNote(planet, "same location as The Kafka House",
    `${SPEC}: Tiny Planet House = The Kafka House — same location, exterior (this record) and interior (dest-kafka-house). Stage 2A arrival; Heart-Seed is its arrival room.`);
  if (kafka) appendNote(kafka, "same location as Tiny Planet House",
    `${SPEC}: The Kafka House = Tiny Planet House — same location, interior (this record) and exterior (dest-planet-house). The Lab is its non-Euclidean basement.`);
  if (lab) { lab.title = "The Lab — non-Euclidean basement transition";
    lab.extra = { ...lab.extra, spatialParent: "dest-kafka-house" };
    appendNote(lab, "basement end-of-stage transition",
      `${SPEC}: the Lab is the non-Euclidean basement end-of-stage transition inside Stage 2A, leading out into Stage 3A (Wonderland / Terrarium) — not a standalone middle stage. Completing it also unlocks Star Map Tier 2 (fast travel).`); }
  if (heartSeed) { heartSeed.extra = { ...heartSeed.extra, spatialParent: "dest-planet-house" };
    appendNote(heartSeed, "arrival room inside Stage 2A",
      `${SPEC}: Heart-Seed is the arrival room/beat inside Stage 2A, immediately preceding the Kafka rooms.`); }
  if (terrarium) appendNote(terrarium, "Stage 3A",
    `${SPEC}: Stage 3A (Wonderland / Terrarium Rainforest), with scene-wonderland-expansion as its surreal extension. Final active stage of Cut Line A.`);

  /* 3.3 pre-checkpoint reload contract — audit flag for the ILY builder. */
  const RELOAD = `${SPEC} AUDIT FLAG (ILY builder; Atlas instruction only, not an ILY change): ` +
    `current source bug — reloading once approach_progress completes skips Revelation and the 4s fade straight into surgery at scalpel, and drops mid-surgery sub-state. ` +
    `Target contract: persist and restore exact phase & sub-state on reload (approach / revelation / surgeryFade / surgery + incision, forcepsPosition, openHeart); ` +
    `keep the 2-strike flatline reset (and triple-30 decay) strictly for gameplay deaths/failures, never page reloads; ` +
    `keep checkpoint-surgery (Checkpoint 1) on Surgery extraction so Transit 0 / Stage 1 are never replayed once completed.`;
  for (const id of ["stage-2-revelation", "stage-3-surgery"]) {
    const r = get(id); if (!r) continue;
    if (!r.persistence.includes("AUDIT FLAG")) r.persistence = `${r.persistence}${r.persistence ? "\n" : ""}${RELOAD}`;
    if (!/reload contract/i.test(r.verification)) r.verification = `${r.verification} Reload contract mismatch flagged (see Persistence) — needs-audit until the ILY builder implements exact phase/sub-state restore.`;
    addTags(r, "audit-flag", "reload-contract");
  }
  const checkpoint = get("checkpoint-surgery");
  if (checkpoint) { checkpoint.role = "unlock";
    appendNote(checkpoint, "never replay Transit 0",
      `${SPEC}: Checkpoint 1 stays on Surgery (Stage 1) extraction — once completed, Transit 0 and Stage 1 are never replayed, including after reloads (see the reload-contract audit flag on stage-3-surgery).`); }

  /* ---- Section 8.4 / Sections 4-6: system records ---- */
  upsertNew(blank({
    id: "system-diegetic-menu", type: "System", title: "Diegetic Menu — empty-to-growing icon bar",
    stage: "Diegetic menu", role: "system", order: 500, x: 150, y: TRAY_Y + 110,
    summary: "Empty-to-growing icon bar. Transit 0 + Stage 1: bare screen, no menu icons. Icon 1 ★ Star (Map) unlocks in two tiers; Icon 2 📖 Book (Collection Log) unlocks by discovery or a guaranteed safety net. Future slots: Frame/Photo (Memories gallery), Note/Wave (ambient/track replay).",
    entryGate: "No icons during Transit 0 + Stage 1. ★ Tier 1 after Transit 1; ★ Tier 2 after Stage 2A's Lab basement; 📖 on finding the collection book or after ~3–5 quiz answers/coupons.",
    completionGate: "★ Tier 2 fast travel between all completed zones, the Transit 1 fork, and unlocked optional modular stages.",
    persistence: "Unlock flags persist (star tier, book found/unlocked, future icon slots); menu state must survive reload exactly (see reload-contract audit flag).",
    notes: `${SPEC} implementation instruction (Atlas only): ★ Tier 1 promotes item-window-star to a persistent visible star in every zone; tapping opens the Star Map of completed zones, view-only. ★ Tier 2 upgrades the same Star Map to fast travel. 📖 is item-collection-book resized into the icon. Optional modular stages attach to the Tier 2 hub and must never block Cut Line A/B.`,
    tags: ["system", "diegetic-menu", "unlock", "cut-line-a"],
    extra: { cutLine: "A", chapterId: "system-diegetic-menu" },
  }));
  upsertNew(blank({
    id: "item-collection-book", type: "Item", title: "Collection Book 📖 (world object → menu icon)",
    parentId: "system-diegetic-menu", stage: "Diegetic menu", role: "unlock", order: 501,
    x: 100, y: TRAY_Y + 150,
    summary: "A solid-colour 3D-rendered book sitting uncharacteristically on a cube in a multi-cube level. Clicking it unlocks the 📖 Collection Log icon early; if unclicked after ~3–5 quiz answers/coupons it unlocks automatically (optionally preceded by a gentle in-level prompt). The exact same 3D book model is resized into the menu icon.",
    entryGate: "Discovery: click the book on the cube. Guaranteed safety net: ~3–5 quiz answers/coupons.",
    rewards: "Unlocks the Collection Log (completed zones, quiz answers, live Coupon Pile).",
    notes: `${SPEC} callback copy, two variants — if missed: cheeky callback noting she walked right past it, so it was brought to her. If already found: a distinct one-line nod rewarding her for grabbing it off the cube. Atlas instruction only.`,
    tags: ["item", "unlock", "collection-log", "cut-line-a"],
    extra: { cutLine: "A", chapterId: "system-diegetic-menu" },
  }));
  upsertNew(blank({
    id: "item-menu-frame-photo", type: "Item", title: "Menu slot — Frame/Photo (Memories gallery)",
    parentId: "system-diegetic-menu", stage: "Diegetic menu", role: "unlock", order: 502,
    x: 175, y: TRAY_Y + 150,
    summary: "Future optional diegetic-menu icon slot: Frame/Photo opening the Memories gallery. Explicit-gated photo metadata rules still apply (locked, deliberate open).",
    tags: ["item", "unlock", "future-slot"], extra: { chapterId: "system-diegetic-menu" },
  }));
  upsertNew(blank({
    id: "item-menu-note-wave", type: "Item", title: "Menu slot — Note/Wave (ambient/track replay)",
    parentId: "system-diegetic-menu", stage: "Diegetic menu", role: "unlock", order: 503,
    x: 250, y: TRAY_Y + 150,
    summary: "Future optional diegetic-menu icon slot: Note/Wave for ambient/track replay.",
    tags: ["item", "unlock", "future-slot"], extra: { chapterId: "system-diegetic-menu" },
  }));
  const windowStar = get("item-window-star");
  if (windowStar) { windowStar.title = "Window star ★ (Star Map icon)"; windowStar.role = "unlock";
    windowStar.stage = "Diegetic menu"; windowStar.extra = { ...windowStar.extra, chapterId: "system-diegetic-menu", cutLine: "A" };
    appendNote(windowStar, "two-tier unlock",
      `${SPEC} two-tier unlock (Atlas instruction): Tier 1 (post-Transit 1) — promoted to a persistent visible star in every zone; tapping opens the Star Map of completed zones, view-only. Tier 2 (completing Stage 2A's Lab basement) — the same Star Map upgrades to fast travel between completed zones, the Transit 1 fork, and unlocked optional modular stages.`); }
  upsertEdge({ id: "e-unlocks-transit1-window-star", fromId: "stage-4-astral-navigation",
    toId: "item-window-star", kind: "unlocks", label: "★ Tier 1: Star Map, view-only (post-Transit 1)", status: "planned-proposed" });
  upsertEdge({ id: "e-unlocks-lab-star-tier2", fromId: "dest-lab",
    toId: "system-diegetic-menu", kind: "unlocks", label: "★ Tier 2: Star Map fast travel (Lab basement complete)", status: "planned-proposed" });
  upsertEdge({ id: "e-unlocks-book-menu", fromId: "item-collection-book",
    toId: "system-diegetic-menu", kind: "unlocks", label: "📖 Collection Log icon (discovery or ~3–5 quiz/coupon safety net)", status: "planned-proposed" });
  upsertEdge({ id: "e-shortcut-menu-fork", fromId: "system-diegetic-menu",
    toId: "scene-astral-plane-astral-fork", kind: "shortcut-to",
    label: "Tier 2 fast travel to the Transit 1 fork (revisit 1A/1B)", status: "planned-proposed" });

  /* Section 5: retention loop re-homed out of placeholder Stage 7. */
  upsertNew(blank({
    id: "system-retention-loop", type: "System", title: "Retention Loop — Quiz, Coupons & Collection Log",
    stage: "Retention loop", role: "retention-loop", order: 504, status: "in-progress/building",
    x: 430, y: TRAY_Y + 110,
    summary: "Cross-cutting retention loop extracted from placeholder Stage 7: cheeky “complete this quiz for a free Coupon” data-gathering probes interspersed between stages. The Collection Log tracks completed zones/progression, quiz questions and her saved answers, and the live Coupon Pile (redeemable directly in the app).",
    persistence: "Quiz answers upsert server-side; coupon pile state persists and is redeemable in-app; log unlock state persists (see item-collection-book).",
    notes: `${SPEC}: all 28 question-* and 31 coupon-* records are grouped under this system (role retention-loop), not under a stage. Atlas regrouping only — ILY runtime unchanged.`,
    tags: ["system", "retention-loop", "quiz", "coupons", "collection-log", "cut-line-a"],
    extra: { cutLine: "A", chapterId: "system-retention-loop" },
  }));
  const questions = records.filter((r) => r.type === "Question").sort((a, b) => a.order - b.order);
  const coupons = records.filter((r) => r.type === "Coupon").sort((a, b) => a.order - b.order);
  questions.forEach((r, i) => {
    r.parentId = "system-retention-loop"; r.role = "retention-loop"; r.stage = "Retention loop";
    r.area = ""; r.zone = ""; r.destination = ""; r.scene = "";
    r.extra = { ...r.extra, chapterId: "system-retention-loop" };
    const q = questionXY(i); r.x = q.x; r.y = q.y; /* 2.3: onto the question grid */
  });
  coupons.forEach((r, i) => {
    if (r.parentId !== "system-retention-loop")
      r.extra = { ...r.extra, formerParent: r.parentId };
    r.parentId = "system-retention-loop"; r.role = "retention-loop"; r.stage = "Retention loop";
    r.area = ""; r.zone = ""; r.destination = ""; r.scene = "";
    r.extra = { ...r.extra, chapterId: "system-retention-loop" };
    const q = couponXY(i); r.x = q.x; r.y = q.y;
  });
  upsertEdge({ id: "e-unlocks-retention-book", fromId: "system-retention-loop",
    toId: "item-collection-book", kind: "unlocks",
    label: "guaranteed 📖 unlock after ~3–5 quiz answers/coupons", status: "planned-proposed" });

  /* Section 6: ship-early cut lines (governance metadata). */
  upsertNew(blank({
    id: "note-cut-lines", type: "Note/Instruction", title: "Cut Lines — ship-early completion points",
    stage: "Governance", role: "system", order: 505, status: "planned-approved",
    x: 710, y: TRAY_Y + 110,
    summary: "Cut Line A (Minimal Complete Game): Transit 0 → Stage 1 → Transit 1A → Stage 2A (Tiny Planet / Kafka House + Lab basement) → Stage 3A (Terrarium / Wonderland) + working ★ Star and 📖 Book icons + simple Finale / Endless Garden hub. Cut Line B (Two-Path Game) adds Transit 1B → Stage 2B (Bleak Minimalistic Wasteland). Post-cut expansions attach to the Tier 2 fast-travel Star Map and must never block finishing Cut Line A or B.",
    notes: `${SPEC}: standing governance record. Records on each cut line carry extra.cutLine (A / B / post) and a cut-line tag. Atlas metadata only.`,
    tags: ["governance", "cut-lines", "cut-line-a", "cut-line-b"],
    extra: { specVersion: "2026-12-29", chapterId: "note-cut-lines" },
  }));
  const CUT_A = ["stage-1-opening-approach", "stage-2-revelation", "stage-3-surgery",
    "stage-4-astral-navigation", "stage-5-the-nested-world", "stage-3a-terrarium-wonderland",
    "dest-planet-house", "dest-heart-seed", "dest-kafka-house", "dest-lab", "dest-terrarium",
    "dest-endless-garden", "system-diegetic-menu", "item-collection-book", "item-window-star"];
  for (const id of CUT_A) { const r = get(id); if (r) { r.extra = { ...r.extra, cutLine: "A" }; addTags(r, "cut-line-a"); } }
  const garden = get("dest-endless-garden");
  if (garden) appendNote(garden, "Cut Line A hub",
    `${SPEC}: retained as the simple Finale / Endless Garden hub that completes Cut Line A, even though its old Stage 8 grouping is deferred/placeholder.`);

  /* ---- Section 8.5 / Section 7: proposed records ---- */
  const PROPOSED: (Partial<SpecRec> & { id: string; type: string; title: string })[] = [
    { id: "stage-2b-wasteland", type: "Stage", title: "Stage 2B — Bleak Minimalistic Wasteland",
      role: "stage", stage: "Stage 2B", order: 510, parentId: "system-diegetic-menu",
      summary: "Austere, quiet negative-space contrast world opposite Stage 2A's cozy house. Reached only via Transit 1B (Pearl) and its arrival resolve; completes Cut Line B.",
      tags: ["stage", "stage-2b", "cut-line-b"], extra: { optional: true, cutLine: "B" } },
    { id: "scene-wonderland-expansion", type: "Scene", title: "Alice in Wonderland World (Stage 3A expansion)",
      role: "stage", stage: "Stage 3A", order: 511, parentId: "dest-terrarium",
      area: "Inside the Glass", zone: "Heart-Seed & Tiny House", destination: "Terrarium Rainforest",
      scene: "Alice in Wonderland World", x: 770, y: 790,
      summary: "Surreal scale/logic puzzles paired with the Lab shrink-ray transition; extension of Stage 3A (dest-terrarium).",
      tags: ["scene", "wonderland", "stage-3a"], extra: { offTrail: true, cutLine: "post", chapterId: "stage-3a-terrarium-wonderland" } },
    { id: "transit-2-glass-tide", type: "Stage", title: "Transit 2 — The Glass Tide",
      role: "transit", stage: "Transit 2 · The Glass Tide", order: 512, parentId: "system-diegetic-menu",
      summary: "Hold/release glide over bioluminescent waves with muffled underwater audio. Optional modular transit on the Tier 2 Star Map hub.",
      tags: ["transit", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-rhythm-puzzle", type: "Stage", title: "Simple Rhythm Game Puzzle",
      role: "stage", stage: "Optional · Rhythm Puzzle", order: 513, parentId: "system-diegetic-menu",
      summary: "Genuine beat/timing window, distinct from Heart-Seed's flavor-only taps. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-echo-corridor", type: "Stage", title: "The Echo Corridor",
      role: "stage", stage: "Optional · Echo Corridor", order: 514, parentId: "system-diegetic-menu",
      summary: "Drag one silhouette while a shadow moves mirrored, inverted, or delayed 0.5s. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-radio-static", type: "Stage", title: "The Radio Static Room",
      role: "stage", stage: "Optional · Radio Static", order: 515, parentId: "system-diegetic-menu",
      summary: "Slide-to-tune dual sine waves through warm static until they harmonize. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-orbit-garden", type: "Stage", title: "The Orbit Garden",
      role: "stage", stage: "Optional · Orbit Garden", order: 516, parentId: "system-diegetic-menu",
      summary: "One-thumb flick physics to settle glowing motes into rings around a central heart. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-paper-boat", type: "Stage", title: "The Paper Boat River",
      role: "stage", stage: "Optional · Paper Boat", order: 517, parentId: "system-diegetic-menu",
      summary: "3–4 origami crease swipes folding a word/note into a boat drifting across ink water. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "stage-robot-platformer", type: "Stage", title: "Robot Platformer (vs. Cupids & Hearts)",
      role: "stage", stage: "Optional · Robot Platformer", order: 518, parentId: "system-diegetic-menu",
      summary: "Simple mobile platformer; tongue-in-cheek meta riff on the development process. Optional modular stage on the Tier 2 Star Map hub.",
      tags: ["stage", "optional"], extra: { optional: true, cutLine: "post" } },
    { id: "transit-3-night-skyline", type: "Stage", title: "Transit 3 — The Night Skyline",
      role: "transit", stage: "Transit 3 · Night Skyline", order: 519, parentId: "system-diegetic-menu",
      summary: "360° pan across brutalist silhouettes lighting warm window echoes of earlier stages. Pre-Finale / hub transit.",
      tags: ["transit", "optional"], extra: { optional: true, cutLine: "post" } },
  ];
  PROPOSED.forEach((p, i) => {
    const rec = blank({
      ...p,
      notes: `${SPEC} Section 7 planned-proposed record. No hard gates blocking Cut Line A${p.id === "stage-2b-wasteland" ? " (it completes Cut Line B)" : ""}. Atlas instruction only — not in ILY.`,
      entryGate: p.id === "stage-2b-wasteland"
        ? "Transit 1B (Pearl) arrival resolve."
        : p.id === "scene-wonderland-expansion" ? "Stage 3A terrarium (Lab shrink-ray transition)."
        : "Tier 2 Star Map fast-travel hub (optional; never blocks Cut Line A/B).",
      x: p.x ?? 112 + (i % 9) * 160, y: p.y ?? TRAY_Y + 228,
      extra: { ...(p.extra ?? {}), chapterId: (p.extra?.chapterId as string) ?? p.id },
    });
    upsertNew(rec);
  });
  upsertEdge({ id: "e-route-to-pearl-resolve-stage-2b", fromId: "scene-pearl-arrival-resolve",
    toId: "stage-2b-wasteland", kind: "route-to",
    label: "Transit 1B → Stage 2B", status: "planned-proposed" });
  for (const p of PROPOSED) {
    if (p.id === "stage-2b-wasteland" || p.id === "scene-wonderland-expansion") continue;
    upsertEdge({ id: `e-route-to-hub-${p.id}`, fromId: "system-diegetic-menu", toId: p.id,
      kind: "route-to", label: "Tier 2 Star Map optional (never blocks Cut Line A/B)",
      status: "planned-proposed" });
  }
  upsertEdge({ id: "e-shortcut-menu-stage-2b", fromId: "system-diegetic-menu",
    toId: "stage-2b-wasteland", kind: "shortcut-to",
    label: "Tier 2 fast travel once Stage 2B is unlocked via Transit 1B", status: "planned-proposed" });
  upsertEdge({ id: "e-route-to-night-skyline-garden", fromId: "transit-3-night-skyline",
    toId: "dest-endless-garden", kind: "route-to",
    label: "pre-Finale / hub", status: "planned-proposed" });
  upsertEdge({ id: "e-route-to-terrarium-wonderland", fromId: "dest-terrarium",
    toId: "scene-wonderland-expansion", kind: "route-to",
    label: "Stage 3A Wonderland extension", status: "planned-proposed" });

  /* Roles for the remaining system-ish records (1.1). */
  for (const r of records) {
    if (!r.role && ["Mechanic", "State"].includes(r.type)) r.role = "system";
    if (!r.role && r.type === "Checkpoint") r.role = "unlock";
    if (!r.role && r.type === "Note/Instruction") r.role = "system";
  }

  /* ---- Section 8.5b: Verified completion audit (Ily-dev 95b33d96 / ILY-Atlas bf36d03b) ---- */
  const AUDIT_META: Record<string, { pct: number; group: "core" | "pearl" | "systems" | "optional"; status: string; evidence: string }> = {
    "transit-0-opening-revelation": { pct: 90, group: "core", status: "implemented-unverified",
      evidence: "Ily-dev 95b33d96: Intro.tsx, approachParticles.ts (+333/-41), TapCombo.tsx. Dark World stays implemented-unverified per darkRoomReport.ts (moto g57 finger check & transient ripple visual check owed)." },
    "stage-1-surgery-cp": { pct: 85, group: "core", status: "implemented-unverified",
      evidence: "Ily-dev 95b33d96: Intro.tsx (flatline hits: 4), surgeryGuidance.tsx (466 lines). Needs device verification." },
    "checkpoint-1-surgery-lock": { pct: 90, group: "core", status: "implemented-unverified",
      evidence: "Ily-dev 95b33d96: drizzle/0009_checkpoint_and_house_journey.sql, schema.ts (astralJourney.checkpoint), Intro.tsx localStorage 'ily-checkpoint'." },
    "transit-1-astral-fork": { pct: 85, group: "core", status: "implemented-unverified",
      evidence: "Ily-dev 95b33d96: astralJourney.ts (339 lines; ASTRAL_TOTAL_TAPS=160, ASTRAL_FORK_STEP=84), drizzle/0008." },
    "transit-1a-rose": { pct: 75, group: "core", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: astralJourney.ts (FORK_INFO.rose, ASTRAL_BRANCH_TAPS=50)." },
    "stage-2a-planet-house-lab": { pct: 80, group: "core", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: HouseJourney.tsx (446 lines; 9 rooms / 37 min taps incl. Lab Shrink Ray). Basement exit transition partial." },
    "stage-3a-terrarium-wonderland": { pct: 35, group: "core", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: terrarium room (4 min taps) in HouseJourney.tsx; 0 files match 'wonderland'." },
    "transit-1b-pearl": { pct: 70, group: "pearl", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: astralJourney.ts (FORK_INFO.pearl, ASTRAL_BRANCH_TAPS=50). Arrival resolve scene still proposed." },
    "stage-2b-wasteland": { pct: 0, group: "pearl", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'wasteland' (0% Planned)." },
    "system-reload-persistence": { pct: 75, group: "systems", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: drizzle/0003-0009 + localStorage. Full Revelation/mid-surgery reload audit still pending." },
    "system-reset-lines": { pct: 95, group: "systems", status: "implemented-unverified",
      evidence: "Ily-dev 95b33d96: openingNarration.ts (619 lines; all 21 sets 24→4 lines + triple-30 decay 280→19)." },
    "system-star-v1-view-map": { pct: 60, group: "systems", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: StarMap.tsx (742 lines) built; post-Astral gating explicitly deferred in vD:0.19.2." },
    "system-star-v2-fast-travel": { pct: 25, group: "systems", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: travellingId state in StarMap.tsx; 0 files match 'fast-travel'." },
    "item-collection-book": { pct: 0, group: "systems", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'book' or 'collection' (0% Planned)." },
    "system-retention-loop": { pct: 45, group: "systems", status: "in-progress/building",
      evidence: "Ily-dev 95b33d96: BEATS[].coupon wired in content.ts; 0 files match 'quiz'." },
    "stage-rhythm-puzzle": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: no dedicated Rhythm Puzzle module (0% Planned)." },
    "stage-robot-platformer": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'robot' or 'cupid' (0% Planned)." },
    "transit-2-glass-tide": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'glass tide' (0% Planned)." },
    "stage-echo-corridor": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'echo corridor' (0% Planned)." },
    "stage-radio-static": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'radio static' (0% Planned)." },
    "stage-orbit-garden": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'orbit garden' (0% Planned)." },
    "stage-paper-boat": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'paper boat' (0% Planned)." },
    "transit-3-night-skyline": { pct: 0, group: "optional", status: "planned-proposed",
      evidence: "Ily-dev 95b33d96: 0 files match 'night skyline' (0% Planned)." },
  };
  const AUDIT_PLACEHOLDERS: (Partial<SpecRec> & { id: string; type: string; title: string })[] = [
    { id: "transit-0-opening-revelation", type: "Stage", title: "Transit 0 — Opening Approach + Revelation", role: "transit", stage: "Transit 0", order: 10, tags: ["transit", "cut-line-a", "core-spine"] },
    { id: "stage-1-surgery-cp", type: "Stage", title: "Stage 1 — Surgery", role: "stage", stage: "Stage 1", order: 20, tags: ["stage", "cut-line-a", "core-spine"] },
    { id: "checkpoint-1-surgery-lock", type: "Checkpoint", title: "Checkpoint 1 — Post-Surgery Lock", role: "unlock", stage: "Stage 1", order: 25, tags: ["checkpoint", "reload-contract", "cut-line-a"] },
    { id: "transit-1-astral-fork", type: "Crossroad", title: "Transit 1 — Astral Plane (Fork Choice)", role: "transit", stage: "Transit 1", order: 30, tags: ["transit", "fork", "cut-line-a"] },
    { id: "transit-1a-rose", type: "Stage", title: "Transit 1A — Rose Fork", role: "transit", stage: "Transit 1A", order: 40, tags: ["transit", "rose", "cut-line-a"] },
    { id: "stage-2a-planet-house-lab", type: "Stage", title: "Stage 2A — Tiny Planet House / Kafka House + Lab", role: "stage", stage: "Stage 2A", order: 50, tags: ["stage", "rose", "cut-line-a"] },
    { id: "transit-1b-pearl", type: "Stage", title: "Transit 1B — Pearl Fork", role: "transit", stage: "Transit 1B", order: 45, tags: ["transit", "pearl", "cut-line-b"] },
    { id: "system-reload-persistence", type: "System", title: "Exact-Phase Reload Persistence Contract", role: "system", stage: "Core systems", order: 495, tags: ["system", "reload-contract"] },
    { id: "system-reset-lines", type: "System", title: "Shrinking Reset Lines (24 → 4, Reset 0–20)", role: "system", stage: "Core systems", order: 496, tags: ["system", "narration"] },
    { id: "system-star-v1-view-map", type: "System", title: "★ Star v1 — View-Only Map", role: "unlock", stage: "Diegetic menu", order: 504, parentId: "system-diegetic-menu", tags: ["system", "menu", "star"] },
    { id: "system-star-v2-fast-travel", type: "System", title: "★ Star v2 — Fast Travel Hub", role: "unlock", stage: "Diegetic menu", order: 505, parentId: "system-diegetic-menu", tags: ["system", "menu", "star", "fast-travel"] },
  ];
  for (const ap of AUDIT_PLACEHOLDERS) {
    const meta = AUDIT_META[ap.id]!;
    upsertNew(blank({
      ...ap, status: meta.status,
      summary: `${SPEC} audit placeholder (${meta.pct}%).`,
      verification: meta.evidence,
      extra: { completionPct: meta.pct, auditGroup: meta.group, auditEvidence: meta.evidence, chapterId: ap.id },
    }));
  }
  for (const [id, meta] of Object.entries(AUDIT_META)) {
    const r = get(id);
    if (!r) continue;
    r.extra = {
      ...(r.extra ?? {}),
      completionPct: meta.pct,
      auditGroup: meta.group,
      auditEvidence: meta.evidence,
    };
    if (meta.pct === 0) addTags(r, "planned-0");
    if (!r.verification.includes("Ily-dev 95b33d96")) {
      r.verification = r.verification ? `${r.verification}\n${meta.evidence}` : meta.evidence;
    }
  }
  const AUDIT_EDGES: SpecEdge[] = [
    { id: "e-prog-t0-s1", fromId: "transit-0-opening-revelation", toId: "stage-1-surgery-cp", kind: "route-to", label: "A→B", status: "planned-approved" },
    { id: "e-prog-s1-t1", fromId: "stage-1-surgery-cp", toId: "transit-1-astral-fork", kind: "route-to", label: "B→A", status: "planned-approved" },
    { id: "e-cp1-guards-s1", fromId: "checkpoint-1-surgery-lock", toId: "stage-1-surgery-cp", kind: "checkpoint-for", label: "CP1 lock", status: "planned-approved" },
    { id: "e-fork-t1-rose", fromId: "transit-1-astral-fork", toId: "transit-1a-rose", kind: "branch-of", label: "Rose Fork", status: "planned-approved" },
    { id: "e-fork-t1-pearl", fromId: "transit-1-astral-fork", toId: "transit-1b-pearl", kind: "branch-of", label: "Pearl Fork", status: "planned-proposed" },
    { id: "e-prog-t1a-s2a", fromId: "transit-1a-rose", toId: "stage-2a-planet-house-lab", kind: "route-to", label: "Rose A→B", status: "planned-approved" },
    { id: "e-prog-s2a-s3a", fromId: "stage-2a-planet-house-lab", toId: "stage-3a-terrarium-wonderland", kind: "route-to", label: "Lab exit", status: "planned-approved" },
    { id: "e-prog-t1b-s2b", fromId: "transit-1b-pearl", toId: "stage-2b-wasteland", kind: "route-to", label: "Pearl A→B", status: "planned-proposed" },
    { id: "e-unlock-astral-star1", fromId: "transit-1-astral-fork", toId: "system-star-v1-view-map", kind: "unlocks", label: "post-Astral", status: "planned-approved" },
    { id: "e-unlock-star1-star2", fromId: "system-star-v1-view-map", toId: "system-star-v2-fast-travel", kind: "unlocks", label: "upgrade", status: "planned-approved" },
    { id: "e-unlock-lab-star2", fromId: "stage-2a-planet-house-lab", toId: "system-star-v2-fast-travel", kind: "unlocks", label: "post-Lab", status: "planned-approved" },
    { id: "e-unlock-cube-book", fromId: "stage-2a-planet-house-lab", toId: "item-collection-book", kind: "unlocks", label: "3D book", status: "planned-approved" },
    { id: "e-unlock-quiz-book", fromId: "system-retention-loop", toId: "item-collection-book", kind: "unlocks", label: "3–5 answers", status: "planned-approved" },
    { id: "e-ft-star2-s2b", fromId: "system-star-v2-fast-travel", toId: "stage-2b-wasteland", kind: "shortcut-to", label: "Fast Travel", status: "planned-proposed" },
  ];
  for (const ae of AUDIT_EDGES) upsertEdge(ae);
  for (const oid of [
    "stage-rhythm-puzzle", "stage-robot-platformer", "transit-2-glass-tide", "stage-echo-corridor",
    "stage-radio-static", "stage-orbit-garden", "stage-paper-boat", "transit-3-night-skyline",
  ]) {
    upsertEdge({
      id: `e-ft-star2-${oid}`, fromId: "system-star-v2-fast-travel", toId: oid,
      kind: "shortcut-to", label: "Fast Travel spoke", status: "planned-proposed",
    });
  }

  /* ---- Section 8.6: verification checks ---- */
  const m = byId();
  const broken = edges.filter((e) => !m.has(e.fromId) || !m.has(e.toId));
  const brokenRoute = broken.filter((e) => e.kind === "route-to" || e.kind === "merges-into");
  const boilerLeft = records.filter((r) => !BOILER_KEEP.has(r.id) &&
    /accuracy target: centred circles/.test(`${r.notes} ${r.summary}`));
  const undefinedLeft = records.filter((r) => r.summary.includes("undefined."));
  const pearlMerge = edges.filter((e) => e.kind === "merges-into" &&
    e.fromId === "scene-astral-plane-astral-pearl");
  const checks = [
    `${brokenRoute.length} broken route-to/merges-into edges (${broken.length} broken edges total)`,
    `${boilerLeft.length} records with Stage 1 boilerplate outside Transit 0 keepers`,
    `${undefinedLeft.length} records with undefined. summaries`,
    `${pearlMerge.length} forced merges-into edges from Transit 1B (Pearl)`,
    `${records.filter((r) => r.role === "retention-loop").length} retention-loop records ` +
      `(${questions.length} questions + ${coupons.length} coupons + system)`,
    `${records.filter((r) => r.status === "planned-proposed" && r.extra.optional === true).length} optional proposed chapters on the Tier 2 hub`,
  ];
  records.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  edges.sort((a, b) => a.id.localeCompare(b.id));
  return {
    records, edges,
    report: { records: records.length, edges: edges.length, added, removed,
      boilerplateStripped, undefinedFixed, checks },
  };
}
