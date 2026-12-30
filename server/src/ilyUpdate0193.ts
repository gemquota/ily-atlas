/* ILY update vD:0.19.3 (2026-12-29), relayed by Dayne for Atlas:
 * Dark Room owner ◎ Target rings toggle (in-scene pill + Dev), outer
 * 75% ring brighter/thicker with smaller spaces (10/2.5 dash), ring
 * holes 20% open (was 40%), ripples solid lines; NAV drawer now
 * Dev → Navigation, standalone NAV removed; Dev vD:0.19.3.
 * Material removed from ILY as Atlas material is owned here (one
 * Atlas-owned group on the Concept map); saved records/actions remain
 * in ILY so accepted connectors play.
 * ✅ verdict for the first world, recorded not faked: still NOT
 * implemented-live. This update reports no moto g57 pass and no visual
 * ripple verification, so Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified (?) with both blockers carried forward and
 * extended to the new toggle/rings/solid-line ripples.
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyIlyUpdate0193, preserving user edits
 * (appends are marker-guarded; new records are insert-if-absent). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER = "ILY update vD:0.19.3 (2026-12-29)";
const SOURCE = "ILY update relayed 2026-12-29 (Dev vD:0.19.3)";
const RINGS =
  "Dark Room owner ◎ Target rings toggle (in-scene pill + Dev); outer 75% ring brighter/thicker " +
  "with smaller spaces (10/2.5 dash); ring holes 20% open (was 40%); ripples solid lines.";
const NAV = "NAV drawer now Dev → Navigation; standalone NAV removed. Dev vD:0.19.3.";
const BLOCKERS =
  "NOT ✅ implemented-live — blockers: (1) moto g57 finger/device check still owed, now including the " +
  "owner ◎ Target rings pill + Dev toggle, the brighter/thicker outer 75% ring (10/2.5 dash) and " +
  "20%-open ring holes on device; (2) ripple wavefront still not visually verified (solid lines now, " +
  "but no visual confirmation reported). Promote only after the moto pass sees rings + solid-line " +
  "ripples working on device.";
const VERIFICATION = `${UPDATE_MARKER}: ${RINGS} ${NAV} ${BLOCKERS}`;
const OWNED_VERIFICATION =
  "Atlas surface present in this app; removal from ILY relayed in the vD:0.19.3 update, " +
  "not independently re-audited from Atlas. Saved records/actions remain in ILY so accepted connectors play.";

function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER)) return;
  r[field] = r[field] ? `${r[field]}\n${text}` : text;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
function owned(partial: Partial<SpecRec> & { id: string; title: string }): SpecRec {
  return {
    type: "Note/Instruction", parentId: "system-atlas-owned-material",
    area: "", zone: "", stage: "Atlas-owned", destination: "", scene: "",
    order: 521, status: "implemented-unverified", role: "system",
    summary: "", entryGate: "", completionGate: "",
    minTaps: null, minActions: null, variable: "", duration: "", failure: "",
    persistence: "", rewards: "", dependencies: "", source: SOURCE,
    verification: OWNED_VERIFICATION, notes: "",
    tags: ["atlas-owned", "removed-from-ily", "vd-0.19.3"],
    x: 100, y: 2300, extra: { atlasOwned: true, ilyDevVersion: "vD:0.19.3" },
    createdAt: "", updatedAt: "", ...partial,
  };
}

const NEW_RECORDS: SpecRec[] = [
  owned({
    id: "system-atlas-owned-material", type: "System", parentId: "", order: 520,
    title: "Atlas-owned material removed from ILY (vD:0.19.3)",
    summary:
      "Removed from ILY as Atlas material; Atlas owns it now: Navigation Tree taxonomy, " +
      "Graph/ProgressionMap + authoring, Overview/Terminology, Stage 2–5 audits, Generate " +
      "connector/crossroad, Destination/Scene refinement editor, planned Spine/planned puzzles, " +
      "Dev sidebar Graph/Terminology/Generate/Connectors/Routes/Puzzle-requests, and " +
      "ProgressionPanel/Map components. Saved records/actions remain in ILY so accepted connectors play.",
    notes: `${UPDATE_MARKER}: each item has its own record under this system, naming the Atlas surface that owns it. ${NAV}`,
  }),
  owned({
    id: "atlas-owns-navigation-tree-taxonomy", order: 521, x: 100,
    title: "Navigation Tree taxonomy — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns the navigation taxonomy: Dimension › World › Region › Place › Step " +
      "(Where) and the Journey through Stages (Order), in the Tree tab (nested, drag to reparent/reorder) " +
      "and TYPE_DEFS / How to read. ILY Dev keeps only Dev → Navigation for playing/jumping, not the taxonomy.",
  }),
  owned({
    id: "atlas-owns-graph-progression-map", order: 522, x: 260,
    title: "Graph / ProgressionMap + authoring — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns the graph and progression map (Gameplay map nested World/Region " +
      "outlines with the turning Journey, Concept map diagram + concept edges) and its authoring " +
      "(Inspector, Add related, Relationships/edges, staged Propose changes, MD/JSON instruction export).",
  }),
  owned({
    id: "atlas-owns-overview-terminology", order: 523, x: 420,
    title: "Overview / Terminology — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns the overview and terminology: How to read panel, TYPE_DEFS plain-language " +
      "definitions, hierarchy strip with per-level counts, Dashboard and layout/taxonomy checks.",
  }),
  owned({
    id: "atlas-owns-stage-audits-2-5", order: 524, x: 580,
    title: "Stage 2–5 audits — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns the Stage 2–5 audits: Journey audit tab (taps/actions/gates per Stage), " +
      "audit tap detail under Steps, completion-audit %/evidence in the Inspector and the audit KPI pill. " +
      "Audit findings are recorded on the Stage/Step records themselves.",
  }),
  owned({
    id: "atlas-owns-generate-connector-crossroad", order: 525, x: 740,
    title: "Generate connector / crossroad — Atlas-owned",
    status: "planned-proposed",
    summary:
      "Removed from ILY; Atlas owns generate-connector/crossroad planning and authoring " +
      "(note-connector-scenes, Connector Step and Crossroad records, route-to/branch-of edges, " +
      "exported as instructions). Saved records/actions remain in ILY so accepted connectors play — " +
      "generation/authoring lives here, playback of accepted connectors stays there.",
    dependencies: "note-connector-scenes (generated connector scenes between destinations)",
  }),
  owned({
    id: "atlas-owns-refinement-editor", order: 526, x: 900,
    title: "Destination / Scene refinement editor — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns Destination/Scene (Place/Step) refinement: inline selection card first, " +
      "full Inspector editor (Basics / Summary / Gates & behaviour / Notes & evidence / Add related / " +
      "Relationships), and Tree drag move/reorder instead of a parent selection list.",
  }),
  owned({
    id: "atlas-owns-planned-spine-puzzles", order: 527, x: 1060,
    title: "Planned Spine / planned puzzles — Atlas-owned",
    status: "deferred",
    summary:
      "Removed from ILY; Atlas owns the planned Spine (dest-spine / scene-spine-spine, deferred dashed spur " +
      "in the Organ Zones outline, never a Cut Line A/B gate) and planned puzzles (planned-proposed " +
      "puzzle/optional Stage records on the Concept map, e.g. Simple Rhythm Game Puzzle at 0% Planned). " +
      "Nothing planned is playable in ILY until built there from Atlas instructions.",
    dependencies: "dest-spine, scene-spine-spine, stage-rhythm-puzzle",
  }),
  owned({
    id: "atlas-owns-dev-sidebar", order: 528, x: 1220,
    title: "Dev sidebar Graph/Terminology/Generate/Connectors/Routes/Puzzle-requests — Atlas-owned",
    summary:
      "Removed from ILY Dev sidebar; Atlas owns each: Graph → Gameplay/Concept maps; Terminology → How to " +
      "read + TYPE_DEFS; Generate → connector/crossroad planning records; Connectors → Connector Step " +
      "records + edges; Routes → the Journey line + route-to edges (Route records stay retired, they " +
      "duplicated the Journey); Puzzle-requests → planned-proposed puzzle records, proposed via staged " +
      "changes and exported as instructions.",
  }),
  owned({
    id: "atlas-owns-progression-components", order: 529, x: 1380,
    title: "ProgressionPanel / Map components — Atlas-owned",
    summary:
      "Removed from ILY; Atlas owns the progression panel/map components as its Gameplay map, Concept map, " +
      "Dashboard and Journey audit. ILY keeps no progression panel — only saved records/actions remain " +
      "there so accepted connectors play, and Dev → Navigation for jumping.",
  }),
  owned({
    id: "note-ily-dev-navigation-v0193", parentId: "", order: 530, x: 1540,
    title: "ILY Dev → Navigation — standalone NAV removed (vD:0.19.3)",
    summary:
      `${NAV} The navigation drawer lives under Dev now; there is no standalone NAV entry. ` +
      "Atlas material formerly in ILY (graph, terminology, generate, connectors, routes, " +
      "puzzle-requests, progression panel/map) is owned by system-atlas-owned-material here.",
    verification:
      `${UPDATE_MARKER}: relayed ILY change, not independently re-audited from Atlas; ` +
      "confirm on the moto g57 pass (Dev → Navigation present, standalone NAV absent).",
    tags: ["ily-dev", "navigation", "vd-0.19.3"],
    extra: { ilyDevVersion: "vD:0.19.3" },
  }),
];

export interface IlyUpdate0193Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0193ToData(input: SpecRec[]): IlyUpdate0193Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updated++;
  };

  for (const m of NEW_RECORDS) {
    if (byId.has(m.id)) continue; // never overwrite a user-edited copy
    records.push(m); byId.set(m.id, m); added++;
  }

  // Dark Room rings: the ◎ Target rings are the accuracy rings, now
  // owner-toggleable; geometry changes recorded on the mechanic.
  touch("mech-accuracy-rings", (r) => {
    if (r.title === "Accuracy rings 75/15/7.5/3/1.5%")
      r.title = "◎ Target rings — accuracy 75/15/7.5/3/1.5% (owner toggle)";
    appendField(r, "notes",
      `${UPDATE_MARKER}: ${RINGS} Toggle is owner-only, reachable from the in-scene ◎ pill and from Dev.`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "target-rings", "vd-0.19.3");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });
  touch("mech-tap-ripples", (r) => {
    if (r.title === "Tap ripples — ¼ phone-height reach, rings/shimmers/holes")
      r.title = "Tap ripples — solid lines, ¼ phone-height reach, rings/shimmers/holes";
    appendField(r, "summary", `${UPDATE_MARKER}: ripples are solid lines.`);
    appendField(r, "notes",
      `${UPDATE_MARKER}: ripples solid lines; ring holes they pass are now 20% open (was 40%). ` +
      "Wavefront still not visually verified — see Verification.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.3");
  });

  // First world + region + Transit 0: update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${UPDATE_MARKER}: ${RINGS} ${NAV} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.3");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER}: moto checklist grows — owner ◎ Target rings in-scene pill + Dev toggle, ` +
      "outer 75% ring brighter/thicker with 10/2.5 dash and smaller spaces, ring holes 20% open, " +
      "solid-line ripples visibly working, Dev → Navigation present and standalone NAV absent. " +
      "Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.3");
  });

  // Atlas-owned cross-references on the pre-existing records.
  touch("note-connector-scenes", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER}: Generate connector/crossroad removed from ILY — Atlas owns generation planning ` +
      "and authoring (atlas-owns-generate-connector-crossroad). Saved records/actions remain in ILY " +
      "so accepted connectors play.");
    addTags(r, "atlas-owned", "vd-0.19.3");
  });
  for (const id of ["dest-spine", "scene-spine-spine"]) {
    touch(id, (r) => {
      appendField(r, "notes",
        `${UPDATE_MARKER}: planned Spine removed from ILY — Atlas owns it ` +
        "(atlas-owns-planned-spine-puzzles); deferred spur here, not playable in ILY.");
      addTags(r, "atlas-owned", "vd-0.19.3");
    });
  }

  const summary = added || updated
    ? `${UPDATE_MARKER} applied: +${added} records (Atlas-owned group + Dev → Navigation note), ` +
      `${updated} records updated (◎ Target rings toggle, outer 75% ring 10/2.5 dash, holes 20% open, ` +
      "solid-line ripples, NAV → Dev → Navigation). First world NOT ✅ — moto g57 check owed and ripple " +
      "wavefront not visually verified; Dark World / The Dark Room / Transit 0 stay implemented-unverified. " +
      "Atlas only — ILY runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER} already in the data; first world remains implemented-unverified (not ✅) ` +
      "pending moto + visual ripple check.";
  return { records, added, updated, summary };
}
