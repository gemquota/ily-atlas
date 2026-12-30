/* ILY vD:0.19.23 (2026-12-30), relayed by Dayne for Atlas:
 * "ball bonus hoops47% shrink20 both gone20 flat.25 no
 * shimmer, Prism Lens5 reveal tree/values icon border,
 * Wonderland90 psychedelic between rainforest Caldera."
 *
 * Grounded in ILY source at build time (vD:0.19.23 in
 * server/src/sync.ts):
 * - client/src/bouncyDot.ts: the ball is a bonus extra,
 *   never the earner. Once it unlocks (pops out at progress
 *   14), tapping it 10 times rotates two big hoops in from
 *   off screen (1.1s entrance), each 47% of screen width
 *   across at first, tilted -18/+18 degrees in front of the
 *   room, side by side above the midline (x 0.255/0.745 W,
 *   y 0.30 H, ellipse ry 0.32 rx, gentle bob). Catch and
 *   throw the ball through a hoop: that hoop glows and
 *   disappears and cannot score again. Through both, the
 *   ball itself disappears for 20s (dot tapping earns as
 *   normal meanwhile), then returns and the cycle repeats
 *   with hoops 20% smaller each cycle (x0.8, x0.64, ...).
 *   Flat bonus only: +0.25 progress per hoop, +0.12 direct
 *   hit on the other dot, no combo/streak/Shimmer credit —
 *   tapping the dot stays how progress and Shimmer are
 *   earned. This supersedes the vD:0.19.22 three-hoop
 *   awards (lit 2.70 / unlit 1.80 / dot 1.80).
 *   Verified by running ballHoops(390, 844): diameter
 *   183.3px = 47% of 390, cycle 1 diameter 146.64 (x0.8),
 *   rotations -18/+18 degrees.
 * - client/src/Upgrades.tsx + server/src/upgrades.ts:
 *   renamed just "Prism". The Lens is the centre upgrade,
 *   cost 5 Shimmer. Before the Lens only each branch's
 *   next talent is visible (next-only tree); fitting the
 *   Lens turns the Prism into a lens — lens icon (aperture
 *   rings) and gold aperture border, pill/panel renamed
 *   Lens — revealing the whole talent tree and the value
 *   every tap earns (award, bonus %, Shimmer credit).
 *   Lens tier persists with the other tiers; owner reset
 *   refunds it with the rest.
 * - client/src/Rainforest.tsx + App.tsx: Wonderland is a
 *   psychedelic tapper stage (total 90) between the
 *   Terrarium Rainforest (120) and Caldera Minima (90):
 *   segments down the rabbit hole (0) / the mad tea party
 *   (30) / the queen's garden (60), target a Cheshire
 *   grin (eyes + toothy smile fading in and out), hue-
 *   cycling spiral + warped checker floor + mushroom
 *   silhouettes + drifting cards; same rings/bonus/Prism/
 *   Shimmer systems. Rainforest completion routes into
 *   Wonderland ("The clearing tilts: down the rabbit hole
 *   into Wonderland"), Wonderland completion into Caldera
 *   ("The grin fades..."); anyone already into Caldera is
 *   grandfathered past it. Progress persisted server-side
 *   (houseJourney.wonderlandProgress) + localStorage.
 *   In Atlas this lands on the Alice in Wonderland World
 *   records (Stage AW.1, between Terrarium and Caldera):
 *   World/Region/Stage/Place move planned-proposed ->
 *   implemented-unverified; the Cheshire Grin item name
 *   stays Atlas-proposed (ILY's stage object is
 *   "Wonderland", its target the grin — no collectible
 *   item record is claimed).
 * No moto pass was reported, so nothing here is
 * implemented-live. Pure + idempotent; marker-guarded,
 * field caps kept. */
import type { SpecRec, SpecEdge } from "./changeSpec";

export const UPDATE_MARKER_01923 = "ILY update vD:0.19.23 (2026-12-30)";

const BALL =
  "Ball is a bonus extra, never the earner: tap the " +
  "unlocked ball 10 times and two big hoops rotate in " +
  "from off screen (1.1s), each 47% of screen width " +
  "across, tilted -18/+18 degrees in front of the room, " +
  "side by side above the midline. Throw the ball " +
  "through a hoop and it glows and disappears (cannot " +
  "score again); through both and the ball itself is " +
  "gone 20s while dot tapping earns as normal, then it " +
  "returns and repeats with hoops 20% smaller each cycle " +
  "(x0.8, x0.64, ...). Flat bonus only: +0.25 progress " +
  "per hoop, +0.12 direct hit on the other dot, no " +
  "combo/streak/Shimmer — tapping the dot stays how " +
  "progress and Shimmer are earned. Supersedes the " +
  "vD:0.19.22 three-hoop awards (lit 2.70 / unlit 1.80 / " +
  "dot 1.80).";
