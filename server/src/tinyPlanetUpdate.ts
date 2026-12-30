/* Tiny Planet update (2026-12-29, Dayne: "change the 3rd world it's
 * actually the Tiny Planet and the Region is the Kafka House and the
 * Terrarium is another unlock that becomes a garden that you revisit
 * [that] grows plants for every stage and also for collection log
 * things and also you need to start adding the quiz and coupon steps
 * and you need to add torn fragments of pictures to every step that
 * are pieces of random photos and will get a photo album object
 * eventually").
 *
 * 1. Geography corrected: World 3 "Inside the Heart" is the Tiny
 *    Planet; its first Region "Heart-Seed & Tiny House" is the Kafka
 *    House (Heart-Seed arrival room, illusion rooms, Lab basement,
 *    Terrarium under glass). The Tiny Planet House Place + entry Step
 *    move out of the Astral Region into Tiny Planet / Kafka House —
 *    the planet is the next World, not part of the Astral Plane
 *    Region (renamed "The Astral Plane"). The single-Place inset
 *    pseudo-Worlds (Inside/End of the Tiny House, Inside the Glass)
 *    collapse into the Tiny Planet area field; their Area records are
 *    preserved, nested under the Kafka House Region in the tree, with
 *    a superseded note. Organ Zones / Reef / Finale stay Regions of
 *    the Tiny Planet. Ids, parents, Order and statuses untouched.
 * 2. Terrarium = another unlock: item-terrarium-garden under the
 *    diegetic menu. First reached in Stage 3A; afterwards a garden
 *    she revisits (menu icon + Star Map shortcut), growing one plant
 *    for every Stage completed (retroactively) plus plants for
 *    Collection Log things (quiz, coupons, torn fragments, photo
 *    album, book, menu unlocks). Revisit Step + state + growth
 *    mechanic + 23 plant records, wired with awards edges.
 * 3. Quiz + coupon Steps started: scene-quiz-step and
 *    scene-coupon-step as retention-loop Steps (concept Steps, never
 *    Journey trail steps) with tap detail, a cadence mechanic naming
 *    the first placements, and step-progress state. The 28 questions
 *    and 31 coupons remain the contents these Steps draw from.
 * 4. Torn picture fragments: every Step (Scene + the Transit 1
 *    Crossroad) gains a Photo/Fragment record — a torn piece of a
 *    random photo found in that Step, kept for the Photo Album
 *    object (item-photo-album, a later menu unlock, distinct from
 *    the Frame/Photo Memories slot). Atlas keeps metadata only:
 *    no images, no captions, explicit-gated rules unchanged. The
 *    older 28 fragments / 7 photo slots under Memory Constellation
 *    are a separate system and stay as they are.
 *
 * Atlas design records only — nothing here claims ILY implementation:
 * new records are planned-proposed, audit % and Cut Lines do not
 * move. Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyTinyPlanetUpdate. New records
 * insert-if-absent (user edits survive a re-apply); renames apply
 * only to the exact old values; appends are marker-guarded. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const TINY_PLANET_MARKER = "Tiny Planet update 2026-12-29";
const SOURCE = `${TINY_PLANET_MARKER} (Dayne) — Atlas design only`;
const VERIFICATION =
  "Atlas design only — not implemented in ILY (planned-proposed until built there " +
  "and verified on the moto g57). Target taps/actions are design targets, not audits.";
const NO_FAIL =
  "No fail state: nothing is lost, timed out or reset; she can leave via the " +
  "Star Map and resume exactly where she stopped.";

function blank(partial: Partial<SpecRec> & { id: string; type: string; title: string }): SpecRec {
  return {
    parentId: "", area: "", zone: "", stage: "", destination: "", scene: "",
    order: 9999, status: "planned-proposed", role: "", summary: "", entryGate: "",
    completionGate: "", minTaps: null, minActions: null, variable: "", duration: "",
    failure: NO_FAIL, persistence: "Progress persists; leaving and returning resumes in place.",
    rewards: "", dependencies: "", source: SOURCE, verification: VERIFICATION,
    notes: `${TINY_PLANET_MARKER}: Atlas design record only — not in ILY. ` +
      "Status stays planned-proposed until built in ILY and verified on device.",
    tags: ["tiny-planet-update"], x: 100, y: 2600, extra: {}, createdAt: "", updatedAt: "",
    ...partial,
  };
}

export interface TinyPlanetResult {
  records: SpecRec[]; edges: SpecEdge[]; added: number; updated: number;
  edgesAdded: number; renamed: number; fragments: number; summary: string;
}

/* One garden plant per Stage. Stage record ids are the awards-edge
 * sources; Transit 0's plant hangs off its first Stage record. */
