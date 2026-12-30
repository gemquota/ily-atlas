/* ILY vD:0.19.20 (2026-12-30), relayed by Dayne for Atlas:
 * "soft caps milestones base2.07/.76/.35/.14 avg
 * .81/1.05/1.36/2.00 at10/100/200/400, reference195, flash off
 * bounce0/1/2/3, Prism all layers."
 *
 * Grounded in ILY source at build time (vD:0.19.20 in
 * server/src/sync.ts; 0.19.19 was Lil' Lava Lamp, already
 * recorded with vD:0.19.18):
 * - client/src/approachTarget.ts: soft-cap scaling replaces the
 *   vD:0.19.17 hard caps (max 36 superseded — no maximum bonus).
 *   award = base × (1 + bonus%/100) × milestone, to hundredths.
 *   Base awards 2.07/0.76/0.35/0.14 (diameters 1.5/26/50.5/75%,
 *   keyboard 0.69, outside 0; 0.6885× the old flat 3/1.1/0.5/0.2).
 *   Bounce +8% on a target hit +1% per 10 consecutive hits,
 *   uncapped, 0 on miss. Border bar +1% per 16 units to +10% at
 *   a full 160, then +1% per 20 streak taps past 160, uncapped.
 *   Frozen +2% per scoring satellite, uncapped (only drawn cap 5).
 *   Charge +1% per 2 above 1 to the +8% knee at charge 17, then
 *   diminishing sqrt returns (30/60/300/1200 → +10/+12/+19/+32%).
 *   Streak milestones ×1.25/×1.5/×2 at 50/100/200; the milestone
 *   multiplier does not mint Shimmer. Sustained first-ring
 *   averages 0.81/1.05/1.36/2.00 per tap over 10/100/200/400
 *   (verified by running approachSustainedAverages); reference
 *   run ~195 taps vs 241.1 old flat (approachReferenceRun:
 *   newTaps 195, oldTaps 241.09). Astral signs (+10%) and lamp
 *   heat (+10%) stay bounded by their own systems.
 * - client/src/approachParticles.ts: flashProbability always 0 —
 *   no screen flash on tap (the 100/50/25/12.5/0% decay is gone).
 * - client/src/bouncyDot.ts bouncyDotTapReaction: ball bounce
 *   reaction 0 at ≥3× radius, ×1 at 2×, ×2 tapping the ball
 *   (≤1×), ×3 in the centre 10% (≤0.1×), linear between anchors.
 * - client/src/Upgrades.tsx + server/src/upgrades.ts: the Prism
 *   applies and Shimmer earns in every tapper layer — dark room,
 *   astral plane, rainforest, Caldera Minima, Tiny Temple;
 *   branches raise rates/knees/visual caps, no maximum bonus.
 *   The vD:0.19.18 earn-rate deviation stays pending Dayne —
 *   not resolved by this update.
 * No moto pass was reported, so Dark World / The Dark Room /
 * Transit 0 stay implemented-unverified, NOT ✅.
 * Pure + idempotent; marker-guarded, field caps kept. */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01920 = "ILY update vD:0.19.20 (2026-12-30)";

const SOFT_CAPS =
  "Soft caps + milestones replace the vD:0.19.17 hard caps " +
  "(max 36 superseded — no maximum bonus): award = base × " +
  "(1 + bonus%/100) × milestone, to hundredths. Base " +
  "2.07/0.76/0.35/0.14 (diameters 1.5/26/50.5/75%, keyboard " +
  "0.69, outside 0). Bounce +8% hit +1% per 10 consecutive " +
  "hits uncapped; bar +1%/16 units to +10% at 160 then " +
  "+1% per 20 streak taps past 160 uncapped; frozen +2% " +
  "each scoring uncapped (5 drawn); charge +1% per 2 above " +
  "1 to +8% knee at 17 then diminishing sqrt returns. " +
  "Milestones ×1.25/×1.5/×2 at streak 50/100/200 (does not " +
  "mint Shimmer). Sustained first-ring avg 0.81/1.05/1.36/" +
  "2.00 per tap at 10/100/200/400; reference run 195 taps " +
  "vs 241.1 old flat.";
const FLASH_OFF =
  "Flash off: no screen flash on tap — flashProbability " +
  "always 0; the 100/50/25/12.5/0% tap-flash decay is gone.";
const BOUNCE_REACTION =
  "Ball bounce reaction by tap distance: 0 at ≥3× radius " +
  "(no reaction), ×1 at 2×, ×2 tapping the ball (≤1×), " +
  "×3 in the centre 10% (≤0.1×), linear between anchors.";