const PRISM =
  "Renamed just Prism. The Lens is the centre upgrade " +
  "(5 Shimmer): before it, only each branch's next talent " +
  "shows (next-only tree); fitting the Lens turns the " +
  "Prism into a lens — lens icon (aperture rings), gold " +
  "aperture border, pill/panel renamed Lens — revealing " +
  "the whole talent tree and the value every tap earns " +
  "(award, bonus %, Shimmer credit).";
const WONDERLAND =
  "Wonderland is implemented in ILY as a psychedelic " +
  "tapper (total 90) between the Terrarium Rainforest " +
  "(120) and Caldera Minima (90): down the rabbit hole " +
  "(0) / the mad tea party (30) / the queen's garden " +
  "(60), target a Cheshire grin fading in and out, " +
  "hue-cycling spiral, warped checker floor, mushrooms, " +
  "drifting cards; same rings/bonus/Prism/Shimmer. " +
  "Rainforest completion routes in ('The clearing " +
  "tilts: down the rabbit hole into Wonderland'), " +
  "completion routes on to Caldera ('The grin fades'); " +
  "anyone already into Caldera is grandfathered past " +
  "it. Progress persisted server-side + localStorage.";
const SHORT_NOTE =
  "ILY vD:0.19.23: ball bonus hoops 47% width, shrink " +
  "20%/cycle, both scored = ball gone 20s, flat +0.25/" +
  "hoop, no Shimmer; Prism Lens 5 reveals tree + earning " +
  "values, lens icon/gold border; Wonderland 90 " +
  "psychedelic tapper between rainforest and Caldera.";
const VERIFICATION =
  "ILY vD:0.19.23 ball bonus hoops / Prism Lens / " +
  "Wonderland tapper recorded from ILY source " +
  "(bouncyDot/Upgrades/upgrades/Rainforest/App); hoop " +
  "geometry verified by running ballHoops. Moto checks " +
  "still owed. Not live.";

export const UPDATE_01923 = {
  version: "vD:0.19.23",
  ballBonus: {
    role: "bonus extra, never the primary earner; dot " +
      "tapping earns progress + Shimmer",
    tapsToAppear: 10,
    hoopCount: 2,
    hoopWidthFraction: 0.47,
    entranceSeconds: 1.1,
    entrance: "rotate in from off screen, settle tilted " +
      "in front of the room, gentle bob",
    restTiltDeg: [-18, 18],
    restXFraction: [0.255, 0.745],
    restYFraction: 0.3,
    ellipseRyOverRx: 0.32,
    scoredHoop: "glows and disappears; cannot score again",
    bothScored: "ball disappears, dot tapping earns as normal",
    ballGoneSeconds: 20,
    shrinkPerCycle: 0.8,
    shrinkPercentPerCycle: 20,
    cycleScales: [1, 0.8, 0.64, 0.512],
    awards: { hoop: 0.25, directDotHit: 0.12 },
    flatBonus: true,
    shimmerCredit: false,
    comboStreakCredit: false,
    supersedes01922: "three hoops lit 2.70 / unlit 1.80 / " +
      "dot 1.80 replaced by two hoops flat 0.25 / dot 0.12",
  },
  prismLens: {
    name: "Prism (just Prism; Lens once fitted)",
    lensCostShimmer: 5,
    lensPosition: "centre of the talent tree",
    beforeLens: "next-only tree — only each branch's next " +
      "talent visible",
    afterLens: "whole talent tree revealed + earning " +
      "values shown (award, bonus %, Shimmer credit)",
    icon: "lens icon (aperture rings) replaces prism glyph",
    border: "gold aperture border on pill/panel/centre node",
    persists: "Lens tier persists with the branch tiers; " +
      "owner reset refunds it",
  },
  wonderland: {
    total: 90,
    between: "Terrarium Rainforest (120) and Caldera " +
      "Minima (90)",
    segments: [
      { id: "rabbit-hole", label: "down the rabbit hole", from: 0 },
      { id: "tea-party", label: "the mad tea party", from: 30 },
      { id: "queens-garden", label: "the queen's garden", from: 60 },
    ],
    target: "cheshire grin",
    visuals: "psychedelic: hue-cycling spiral, warped " +
      "checker floor, mushroom silhouettes, drifting " +
      "cards, grin eyes + toothy smile fading in and out",
    systems: "same rings/bonus/Prism/Shimmer as the other " +
      "tappers",
    entryNotice: "The clearing tilts: down the rabbit " +
      "hole into Wonderland.",
    exitNotice: "The grin fades: Caldera Minima, a " +
      "microscopic volcano world.",
    grandfathered: "anyone already into Caldera is routed " +
      "past Wonderland",
    persistence: "server houseJourney.wonderlandProgress " +
      "+ localStorage ily-wonderland-progress",
    atlasStage: "stage-alice-in-wonderland (AW.1)",
    status: "implemented-unverified (moto owed, not live)",
  },
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary",
  text: string) {
  if (r[field].includes("vD:0.19.23")) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags)
    if (!r.tags.includes(t) && r.tags.length < 40) r.tags.push(t);
}
function setExtra(r: SpecRec, key: string, value: unknown) {
  if (JSON.stringify(r.extra[key]) !== JSON.stringify(value))
    r.extra[key] = value;
}