const STAGE_PLANTS: { stageId: string; slug: string; code: string; name: string; plant: string; look: string }[] = [
  { stageId: "stage-1-opening-approach", slug: "transit-0", code: "T0", name: "Transit 0 — Opening Approach + Revelation", plant: "Red-dot poppy", look: "a single red poppy on a bare stem that opens into rainbow petals, echoing the dot that became the bloom" },
  { stageId: "stage-3-surgery", slug: "stage-1", code: "1", name: "Stage 1 — Surgery", plant: "Heart fern", look: "a fern whose fronds curl into a heart shape, one new frond per instrument she used" },
  { stageId: "stage-4-astral-navigation", slug: "transit-1", code: "T1", name: "Transit 1 — Astral Plane + Fork", plant: "Starflower", look: "a night-blooming flower with rose petals on one side and pearl petals on the other, whichever branch she took" },
  { stageId: "stage-5-the-nested-world", slug: "stage-2a", code: "2A", name: "Stage 2A — Kafka House + Lab", plant: "Impossible bonsai", look: "a tiny bonsai house-tree whose branches loop back into its own trunk, Penrose-style, with one lit window" },
  { stageId: "stage-3a-terrarium-wonderland", slug: "stage-3a", code: "3A", name: "Stage 3A — Terrarium / Wonderland", plant: "Rainforest sapling", look: "the garden's own first sapling, broad leaves beaded with rain that never quite falls" },
  { stageId: "stage-2b-wasteland", slug: "stage-2b", code: "2B", name: "Stage 2B — Bleak Wasteland", plant: "Wasteland leaf-tree", look: "a pale bare tree that buds one heart-shaped leaf, the only green in a white corner of the garden" },
  { stageId: "stage-6-organ-zones-house", slug: "stage-6", code: "6", name: "Placeholder — Organ Zones & House", plant: "Brain-flower", look: "a brain-flower from the Enchanted Garden, petals opening in time with a slow heartbeat" },
  { stageId: "stage-7-reef-memories-coupons", slug: "stage-7", code: "7", name: "Placeholder — Reef & Memories", plant: "Reef anemone", look: "a pink anemone in a shallow glass bowl, coupon-fireflies drifting over it" },
  { stageId: "stage-8-finale", slug: "stage-8", code: "8", name: "Placeholder — Finale", plant: "Endless rose", look: "a rose that keeps opening new petals without ever finishing, planted at the garden's centre" },
  { stageId: "transit-2-glass-tide", slug: "transit-2", code: "T2", name: "Transit 2 — The Glass Tide", plant: "Glass kelp", look: "translucent kelp in a tall jar, swaying as if a tide still moves through it" },
  { stageId: "stage-rhythm-puzzle", slug: "rhythm", code: "Rhythm", name: "Optional — Rhythm Puzzle", plant: "Metronome reed", look: "a reed that ticks gently side to side in the tempo she found" },
  { stageId: "stage-echo-corridor", slug: "echo", code: "Echo", name: "Optional — Echo Corridor", plant: "Mirror orchid", look: "an orchid with two facing blooms, each the other's reflection" },
  { stageId: "stage-radio-static", slug: "radio", code: "Radio", name: "Optional — Radio Static", plant: "Antenna vine", look: "a vine that climbs a tiny aerial and hums faintly when touched" },
  { stageId: "stage-orbit-garden", slug: "orbit", code: "Orbit", name: "Optional — Orbit Garden", plant: "Orbit succulent", look: "a succulent ringed by three small stones that slowly circle it" },
  { stageId: "stage-paper-boat", slug: "paper-boat", code: "Paper Boat", name: "Optional — Paper Boat River", plant: "Ink lily", look: "a paper-white lily floating on a saucer of ink-dark water" },
  { stageId: "stage-robot-platformer", slug: "robot", code: "Robot", name: "Optional — Robot Platformer", plant: "Cupid cactus", look: "a small cactus with heart-shaped spines that never prick" },
  { stageId: "transit-3-night-skyline", slug: "transit-3", code: "T3", name: "Transit 3 — Night Skyline", plant: "Window-box dawn", look: "a window box of dawn-coloured flowers, one lit window among the leaves" },
];

const COLLECTION_PLANTS: { slug: string; name: string; plant: string; look: string; fromId: string; gate: string }[] = [
  { slug: "quiz", name: "Quiz answers (Collection Log)", plant: "Question-mark vine", look: "a vine that curls into a question mark, one new leaf for every quiz answer saved in the Collection Log", fromId: "system-retention-loop", gate: "First quiz answer saved; a leaf per answer thereafter." },
  { slug: "coupons", name: "Coupon Pile (Collection Log)", plant: "Coupon tree sapling", look: "a sapling whose leaves are tiny perforated coupons, one per coupon in the live Coupon Pile", fromId: "system-retention-loop", gate: "First coupon earned; a leaf per coupon held or redeemed." },
  { slug: "torn-fragments", name: "Torn picture fragments", plant: "Torn-paper plant", look: "a plant with torn-edged paper leaves, one for every torn picture fragment found in a Step", fromId: "mech-torn-fragment-drop", gate: "First torn fragment found; a leaf per fragment thereafter." },
  { slug: "photo-album", name: "Photo Album pages", plant: "Album rose", look: "a rose that opens one petal for every photo page completed in the Photo Album", fromId: "item-photo-album", gate: "Photo Album object unlocked; a petal per completed page." },
  { slug: "collection-book", name: "Collection Book 📖", plant: "Book fern", look: "a fern growing out of an open book, fronds like turning pages", fromId: "item-collection-book", gate: "Collection Book found or safety-net unlocked." },
  { slug: "menu-unlocks", name: "Diegetic menu unlocks", plant: "Icon sprouts", look: "a row of small sprouts, one for every diegetic-menu icon unlocked (★, 📖, garden, album, slots)", fromId: "system-diegetic-menu", gate: "Each menu icon unlock sprouts one more shoot." },
];

