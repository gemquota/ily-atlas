/* Chain correction (2026-12-30, Dayne): "Terrarium leads to
 * microscopic volcano world, which leads to The Tiny Temple,
 * wormhole back into space." Microvolcanic world named
 * "Caldera Minima" (Dayne picked).
 *
 * What changes, exactly:
 * - World 5 "The Nano Volcano" is renamed Caldera Minima everywhere
 *   in record/edge text (ids unchanged; it is the microscopic
 *   volcano world the Terrarium leads to — she is already shrunk).
 * - The Tiny Temple is added as Stage 10.10, the final Stage of
 *   Caldera Minima (Microbe Canopy Region, 3→4 Stages; World 9→10
 *   Stages, still inside world balance): Place + 2 Steps + tap
 *   detail + torn fragments + Temple Bell item + garden-plant
 *   reward + planned narration + metaphor entry.
 * - Chain rerouted: Terrarium (3A.1) → Caldera Minima first vent;
 *   Canopy Heart → The Tiny Temple → wormhole back into space
 *   (Astral Plane 2 Wormhole Mouth). The Tiny Limit becomes a
 *   branch off the Temple instead of the main-chain next step;
 *   Moon Pool entry from the Endless Garden is relabelled a
 *   post-Finale branch. World/stage numbering is NOT renumbered
 *   (balance, tessellation contacts and sealed-return logic key
 *   off it); the correction is carried by chain edges, gates,
 *   story and metaphor text.
 * Pure + idempotent; user edits to other fields survive (rename is
 * textual, additions are insert-if-absent). */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const CHAIN_MARKER = "Chain correction (2026-12-30)";
const TEMPLE_STAGE_ID = "stage-pw-caldera-minima-10-10";
const TEMPLE_DEST_ID = "dest-pw-caldera-minima-tiny-temple";

function renameText(s: string): string {
  return s
    .replaceAll("The Nano Volcano", "Caldera Minima")
    .replaceAll("Nano Volcano", "Caldera Minima")
    .replaceAll("nano volcano", "microscopic volcano")
    .replaceAll("Nano volcano", "Microscopic volcano");
}

export interface ChainReport {
  records: SpecRec[]; edges: SpecEdge[]; added: number;
  updated: number; summary: string; checks: string[];
}

