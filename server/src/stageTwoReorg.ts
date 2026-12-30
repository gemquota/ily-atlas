/* Stage-2 reorganisation (2026-12-31, Dayne): "get rid of the
 * pointless kafka house regions there are like 3? Organize stage 2
 * like stage 1, have the astral plane about as long as the dark
 * room and revelation combined. Have the kafka house fill the
 * other half of the world with the lab being the stage end to get
 * to world 3, remember add a fork to go to the kafka house or the
 * barren wasteland so stage 1, 2, 3a/3b but I was numbering
 * them. There is some fundamental problem with the way the areas
 * are being organized and it bugs out on nest tier 2 switch just
 * empty squares and nest tier 3 some places like the tiny planet
 * aren't nesting right it has a bunch stacked."
 *
 * Diagnosis: the live map drew Kafka House, Heart-Seed & Tiny
 * House, Kafka House again as three Regions of Tiny Planet,
 * because Regions were derived from consecutive runs of stored
 * zone strings (client fix: canonical geography in atlas.ts).
 * The stored data also had the Kafka House in World 3, the Fork
 * as its own Region, three single-Place inset Areas, six
 * one-node Astral stages and three Kafka stages — nothing like
 * World 1's two Regions × two Stages.
 *
 * This transform (Atlas only, ILY unchanged):
 * - World 2 organised like World 1: Region 1 The Astral Plane
 *   (Transit 1.1 arrival/drift/signs/approach + Transit 1.2 the
 *   fork), Region 2 Kafka House (Stage 2A.1 arrival + illusion
 *   rooms, Stage 2A.2 Penrose/transform/Lab). The Lab is the
 *   stage end; its gate leads into World 3 (Tiny Planet,
 *   Terrarium first).
 * - Astral Plane lengthened to about The Dark Room + Revelation
 *   (14 trail nodes): six planned star-sign Steps (the astral
 *   signs stacking mechanic, +1% each) join the 6 existing
 *   nodes for 12, against Kafka House's 14 — two halves.
 * - The fork is explicit: 2A Kafka House (rose) or 2B Barren
 *   Wasteland (pearl; the Bleak Wasteland World). Existing
 *   numbering kept (1 Surgery, T1 Astral, 2A/2B fork branches,
 *   3A Terrarium) rather than renumbering every Stage/story/
 *   metaphor key.
 * - Pointless Regions merged/retired, never deleted: Fork of
 *   Rose & Pearl → The Astral Plane; Heart-Seed & Tiny House
 *   spelling → Kafka House; inset Areas (Inside/End of the Tiny
 *   House, Inside the Glass) → Kafka House; consolidated Stage
 *   records retired with extra.mergedInto.
 * Pure + idempotent; marker-guarded appends preserve user edits. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const STAGE_TWO_MARKER = "Stage-2 reorganisation (2026-12-31)";

const ZONE_ALIASES: Record<string, string> = {
  "Heart-Seed & Tiny House": "Kafka House",
  "The Kafka House": "Kafka House",
  "Inside the Tiny House": "Kafka House",
  "End of the Tiny House": "Kafka House",
  "Inside the Glass": "Kafka House",
  "The Fork of Rose & Pearl": "The Astral Plane",
  "Astral Plane & Tiny Planet": "The Astral Plane",
  "Organ Zones": "Terrarium",
};
const ZONE_WORLD: Record<string, string> = {
  "Kafka House": "The Astral Interior",
  "The Astral Plane": "The Astral Interior",
  "Terrarium": "Tiny Planet",
  "Reef, Memories & Coupons": "Tiny Planet",
  "Finale": "Tiny Planet",
};
/* Desired Stage field from ancestry, not from the current stage
 * string: string remapping is not idempotent here (old Transit
 * 1.2 drift and new Transit 1.2 fork share a spelling; old Stage
 * 2A.2 illusion rooms and new Stage 2A.2 Lab likewise). */
const LAB_ANCESTORS = new Set(["dest-lab", "scene-kafka-house-house-penrose",
  "scene-kafka-house-house-transform", "scene-kafka-house-house-loop", "scene-lab-lab"]);
const KAFKA_ANCESTORS = new Set(["dest-planet-house", "dest-heart-seed", "dest-kafka-house"]);
const FORK_ANCESTORS = new Set(["scene-astral-plane-astral-fork",
  "scene-astral-plane-astral-rose", "scene-astral-plane-astral-pearl",
  "scene-astral-plane-astral-merge", "scene-pearl-arrival-resolve"]);
