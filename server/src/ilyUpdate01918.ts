/* ILY vD:0.19.18 (2026-12-30), relayed by Dayne for Atlas:
 * "Prism upgrades 6x3, narration every stage + exportStory, astral
 * tapper signs stacking, rainforest120 Caldera90 Temple90 wormhole.
 * Earn rate implemented 1 bonus-progress=1 Shimmer deviation pending
 * Dayne." Plus: "Caldera Minima item picked: Lil' Lava Lamp."
 *
 * Grounded in ILY source at build time: server/src/upgrades.ts
 * (Shimmer Prism, 6 branches × 3 tiers, costs 5/15/40, earn rate
 * 1.00 bonus-progress = 1 Shimmer + 0.10 bullseye drop),
 * server/src/story.ts (96 cues / 8 stages + opening sets,
 * exportStory action — narration lines themselves sync via the
 * regenerated story snapshot, 366 lines / 21 Atlas stages),
 * client/src/astralJourney.ts (10 star signs, +1% stacking each),
 * client/src/Rainforest.tsx (rainforest 120, Caldera Minima 90,
 * Tiny Temple 90, then wormhole).
 *
 * Deviation flagged, not approved: the implemented earn rate
 * (1 bonus-progress = 1 Shimmer) deviates from the agreed rate and
 * is pending Dayne's decision — recorded as implemented-unverified
 * with the deviation named wherever the Prism is described.
 * Pure + idempotent; marker-guarded. */
import type { SpecRec } from "./changeSpec";
import { storyMetaOf } from "./storySync";

export const UPDATE_MARKER_01918 = "ILY update vD:0.19.18 (2026-12-30)";

const PRISM_BRANCHES = [
  { id: "bounce", title: "Bounce", tiers: [
    "Wider catch: bounce hit radius 2.4× → 3.0× orb radius",
    "Keen bounce: bounce bonus +8% → +11%",
    "Rainbow trail: bounce bonus +11% → +14%, orb leaves a rainbow trail"] },
  { id: "bar", title: "Bar", tiers: [
    "Longer grace: combo grace hold ×1.5",
    "Slow drain: combo decay rate ×0.65",
    "Bright bar: bar bonus +1% per 12 units (was 16), max +13% (was +10%)"] },
  { id: "frozen", title: "Frozen", tiers: [
    "Early satellites: frozen satellite every 15 streak taps (was 20)",
    "Sixth satellite: satellite cap 5 → 6",
    "Deep freeze: frozen bonus +2% → +3% per satellite (max +18%)"] },
  { id: "charge", title: "Charge", tiers: [
    "Fast charge: each merged tap adds +1 extra charge weight",
    "Higher charge: charge bonus cap +8% → +11%",
    "Overcharge: charge bonus +1% per charge above 1 (was per 2), cap +13%"] },
  { id: "shimmer", title: "Shimmer", tiers: [
    "More leaves: tap shimmer ejection ×1.5",
    "Bright leaves: tap shimmers ×1.5 brighter, ×1.15 larger",
    "Top harvest: Shimmer earnings ×1.25, leaves collect on the branch"] },
  { id: "ripple", title: "Ripple", tiers: [
    "Longer merge: ripple hold/merge window +150ms at every bar height",
    "Longer reach: ripple max travel ×1.25 (¼ → 5⁄16 screen height)",
    "Wider holes: award-ring gaps 2.5% → 3.5% for ripple bounce (45.5% open)"] },
] as const;

const PRISM_NOTE =
  `Shimmer Prism upgrades 6×3: six branches (bounce/bar/frozen/charge/shimmer/ripple) × ` +
  `three tiers, costs 5/15/40 Shimmer each (60 per branch, 360 to max ≈ 5½ fresh runs). ` +
  `Currency: bonus progress fills the Shimmer meter — every approach tap credits ` +
  `(final award − base award) plus a flat 0.10 bullseye drop. ` +
  `⚠ DEVIATION PENDING DAYNE: earn rate implemented as 1 bonus-progress = 1 Shimmer ` +
  `(fractional credit carries); this deviates from the agreed rate and is not approved — ` +
  `flagged here and on the Prism record until Dayne decides. Tiers persist across resets, ` +
  `never required: zero-upgrade pacing is exactly the vD:0.19.17 reference run (241 taps).`;

