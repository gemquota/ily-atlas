/* Terrarium correction (2026-12-29, Dayne: "it's not the organ
 * zones it's the Terrarium, which is initially a virtually
 * penetrable rainforest when entered" — his wording kept verbatim;
 * the revisitable Terrarium Garden unlock recorded in the Tiny
 * Planet update is its later, tended state).
 *
 * The Region stored as "Organ Zones" (Enchanted Garden /
 * brain-flower, Breathing Ocean / lungs, Tiny House Interior,
 * Kaleidoscope Rooms / eyes, Butterfly Cave / stomach, deferred
 * Spine) is the Terrarium: the rainforest interior she enters
 * shrunk from the Kafka House Lab in Stage 3A. The organ-themed
 * Places sit inside it; there is no separate Organ Zones Region.
 * So: zone field "Organ Zones" → "Terrarium", the placeholder
 * Stage 6 label follows, and the Terrarium Rainforest Place (plus
 * its Step, Wonderland expansion and garden-revisit Step) moves
 * out of the Kafka House Region into the Terrarium Region — the
 * terrarium object under glass stays in the Kafka House/Lab, and
 * entering it crosses into the Terrarium Region. Stage 3A's Stage
 * record is reparented to match (only from its exact old parent).
 * Ids, Order, statuses and edges are untouched; renames apply only
 * to the exact old values and appends are marker-guarded, so user
 * edits survive a re-apply. Current-facing prose (summary, gates,
 * rewards, dependencies) stops calling it Organ Zones; historical
 * notes keep the old name as provenance.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyTerrarium0197Update. */
import type { SpecRec } from "./changeSpec";

export const TERRARIUM_MARKER = "Terrarium correction 2026-12-29";
const INITIAL_STATE = "virtually penetrable rainforest when first entered";
const NOTE =
  `${TERRARIUM_MARKER}: Dayne — “it's not the organ zones it's the Terrarium, ` +
  "which is initially a virtually penetrable rainforest when entered”. " +
  "The Region formerly stored as “Organ Zones” is the Terrarium — " +
  "the rainforest interior entered shrunk from the Kafka House Lab in " +
  "Stage 3A; the organ-themed Places (brain-flower garden, breathing " +
  "ocean, kaleidoscope eyes, butterfly cave, spine) sit inside it. The " +
  "revisitable Terrarium Garden unlock is the later, tended state of " +
  "this same place. Atlas geography correction only — ILY runtime " +
  "unchanged by this Atlas edit.";

/* Current-facing prose only; notes/verification keep the old name
 * where they quote history. Longest phrases first. */
const PHRASES: [string, string][] = [
  ["Placeholder · Organ Zones & House", "Placeholder · Terrarium"],
  ["Placeholder — Organ Zones & House", "Placeholder — Terrarium"],
  ["Organ Zones & House", "Terrarium"],
  ["the Organ Zones", "the Terrarium"],
  ["Organ Zones", "Terrarium"],
];
const TEXT_FIELDS = ["summary", "entryGate", "completionGate", "rewards", "dependencies"] as const;
/* An earlier draft of this correction inferred "impenetrable" from
 * Dayne's "virtually penetrable"; his exact wording wins, so any
 * record already carrying the inferred phrasing is converted. */
const WORDING_FIXES: [string, string][] = [
  ["(recorded as virtually impenetrable: barely penetrable at all on first entry). ", ". "],
  ["(recorded as virtually penetrable: barely penetrable at all on first entry). ", ". "],
  ["when entered” The Region formerly", "when entered”. The Region formerly"],
  ["(recorded as virtually impenetrable: barely penetrable at all on first entry) ", ""],
  [" — barely penetrable at all when first entered", " when first entered"],
  ["virtually impenetrable", "virtually penetrable"],
];