function desiredStage(r: SpecRec, byId: Map<string, SpecRec>): string | null {
  if (!/^(Transit 1\.|Stage 2A\.)/.test(r.stage) || r.type === "Stage") return null;
  const chain = [r.id];
  let cur = byId.get(r.parentId);
  for (let i = 0; cur && i < 8; i++) { chain.push(cur.id); cur = byId.get(cur.parentId); }
  if (chain.some((id) => LAB_ANCESTORS.has(id))) return "Stage 2A.2";
  if (chain.some((id) => KAFKA_ANCESTORS.has(id))) return "Stage 2A.1";
  if (chain.some((id) => FORK_ANCESTORS.has(id))) return "Transit 1.2";
  if (chain.includes("dest-astral-plane")) return "Transit 1.1";
  /* Narration/mechanics parented straight to a Stage record. */
  const parentStage: Record<string, string> = {
    "stage-4-astral-navigation": "Transit 1.1",
    "stage-t1-2-entry-drift": "Transit 1.1",
    "stage-t1-3-constellation-clusters": "Transit 1.1",
    "stage-t1-4-starfield-approach": "Transit 1.1",
    "stage-t1-5-the-fork": "Transit 1.2",
    "stage-t1-6-arrival-resolve": "Transit 1.2",
    "stage-5-the-nested-world": "Stage 2A.1",
    "stage-2a-2-illusion-rooms": "Stage 2A.1",
    "stage-2a-3-lab-basement": "Stage 2A.2",
  };
  return parentStage[r.parentId] ?? null;
}
const RETIRED_STAGES: Record<string, string> = {
  "stage-t1-2-entry-drift": "stage-4-astral-navigation",
  "stage-t1-3-constellation-clusters": "stage-4-astral-navigation",
  "stage-t1-4-starfield-approach": "stage-4-astral-navigation",
  "stage-t1-6-arrival-resolve": "stage-t1-5-the-fork",
  "stage-2a-2-illusion-rooms": "stage-5-the-nested-world",
};
const SIGN_STEPS = [
  ["scene-astral-sign-1", "Star sign lights — I"],
  ["scene-astral-sign-2", "Star sign lights — II"],
  ["scene-astral-sign-3", "Star sign lights — III"],
  ["scene-astral-sign-4", "Star sign lights — IV"],
  ["scene-astral-sign-5", "Star sign lights — V"],
  ["scene-astral-sign-6", "Star sign lights — VI"],
] as const;

function appendOnce(r: SpecRec, field: "notes" | "summary", text: string): boolean {
  if (r[field].includes(STAGE_TWO_MARKER)) return false;
  const joined = r[field] ? `${r[field]}\n\n${STAGE_TWO_MARKER}: ${text}` : `${STAGE_TWO_MARKER}: ${text}`;
  if (joined.length > 5900) return false;
  r[field] = joined;
  return true;
}
function blank(partial: Partial<SpecRec> & { id: string; type: string; title: string }): SpecRec {
  return {
    parentId: "", area: "", zone: "", stage: "", destination: "", scene: "",
    order: 88, status: "planned-proposed", role: "transit", summary: "",
    entryGate: "", completionGate: "", minTaps: null, minActions: null,
    variable: "", duration: "", failure: "", persistence: "", rewards: "",
    dependencies: "", source: STAGE_TWO_MARKER,
    verification: "Atlas design only — planned-proposed, not in ILY; needs ILY builder + moto g57 verification.",
    notes: "", tags: ["stage-two-reorg"], x: 0, y: 0, extra: {},
    createdAt: "", updatedAt: "", ...partial,
  };
}

export interface StageTwoReport {
  records: SpecRec[]; edges: SpecEdge[];
  added: number; updated: number; summary: string; checks: string[];
}

