/* Alice in Wonderland world (2026-12-30, Dayne): "Add Alice in
 * Wonderland world between Terrarium and Caldera Minima in Atlas
 * chain/item map/story."
 *
 * Alice already existed as a Stage 3A expansion Step inside the
 * Terrarium (scene-wonderland-expansion + Too Big/Too Small, Tea
 * Party Logic, Cheshire Exit). This promotes it to its own World
 * in the chain: Terrarium (3A.1) -> Alice in Wonderland (AW.1) ->
 * Caldera Minima (10.1) -> Tiny Temple -> wormhole to space.
 * The in-Terrarium expansion Step stays where it is, now read as
 * the doorway into the World; the old direct Terrarium -> Caldera
 * chain edge is retired/superseded, not deleted (apply actions
 * upsert edges, they never delete).
 *
 * Scope is exactly the surfaces Dayne named — chain, Item Map,
 * Story (+ Metaphors via the Stage's metaphor entry). Gameplay-map
 * World numbering/balance/tessellation (Worlds 1-10, seven planned
 * example Worlds) is NOT renumbered, same precedent as the chain
 * correction: Alice records carry no plannedWorld flag and the
 * Place/Steps are offTrail, so the tessellation is untouched until
 * Dayne calls for Alice to join it as World 11 / a renumber.
 * Pure + idempotent; insert-if-absent, user edits survive. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const ALICE_MARKER = "Alice in Wonderland world (2026-12-30)";
export const ALICE_AREA_ID = "area-alice-in-wonderland";
export const ALICE_ZONE_ID = "zone-alice-in-wonderland";
export const ALICE_STAGE_ID = "stage-alice-in-wonderland";
export const ALICE_DEST_ID = "dest-alice-rabbit-hole";
export const ALICE_ITEM_ID = "item-alice-cheshire-grin";

export interface AliceReport {
  records: SpecRec[]; edges: SpecEdge[]; added: number;
  updated: number; summary: string; checks: string[];
}

export function applyAliceWorldToData(
  input: SpecRec[], inputEdges: SpecEdge[],
): AliceReport {
  const records = input.map((r) => ({ ...r, extra: { ...r.extra },
    tags: [...r.tags] }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;

  const base = (patch: Partial<SpecRec>): SpecRec => ({
    id: "", type: "", title: "", parentId: "", area: "Alice in Wonderland",
    zone: "Wonderland", stage: "Stage AW.1 · Alice in Wonderland",
    destination: "", scene: "", order: 0, status: "planned-proposed",
    role: "stage", summary: "", entryGate: "", completionGate: "",
    minTaps: null, minActions: null, variable: "", duration: "",
    failure: "", persistence: "", rewards: "", dependencies: "",
    source: `${ALICE_MARKER} — Dayne: Alice in Wonderland world between Terrarium and Caldera Minima (chain/item map/story)`,
    verification: "not verified — planned world, Atlas only; ILY runtime unchanged",
    notes: "", tags: ["alice-in-wonderland"], x: 0, y: 0,
    extra: {}, createdAt: "", updatedAt: "", ...patch,
  });
  const insert = (rec: SpecRec) => {
    if (byId.has(rec.id)) return;
    records.push(rec); byId.set(rec.id, rec); added++;
  };

  if (!byId.has(ALICE_STAGE_ID)) {
    // Make room in Stage order right after Stage 3A.1 (order 3013):
    // every Stage at/after 3014 shifts +1, codes unchanged.
    for (const r of records)
      if (r.type === "Stage" && r.order >= 3014) { r.order += 1; updated++; }
  }

  insert(base({ id: ALICE_AREA_ID, type: "Area",
    title: "Alice in Wonderland", zone: "", stage: "", order: 4005,
    summary: `${ALICE_MARKER}: Alice in Wonderland is its own World in the chain, between the Terrarium (Stage 3A.1) and Caldera Minima (Stage 10.1). ` +
      `She falls out of the rainforest at shrink scale and the rules change from tending to nonsense logic — size, names and exits stop behaving — before the vents of Caldera Minima make smallness physical again. ` +
      `Promoted from the Stage 3A Wonderland expansion Step, which remains in the Terrarium as the doorway. ` +
      `Chain/Item Map/Story world for now: gameplay-map World numbering (1-10), balance and tessellation are not renumbered until Dayne calls for it.`,
    entryGate: "Terrarium Rainforest (Stage 3A.1) — through the Wonderland expansion doorway, already shrunk.",
    completionGate: "Cheshire Exit taken; falls onward into Caldera Minima's First Vent (Stage 10.1).",
    rewards: "Cheshire Grin (item, Atlas-proposed name).",
    dependencies: "Terrarium (Stage 3A.1) before; Caldera Minima (Stage 10.1) after.",
    tags: ["alice-in-wonderland", "world", "chain"],
    extra: { aliceWorld: true, chain: "main",
      chainPosition: "between Terrarium (Stage 3A.1) and Caldera Minima (Stage 10.1)",
      chapterId: ALICE_STAGE_ID, cutLine: "post" } }));
  insert(base({ id: ALICE_ZONE_ID, type: "Zone", title: "Wonderland",
    parentId: ALICE_AREA_ID, stage: "", order: 95,
    summary: "The one Region of the Alice in Wonderland World so far: rabbit hole, tea party and Cheshire exit country. More Regions (2-4 per World by balance) are undecided — flagged, not invented.",
    tags: ["alice-in-wonderland", "region"],
    extra: { aliceWorld: true, chapterId: ALICE_STAGE_ID } }));
  insert(base({ id: ALICE_STAGE_ID, type: "Stage",
    title: "Stage AW.1 — Alice in Wonderland",
    parentId: ALICE_ZONE_ID, order: 3014,
    summary: `${ALICE_MARKER}: the Alice in Wonderland World as one Stage (AW.1) for now, between Terrarium 3A.1 and Caldera Minima 10.1 in the chain. ` +
      `Down the rabbit hole out of the rainforest; scale and logic puzzles (the existing Wonderland Steps — Too Big/Too Small, Tea Party Logic, Cheshire Exit — are its seed contents, still filed under Stage 3A.1 in the Terrarium); out through the Cheshire Exit into the microscopic vents.`,
    entryGate: "Wonderland expansion doorway in the Terrarium (Stage 3A.1).",
    completionGate: "Cheshire Exit; chain continues to Caldera Minima, The First Vent (Stage 10.1).",
    rewards: "Cheshire Grin item; garden plant in the Terrarium Garden.",
    tags: ["alice-in-wonderland", "stage", "chain"],
    extra: { aliceWorld: true, gateLabel: "AW.1",
      chapterId: ALICE_STAGE_ID, cutLine: "post",
      metaphor: { theme: "Nonsense logic",
        metaphor: "A world where size, names and exits follow rules that are consistent but not sensible",
        meaning: "Between tending the garden and surviving the vents, she learns the relationship's other grammar: play. Not everything small is fragile; some of it is grinning.",
        intent: "Chain hinge between Terrarium and Caldera Minima: scale stops being care (rainforest) and becomes logic (Wonderland) before it becomes physics (microscopic volcano).",
        source: "planned-draft" } } }));
  insert(base({ id: ALICE_DEST_ID, type: "Destination",
    title: "The Rabbit Hole", parentId: ALICE_ZONE_ID,
    destination: "The Rabbit Hole", order: 4450,
    summary: "The Place she arrives at in Alice in Wonderland: a hole in the rainforest floor that is also a door, a fall and a change of rules.",
    tags: ["alice-in-wonderland", "place"],
    extra: { aliceWorld: true, offTrail: true, chain: "main",
      chapterId: ALICE_STAGE_ID, cutLine: "post" } }));
  const steps: [string, string, string][] = [
    ["1", "Down the Rabbit Hole",
      "The fall out of the Terrarium: rainforest roots become shelves, jars and maps on the way down."],
    ["2", "The Cheshire Exit",
      "The grin stays after the cat leaves; follow it out — the next thing under her feet is warm vent stone, Caldera Minima."],
  ];
  for (const [n, title, summary] of steps) {
    const sceneId = `scene-alice-rabbit-hole-${n}`;
    insert(base({ id: sceneId, type: "Scene", title,
      parentId: ALICE_DEST_ID, destination: "The Rabbit Hole",
      scene: title, order: 4450 + Number(n), summary,
      tags: ["alice-in-wonderland", "step"],
      extra: { aliceWorld: true, offTrail: true, chain: "main",
        chapterId: ALICE_STAGE_ID, stepIndex: Number(n) - 1 } }));
    insert(base({ id: `beat-alice-rabbit-hole-${n}`, type: "Beat",
      title: `${title} — tap detail`, parentId: sceneId,
      destination: "The Rabbit Hole", scene: title,
      order: 4450 + Number(n), summary,
      tags: ["alice-in-wonderland", "tap-detail"],
      extra: { aliceWorld: true, chapterId: ALICE_STAGE_ID } }));
    insert(base({ id: `torn-fragment-${sceneId}`,
      type: "Photo/Fragment", title: `Torn fragment — ${title}`,
      parentId: sceneId, destination: "The Rabbit Hole", scene: title,
      order: 12450 + Number(n),
      summary: `A torn piece of a random photo, hidden in the Step "${title}" (Alice in Wonderland). Found by exploring the Step; kept for the Photo Album object she gets eventually. Atlas keeps metadata only — no image, no caption.`,
      entryGate: "Step reached; fragment found by exploring.",
      completionGate: "Fragment found and held; pasted into the Photo Album once unlocked.",
      rewards: "One torn picture piece toward a Photo Album page.",
      dependencies: "Photo Album object (item-photo-album); torn-fragment drop mechanic.",
      tags: ["alice-in-wonderland", "torn-fragment", "photo-album"],
      extra: { aliceWorld: true, tornFragment: true,
        chapterId: ALICE_STAGE_ID } }));
  }
  insert(base({ id: ALICE_ITEM_ID, type: "Item", title: "Cheshire Grin",
    parentId: ALICE_STAGE_ID, order: 4453,
    summary: "The Alice in Wonderland item for the Item Map chain (name Atlas-proposed from the existing Wonderland reward 'a grin, kept' — Dayne to confirm or rename): a grin with no cat attached, kept after the Cheshire Exit. Held permanently; carried into Caldera Minima.",
    entryGate: "Earned in Alice in Wonderland (Stage AW.1, Cheshire Exit).",
    completionGate: "Held permanently; used where its unlock/requires edges point.",
    tags: ["alice-in-wonderland", "item", "item-map"],
    extra: { aliceWorld: true, chain: "main",
      chapterId: ALICE_STAGE_ID, cutLine: "post" } }));
  insert(base({ id: "reward-garden-plant-stage-alice-in-wonderland",
    type: "Reward", title: "Garden plant — Cheshire grin orchid (AW.1)",
    parentId: "item-terrarium-garden", area: "", zone: "",
    order: 8246,
    summary: "Completing Stage AW.1 (Alice in Wonderland) grows the grin orchid in the Terrarium Garden — a flower that is mostly smile.",
    tags: ["alice-in-wonderland", "garden-plant"],
    extra: { aliceWorld: true, plantForStage: ALICE_STAGE_ID,
      plantCode: "AW.1", chapterId: ALICE_STAGE_ID } }));
  const lines: [string, number, string][] = [
    ["story-alice-rabbit-hole", 1, "the rainforest floor has a door in it. of course it does."],
    ["story-alice-grin", 2, "the cat left. the grin stayed for you."],
    ["story-alice-exit", 3, "smaller still, and warmer. mind the vents, love."],
  ];
  for (const [id, order, text] of lines)
    insert(base({ id, type: "Narration", title: text,
      parentId: ALICE_STAGE_ID, destination: "The Rabbit Hole",
      order, summary: text, role: "",
      source: `${ALICE_MARKER} — proposed line, not in ILY yet`,
      verification: "not verified — planned line, export from Story tab to implement",
      tags: ["story", "narration", "alice-in-wonderland"],
      extra: { chapterId: ALICE_STAGE_ID, story: {
        set: "Alice in Wonderland (planned)", setOrder: 12,
        enabled: true, triggerKind: "room-entry", triggerValue: order,
        phase: "", sceneId: "", syncedText: "", syncedOrder: 0,
        syncedTriggerValue: 0, ilyMissing: false } } }));

  // Chain edges: Terrarium -> Alice -> Caldera; old direct edge retired.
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
  setEdge("e-chain-terrarium-alice", {
    fromId: "stage-3a-terrarium-wonderland", toId: ALICE_DEST_ID,
    kind: "route-to",
    label: `${ALICE_MARKER}: Terrarium leads to Alice in Wonderland (down the rabbit hole out of the rainforest, already shrunk) (planned)` });
  setEdge("e-chain-alice-caldera", {
    fromId: ALICE_DEST_ID, toId: "dest-pw-nano-volcano-first-vent",
    kind: "route-to",
    label: `${ALICE_MARKER}: Alice in Wonderland leads to Caldera Minima, the microscopic volcano world — out the Cheshire Exit onto warm vent stone (planned)` });
  setEdge("e-chain-terrarium-caldera", {
    status: "retired/superseded",
    label: `Superseded by ${ALICE_MARKER}: chain now runs Terrarium -> Alice in Wonderland -> Caldera Minima; this direct edge is retired, kept for history` });
  setEdge("e-awards-garden-plant-stage-alice-in-wonderland", {
    fromId: ALICE_STAGE_ID,
    toId: "reward-garden-plant-stage-alice-in-wonderland",
    kind: "awards",
    label: "Completing Stage AW.1 grows the Cheshire grin orchid in the Terrarium Garden" });
  setEdge("e-alice-doorway-expansion", {
    fromId: "scene-wonderland-expansion", toId: ALICE_DEST_ID,
    kind: "route-to",
    label: "The Stage 3A Wonderland expansion Step is the doorway into the Alice in Wonderland World (planned)" });

  const note = (id: string, text: string) => {
    const r = byId.get(id);
    if (r && !r.notes.includes(ALICE_MARKER)) {
      r.notes = r.notes ? `${r.notes}\n\n${ALICE_MARKER}: ${text}`
        : `${ALICE_MARKER}: ${text}`;
      updated++;
    }
  };
  note("stage-3a-terrarium-wonderland",
    "Chain now runs Terrarium -> Alice in Wonderland (Stage AW.1, its own World) -> Caldera Minima -> The Tiny Temple -> wormhole back into space. The Wonderland expansion Step here is the doorway.");
  note("area-pw-nano-volcano",
    "Reached from Alice in Wonderland (Stage AW.1) now, not directly from the Terrarium: Terrarium -> Alice in Wonderland -> Caldera Minima -> The Tiny Temple -> wormhole back into space.");
  note("scene-wonderland-expansion",
    "Alice in Wonderland is its own World in the chain now (between Terrarium and Caldera Minima); this expansion Step remains in the Terrarium as its doorway, and its Steps (Too Big/Too Small, Tea Party Logic, Cheshire Exit) are the World's seed contents.");

  const checks = [
    `Alice World records: ${records.filter((r) => r.extra?.aliceWorld === true).length}, narration lines: ${records.filter((r) => r.parentId === ALICE_STAGE_ID && r.type === "Narration").length}`,
    `chain edges: terrarium->alice ${edgeById.has("e-chain-terrarium-alice")}, alice->caldera ${edgeById.has("e-chain-alice-caldera")}, direct terrarium->caldera ${edgeById.get("e-chain-terrarium-caldera")?.status ?? "absent"}`,
    `Alice Stage order ${byId.get(ALICE_STAGE_ID)?.order} (3A.1 at ${byId.get("stage-3a-terrarium-wonderland")?.order}, Caldera 10.1 stage after)`,
  ];
  const summary = added || updated
    ? `${ALICE_MARKER} applied to Atlas: Alice in Wonderland is a World in the chain between Terrarium and Caldera Minima ` +
      `(Area + Wonderland Region + Stage AW.1 with metaphor + The Rabbit Hole Place, 2 Steps with tap detail and torn fragments, ` +
      `Cheshire Grin item for the Item Map, garden plant, 3 planned narration lines for Story); chain rerouted ` +
      `Terrarium -> Alice -> Caldera and the direct Terrarium -> Caldera edge retired. Gameplay-map numbering/tessellation untouched. ` +
      `+${added} records/edges, ${updated} updated. Atlas only — ILY runtime unchanged.`
    : `${ALICE_MARKER} already applied: Terrarium -> Alice in Wonderland -> Caldera Minima, no changes.`;
  return { records, edges, added, updated, summary, checks };
}