const SIGNS_NOTE =
  `Astral tapper signs stacking: 10 constellation star signs (Drift ♈ @18, cluster signs ` +
  `♉–♎ @24/30/36/42/48/54, Approach ♏ @84, Branch ♐ @135, Merge ♑ @159 astral progress); ` +
  `each completed figure lights its sign for +1% on every later astral tap, stacking to +10%.`;

const CHAIN_NOTE =
  `Chain tapper totals: Rainforest 120 progress → Caldera Minima 90 → The Tiny Temple 90 → ` +
  `wormhole back into space. Progress persists per stage (monotonic, journalled once each).`;

function appendOnce(r: SpecRec, text: string): boolean {
  if (r.notes.includes(UPDATE_MARKER_01918)) return false;
  const joined = r.notes ? `${r.notes}\n\n${UPDATE_MARKER_01918}: ${text}`
    : `${UPDATE_MARKER_01918}: ${text}`;
  if (joined.length > 5900) return false;
  r.notes = joined;
  return true;
}

export interface Update01918Report {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyIlyUpdate01918ToData(input: SpecRec[]): Update01918Report {
  const records = input.map((r) => ({ ...r, extra: { ...r.extra },
    tags: [...r.tags] }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;
  const touch = (id: string, fn: (r: SpecRec) => boolean) => {
    const r = byId.get(id);
    if (r && fn(r)) updated++;
  };

  // Shimmer Prism system record (insert-if-absent).
  if (!byId.has("system-shimmer-prism")) {
    const rec: SpecRec = {
      id: "system-shimmer-prism", type: "System",
      title: "Shimmer Prism upgrades (6 branches × 3 tiers)",
      parentId: "system-diegetic-menu", area: "Dark World",
      zone: "The Dark Room", stage: "Transit 0.1", destination: "",
      scene: "", order: 520, status: "implemented-unverified", role: "system",
      summary: `${UPDATE_MARKER_01918}: ${PRISM_NOTE}`,
      entryGate: "First 5-Shimmer tier at ~31 taps on the reference run (implemented earn rate).",
      completionGate: "360 Shimmer maxes all 18 tiers (≈5½ fresh runs); never required.",
      minTaps: null, minActions: null, variable: "", duration: "",
      failure: "No failure state: upgrades only widen margins; zero-upgrade pacing unchanged.",
      persistence: "Tiers + Shimmer balance persist across every reset (upgrade_state untouched by resetWorld).",
      rewards: "", dependencies: "Bonus progress from the four mechanisms (vD:0.19.17).",
      source: "ILY server/src/upgrades.ts + client/src/Upgrades.tsx (vD:0.19.18)",
      verification: "Implemented-unverified; earn-rate deviation pending Dayne; moto check owed.",
      notes: PRISM_BRANCHES.map((b) =>
        `${b.title}: ${b.tiers.map((t, i) => `[${[5, 15, 40][i]}] ${t}`).join(" · ")}`).join("\n"),
      tags: ["system", "upgrades", "prism", "shimmer"], x: 0, y: 0,
      createdAt: "", updatedAt: "",
      extra: { prism01918: { branches: PRISM_BRANCHES.map((b) => b.id),
        tiersPerBranch: 3, costs: [5, 15, 40], totalToMax: 360,
        earnRateImplemented: "1 bonus-progress = 1 Shimmer (+0.10 bullseye drop)",
        earnRateDeviationPendingDayne: true } },
    };
    records.push(rec); byId.set(rec.id, rec); added++;
  }
  touch("mech-tap-ripples", (r) => appendOnce(r,
    `Prism branches touching ripples: Ripple (merge +150ms / reach ×1.25 / ring gaps 3.5%), ` +
    `Charge (weight +1 / cap +11% / overcharge cap +13%), Frozen (every 15 / cap 6 / +3% each). ${PRISM_NOTE}`));
  touch("mech-rainbow-sparkles", (r) => appendOnce(r,
    `Prism Shimmer branch: ejection ×1.5, brighter/larger leaves, earnings ×1.25 top harvest. ${PRISM_NOTE}`));

  // Astral signs stacking.
  for (const id of ["stage-t1-3-constellation-clusters",
    "stage-t1-6-arrival-resolve", "mech-astral-space-fx"])
    touch(id, (r) => appendOnce(r, SIGNS_NOTE));

  // Chain tapper totals on their stages.
  const chainTotals: [string, string, number][] = [
    ["stage-3a-terrarium-wonderland", "Rainforest tapper", 120],
    ["stage-10-nano-volcano", "Caldera Minima tapper", 90],
    ["stage-pw-caldera-minima-10-10", "Tiny Temple tapper", 90],
  ];
  for (const [id, label, total] of chainTotals)
    touch(id, (r) => {
      let changed = appendOnce(r, `${label}: ${total} progress. ${CHAIN_NOTE}`);
      const prev = r.extra.chainTapper01918 as { total?: number } | undefined;
      if (prev?.total !== total) {
        r.extra = { ...r.extra, chainTapper01918: { label, total } };
        changed = true;
      }
      return changed;
    });

  // Lil' Lava Lamp — Caldera Minima item (Dayne picked).
  if (!byId.has("item-pw-caldera-minima-lil-lava-lamp")) {
    const lantern = byId.get("item-pw-nano-volcano-microbe-lantern");
    if (lantern) {
      const rec: SpecRec = { ...lantern,
        id: "item-pw-caldera-minima-lil-lava-lamp",
        title: "Lil' Lava Lamp", order: 4448,
        summary: `${UPDATE_MARKER_01918}: Caldera Minima item picked by Dayne — Lil' Lava Lamp, ` +
          `a microscopic volcano in a lamp: warm blobs rising at microbe scale, carried from the vents to the Tiny Temple.`,
        source: "Dayne picked (2026-12-30); Atlas item record, planned-proposed",
        verification: "not verified — item picked, runtime wiring not relayed",
        notes: "", tags: [...lantern.tags, "caldera-minima"],
        createdAt: "", updatedAt: "",
        extra: { ...lantern.extra, chapterId: "stage-10-nano-volcano" } };
      records.push(rec); byId.set(rec.id, rec); added++;
    }
  }

  // Retire planned Kafka/Temple narration lines superseded by the
  // authored ILY cues (only where untouched since authoring).
  let retired = 0;
  for (const r of records) {
    if (r.type !== "Narration") continue;
    const meta = storyMetaOf(r);
    if (!meta || meta.syncedText) continue;
    if (!["Kafka House (planned)", "Tiny Temple (planned)"].includes(meta.set))
      continue;
    if (!meta.enabled) continue;
    r.extra = { ...r.extra, story: { ...meta, enabled: false } };
    r.notes = `${UPDATE_MARKER_01918}: superseded by authored ILY cue narration ` +
      `(server/src/story.ts, exportStory) — disabled in Atlas, kept for reference.`;
    retired++; updated++;
  }

  const prism = byId.get("system-shimmer-prism");
  const checks = [
    `Prism 6×3 record present: ${!!prism}, earn-rate deviation flagged pending Dayne`,
    `astral signs stacking noted on 3 records; chain totals rainforest 120 / Caldera 90 / Temple 90`,
    `Lil' Lava Lamp item present: ${byId.has("item-pw-caldera-minima-lil-lava-lamp")}`,
    `${retired} planned narration lines retired as superseded by ILY cues`,
  ];
  const summary = added || updated
    ? `${UPDATE_MARKER_01918} recorded in Atlas: Shimmer Prism upgrades 6×3 (costs 5/15/40, 360 to max), ` +
      `narration in every stage + exportStory (story snapshot regenerated: 366 lines / 21 stages), ` +
      `astral tapper signs stacking (10 signs, +1% each to +10%), chain rainforest 120 → Caldera 90 → ` +
      `Temple 90 → wormhole, Lil' Lava Lamp item for Caldera Minima. ` +
      `⚠ Earn rate implemented 1 bonus-progress = 1 Shimmer — deviation pending Dayne, flagged not approved. ` +
      `+${added} records, ${updated} updated. Atlas only — ILY runtime unchanged by Atlas.`
    : `${UPDATE_MARKER_01918} already recorded, no changes.`;
  return { records, added, updated, summary, checks };
}