const PRISM_LAYERS =
  "Prism all layers: Shimmer Prism upgrades apply and " +
  "Shimmer earns in every tapper layer — dark room, astral " +
  "plane, rainforest, Caldera Minima, Tiny Temple. Branches " +
  "raise rates/knees/visual caps under soft caps; no maximum " +
  "bonus. Earn-rate deviation (1 bonus-progress = 1 Shimmer) " +
  "still pending Dayne, not approved.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: no moto pass " +
  "reported with vD:0.19.20, moto checks still owed.";
const SHORT_NOTE =
  "ILY vD:0.19.20: soft caps + milestones, base " +
  "2.07/.76/.35/.14, avg .81/1.05/1.36/2.00 at " +
  "10/100/200/400, reference 195, flash off, bounce " +
  "0/1/2/3, Prism all layers.";
const VERIFICATION =
  "ILY vD:0.19.20 soft caps/milestones recorded from ILY " +
  "source (approachTarget/approachParticles/bouncyDot/" +
  "Upgrades); averages + reference verified by running the " +
  "model. Moto checks still owed. Not ✅.";

export const SOFT_CAP_01920 = {
  version: "vD:0.19.20",
  supersedes: "vD:0.19.17 hard caps (max 36) — no maximum bonus",
  formula: "award = base × (1 + bonus%/100) × milestone, hundredths",
  baseAwards: { bullseye: 2.07, ring1: 0.76, ring2: 0.35,
    ring3: 0.14, keyboard: 0.69, outside: 0,
    diametersPct: [1.5, 26, 50.5, 75], scaleVsOldFlat: 0.6885 },
  bounce: { hitPercent: 8, percentPerConsecutiveHits: 1,
    consecutiveHitsPerPercent: 10, uncapped: true, missPercent: 0 },
  bar: { percentPerUnits: 1, unitsPerPercent: 16,
    fullAtUnits: 160, fullPercent: 10,
    overflowPercentPerStreakTapsPast160: 20, uncapped: true },
  frozen: { percentEach: 2, perStreakTaps: 20,
    scoringUncapped: true, drawnCap: 5 },
  charge: { percentPerChargeAbove1: 1, chargePerPercent: 2,
    kneePercent: 8, kneeAtCharge: 17,
    pastKnee: "diminishing sqrt returns",
    examples: { "30": 10, "60": 12, "300": 19, "1200": 32 } },
  milestones: [
    { streakTaps: 50, multiplier: 1.25 },
    { streakTaps: 100, multiplier: 1.5 },
    { streakTaps: 200, multiplier: 2 },
  ],
  milestoneMintsShimmer: false,
  maxBonusPercent: null,
  sustainedFirstRingAvg: [
    { taps: 10, avgPerTap: 0.81 },
    { taps: 100, avgPerTap: 1.05 },
    { taps: 200, avgPerTap: 1.36 },
    { taps: 400, avgPerTap: 2.0 },
  ],
  referenceRunTaps: 195,
  referenceOldFlatTaps: 241.1,
  flash: { enabled: false, probability: 0,
    wasDecayPct: [100, 50, 25, 12.5, 0] },
  ballBounceReaction: [
    { at: ">=3x radius", reaction: 0 },
    { at: "2x radius", reaction: 1 },
    { at: "<=1x radius (tapping the ball)", reaction: 2 },
    { at: "<=0.1x radius (centre 10%)", reaction: 3 },
  ],
  prismLayers: ["dark room", "astral plane", "rainforest",
    "Caldera Minima", "Tiny Temple"],
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary",
  text: string) {
  if (r[field].includes("vD:0.19.20")) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
function setExtra(r: SpecRec, key: string, value: unknown) {
  if (JSON.stringify(r.extra[key]) !== JSON.stringify(value))
    r.extra[key] = value;
}

export interface Update01920Report {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyIlyUpdate01920ToData(input: SpecRec[]): Update01920Report {
  const records = input.map((r) => ({ ...r, tags: [...r.tags],
    extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };
  const note = `${UPDATE_MARKER_01920}: ${SOFT_CAPS}`;

  // Rings carry the base awards.
  touch("mech-accuracy-rings", (r) => {
    if (r.title.includes("awards +3…+0.2"))
      r.title = "◎ Target rings — 4, diameters 1.5/26/50.5/75%, " +
        "base 2.07/0.76/0.35/0.14 soft-cap milestones (owner toggle)";
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary", note);
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "soft-caps", "milestones");
  });
  // Charge knee + frozen scoring + bounce hits: ripple record.
  touch("mech-tap-ripples", (r) => {
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary", note);
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "soft-caps", "milestones");
  });
  // Bar overflow + frozen + milestones: combo record.
  touch("state-combo", (r) => {
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary", note);
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "soft-caps", "milestones");
  });
  // Pacing averages + reference run on the opening Stage.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary", note);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "soft-caps", "milestones");
  });
  // Flash off.
  touch("mech-tap-flash", (r) => {
    if (r.title === "Tap flash chance 100/50/25/12.5/0%")
      r.title = "Tap flash OFF — no screen flash on tap " +
        "(was 100/50/25/12.5/0%)";
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary", `${UPDATE_MARKER_01920}: ${FLASH_OFF}`);
    appendField(r, "notes", `${UPDATE_MARKER_01920}: ${FLASH_OFF} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "flash-off");
  });
  // Ball bounce reaction 0/1/2/3 on the orb scene.
  touch("scene-listening-room-orb", (r) => {
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary",
      `${UPDATE_MARKER_01920}: ${BOUNCE_REACTION}`);
    appendField(r, "notes",
      `${UPDATE_MARKER_01920}: ${BOUNCE_REACTION} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "bounce-reaction");
  });
  // Prism in all tapper layers.
  touch("system-shimmer-prism", (r) => {
    setExtra(r, "softCap01920", SOFT_CAP_01920);
    appendField(r, "summary",
      `${UPDATE_MARKER_01920}: ${PRISM_LAYERS} ${SOFT_CAPS}`);
    appendField(r, "notes",
      `${UPDATE_MARKER_01920}: ${PRISM_LAYERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20", "soft-caps", "prism-all-layers");
  });
  for (const id of ["mech-astral-space-fx",
    "stage-3a-terrarium-wonderland", "stage-10-nano-volcano",
    "stage-pw-caldera-minima-10-10"]) {
    touch(id, (r) => {
      setExtra(r, "prismAllLayers01920",
        { version: "vD:0.19.20", layers: SOFT_CAP_01920.prismLayers });
      appendField(r, "notes",
        `${UPDATE_MARKER_01920}: ${PRISM_LAYERS}`);
      addTags(r, "vd-0.19.20", "prism-all-layers");
      // Status deliberately untouched pending audit/moto.
    });
  }
  // World/Region short form (notes are at cap; summary carries it).
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "softCap01920", SOFT_CAP_01920);
      appendField(r, "summary", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.20", "soft-caps");
    });
  }
  // Dev version note bumps 0.19.17/18/19 → 0.19.20.
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (["vD:0.19.17", "vD:0.19.18", "vD:0.19.19"]
      .includes(String(r.extra.ilyDevVersion)))
      r.extra.ilyDevVersion = "vD:0.19.20";
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.20");
  });
  // Moto checklist grows.
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01920}: moto checklist grows — soft-cap ` +
      `bonus/milestone feel, flash off, ball bounce 0/1/2/3 ` +
      `reaction, Prism in astral/rainforest/Caldera/Temple ` +
      `layers. Dark World ✅ stays blocked until this pass.`);
    addTags(r, "vd-0.19.20");
  });

  const updated = updatedIds.size;
  const rings = byId.get("mech-accuracy-rings");
  const flash = byId.get("mech-tap-flash");
  const prism = byId.get("system-shimmer-prism");
  const checks = [
    `soft caps on rings/ripples/combo/stage/prism: ` +
      `${["mech-accuracy-rings", "mech-tap-ripples", "state-combo",
        "stage-1-opening-approach", "system-shimmer-prism"]
        .every((id) => !!byId.get(id)?.extra.softCap01920)}`,
    `base 2.07/0.76/0.35/0.14, avg .81/1.05/1.36/2.00 at ` +
      `10/100/200/400, reference 195 (rings title: ${rings?.title})`,
    `flash off: ${flash?.title}`,
    `Prism layers: ${SOFT_CAP_01920.prismLayers.join(", ")}; ` +
      `prism record present: ${!!prism}`,
  ];
  const summary = updated
    ? `${UPDATE_MARKER_01920} recorded in Atlas: soft caps + ` +
      `milestones (×1.25/×1.5/×2 at 50/100/200, no maximum ` +
      `bonus, vD:0.19.17 max-36 hard cap superseded), base ` +
      `2.07/0.76/0.35/0.14, sustained avg 0.81/1.05/1.36/2.00 ` +
      `at 10/100/200/400, reference 195 taps vs 241.1 old flat, ` +
      `flash off, ball bounce reaction 0/1/2/3, Prism + Shimmer ` +
      `in all tapper layers (dark room, astral, rainforest, ` +
      `Caldera Minima, Tiny Temple). ${updated} records updated. ` +
      `First world stays implemented-unverified (not ✅); moto ` +
      `checks owed; earn-rate deviation still pending Dayne. ` +
      `Atlas only — ILY runtime unchanged by Atlas.`
    : `${UPDATE_MARKER_01920} already recorded, no changes ` +
      `(soft caps/milestones, base 2.07/.76/.35/.14, avg ` +
      `.81/1.05/1.36/2.00, reference 195, flash off, bounce ` +
      `0/1/2/3, Prism all layers).`;
  return { records, added: 0, updated, summary, checks };
}