function appendNote(r: SpecRec, text: string) {
  if (r.notes.includes(TERRARIUM_MARKER)) return;
  const next = r.notes ? `${r.notes}\n${text}` : text;
  if (next.length > 6000) return;
  r.notes = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface TerrariumResult {
  records: SpecRec[]; added: number; updated: number; renamed: number; summary: string;
}

export function applyTerrariumToData(input: SpecRec[]): TerrariumResult {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  let renamed = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  for (const r of records) {
    const before = JSON.stringify(r);
    if (r.zone === "Organ Zones") r.zone = "Terrarium";
    if (r.stage === "Placeholder · Organ Zones & House") r.stage = "Placeholder · Terrarium";
    /* The Terrarium Rainforest Place and everything labelled with
     * it (its Step + tap detail, the Wonderland expansion, the
     * garden-revisit Step, their torn fragments) belong to the
     * Terrarium Region, not the Kafka House Region she enters from. */
    if (r.destination === "Terrarium Rainforest" && r.zone === "Kafka House")
      r.zone = "Terrarium";
    for (const field of TEXT_FIELDS)
      for (const [oldPhrase, newPhrase] of PHRASES)
        if (r[field].includes(oldPhrase)) r[field] = r[field].split(oldPhrase).join(newPhrase);
    for (const field of [...TEXT_FIELDS, "notes"] as const)
      for (const [oldPhrase, newPhrase] of WORDING_FIXES)
        if (r[field].includes(oldPhrase)) r[field] = r[field].split(oldPhrase).join(newPhrase);
    if (r.extra.initialState === "virtually impenetrable rainforest when first entered")
      r.extra = { ...r.extra, initialState: INITIAL_STATE };
    if (JSON.stringify(r) !== before) { renamed++; updatedIds.add(r.id); }
  }

  touch("zone-organ", (r) => {
    if (r.title === "Organ Zones") r.title = "Terrarium";
    if (r.summary === "Zone cluster within Inside the Heart." || r.summary === "Zone cluster within Tiny Planet.")
      r.summary = "Region inside Tiny Planet: the Terrarium — the rainforest interior " +
        "entered shrunk from the Kafka House Lab (Stage 3A), initially a virtually " +
        "penetrable rainforest. Contains the Terrarium Rainforest Place and the " +
        "organ-themed Places inside it: Enchanted Garden (brain-flower), Breathing " +
        "Ocean (lungs), Tiny House Interior, Kaleidoscope Rooms (eyes), Butterfly " +
        "Cave (stomach) and the deferred Spine. The old organ-zones name is retired.";
    if (r.extra.terrariumRegion !== true)
      r.extra = { ...r.extra, terrariumRegion: true, initialState: INITIAL_STATE };
    appendNote(r, NOTE);
    addTags(r, "terrarium");
  });
  touch("stage-6-organ-zones-house", (r) => {
    if (r.title === "Placeholder — Organ Zones & House (old Stage 6)")
      r.title = "Placeholder — Terrarium (old Stage 6)";
    if (r.summary.startsWith("Stage 6. Brain-flower garden"))
      r.summary = "Stage 6 (placeholder). The Terrarium rainforest — initially " +
        "virtually penetrable when entered. Brain-flower garden, ocean lungs, " +
        "tiny house interior, kaleidoscope eyes, stomach butterflies; spine " +
        "deferred. Exact tap totals not yet audited.";
    appendNote(r, NOTE);
    addTags(r, "terrarium");
  });
  touch("stage-3a-terrarium-wonderland", (r) => {
    if (r.zone === "Kafka House") r.zone = "Terrarium";
    if (r.parentId === "zone-heart-seed-house") r.parentId = "zone-organ";
    appendNote(r,
      `${TERRARIUM_MARKER}: Stage 3A is set in the Terrarium Region (entered ` +
      "shrunk from the Kafka House Lab); on first entry the rainforest is " +
      "virtually penetrable. The Stage itself is otherwise unchanged.");
    addTags(r, "terrarium");
  });
  touch("dest-terrarium", (r) => {
    if (!r.entryGate)
      r.entryGate = "First entry shrunk from the Kafka House Lab: a virtually " +
        "penetrable rainforest when first entered.";
    if (r.extra.initialState !== INITIAL_STATE)
      r.extra = { ...r.extra, initialState: INITIAL_STATE };
    appendNote(r,
      `${TERRARIUM_MARKER}: this Place is in the Terrarium Region (not the ` +
      "Kafka House Region, and the Region beyond it is not “Organ Zones” — " +
      "it is the Terrarium). Initially a virtually penetrable rainforest " +
      "when entered; the revisitable Terrarium Garden unlock is its later, " +
      "tended state.");
    addTags(r, "terrarium");
  });
  touch("scene-terrarium-terrarium", (r) => {
    appendNote(r,
      `${TERRARIUM_MARKER}: first-entry Step inside the Terrarium Region — ` +
      "the rainforest is initially virtually penetrable; following the " +
      "fireflies to the garden gate is the way through.");
    addTags(r, "terrarium");
  });
  touch("zone-heart-seed-house", (r) => {
    appendNote(r,
      `${TERRARIUM_MARKER}: the terrarium under glass sits in this Region ` +
      "(Kafka House / Lab), but entering it crosses into the Terrarium " +
      "Region — initially a virtually penetrable rainforest. The Region " +
      "beyond is not “Organ Zones”; it is the Terrarium.");
    addTags(r, "terrarium");
  });
  touch("area-inside-the-heart", (r) => {
    appendNote(r,
      `${TERRARIUM_MARKER}: Tiny Planet Regions are Kafka House, Terrarium ` +
      "(not “Organ Zones” — initially a virtually penetrable rainforest " +
      "when entered), Reef/Memories and Finale.");
    addTags(r, "terrarium");
  });
  touch("item-terrarium-garden", (r) => {
    appendNote(r,
      `${TERRARIUM_MARKER}: the garden she revisits is the later, tended ` +
      "state of the Terrarium — on first entry (Stage 3A, shrunk from the " +
      "Lab) it is a virtually penetrable rainforest, not yet a garden.");
    addTags(r, "terrarium");
  });
  touch("scene-terrarium-garden-revisit", (r) => {
    appendNote(r,
      `${TERRARIUM_MARKER}: revisits land in the Terrarium Region's tended ` +
      "garden state — the same rainforest that was virtually penetrable " +
      "on first entry.");
    addTags(r, "terrarium");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${TERRARIUM_MARKER} applied: the Region is the Terrarium, not the ` +
      `Organ Zones (${renamed} records' geography/prose renamed; Terrarium ` +
      "Rainforest Place + Stage 3A moved into the Terrarium Region, entered " +
      "shrunk from the Kafka House Lab). Initially a virtually penetrable " +
      "rainforest when entered; the revisitable Terrarium Garden is its " +
      `later, tended state. ${updated} records updated — Atlas only, ILY ` +
      "runtime unchanged."
    : `${TERRARIUM_MARKER} already in the data (Region = Terrarium, not ` +
      "Organ Zones; initially a virtually penetrable rainforest when " +
      "entered); Atlas only.";
  return { records, added: 0, updated, renamed, summary };
}