export function applyChainCorrectionToData(
  input: SpecRec[], inputEdges: SpecEdge[],
): ChainReport {
  const records = input.map((r) => ({ ...r, extra: { ...r.extra },
    tags: [...r.tags] }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;

  // 1. Rename the microscopic volcano world.
  for (const r of records) {
    const before = JSON.stringify(r);
    for (const k of ["title", "area", "zone", "stage", "destination",
      "scene", "summary", "entryGate", "completionGate", "variable",
      "failure", "persistence", "rewards", "dependencies", "source",
      "verification", "notes"] as const)
      r[k] = renameText(r[k]);
    if (JSON.stringify(r) !== before) updated++;
  }
  for (const e of edges) {
    const label = renameText(e.label);
    if (label !== e.label) { e.label = label; updated++; }
  }

  // 2. The Tiny Temple (insert-if-absent, cloned shapes from the
  //    Canopy Heart so planned-world structure checks hold).
  const zone = byId.get("zone-pw-nano-volcano-microbe-canopy");
  const canopyDest = byId.get("dest-pw-nano-volcano-canopy-heart");
  const canopyStage = byId.get("stage-pw-nano-volcano-10-9");
  const clone = (srcId: string, patch: Partial<SpecRec>): SpecRec | null => {
    const src = byId.get(srcId);
    if (!src || byId.has(patch.id!)) return null;
    const rec: SpecRec = { ...src, ...patch,
      extra: { ...src.extra, ...(patch.extra ?? {}) },
      tags: [...(patch.tags ?? src.tags)], createdAt: "", updatedAt: "" };
    records.push(rec); byId.set(rec.id, rec); added++;
    return rec;
  };
  if (zone && canopyDest && canopyStage && !byId.has(TEMPLE_STAGE_ID)) {
    // Make room in Stage order: stages at/after Tiny Limit shift +1.
    for (const r of records)
      if (r.type === "Stage" && r.order >= 3040) { r.order += 1; updated++; }
    const stageExtra = { ...canopyStage.extra, gateLabel: "10.10",
      chapterId: TEMPLE_STAGE_ID,
      metaphor: { theme: "Reverence at small scale",
        metaphor: "A temple the size of a thimble at the canopy's heart, its bell a single held note",
        meaning: "The microscopic world ends in worship: even at microbe scale, something is sacred, and the way back to space is through reverence, not escape.",
        intent: "Caldera Minima finale and chain hinge: ring the Temple Bell to open the wormhole back into space (Astral Plane 2); the Tiny Limit branches from here.",
        source: "planned-draft" } };
    clone(canopyStage.id, { id: TEMPLE_STAGE_ID,
      title: "Stage 10.10 — The Microbe Canopy: The Tiny Temple",
      stage: "Stage 10.10 · Caldera Minima", order: 3040,
      summary: `${CHAIN_MARKER}: The Tiny Temple, final Stage of Caldera Minima. ` +
        `Terrarium → Caldera Minima (microscopic volcano world) → The Tiny Temple → wormhole back into space. ` +
        `Ring the Temple Bell (item) in the thimble temple at the canopy's heart; the held note opens the wormhole to the Astral Plane 2 Wormhole Mouth. ` +
        `The Tiny Limit branches from the Temple steps.`,
      entryGate: "Canopy Heart bloom opened (Stage 10.9).",
      completionGate: "Temple Bell rung; wormhole back into space (Astral Plane 2, Stage 12.1).",
      extra: stageExtra });
    clone(canopyDest.id, { id: TEMPLE_DEST_ID, title: "The Tiny Temple",
      stage: "Stage 10.10 · Caldera Minima", order: 4445,
      summary: "A thimble-sized temple at the heart of the microbe canopy, bell tower no taller than a spore. The wormhole home opens above its roof.",
      extra: { chapterId: TEMPLE_STAGE_ID, visitIndex: 34.5 } });
    const steps: [string, string, string][] = [
      ["1", "Climb the Temple Steps", "Spore-dust steps, each one a held breath, up to the thimble door."],
      ["2", "Ring the Temple Bell", "One held note; the canopy stills, and the wormhole opens above the roof — back into space."],
    ];
    for (const [n, title, summary] of steps) {
      const sceneId = `scene-pw-caldera-minima-tiny-temple-${n}`;
      clone(`scene-pw-nano-volcano-canopy-heart-${n}`, { id: sceneId,
        title, parentId: TEMPLE_DEST_ID,
        stage: "Stage 10.10 · Caldera Minima",
        destination: "The Tiny Temple", scene: title,
        order: 4445 + Number(n), summary,
        extra: { chapterId: TEMPLE_STAGE_ID, visitIndex: 34.5,
          stepIndex: Number(n) - 1 } });
      clone(`beat-pw-nano-volcano-canopy-heart-${n}`, {
        id: `beat-pw-caldera-minima-tiny-temple-${n}`,
        title: `${title} — tap detail`, parentId: sceneId,
        stage: "Stage 10.10 · Caldera Minima", order: 4445 + Number(n),
        extra: { chapterId: TEMPLE_STAGE_ID, visitIndex: 34.5 } });
      clone(`torn-fragment-scene-pw-nano-volcano-canopy-heart-${n}`, {
        id: `torn-fragment-${sceneId}`,
        title: `Torn fragment — ${title}`, parentId: sceneId,
        stage: "Stage 10.10 · Caldera Minima", order: 12445 + Number(n),
        extra: { chapterId: TEMPLE_STAGE_ID, visitIndex: 34.5 } });
    }
    clone("item-pw-nano-volcano-microbe-lantern", {
      id: "item-pw-caldera-minima-temple-bell", title: "Temple Bell",
      parentId: TEMPLE_STAGE_ID, zone: "The Microbe Canopy",
      stage: "Stage 10.10 · Caldera Minima", order: 4449,
      summary: "The Tiny Temple's bell: one held note that opens the wormhole back into space. Earned in Caldera Minima, rung at the Temple.",
      extra: { chapterId: TEMPLE_STAGE_ID } });
    clone("reward-garden-plant-stage-pw-nano-volcano-10-9", {
      id: "reward-garden-plant-stage-pw-caldera-minima-10-10",
      title: "Garden plant — Tiny Temple bellflower (10.10)",
      stage: "Stage 10.10 · Caldera Minima", order: 8245,
      summary: "Completing Stage 10.10 (The Tiny Temple) grows the bellflower in the Terrarium Garden.",
      extra: { chapterId: TEMPLE_STAGE_ID } });
    // Planned narration for the temple + wormhole (Story tab).
    const lines: [string, number, string][] = [
      ["story-temple-steps", 1, "a temple, the size of a thimble."],
      ["story-temple-bell", 2, "ring it gently. space is listening."],
      ["story-temple-wormhole", 3, "the way back is up, and out, and enormous."],
    ];
    for (const [id, order, text] of lines) {
      if (byId.has(id)) continue;
      const rec: SpecRec = {
        id, type: "Narration", title: text, parentId: TEMPLE_STAGE_ID,
        area: "Caldera Minima", zone: "The Microbe Canopy",
        stage: "Stage 10.10 · Caldera Minima", destination: "The Tiny Temple",
        scene: "", order, status: "planned-proposed", role: "",
        summary: text, entryGate: "", completionGate: "",
        minTaps: null, minActions: null, variable: "", duration: "",
        failure: "", persistence: "", rewards: "", dependencies: "",
        source: `${CHAIN_MARKER} — proposed line, not in ILY yet`,
        verification: "not verified — planned line, export from Story tab to implement",
        notes: "", tags: ["story", "narration", "tiny-temple"],
        x: 0, y: 0, createdAt: "", updatedAt: "",
        extra: { chapterId: TEMPLE_STAGE_ID, story: {
          set: "Tiny Temple (planned)", setOrder: 11, enabled: true,
          triggerKind: "room-entry", triggerValue: order, phase: "",
          sceneId: "", syncedText: "", syncedOrder: 0,
          syncedTriggerValue: 0, ilyMissing: false } },
      };
      records.push(rec); byId.set(id, rec); added++;
    }
  }

  // 3. Chain edges + gates text.
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const setEdge = (id: string, patch: Partial<SpecEdge>) => {
    const e = edgeById.get(id);
    if (e) { const before = JSON.stringify(e); Object.assign(e, patch);
      if (JSON.stringify(e) !== before) updated++; }
    else if (patch.fromId && patch.toId) {
      const ne: SpecEdge = { id, fromId: patch.fromId, toId: patch.toId,
        kind: patch.kind ?? "route-to", label: patch.label ?? "",
        status: "planned-proposed" };
      edges.push(ne); edgeById.set(id, ne); added++;
    }
  };
  setEdge("e-chain-terrarium-caldera", {
    fromId: "stage-3a-terrarium-wonderland",
    toId: "dest-pw-nano-volcano-first-vent", kind: "route-to",
    label: `${CHAIN_MARKER}: Terrarium leads to Caldera Minima, the microscopic volcano world (she is already shrunk; the vents are weather at her scale) (planned)` });
  setEdge("e-pw-route-main-34", { toId: TEMPLE_DEST_ID,
    label: "The Canopy Heart → The Tiny Temple via 2 Steps (Hold and Bloom → Smaller Than Spores) (planned example)" });
  setEdge("e-chain-temple-wormhole-space", {
    fromId: TEMPLE_DEST_ID, toId: "dest-pw-astral-plane-2-wormhole-mouth",
    kind: "shortcut-to",
    label: `${CHAIN_MARKER}: The Tiny Temple → wormhole back into space (Astral Plane 2 Wormhole Mouth); ring the Temple Bell to open it (planned)` });
  setEdge("e-chain-temple-tiny-limit-branch", {
    fromId: TEMPLE_DEST_ID, toId: "dest-pw-tiny-limit-smallest-beach",
    kind: "route-to",
    label: "Branch: The Tiny Temple steps → The Smallest Beach (Tiny Limit), smaller still instead of back to space (planned)" });
  setEdge("e-pw-entry-moon-pool", {
    label: "Post-Finale branch: Endless Garden → Moon Pool Caves (planned, post-cut; main chain runs Terrarium → Caldera Minima → Tiny Temple → wormhole to space)" });
  setEdge("e-awards-garden-plant-stage-pw-caldera-minima-10-10", {
    fromId: TEMPLE_STAGE_ID,
    toId: "reward-garden-plant-stage-pw-caldera-minima-10-10",
    kind: "awards",
    label: "Completing Stage 10.10 grows the Tiny Temple bellflower in the Terrarium Garden" });

  const note = (id: string, text: string) => {
    const r = byId.get(id);
    if (r && !r.notes.includes(CHAIN_MARKER)) {
      r.notes = r.notes ? `${r.notes}\n\n${CHAIN_MARKER}: ${text}`
        : `${CHAIN_MARKER}: ${text}`;
      updated++;
    }
  };
  note("stage-3a-terrarium-wonderland",
    "Terrarium leads to Caldera Minima, the microscopic volcano world — she enters it already shrunk, vents as weather. Caldera Minima leads to The Tiny Temple (Stage 10.10), and the Temple bell opens the wormhole back into space.");
  note("area-pw-nano-volcano",
    "Renamed Caldera Minima (Dayne picked): the microscopic volcano world after the Terrarium. Its final Stage is The Tiny Temple (10.10); the Temple bell opens the wormhole back into space.");
  note("stage-12-astral-plane-2",
    "Reached by wormhole from The Tiny Temple in Caldera Minima: back into space, pocket-universe side.");

  const temple = byId.get(TEMPLE_STAGE_ID);
  const checks = [
    `Caldera Minima records: ${records.filter((r) => r.area === "Caldera Minima").length}, Nano Volcano left: ${records.filter((r) => r.area === "The Nano Volcano").length}`,
    `Tiny Temple stage present: ${!!temple}, narration lines: ${records.filter((r) => r.parentId === TEMPLE_STAGE_ID && r.type === "Narration").length}`,
    `chain edges: terrarium→caldera ${edgeById.has("e-chain-terrarium-caldera")}, temple→wormhole ${edgeById.has("e-chain-temple-wormhole-space")}`,
  ];
  const summary = added || updated
    ? `${CHAIN_MARKER} applied to Atlas: Terrarium → Caldera Minima (microscopic volcano world, renamed from Nano Volcano) → ` +
      `The Tiny Temple (new Stage 10.10: Place, 2 Steps, Temple Bell item, garden plant, 3 planned narration lines, metaphor) → ` +
      `wormhole back into space (Astral Plane 2); Tiny Limit becomes a Temple branch, Moon Pool a post-Finale branch. ` +
      `+${added} records/edges, ${updated} updated. Atlas only — ILY runtime unchanged.`
    : `${CHAIN_MARKER} already applied: Caldera Minima → Tiny Temple → wormhole to space, no changes.`;
  return { records, edges, added, updated, summary, checks };
}