export function applyStageTwoReorgToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): StageTwoReport {
  const records: SpecRec[] = inputRecords.map((r) => ({
    ...r, role: r.role ?? "", tags: [...r.tags], extra: { ...r.extra },
  }));
  const edges: SpecEdge[] = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;
  const touch = (r: SpecRec, fn: (r: SpecRec) => void) => {
    const before = JSON.stringify(r);
    fn(r);
    if (JSON.stringify(r) !== before) updated++;
  };

  /* 1. Canonical zone/world spelling everywhere, so no record
   * still claims a merged Region or the old World for Kafka. */
  for (const r of records) {
    touch(r, (x) => {
      const zone = ZONE_ALIASES[x.zone] ?? x.zone;
      if (zone !== x.zone) x.zone = zone;
      const world = ZONE_WORLD[x.zone];
      if (world && x.area !== world
        && ["Tiny Planet", "The Astral Interior", "Inside the Heart", ""].includes(x.area))
        x.area = world;
      const desired = desiredStage(x, byId);
      if (desired) x.stage = desired;
      const mergedInto = RETIRED_STAGES[x.parentId];
      if (mergedInto) x.parentId = mergedInto;
    });
  }

  /* 2. The two Regions of World 2, and the retired duplicates. */
  const astralZone = byId.get("zone-astral");
  if (astralZone) touch(astralZone, (r) => {
    r.title = "The Astral Plane"; r.parentId = "area-astral-interior";
    r.area = "The Astral Interior"; r.zone = "The Astral Plane";
    r.summary = "First half of World 2, organised like The Dark Room half of World 1: Transit 1.1 (arrival, entry drift, constellation clusters, star signs, starfield approach) and Transit 1.2 (the fork — 2A Kafka House or 2B Barren Wasteland — and the arrival resolve). About as long as The Dark Room + Revelation combined.";
    r.extra = { ...r.extra, worldBalance: { worldNum: 2, stageCount: 2, stageCodes: ["T1.1", "T1.2"] } };
    appendOnce(r, "notes", "The Fork of Rose & Pearl Region merged into this Region; the fork is a Crossroad Step here, not a Region of its own.");
  });
  const kafkaZone = byId.get("zone-heart-seed-house");
  if (kafkaZone) touch(kafkaZone, (r) => {
    r.title = "Kafka House"; r.parentId = "area-astral-interior";
    r.area = "The Astral Interior"; r.zone = "Kafka House";
    r.summary = "Second half of World 2 (the rose/2A fork branch): Stage 2A.1 arrival + Heart-Seed + illusion rooms, Stage 2A.2 Penrose, transform and the Lab basement. The Lab is the stage end — shrinking through it gates into World 3 (Tiny Planet, Terrarium first). One Kafka House Region; Heart-Seed & Tiny House and the inset Areas are merged into it.";
    r.extra = { ...r.extra, worldBalance: { worldNum: 2, stageCount: 2, stageCodes: ["2A.1", "2A.2"] } };
    appendOnce(r, "notes", "Moved from Tiny Planet (World 3) to fill the other half of World 2, mirroring The Surgery Theatre half of World 1.");
  });
  const forkZone = byId.get("zone-fork-rose-pearl");
  if (forkZone) touch(forkZone, (r) => {
    r.status = "retired"; r.parentId = "area-astral-interior";
    r.area = "The Astral Interior"; r.zone = "The Astral Plane";
    r.extra = { ...r.extra, mergedInto: "zone-astral" };
    appendOnce(r, "notes", "Retired as a Region: merged into The Astral Plane. The fork itself stays as the Transit 1.2 Crossroad Step.");
  });
  for (const id of ["area-inside-the-tiny-house", "area-end-of-the-tiny-house", "area-inside-the-glass"]) {
    const inset = byId.get(id);
    if (inset) touch(inset, (r) => {
      r.status = "retired"; r.parentId = "zone-heart-seed-house";
      r.area = "The Astral Interior"; r.zone = "Kafka House";
      r.extra = { ...r.extra, mergedInto: "zone-heart-seed-house" };
      appendOnce(r, "notes", "Retired as a separate Area/Region: merged into the one Kafka House Region of World 2.");
    });
  }

  /* 3. Two Stages per Region, like World 1. */
  const stageTitles: Record<string, { title: string; stage: string; parentId: string; note: string }> = {
    "stage-4-astral-navigation": {
      title: "Transit 1.1 — Astral Plane: arrival, drift, signs, approach",
      stage: "Transit 1.1", parentId: "zone-astral",
      note: "Consolidates old Transit 1.1–1.4 into one Stage, mirroring Transit 0.1; with the star-sign Steps this half runs about as long as The Dark Room + Revelation.",
    },
    "stage-t1-5-the-fork": {
      title: "Transit 1.2 — The fork: 2A Kafka House / 2B Barren Wasteland",
      stage: "Transit 1.2", parentId: "zone-astral",
      note: "Consolidates old Transit 1.5–1.6. The fork chooses the Kafka House (2A, rose — other half of World 2, Lab gates to World 3) or the Barren Wasteland (2B, pearl — Bleak Wasteland World).",
    },
    "stage-5-the-nested-world": {
      title: "Stage 2A.1 — Kafka House arrival + illusion rooms",
      stage: "Stage 2A.1", parentId: "zone-heart-seed-house",
      note: "Consolidates old Stage 2A.1–2A.2: tiny-planet arrival, Heart-Seed, then the illusion rooms (Permit, forced perspective, Ames, Necker).",
    },
    "stage-2a-3-lab-basement": {
      title: "Stage 2A.2 — Penrose, transform, Lab basement (stage end → World 3)",
      stage: "Stage 2A.2", parentId: "zone-heart-seed-house",
      note: "Old Stage 2A.3 renumbered. The Lab is the stage end of World 2: shrink through the terrarium glass into World 3 (Tiny Planet — Terrarium rainforest first).",
    },
  };
  for (const [id, spec] of Object.entries(stageTitles)) {
    const r = byId.get(id);
    if (r) touch(r, (x) => {
      x.title = spec.title; x.stage = spec.stage; x.parentId = spec.parentId;
      x.area = "The Astral Interior";
      x.zone = spec.parentId === "zone-astral" ? "The Astral Plane" : "Kafka House";
      if (x.status === "retired") x.status = "implemented-unverified";
      appendOnce(x, "notes", spec.note);
    });
  }
  for (const [id, into] of Object.entries(RETIRED_STAGES)) {
    const r = byId.get(id);
    if (r) touch(r, (x) => {
      x.status = "retired";
      x.stage = into === "stage-4-astral-navigation" ? "Transit 1.1"
        : into === "stage-t1-5-the-fork" ? "Transit 1.2" : "Stage 2A.1";
      x.extra = { ...x.extra, mergedInto: into };
      x.parentId = into === "stage-5-the-nested-world" ? "zone-heart-seed-house" : "zone-astral";
      x.area = "The Astral Interior";
      x.zone = x.parentId === "zone-astral" ? "The Astral Plane" : "Kafka House";
      appendOnce(x, "notes", `Retired as a separate Stage: consolidated into ${into} so World 2 runs two Stages per Region like World 1. Its Steps keep their Journey order under the surviving Stage.`);
    });
  }
  const destKafka = byId.get("dest-kafka-house");
  if (destKafka) touch(destKafka, (r) => { r.parentId = "stage-5-the-nested-world"; });

  /* 4. Fork + Lab gate wording, branch titles, edge labels. */
  const fork = byId.get("scene-astral-plane-astral-fork");
  if (fork) touch(fork, (r) => {
    r.area = "The Astral Interior"; r.zone = "The Astral Plane"; r.stage = "Transit 1.2";
    appendOnce(r, "summary", "The fork: rose → Stage 2A Kafka House (the other half of World 2; Lab at its end gates into World 3), pearl → Stage 2B Barren Wasteland (the Bleak Wasteland World). Neither branch is forced to merge; the unchosen branch stays revisit-able from the Star Map.");
  });
  const rose = byId.get("scene-astral-plane-astral-rose");
  if (rose) touch(rose, (r) => {
    if (!/2A Kafka/.test(r.title)) r.title = `${r.title} — 2A Kafka House`;
  });
  const pearl = byId.get("scene-astral-plane-astral-pearl");
  if (pearl) touch(pearl, (r) => {
    if (!/2B Barren/.test(r.title)) r.title = `${r.title} — 2B Barren Wasteland`;
  });
  const lab = byId.get("dest-lab");
  if (lab) touch(lab, (r) => {
    appendOnce(r, "summary", "Stage end of World 2: completing the Lab (shrink ray, terrarium glass) is the gate into World 3 — Tiny Planet, Terrarium rainforest first.");
  });
  const bleak = byId.get("area-pw-bleak-wasteland");
  if (bleak) touch(bleak, (r) => {
    appendOnce(r, "summary", "Dayne's Barren Wasteland: the pearl/2B fork branch out of the Astral Plane, opposite the 2A Kafka House branch.");
  });
  for (const e of edges) {
    const before = JSON.stringify(e);
    if (e.id === "e-365-branch-of-scene-astral-plane-astral-fork-scene-astral-plane-astral-rose")
      e.label = "Fork 2A — Kafka House (rose)";
    if (e.id === "e-366-branch-of-scene-astral-plane-astral-fork-scene-astral-plane-astral-pearl")
      e.label = "Fork 2B — Barren Wasteland (pearl)";
    if (e.id === "e-343-route-to-dest-lab-dest-terrarium")
      e.label = "Lab stage end → World 3 Tiny Planet (Terrarium)";
    if (e.id === "e-335-route-to-dest-astral-plane-dest-planet-house")
      e.label = "Fork 2A (rose) → Kafka House, other half of World 2; fork 2B (pearl) diverges to the Barren Wasteland";
    if (JSON.stringify(e) !== before) updated++;
  }

  /* 5. Astral length: six planned star-sign Steps so the Astral
   * half runs about as long as The Dark Room + Revelation and
   * balances the Kafka half. Grounded in the existing astral
   * signs stacking mechanic (+1% per sign, 10 signs). */
  for (const [id, title] of SIGN_STEPS) {
    if (!byId.has(id)) {
      const rec = blank({
        id, type: "Scene", title, parentId: "dest-astral-plane",
        area: "The Astral Interior", zone: "The Astral Plane",
        stage: "Transit 1.1", destination: "The Astral Plane", scene: title,
        summary: "A star sign lights over the astral plane and stays lit (+1% stacking per sign, 10 signs — existing astral tapper mechanic). Planned Step spacing the Astral half to about The Dark Room + Revelation length; exact tap counts are a design target, not an audit.",
        entryGate: "Constellation clusters complete.",
        completionGate: "Sign lit; drift continues toward the starfield approach.",
        variable: "Design target only — sign order/count to confirm in ILY; minTaps left null.",
        failure: "No fail state; hints strengthen with attempts.",
        persistence: "Lit signs persist across revisits.",
        dependencies: "Astral signs stacking mechanic (vD:0.19.18).",
      });
      records.push(rec); byId.set(id, rec); added++;
    }
    const fragId = `torn-fragment-${id}`;
    if (!byId.has(fragId)) {
      const frag = blank({
        id: fragId, type: "Photo/Fragment", title: `Torn fragment — ${title}`,
        parentId: id, area: "The Astral Interior", zone: "The Astral Plane",
        stage: "Transit 1.1", role: "retention-loop",
        summary: "Torn fragment of a random photo dropped in this Step, for the Photo Album. Metadata only — no image, no caption in Atlas.",
      });
      records.push(frag); byId.set(fragId, frag); added++;
    }
  }

  /* 6. World balance counts follow the new geography. */
  const w2 = byId.get("area-astral-interior");
  if (w2) touch(w2, (r) => {
    r.extra = { ...r.extra, worldBalance: { applied: true, worldNum: 2, regions: 2, stagesPerRegion: [2, 2], totalStages: 4 } };
    appendOnce(r, "notes", "World 2 organised like World 1: The Astral Plane half + Kafka House half, two Stages each; Lab stage end gates to World 3.");
  });
  const w3 = byId.get("area-inside-the-heart");
  if (w3) touch(w3, (r) => {
    r.extra = { ...r.extra, worldBalance: { applied: true, worldNum: 3, regions: 3, stagesPerRegion: [3, 2, 2], totalStages: 7 } };
    appendOnce(r, "notes", "Kafka House moved to World 2; World 3 (Tiny Planet) now starts at the Terrarium, entered shrunk through the Lab glass.");
  });

  const checks = [
    `Kafka House Region in World 2: ${kafkaZone?.parentId === "area-astral-interior"}`,
    `Fork Region retired/merged: ${forkZone?.status === "retired"}`,
    `Astral sign Steps present: ${SIGN_STEPS.every(([id]) => byId.has(id))}`,
    `Lab gate edge labelled: ${edges.some((e) => e.id === "e-343-route-to-dest-lab-dest-terrarium" && /World 3/.test(e.label))}`,
  ];
  return {
    records, edges, added, updated,
    summary: `${STAGE_TWO_MARKER}: World 2 organised like World 1 — Astral Plane half (Transit 1.1/1.2, star-sign Steps added) + Kafka House half (Stage 2A.1/2A.2, Lab stage end → World 3); fork 2A Kafka House / 2B Barren Wasteland; duplicate Kafka/Fork/inset Regions merged and retired.`,
    checks,
  };
}
