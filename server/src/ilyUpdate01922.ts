/* ILY vD:0.19.22 (2026-12-30), relayed by Dayne for Atlas:
 * "dot0.9px pop14 full96 perspective hoops lit2.70
 * unlit/dot1.80 Prism hidden rainbow sparkle unlock talent
 * tree prism."
 *
 * Grounded in ILY source at build time (vD:0.19.22 in
 * server/src/sync.ts):
 * - client/src/bouncyDot.ts: smaller slower initial dot.
 *   Start radius 0.9px (about half the previous 1.75), red,
 *   pinking with growth; pops out as the roaming ball at
 *   progress 14 (was 6), still tiny there (growth 0.16,
 *   ~4px radius on a 390px phone); full orb size + full
 *   pink at progress 96 (verified by running
 *   bouncyDotGrowth: 0.16 at 14, 1 at 96), just before the
 *   return/merge at 98-130.
 * - Ball perspective (bouncyDotDepthScale): largest near
 *   the floor x1.14 at 0.82H, true size x1.00 at the centre
 *   line 0.46H, x0.62 at 0.12H, x0.55 at the ceiling;
 *   hops shrink rising, swell landing, high throws recede.
 * - Three hoops above the midline are now the throw target
 *   that matters (ballHoops: x 0.19/0.52/0.81 W, y
 *   0.315/0.205/0.315 H, centre higher + smaller/further,
 *   ellipse ry = 0.3 rx, bobbing out of phase, lit hoop
 *   1.1x larger, rainbow glow/pulse). Through the lit hoop
 *   base 2.70 (half again a bullseye), unlit hoop 1.80,
 *   direct hit on the other dot 1.80 (bullseye base +
 *   bounce hit) — hoops pay more. One score per throw;
 *   path crossing interpolated (no tunnelling), net catches
 *   (vx x0.35, fall steadies), rim clip deflects; lit hoop
 *   moves on (index+1 mod 3) after every hoop score; hints
 *   "throw it through the lit hoop" / "through the lit
 *   hoop" / "through a hoop" / "direct hit — hoops pay
 *   more"; aria "hold and throw it through a hoop".
 *   Roaming phase only, not under reduced motion.
 * - client/src/Upgrades.tsx + server unlockPrism: Prism
 *   hidden at first — no pill, no panel, nothing. Once the
 *   first Shimmer gathers (balance >= 1), one extra-bright
 *   rainbow sparkle appears among the shimmers (hue-cycling
 *   halo + orbiting sparkles, top-right, aria "Tap the
 *   extra bright rainbow sparkle"); tapping it unlocks the
 *   Prism (persisted server-side, prism_unlocked, journal-
 *   logged once, idempotent; legacy rows with a socketed
 *   tier or lifetime >= 5 stay unlocked) and opens the
 *   talent tree: six branches from a central prism, three
 *   icon nodes each (radii 30/58/84%), alternate outer
 *   nodes joined into two triangles — a prism, icons only,
 *   tap a node for detail; buys blocked while hidden
 *   ("Find the rainbow sparkle first"). After unlock the
 *   Shimmer pill shows balance/meter/tiers. Owner dev
 *   reset re-hides the Prism.
 * No moto pass was reported, so Dark World / The Dark Room /
 * Transit 0 stay implemented-unverified, NOT live.
 * Pure + idempotent; marker-guarded, field caps kept. */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01922 = "ILY update vD:0.19.22 (2026-12-30)";

const DOT =
  "Smaller slower initial dot: start radius 0.9px (about " +
  "half the previous 1.75), red, pinking with growth; " +
  "pops out as the roaming ball at progress 14 (was 6), " +
  "still tiny there (growth 0.16, ~4px radius on a 390px " +
  "phone); keeps growing slowly through the roam, full " +
  "orb size + full pink at progress 96, just before the " +
  "return/merge at 98-130.";
const HOOPS =
  "Ball perspective + hoops: depth scale x1.14 near the " +
  "floor (0.82H), x1.00 at the centre line (0.46H), " +
  "x0.62 at 0.12H, x0.55 at the ceiling — hops shrink " +
  "rising, swell landing, high throws recede. Three " +
  "hoops float above the midline (x 0.19/0.52/0.81, y " +
  "0.315/0.205/0.315, centre higher + smaller/further, " +
  "ellipse ry 0.3rx, bobbing out of phase, lit hoop 1.1x " +
  "larger with rainbow glow/pulse) and are the throw " +
  "target that matters: through the lit hoop base 2.70 " +
  "(half again a bullseye), unlit hoop 1.80, direct hit " +
  "on the other dot 1.80 (bullseye base + bounce hit). " +
  "One score per throw, crossing interpolated (no " +
  "tunnelling), net catches, rim clip deflects; lit hoop " +
  "moves on after every hoop score. Roaming only, not " +
  "under reduced motion.";