export interface Update01923Report {
  records: SpecRec[]; edges: SpecEdge[]; added: number;
  updated: number; summary: string; checks: string[];
}

export function applyIlyUpdate01923ToData(
  input: SpecRec[], inputEdges: SpecEdge[] = [],
): Update01923Report {
  const records = input.map((r) => ({ ...r, tags: [...r.tags],
    extra: { ...r.extra } }));
  const edges = inputEdges.map((e) => ({ ...e }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // Ball/orb: bonus hoops replace the 0.19.22 throw awards.
  touch("scene-listening-room-orb", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary", `${UPDATE_MARKER_01923}: ${BALL}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.23", "ball-bonus-hoops");
  });
  // Rings: hoop bonus is flat, outside the ring economy.
  touch("mech-accuracy-rings", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: ball hoop bonus is flat ` +
      `+0.25/hoop (+0.12 direct dot hit), no bonus ` +
      `multiplier, no combo/streak/Shimmer credit — ` +
      `outside the ring economy; dot tapping stays the ` +
      `earner. Supersedes vD:0.19.22 lit 2.70 / unlit ` +
      `1.80 / dot 1.80.`);
    addTags(r, "vd-0.19.23", "ball-bonus-hoops");
  });
  // Prism: just Prism; Lens 5 reveals tree + values.
  touch("system-shimmer-prism", (r) => {
    if (r.title.startsWith("Shimmer Prism"))
      r.title = "Prism — hidden rainbow sparkle unlock, " +
        "Lens (5) reveals tree + earning values";
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary", `${UPDATE_MARKER_01923}: ${PRISM}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.23", "prism-lens");
  });
  // Opening Stage carries ball + Prism.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: ${BALL} ${PRISM}`);
    addTags(r, "vd-0.19.23", "ball-bonus-hoops", "prism-lens");
  });
  // World/Region short form.
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "update01923", UPDATE_01923);
      appendField(r, "summary", SHORT_NOTE);
      addTags(r, "vd-0.19.23", "ball-bonus-hoops", "prism-lens");
    });
  }
  // Wonderland: Alice World records are implemented in ILY
  // now (psychedelic tapper 90), moto-unverified, not live.
  for (const id of ["area-alice-in-wonderland",
    "zone-alice-in-wonderland", "stage-alice-in-wonderland",
    "dest-alice-rabbit-hole"]) {
    touch(id, (r) => {
      if (r.status === "planned-proposed")
        r.status = "implemented-unverified";
      setExtra(r, "update01923", UPDATE_01923);
      appendField(r, "summary",
        `${UPDATE_MARKER_01923}: ${WONDERLAND}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.23", "wonderland-tapper",
        "psychedelic");
    });
  }
  // Cheshire Grin item: name stays Atlas-proposed.
  touch("item-alice-cheshire-grin", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: in ILY the Wonderland stage ` +
      `object is "Wonderland" and its tapper target is ` +
      `the Cheshire grin; no collectible item is claimed, ` +
      `so this item name stays Atlas-proposed for Dayne ` +
      `to confirm or rename.`);
    addTags(r, "vd-0.19.23", "wonderland-tapper");
  });
  // Doorway Step + neighbouring stages.
  touch("scene-wonderland-expansion", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: the doorway now opens into ` +
      `the implemented Wonderland tapper (90, psychedelic) ` +
      `between the rainforest and Caldera Minima.`);
    addTags(r, "vd-0.19.23", "wonderland-tapper");
  });
  touch("stage-3a-terrarium-wonderland", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: chain is rainforest (120) ` +
      `-> Wonderland (90, psychedelic tapper) -> Caldera ` +
      `Minima (90); rainforest completion routes into ` +
      `Wonderland unless Caldera is already entered.`);
    addTags(r, "vd-0.19.23", "wonderland-tapper");
  });
  touch("area-pw-nano-volcano", (r) => {
    setExtra(r, "update01923", UPDATE_01923);
    appendField(r, "summary",
      `${UPDATE_MARKER_01923}: Caldera Minima is reached ` +
      `from Wonderland (90 psychedelic tapper after the ` +
      `rainforest); players already in Caldera are ` +
      `grandfathered past Wonderland.`);
    addTags(r, "vd-0.19.23", "wonderland-tapper");
  });
  // Dev version note bumps 0.19.22 -> 0.19.23.
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (["vD:0.19.17", "vD:0.19.18", "vD:0.19.19",
      "vD:0.19.20", "vD:0.19.21", "vD:0.19.22"]
      .includes(String(r.extra.ilyDevVersion)))
      r.extra.ilyDevVersion = "vD:0.19.23";
    appendField(r, "summary", SHORT_NOTE);
    addTags(r, "vd-0.19.23");
  });
  // Moto checklist grows.
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01923}: moto checklist grows — ` +
      `ball bonus hoops (10 taps to appear, 47% width, ` +
      `throw through both, ball gone 20s, 20% smaller ` +
      `repeat, flat +0.25 no Shimmer), Prism Lens (5, ` +
      `next-only tree before, full tree + earning values ` +
      `+ lens icon/gold border after), Wonderland 90 ` +
      `psychedelic tapper between rainforest and Caldera ` +
      `(grin target, hue cycling FPS/look) on moto g57. ` +
      `Live status stays blocked until this pass.`);
    addTags(r, "vd-0.19.23");
  });

  // Chain edges into/out of Wonderland are implemented now.
  let edgesUpdated = 0;
  for (const e of edges) {
    if (["e-chain-terrarium-alice", "e-chain-alice-caldera",
      "e-alice-doorway-expansion"].includes(e.id)
      && e.status === "planned-proposed") {
      e.status = "implemented-unverified";
      if (!e.label.includes("vD:0.19.23"))
        e.label = `${e.label.replace(/ \(planned\)$/, "")} ` +
          `(implemented vD:0.19.23, moto owed)`.slice(0, 300);
      edgesUpdated++;
    }
  }

  const updated = updatedIds.size + edgesUpdated;
  const prism = byId.get("system-shimmer-prism");
  const aliceStage = byId.get("stage-alice-in-wonderland");
  const checks = [
    `update01923 extra on orb/rings/prism/stage/world/` +
      `region/alice: ` +
      `${["scene-listening-room-orb", "mech-accuracy-rings",
        "system-shimmer-prism", "stage-1-opening-approach",
        "area-dark-room", "zone-dark-room",
        "stage-alice-in-wonderland"]
        .every((id) => !!byId.get(id)?.extra.update01923)}`,
    `ball bonus: 10 taps, 2 hoops 47% width, shrink ` +
      `20%/cycle, both scored ball gone 20s, flat ` +
      `+0.25/hoop +0.12 dot, no Shimmer`,
    `Prism Lens 5 reveals tree + earning values, lens ` +
      `icon/gold border (title: ${prism?.title})`,
    `Wonderland 90 psychedelic between rainforest and ` +
      `Caldera (AW.1 status: ${aliceStage?.status})`,
  ];
  const summary = updated
    ? `${UPDATE_MARKER_01923} recorded in Atlas: ball is ` +
      `a bonus extra — tap it 10 times, two hoops rotate ` +
      `in at 47% of screen width each (tilted -18/+18), ` +
      `throw through both (each glows and disappears), ` +
      `ball gone 20s, repeat with hoops 20% smaller each ` +
      `cycle; flat +0.25/hoop (+0.12 direct dot hit), no ` +
      `Shimmer, dot tapping stays the earner (supersedes ` +
      `vD:0.19.22 lit 2.70 / unlit 1.80). Prism renamed ` +
      `just Prism; Lens centre upgrade (5 Shimmer) — ` +
      `next-only tree until fitted, then lens icon + gold ` +
      `aperture border, full tree + earning values ` +
      `revealed. Wonderland 90 psychedelic tapper between ` +
      `the Terrarium Rainforest (120) and Caldera Minima ` +
      `(90) — rabbit hole / tea party / queen's garden, ` +
      `Cheshire grin target; Alice World records now ` +
      `implemented-unverified, Cheshire Grin item name ` +
      `still Atlas-proposed. ${updated} records/edges ` +
      `updated. Nothing implemented-live; moto checks ` +
      `owed. Atlas only — ILY runtime unchanged.`
    : `${UPDATE_MARKER_01923} already recorded, no changes ` +
      `(ball bonus hoops 47% shrink 20% both gone 20s flat ` +
      `0.25 no Shimmer, Prism Lens 5 reveal tree/values ` +
      `icon border, Wonderland 90 psychedelic between ` +
      `rainforest and Caldera).`;
  return { records, edges, added: 0, updated, summary, checks };
}