export function applyTinyPlanetToData(
  inputRecords: SpecRec[], inputEdges: SpecEdge[],
): TinyPlanetResult {
  const records = inputRecords.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, edgesAdded = 0, renamed = 0, fragments = 0;
  const updatedIds = new Set<string>();

  const insert = (rec: SpecRec) => {
    if (byId.has(rec.id)) return; // insert-if-absent: user edits survive
    rec.x = 100 + (rec.order % 16) * 100;
    rec.y = 2600 + Math.floor((rec.order % 1600) / 16) * 40;
    records.push(rec); byId.set(rec.id, rec); added++;
  };
  const insertEdge = (e: SpecEdge) => {
    if (edges.some((x) => x.id === e.id)) return;
    if (!byId.has(e.fromId) || !byId.has(e.toId)) return;
    edges.push(e); edgesAdded++;
  };
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };
  const appendMarked = (r: SpecRec, field: "summary" | "notes", text: string) => {
    if (r[field].includes(TINY_PLANET_MARKER)) return;
    const next = r[field] ? `${r[field]}\n${text}` : text;
    if (next.length > 6000) return;
    r[field] = next;
  };
  const addTags = (r: SpecRec, ...tags: string[]) => {
    for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
  };

  /* ---- 1. World 3 = Tiny Planet, Region = Kafka House ---- */
  const AREA_MAP: Record<string, string> = {
    "Inside the Heart": "Tiny Planet",
    "Inside the Tiny House": "Tiny Planet",
    "End of the Tiny House": "Tiny Planet",
    "Inside the Glass": "Tiny Planet",
  };
  const ZONE_MAP: Record<string, string> = {
    "Heart-Seed & Tiny House": "Kafka House",
    "Astral Plane & Tiny Planet": "The Astral Plane",
  };
  for (const r of records) {
    const before = JSON.stringify(r);
    if (AREA_MAP[r.area]) r.area = AREA_MAP[r.area]!;
    if (ZONE_MAP[r.zone]) r.zone = ZONE_MAP[r.zone]!;
    /* The Tiny Planet House Place, its entry Step and their tap
     * detail leave the Astral Region: arriving there is entering
     * World 3, the Tiny Planet, in its Kafka House Region. */
    if (r.destination === "Tiny Planet House") { r.area = "Tiny Planet"; r.zone = "Kafka House"; }
    if (JSON.stringify(r) !== before) { renamed++; updatedIds.add(r.id); }
  }
  touch("area-inside-the-heart", (r) => {
    if (r.title === "Inside the Heart") r.title = "Tiny Planet";
    if (r.summary === "World layer: Inside the Heart.")
      r.summary = "World layer: Tiny Planet — the third World. Contains the Kafka House " +
        "Region (Stage 2A house + Lab, Stage 3A Terrarium) plus the Organ Zones, " +
        "Reef/Memories and Finale Regions.";
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: World 3 is the Tiny Planet (was stored as “Inside the Heart”); ` +
      "its first Region is the Kafka House. Atlas rename only — ILY runtime unchanged.");
    addTags(r, "tiny-planet-update");
  });
  touch("zone-heart-seed-house", (r) => {
    if (r.title === "Heart-Seed & Tiny House") r.title = "Kafka House";
    if (r.summary === "Zone cluster within Inside the Heart.")
      r.summary = "Region inside Tiny Planet: the Kafka House — Heart-Seed arrival room, " +
        "the illusion rooms, the Lab basement and the Terrarium under glass.";
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: this Region is the Kafka House (was “Heart-Seed & Tiny House”), ` +
      "inside the Tiny Planet World. Atlas rename only — ILY runtime unchanged.");
    addTags(r, "tiny-planet-update");
  });
  touch("zone-astral", (r) => {
    if (r.title === "Astral Plane & Tiny Planet") r.title = "The Astral Plane";
    if (r.summary === "Zone cluster within The Astral Interior.")
      r.summary = "Region inside The Astral Interior: the Astral Plane and the Transit 1 " +
        "fork. The Tiny Planet is the next World, reached through the fork's Rose route.";
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: renamed from “Astral Plane & Tiny Planet” — the Tiny Planet ` +
      "is World 3, not part of this Region. Atlas rename only.");
    addTags(r, "tiny-planet-update");
  });
  for (const id of ["area-inside-the-tiny-house", "area-end-of-the-tiny-house", "area-inside-the-glass"])
    touch(id, (r) => {
      appendMarked(r, "notes",
        `${TINY_PLANET_MARKER}: single-Place inset World superseded — its Place now sits ` +
        "directly in the Tiny Planet World, Kafka House Region. Record preserved, nested " +
        "under the Kafka House Region in the tree; no content deleted.");
      addTags(r, "tiny-planet-update", "superseded-inset");
    });
  touch("dest-planet-house", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: exterior of the Kafka House on the Tiny Planet (World 3) — ` +
      "arriving here crosses from The Astral Interior into the Tiny Planet World, " +
      "Kafka House Region.");
    addTags(r, "tiny-planet-update");
  });
  touch("stage-5-the-nested-world", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: Stage 2A is set in the Kafka House Region of the Tiny Planet ` +
      "World (World 3). Atlas geography correction only.");
    addTags(r, "tiny-planet-update");
  });

  /* ---- 2. Terrarium unlock → revisitable garden ---- */
  const menuExtra = { cutLine: "A", chapterId: "system-diegetic-menu", tinyPlanetUpdate: true };
  insert(blank({
    id: "item-terrarium-garden", type: "Item",
    title: "Terrarium Garden 🌱 (unlock → revisitable garden)",
    parentId: "system-diegetic-menu", stage: "Diegetic menu", order: 1000, role: "unlock",
    summary: "Another unlock, beside ★ Star Map and 📖 Collection Book: the Terrarium she " +
      "reaches shrunk in Stage 3A becomes a garden she revisits whenever she likes. It " +
      "grows one plant for every Stage she completes (including Stages finished before " +
      "the unlock — they are already sprouting on first revisit) and plants for Collection " +
      "Log things: quiz answers, coupons, torn fragments, Photo Album pages, the Book " +
      "itself and menu unlocks. The garden is a progress display she can tend, never a gate.",
    entryGate: "Reach the Terrarium Rainforest in Stage 3A (discover the terrarium in the Lab, shrink in).",
    completionGate: "🌱 garden icon live in the menu; first revisit shows plants for every Stage already completed.",
    variable: "Revisit Step design target ≈10–20 tend/water taps; growth itself is earned elsewhere, never farmed here.",
    duration: "≈1–2 min per revisit (open-ended, leave any time)",
    persistence: "Unlock, plant list and growth stage per plant persist permanently; plants never wilt, die or reset.",
    rewards: "Revisitable garden hub; a living record of Stages + Collection Log progress.",
    dependencies: "Diegetic menu; Stage 3A Terrarium Rainforest; Stage-completion and Collection Log counters. Cut Line A.",
    tags: ["tiny-planet-update", "item", "unlock", "terrarium", "garden", "cut-line-a"],
    extra: { ...menuExtra },
  }));
  insert(blank({
    id: "state-terrarium-plants", type: "State", title: "Terrarium garden plants + growth state",
    parentId: "item-terrarium-garden", stage: "Diegetic menu", order: 1001, role: "system",
    summary: "Which garden plants exist (one per Stage, one per Collection Log category), " +
      "each plant's growth stage (sprout → budding → blooming), what earned it, and when " +
      "she last visited/tended the garden.",
    persistence: "Persisted with progression; a plant, once sprouted, is permanent. " +
      "Retroactive: Stages completed before the unlock sprout on first revisit.",
    dependencies: "Stage-completion state; Collection Log counters (answers, coupons, fragments, album pages, unlocks).",
    tags: ["tiny-planet-update", "terrarium", "garden", "state"], extra: { ...menuExtra },
  }));
  insert(blank({
    id: "mech-terrarium-growth", type: "Mechanic",
    title: "Garden growth — a plant per Stage + per Collection Log thing",
    parentId: "item-terrarium-garden", stage: "Diegetic menu", order: 1002, role: "system",
    summary: "Completing any Stage sprouts that Stage's plant in the Terrarium Garden; " +
      "Collection Log progress grows its own plants (quiz vine, coupon sapling, torn-paper " +
      "plant, album rose, book fern, icon sprouts). Growth advances on revisit: new " +
      "sprouts are revealed with a gentle bloom when she next enters, and tending taps " +
      "(water, brush leaves) nudge budding plants toward blooming. Nothing decays: " +
      "absence never punishes, and no plant is ever required to progress.",
    variable: "1 plant per Stage (17 Stages incl. optional/placeholder) + 6 Collection Log plants; " +
      "growth stages sprout/budding/blooming; tend taps cosmetic-accelerating, never required.",
    persistence: "Plant + growth state persists (state-terrarium-plants); unrevealed sprouts queue until next revisit.",
    dependencies: "Terrarium Garden unlock; Stage completion; retention loop + Collection Log counters.",
    tags: ["tiny-planet-update", "terrarium", "garden", "mechanic"], extra: { ...menuExtra },
  }));
  insert(blank({
    id: "scene-terrarium-garden-revisit", type: "Scene",
    title: "Terrarium Garden — revisit Step",
    parentId: "item-terrarium-garden", area: "Tiny Planet", zone: "Kafka House",
    stage: "Diegetic menu", destination: "Terrarium Rainforest",
    scene: "Terrarium Garden — revisit Step", order: 1003, role: "unlock",
    summary: "The revisitable garden itself, entered from the 🌱 menu icon or Star Map " +
      "shortcut at full size (no shrink ray needed after the unlock): the rainforest " +
      "under glass, now planted with a plant for every Stage and Collection Log thing. " +
      "New sprouts bloom as she arrives; she can wander, tend and leave whenever.",
    entryGate: "Terrarium Garden unlocked (Stage 3A reached); thereafter 🌱 icon / Star Map.",
    completionGate: "None — open-ended revisit. Leaving is always available and loses nothing.",
    variable: "Design target ≈10–20 tend taps per visit (proposed, not audited).",
    duration: "≈1–2 min, open-ended",
    persistence: "Garden state persists between visits; unrevealed sprouts reveal on entry.",
    rewards: "New Stage/Collection Log plants revealed blooming.",
    dependencies: "Terrarium Garden unlock; diegetic menu / Star Map fast travel.",
    tags: ["tiny-planet-update", "terrarium", "garden", "revisit", "step"],
    extra: { ...menuExtra, conceptStep: true, offTrail: true },
  }));
  const gardenBeats: { title: string; summary: string }[] = [
    { title: "New sprout reveal", summary: "Plants earned since her last visit sprout and bloom one by one as she enters, each labelled with the Stage or Collection Log thing that grew it." },
    { title: "Tend and water (tap/hold)", summary: "Tapping a plant waters it; holding brushes its leaves. Budding plants open a little further — tending is affection, never a requirement." },
    { title: "Collection Log bloom", summary: "The quiz vine, coupon sapling, torn-paper plant and album rose show Collection Log progress as leaves, petals and sprouts she can read at a glance." },
  ];
  gardenBeats.forEach((beat, i) => insert(blank({
    id: `beat-terrarium-garden-revisit-${i + 1}`, type: "Beat", title: beat.title,
    parentId: "scene-terrarium-garden-revisit", area: "Tiny Planet", zone: "Kafka House",
    stage: "Diegetic menu", destination: "Terrarium Rainforest",
    scene: "Terrarium Garden — revisit Step", order: 1004 + i, role: "unlock",
    summary: beat.summary,
    persistence: "Tap-detail progress persists with its Step; garden state persists between visits.",
    tags: ["tiny-planet-update", "terrarium", "garden"],
    extra: { ...menuExtra, conceptStep: true },
  })));
  let plantOrder = 1010;
  for (const p of STAGE_PLANTS)
    insert(blank({
      id: `reward-garden-plant-${p.slug}`, type: "Reward",
      title: `Garden plant — ${p.plant} (${p.code})`,
      parentId: "item-terrarium-garden", stage: "Diegetic menu", order: plantOrder++,
      role: "unlock",
      summary: `Grows in the Terrarium Garden when she completes ${p.name}: ${p.look}. ` +
        "Sprouts retroactively if the Stage was finished before the garden unlocked.",
      entryGate: `Complete ${p.name} (or have completed it before unlocking the garden).`,
      completionGate: "Plant revealed blooming on her next garden revisit.",
      persistence: "Permanent once sprouted; never wilts.",
      rewards: `Living record of ${p.code} completion in the revisitable garden.`,
      dependencies: "Terrarium Garden unlock; Stage-completion state.",
      tags: ["tiny-planet-update", "terrarium", "garden", "plant", `stage-${p.slug}`],
      extra: { ...menuExtra, plantForStage: p.stageId, plantCode: p.code },
    }));
  for (const p of COLLECTION_PLANTS)
    insert(blank({
      id: `reward-garden-plant-${p.slug}`, type: "Reward",
      title: `Garden plant — ${p.plant} (${p.name})`,
      parentId: "item-terrarium-garden", stage: "Diegetic menu", order: plantOrder++,
      role: "unlock",
      summary: `Grows in the Terrarium Garden from Collection Log progress — ${p.name}: ${p.look}.`,
      entryGate: p.gate,
      completionGate: "Plant revealed/grown on her next garden revisit.",
      persistence: "Permanent once sprouted; growth follows the Collection Log counter, never decays.",
      rewards: `Living record of ${p.name} in the revisitable garden.`,
      dependencies: "Terrarium Garden unlock; Collection Log counters.",
      tags: ["tiny-planet-update", "terrarium", "garden", "plant", "collection-log"],
      extra: { ...menuExtra, plantForCollection: p.slug },
    }));
  insertEdge({ id: "e-unlocks-terrarium-garden", fromId: "dest-terrarium",
    toId: "item-terrarium-garden", kind: "unlocks",
    label: "Stage 3A Terrarium reached → 🌱 Terrarium Garden unlock (revisitable)",
    status: "planned-proposed" });
  insertEdge({ id: "e-unlocks-garden-menu", fromId: "item-terrarium-garden",
    toId: "system-diegetic-menu", kind: "unlocks",
    label: "🌱 Terrarium Garden icon in the diegetic menu", status: "planned-proposed" });
  insertEdge({ id: "e-shortcut-menu-terrarium", fromId: "system-diegetic-menu",
    toId: "dest-terrarium", kind: "shortcut-to",
    label: "Revisit the Terrarium Garden (🌱 icon / Star Map)", status: "planned-proposed" });
  insertEdge({ id: "e-revisit-garden-terrarium", fromId: "item-terrarium-garden",
    toId: "dest-terrarium", kind: "revisit-from",
    label: "Garden revisits land in the Terrarium Rainforest at full size",
    status: "planned-proposed" });
  for (const p of STAGE_PLANTS)
    insertEdge({ id: `e-awards-garden-plant-${p.slug}`, fromId: p.stageId,
      toId: `reward-garden-plant-${p.slug}`, kind: "awards",
      label: `Completing ${p.code} grows the ${p.plant} in the Terrarium Garden`,
      status: "planned-proposed" });
  /* Collection-plant awards edges are inserted after the Photo Album
   * records exist (two of their sources live in section 4). */
  touch("dest-terrarium", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: the Terrarium is another unlock — reaching it in Stage 3A ` +
      "unlocks the Terrarium Garden (item-terrarium-garden), a garden she revisits via " +
      "the 🌱 menu icon, growing a plant for every Stage and for Collection Log things. " +
      "Design only, planned-proposed.");
    addTags(r, "tiny-planet-update", "unlock");
  });
  touch("item-terrarium", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: this in-world terrarium object is the unlock source for the ` +
      "revisitable Terrarium Garden (item-terrarium-garden). Design only.");
    addTags(r, "tiny-planet-update");
  });
  touch("stage-3a-terrarium-wonderland", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: Stage 3A also unlocks the revisitable Terrarium Garden ` +
      "(plants per Stage + Collection Log). The Stage itself is unchanged.");
    addTags(r, "tiny-planet-update");
  });

  /* ---- 3. Quiz + coupon Steps (started) ---- */
  const retentionExtra = { cutLine: "A", chapterId: "system-retention-loop",
    tinyPlanetUpdate: true, conceptStep: true, retentionStep: true, offTrail: true };
  insert(blank({
    id: "scene-quiz-step", type: "Scene", title: "Quiz Step — favourite-things question card",
    parentId: "system-retention-loop", stage: "Retention loop",
    scene: "Quiz Step — favourite-things question card", order: 1100, role: "retention-loop",
    summary: "A retention Step interspersed between Stages (and in connector doorways): " +
      "one cheeky favourite-things question card dealt from the 28-question pool — " +
      "“complete this quiz for a free Coupon”. Every answer is saved to the Collection " +
      "Log; skipping counts as complete and costs nothing. First placements proposed " +
      "after Stage 1 (Checkpoint 1), after the Stage 2A Lab, and after Stage 3A; " +
      "cadence thereafter is mech-quiz-coupon-cadence. Never a hard gate.",
    entryGate: "Reached at a cadence point between Stages; always skippable in one tap past it.",
    completionGate: "Answer chosen or skipped; answer (or skip) saved to the Collection Log and coupon progress ticked.",
    variable: "Design target 1 question, 1 tap to answer or skip (proposed, not audited).",
    duration: "≈15–30s",
    persistence: "Answers persist in the Collection Log; unanswered questions return at a later cadence point.",
    rewards: "Saved answer in the Collection Log; progress toward a Coupon Step; quiz vine leaf in the Terrarium Garden.",
    dependencies: "Retention loop question pool (28); Collection Book/log; coupon cadence. Cut Line A.",
    tags: ["tiny-planet-update", "quiz", "retention-loop", "step"],
    extra: { ...retentionExtra },
  }));
  insert(blank({
    id: "scene-coupon-step", type: "Scene", title: "Coupon Step — coupon reveal + pile",
    parentId: "system-retention-loop", stage: "Retention loop",
    scene: "Coupon Step — coupon reveal + pile", order: 1101, role: "retention-loop",
    summary: "The retention Step that pays the quiz off: a coupon dealt face-down from " +
      "the 31-coupon pool, flipped with a tap, read, and added to the live Coupon Pile " +
      "in the Collection Log (redeemable directly in the app). Follows Quiz Steps at " +
      "the cadence points; the Coupon Tree Place in the Reef Region is its in-world " +
      "counterpart, not a second system.",
    entryGate: "Quiz progress threshold reached at a cadence point (proposed: every 2–3 answers).",
    completionGate: "Coupon flipped and added to the Coupon Pile; redeeming happens later, from the log.",
    variable: "Design target 2 taps (flip, keep) per Coupon Step (proposed, not audited).",
    duration: "≈15–30s",
    persistence: "Coupon Pile persists (held/redeemed state); unflipped coupons wait, never expire.",
    rewards: "One coupon in the live Coupon Pile; coupon sapling leaf in the Terrarium Garden.",
    dependencies: "Retention loop coupon pool (31); Collection Book/log; quiz cadence. Cut Line A.",
    tags: ["tiny-planet-update", "coupon", "retention-loop", "step"],
    extra: { ...retentionExtra },
  }));
  const retentionBeats: { parent: string; scene: string; order: number; title: string; summary: string }[] = [
    { parent: "scene-quiz-step", scene: "Quiz Step — favourite-things question card", order: 1102,
      title: "Question card dealt", summary: "One question card slides in between Stages with its answer options; the Journey waits behind it, dimmed but present." },
    { parent: "scene-quiz-step", scene: "Quiz Step — favourite-things question card", order: 1103,
      title: "Answer or skip (one tap)", summary: "Tapping an option answers; tapping past the card skips. No wrong answer, no timer, skip counts as complete." },
    { parent: "scene-quiz-step", scene: "Quiz Step — favourite-things question card", order: 1104,
      title: "Answer saved + coupon tick", summary: "The answer is written into the Collection Log and the coupon progress ticks visibly toward the next Coupon Step." },
    { parent: "scene-coupon-step", scene: "Coupon Step — coupon reveal + pile", order: 1105,
      title: "Coupon dealt face-down", summary: "A perforated coupon lands face-down with a soft paper sound; its torn edge matches the torn picture fragments' paper." },
    { parent: "scene-coupon-step", scene: "Coupon Step — coupon reveal + pile", order: 1106,
      title: "Flip and read", summary: "One tap flips the coupon; she reads what it promises. Nothing is redeemed yet — keeping it is the whole Step." },
    { parent: "scene-coupon-step", scene: "Coupon Step — coupon reveal + pile", order: 1107,
      title: "Into the Coupon Pile", summary: "The coupon tears along its perforation and settles onto the live Coupon Pile in the Collection Log, redeemable any time." },
  ];
  retentionBeats.forEach((beat, i) => insert(blank({
    id: `beat-${beat.parent.replace("scene-", "")}-${i % 3 + 1}`, type: "Beat",
    title: beat.title, parentId: beat.parent, stage: "Retention loop",
    scene: beat.scene, order: beat.order, role: "retention-loop", summary: beat.summary,
    persistence: "Tap-detail progress persists with its Step; answers/coupons persist in the Collection Log.",
    tags: ["tiny-planet-update", "retention-loop"], extra: { ...retentionExtra },
  })));
  insert(blank({
    id: "mech-quiz-coupon-cadence", type: "Mechanic",
    title: "Quiz/coupon cadence — retention Steps between Stages",
    parentId: "system-retention-loop", stage: "Retention loop", order: 1108,
    role: "retention-loop",
    summary: "When Quiz and Coupon Steps appear: proposed cadence is one Quiz Step at " +
      "each Stage boundary (first placements after Stage 1 Checkpoint 1, after the " +
      "Stage 2A Lab, after Stage 3A) plus the connector Question gate in doorways, and " +
      "a Coupon Step every 2–3 answers. Steps are interspersed, never blocking: " +
      "skipping is one tap, unanswered questions return later, and no Stage gate ever " +
      "requires an answer or a coupon. Starting with the two Step definitions and " +
      "first placements; per-Stage instances are added as Stages are built.",
    variable: "Proposed: 1 quiz per Stage boundary + doorway questions; 1 coupon per 2–3 answers.",
    persistence: "Cadence state persists (state-retention-step-progress); pools never reshuffle answered questions back in.",
    dependencies: "Retention loop pools; Collection Log; connector Question gate (mech-connector-question).",
    tags: ["tiny-planet-update", "quiz", "coupon", "retention-loop", "mechanic"],
    extra: { ...retentionExtra,
      firstPlacements: ["after Stage 1 (Checkpoint 1)", "after Stage 2A Lab", "after Stage 3A"] },
  }));
  insert(blank({
    id: "state-retention-step-progress", type: "State",
    title: "Quiz/coupon Step progress + next due",
    parentId: "system-retention-loop", stage: "Retention loop", order: 1109,
    role: "retention-loop",
    summary: "Which Quiz/Coupon Steps have been shown, answers given or skipped, coupon " +
      "progress toward the next Coupon Step, and which cadence point is next due. " +
      "Feeds the Collection Log and the Terrarium Garden's quiz/coupon plants.",
    persistence: "Persisted with progression; skipping never loses a question permanently.",
    dependencies: "Retention loop; Collection Log counters.",
    tags: ["tiny-planet-update", "quiz", "coupon", "retention-loop", "state"],
    extra: { ...retentionExtra },
  }));
  insertEdge({ id: "e-awards-quiz-coupon-step", fromId: "scene-quiz-step",
    toId: "scene-coupon-step", kind: "awards",
    label: "Quiz answers tick toward the next Coupon Step (every 2–3 answers)",
    status: "planned-proposed" });
  for (const [slug, fromId, label] of [
    ["stage-1", "stage-3-surgery", "First Quiz Step placement: after Stage 1 / Checkpoint 1"],
    ["stage-2a", "stage-5-the-nested-world", "Quiz Step placement: after the Stage 2A Lab"],
    ["stage-3a", "stage-3a-terrarium-wonderland", "Quiz Step placement: after Stage 3A"],
  ] as const)
    insertEdge({ id: `e-precedes-quiz-${slug}`, fromId, toId: "scene-quiz-step",
      kind: "precedes", label, status: "planned-proposed" });
  touch("system-retention-loop", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: quiz and coupon Steps started — scene-quiz-step and ` +
      "scene-coupon-step (with tap detail, cadence mechanic and step-progress state) " +
      "are the retention Steps interspersed between Stages, drawing on the 28 questions " +
      "and 31 coupons grouped here. Design only, planned-proposed.");
    addTags(r, "tiny-planet-update");
  });
  touch("dest-coupons", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: the Coupon Tree is the in-world counterpart of the ` +
      "retention Coupon Step (scene-coupon-step); one coupon system, two surfaces.");
    addTags(r, "tiny-planet-update");
  });

  /* ---- 4. Photo Album object + torn fragment per Step ---- */
  insert(blank({
    id: "item-photo-album", type: "Item",
    title: "Photo Album 📔 (object → menu icon, eventually)",
    parentId: "system-diegetic-menu", stage: "Diegetic menu", order: 1200, role: "unlock",
    summary: "A physical photo album object she gets eventually (proposed: found in the " +
      "Kafka House or waiting in the Terrarium Garden once it unlocks), which then " +
      "becomes a 📔 menu icon like the Collection Book. Every Step hides a torn " +
      "fragment of a picture — a piece of a random photo — and the album is where the " +
      "pieces paste back together, page by page, into whole photos. Distinct from the " +
      "Frame/Photo Memories gallery slot: the album is for torn fragments found in " +
      "Steps; explicit-gated metadata rules still apply (locked, deliberate open; " +
      "Atlas keeps no images and no captions).",
    entryGate: "Find the album object (proposed Kafka House / Terrarium Garden discovery; exact placement undecided).",
    completionGate: "📔 icon live in the menu; fragments found before the unlock are already pasted in.",
    variable: "One torn fragment per Step; a photo page completes when all its pieces are found (pieces-per-photo proposed 4).",
    duration: "≈30s to browse a page; open-ended",
    persistence: "Album unlock, fragments held and page completion persist permanently.",
    rewards: "Photo Album pages reassembled from torn fragments; album rose petals in the Terrarium Garden.",
    dependencies: "Diegetic menu; torn-fragment drop mechanic; Frame/Photo slot rules. Post-Cut-Line-A unless Dayne pulls it forward.",
    tags: ["tiny-planet-update", "item", "unlock", "photo-album", "fragments"],
    extra: { ...menuExtra, cutLine: "post" },
  }));
  insert(blank({
    id: "state-photo-album-pages", type: "State", title: "Photo Album pages + fragments pasted",
    parentId: "item-photo-album", stage: "Diegetic menu", order: 1201, role: "system",
    summary: "Which torn fragments she holds, which random photo each piece belongs to, " +
      "and which album pages are complete. Fragments found before the album unlock " +
      "are held and pasted in retroactively.",
    persistence: "Persisted with progression; fragments are idempotent awards, never lost or duplicated.",
    dependencies: "Torn-fragment drop mechanic; album unlock state.",
    tags: ["tiny-planet-update", "photo-album", "fragments", "state"],
    extra: { ...menuExtra, cutLine: "post" },
  }));
  insert(blank({
    id: "mech-torn-fragment-drop", type: "Mechanic",
    title: "Torn fragment per Step — piece of a random photo",
    parentId: "item-photo-album", stage: "Diegetic menu", order: 1202, role: "system",
    summary: "Every Step contains one torn fragment of a picture: a piece of a random " +
      "photo, found by exploring/tapping within the Step (some Steps already award " +
      "“Coupon + fragments” — those fragments become torn picture pieces). Which photo " +
      "a piece belongs to is random per save, assigned when found, with no duplicate " +
      "piece until its page completes; missing a fragment never blocks the Step, and " +
      "revisiting a Step can still yield its piece. Pieces paste into the Photo Album " +
      "object she gets eventually. Atlas records metadata only — no image, no caption.",
    variable: "1 torn fragment per Step (every Scene + the Transit 1 Crossroad); pieces-per-photo proposed 4.",
    persistence: "Fragments held persist (state-photo-album-pages); awards idempotent per Step.",
    dependencies: "Photo Album object; Step completion/exploration; explicit-gated photo rules.",
    tags: ["tiny-planet-update", "photo-album", "fragments", "mechanic"],
    extra: { ...menuExtra, cutLine: "post" },
  }));
  insertEdge({ id: "e-unlocks-album-menu", fromId: "item-photo-album",
    toId: "system-diegetic-menu", kind: "unlocks",
    label: "📔 Photo Album icon in the diegetic menu (eventually)", status: "planned-proposed" });
  insertEdge({ id: "e-requires-album-frame", fromId: "item-photo-album",
    toId: "item-menu-frame-photo", kind: "requires",
    label: "Album pages follow the Frame/Photo explicit-gated rules (locked, deliberate open)",
    status: "planned-proposed" });
  for (const p of COLLECTION_PLANTS)
    insertEdge({ id: `e-awards-garden-plant-${p.slug}`, fromId: p.fromId,
      toId: `reward-garden-plant-${p.slug}`, kind: "awards",
      label: `${p.name} grows the ${p.plant} in the Terrarium Garden`,
      status: "planned-proposed" });
  touch("item-menu-frame-photo", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: the Photo Album object (item-photo-album) is a separate, ` +
      "later unlock for torn Step fragments; this Frame/Photo slot remains the Memories " +
      "gallery. Both follow explicit-gated metadata rules.");
    addTags(r, "tiny-planet-update");
  });
  touch("state-fragments-held", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: distinct from the torn picture fragment in every Step ` +
      "(mech-torn-fragment-drop → Photo Album); this state remains the 28 fragments " +
      "across 7 photo slots.");
    addTags(r, "tiny-planet-update");
  });
  touch("dest-memories", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: Memory Constellation photo slots are separate from the ` +
      "per-Step torn fragments that fill the Photo Album object.");
    addTags(r, "tiny-planet-update");
  });
  touch("system-diegetic-menu", (r) => {
    appendMarked(r, "notes",
      `${TINY_PLANET_MARKER}: two more unlocks join the menu — 🌱 Terrarium Garden ` +
      "(revisitable garden, plants per Stage + Collection Log) and, eventually, 📔 " +
      "Photo Album (torn fragments from every Step). Design only, planned-proposed.");
    addTags(r, "tiny-planet-update");
  });

  /* One torn fragment record per Step. Runs after the new Steps are
   * inserted so quiz/coupon/garden Steps get theirs too; a re-apply
   * after the owner adds a Step adds that Step's fragment. */
  const steps = records
    .filter((r) => r.type === "Scene" || r.type === "Crossroad")
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  for (const step of steps) {
    const id = `torn-fragment-${step.id}`;
    if (byId.has(id)) continue;
    insert(blank({
      id, type: "Photo/Fragment", title: `Torn fragment — ${step.title}`,
      parentId: step.id, area: step.area, zone: step.zone, stage: step.stage,
      destination: step.destination, scene: step.title, order: 2000 + step.order,
      role: "retention-loop",
      summary: `A torn piece of a random photo, hidden in the Step “${step.title}”` +
        `${step.destination ? ` (${step.destination})` : ""}${step.stage ? `, ${step.stage}` : ""}. ` +
        "Found by exploring the Step; kept for the Photo Album object she gets " +
        "eventually, where pieces paste back into whole photos. Which photo it belongs " +
        "to is random per save. Atlas keeps metadata only — no image, no caption.",
      entryGate: `Explore the Step “${step.title}”; revisits can still yield the piece.`,
      completionGate: "Fragment found and held; pasted into the Photo Album once unlocked.",
      variable: "1 torn fragment in this Step; piece of a random photo (pieces-per-photo proposed 4).",
      persistence: "Held fragments persist permanently; award is idempotent per Step.",
      rewards: "One torn picture piece toward a Photo Album page; torn-paper plant leaf in the Terrarium Garden.",
      dependencies: "Photo Album object (item-photo-album); torn-fragment drop mechanic.",
      tags: ["tiny-planet-update", "torn-fragment", "photo-album"],
      extra: { tinyPlanetUpdate: true, tornFragment: true, stepId: step.id,
        photoSource: "random photo (piece)", albumObject: "item-photo-album" },
    }));
    fragments++;
  }

  records.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  edges.sort((a, b) => a.id.localeCompare(b.id));
  const updated = updatedIds.size;
  const summary = added || updated || edgesAdded || renamed
    ? `${TINY_PLANET_MARKER} applied: World 3 is the Tiny Planet, its Region the Kafka ` +
      `House (${renamed} records' geography renamed; Astral Region is now The Astral Plane); ` +
      `Terrarium Garden unlock added (revisitable garden, ${STAGE_PLANTS.length} Stage plants + ` +
      `${COLLECTION_PLANTS.length} Collection Log plants); quiz + coupon Steps started ` +
      `(scene-quiz-step / scene-coupon-step with cadence); torn picture fragment added to ` +
      `every Step (+${fragments} fragments) for the Photo Album object she gets eventually. ` +
      `+${added} records, +${edgesAdded} edges, ${updated} records updated — all new content ` +
      "planned-proposed, Atlas only, ILY runtime unchanged."
    : `${TINY_PLANET_MARKER} already in the data (Tiny Planet / Kafka House, Terrarium ` +
      "Garden unlock, quiz + coupon Steps, torn fragment per Step, Photo Album object); " +
      "Atlas only.";
  return { records, edges, added, updated, edgesAdded, renamed, fragments, summary };
}