const PRISM =
  "Prism hidden behind a rainbow sparkle: no pill, no " +
  "panel, nothing until the first Shimmer gathers " +
  "(balance >= 1), then one extra-bright rainbow sparkle " +
  "among the shimmers (hue-cycling halo + orbiting " +
  "sparkles); tapping it unlocks the Prism (persisted " +
  "server-side, journal-logged once, idempotent; legacy " +
  "socketed-tier / lifetime >= 5 rows stay unlocked) and " +
  "opens the prism talent tree — six branches from a " +
  "central prism, three icon nodes each (radii " +
  "30/58/84%), alternate outer nodes joined into two " +
  "triangles, icons only, tap a node for detail. Buys " +
  "blocked while hidden; owner dev reset re-hides it.";
export const BLOCKERS =
  "Status unchanged, NOT implemented-live: no moto pass " +
  "reported with vD:0.19.22, moto checks still owed.";
const SHORT_NOTE =
  "ILY vD:0.19.22: dot 0.9px, pop 14, full 96; ball " +
  "perspective + three hoops lit 2.70 / unlit 1.80 / dot " +
  "1.80; Prism hidden, rainbow sparkle unlock, prism " +
  "talent tree.";
const VERIFICATION =
  "ILY vD:0.19.22 dot/perspective/hoops/Prism recorded " +
  "from ILY source (bouncyDot/Intro/Upgrades/unlockPrism); " +
  "growth + depth verified by running the model. Moto " +
  "checks still owed. Not live.";

export const UPDATE_01922 = {
  version: "vD:0.19.22",
  dot: {
    startRadiusPx: 0.9, wasRadiusPx: 1.75,
    popOutProgress: 14, wasPopOutProgress: 6,
    growthAtPop: 0.16, radiusAtPop390PxApprox: 4,
    fullGrowthProgress: 96, returnMergeProgress: [98, 130],
    colour: "red at start, pinking with growth, full pink at full size",
  },
  perspective: {
    depthScale: [
      { heightFraction: 0.82, scale: 1.14 },
      { heightFraction: 0.46, scale: 1.0 },
      { heightFraction: 0.12, scale: 0.62 },
      { heightFraction: 0, scale: 0.55 },
    ],
    feel: "largest near floor; hops shrink rising, swell " +
      "landing; high throws recede",
  },
  hoops: {
    count: 3,
    spots: [
      { xFraction: 0.19, yFraction: 0.315, depth: 1 },
      { xFraction: 0.52, yFraction: 0.205, depth: 0.82 },
      { xFraction: 0.81, yFraction: 0.315, depth: 1 },
    ],
    ellipseRyOverRx: 0.3, litScale: 1.1,
    bobbing: "gently, out of phase",
    awards: { litHoop: 2.7, unlitHoop: 1.8, directDotHit: 1.8 },
    litVsBullseye: "half again a bullseye (1.80)",
    oneScorePerThrow: true,
    crossing: "interpolated, no tunnelling; net catches " +
      "(vx x0.35, fall steadies); rim clip deflects",
    litMovesOn: "index+1 mod 3 after every hoop score",
    hints: ["throw it through the lit hoop",
      "through the lit hoop", "through a hoop",
      "direct hit — hoops pay more"],
    roamingPhaseOnly: true, reducedMotion: false,
  },
  prism: {
    hiddenAtFirst: "no pill, no panel, nothing",
    sparkleAppearsWhen: "first Shimmer gathered (balance >= 1)",
    sparkle: "one extra-bright rainbow sparkle among the " +
      "shimmers, hue-cycling halo + orbiting sparkles, " +
      "aria \"Tap the extra bright rainbow sparkle\"",
    unlock: "tap sparkle; persisted server-side " +
      "(prism_unlocked), journal-logged once, idempotent; " +
      "legacy socketed tier or lifetime >= 5 stays unlocked",
    buysWhileHidden: "blocked — find the rainbow sparkle first",
    talentTree: {
      shape: "prism: six branches from a central prism, " +
        "alternate outer nodes joined into two triangles",
      branches: 6, tiersPerBranch: 3, totalNodes: 18,
      nodeRadiiPercent: [30, 58, 84],
      presentation: "icons only, tap a node for detail",
    },
    afterUnlock: "Shimmer pill shows balance / meter / tiers",
    devReset: "owner reset re-hides the Prism",
  },
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary",
  text: string) {
  if (r[field].includes("vD:0.19.22")) return;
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

export interface Update01922Report {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyIlyUpdate01922ToData(input: SpecRec[]): Update01922Report {
  const records = input.map((r) => ({ ...r, tags: [...r.tags],
    extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // First dot: 0.9px, pop 14, full 96.
  touch("scene-red-dot-circle", (r) => {
    if (r.title.includes("full ~87"))
      r.title = "Tiny circle — first dot 0.9px red→pink, " +
        "pops out 14, full ~96";
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary", `${UPDATE_MARKER_01922}: ${DOT}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.22", "first-dot-0.9px");
  });
  // Orb/ball: perspective + hoops are the throw target.
  touch("scene-listening-room-orb", (r) => {
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary", `${UPDATE_MARKER_01922}: ${HOOPS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.22", "throw-hoops", "perspective-ball");
  });
  // Rings: hoop awards priced against the bullseye base.
  touch("mech-accuracy-rings", (r) => {
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary",
      `${UPDATE_MARKER_01922}: throw awards vs bullseye ` +
      `base 1.80 — lit hoop 2.70 (half again), unlit hoop ` +
      `1.80, direct dot hit 1.80.`);
    addTags(r, "vd-0.19.22", "throw-hoops");
  });
  // Prism: hidden, rainbow sparkle unlock, talent tree.
  touch("system-shimmer-prism", (r) => {
    if (r.title === "Shimmer Prism upgrades (6 branches × 3 tiers)")
      r.title = "Shimmer Prism — hidden rainbow sparkle " +
        "unlock, prism talent tree (6×3)";
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary", `${UPDATE_MARKER_01922}: ${PRISM}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.22", "hidden-prism", "rainbow-sparkle",
      "talent-tree");
  });
  // Shimmers: the extra-bright one is the unlock.
  touch("mech-rainbow-sparkles", (r) => {
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary",
      `${UPDATE_MARKER_01922}: once the first Shimmer ` +
      `gathers, one extra-bright rainbow sparkle stands ` +
      `out among the shimmers; tapping it unlocks the ` +
      `hidden Prism and opens its talent tree.`);
    addTags(r, "vd-0.19.22", "rainbow-sparkle");
  });
  // Opening Stage carries the whole update.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "update01922", UPDATE_01922);
    appendField(r, "summary",
      `${UPDATE_MARKER_01922}: ${DOT} ${HOOPS} ${PRISM}`);
    addTags(r, "vd-0.19.22", "throw-hoops", "hidden-prism");
  });
  // World/Region short form (notes are at cap; summary carries it).
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "update01922", UPDATE_01922);
      appendField(r, "summary", SHORT_NOTE);
      addTags(r, "vd-0.19.22", "throw-hoops", "hidden-prism");
    });
  }
  // Dev version note bumps 0.19.21 -> 0.19.22.
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (["vD:0.19.17", "vD:0.19.18", "vD:0.19.19",
      "vD:0.19.20", "vD:0.19.21"]
      .includes(String(r.extra.ilyDevVersion)))
      r.extra.ilyDevVersion = "vD:0.19.22";
    appendField(r, "summary", SHORT_NOTE);
    addTags(r, "vd-0.19.22");
  });
  // Moto checklist grows.
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01922}: moto checklist grows — ` +
      `0.9px dot legibility + pop at 14 / full at 96, ball ` +
      `perspective feel, hoop throws (lit 2.70 / unlit ` +
      `1.80 / dot 1.80, lit moves on), hidden Prism ` +
      `rainbow sparkle discoverability + talent-tree tap ` +
      `targets on moto g57. Dark World live status stays ` +
      `blocked until this pass.`);
    addTags(r, "vd-0.19.22");
  });

  const updated = updatedIds.size;
  const dot = byId.get("scene-red-dot-circle");
  const orb = byId.get("scene-listening-room-orb");
  const prism = byId.get("system-shimmer-prism");
  const checks = [
    `update01922 extra on dot/orb/rings/prism/shimmers/` +
      `stage/world/region: ` +
      `${["scene-red-dot-circle", "scene-listening-room-orb",
        "mech-accuracy-rings", "system-shimmer-prism",
        "mech-rainbow-sparkles", "stage-1-opening-approach",
        "area-dark-room", "zone-dark-room"]
        .every((id) => !!byId.get(id)?.extra.update01922)}`,
    `dot 0.9px pop 14 full 96 (title: ${dot?.title})`,
    `perspective x1.14 floor / x1.00 centre / x0.62 high / ` +
      `x0.55 ceiling; hoops lit 2.70 unlit 1.80 dot 1.80 ` +
      `(orb tagged: ${orb?.tags.includes("throw-hoops")})`,
    `Prism hidden, rainbow sparkle unlock at first ` +
      `Shimmer, prism talent tree 6x3 (title: ${prism?.title})`,
  ];
  const summary = updated
    ? `${UPDATE_MARKER_01922} recorded in Atlas: initial ` +
      `dot 0.9px red, pops out at progress 14 (~4px), full ` +
      `orb + pink at 96; ball perspective (x1.14 floor, ` +
      `x1.00 centre, x0.62 high, x0.55 ceiling) with three ` +
      `hoops as the throw target — lit 2.70, unlit 1.80, ` +
      `direct dot hit 1.80, lit hoop moves on after a ` +
      `score; Prism hidden until the first Shimmer, one ` +
      `extra-bright rainbow sparkle unlocks it (persisted) ` +
      `into the prism talent tree (6 branches x 3 icon ` +
      `nodes, two triangles). ${updated} records updated. ` +
      `First world stays implemented-unverified (not ` +
      `live); moto checks owed. Atlas only — ILY runtime ` +
      `unchanged.`
    : `${UPDATE_MARKER_01922} already recorded, no changes ` +
      `(dot 0.9px pop 14 full 96, perspective hoops lit ` +
      `2.70 unlit/dot 1.80, Prism hidden rainbow sparkle ` +
      `unlock talent tree prism).`;
  return { records, added: 0, updated, summary, checks };
}
