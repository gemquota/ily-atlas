/* ILY vD:0.19.21 (2026-12-30), relayed by Dayne for Atlas:
 * "ceilings +200/100 zero +300/200 max, base1.80/.66/.30/.12
 * avg.69/1.07/1.43/2.00 ref186, hold throw ball at other."
 *
 * Grounded in ILY source at build time (vD:0.19.21 in
 * server/src/sync.ts):
 * - client/src/approachTarget.ts: soft CEILINGS replace the
 *   vD:0.19.20 uncapped soft caps. Each bonus system saturates
 *   exponentially: percent = round(ceiling x (1 - e^(-raw/tau))).
 *   Zero upgrades core ceilings sum to +200% roaming (bounce
 *   hit) / +100% late (no bounce): bounce 100 + bar 34 +
 *   frozen 33 + charge 33. Max Prism doubles bar/frozen/charge
 *   ceilings (68/66/66) and reaches every ceiling faster:
 *   +300% roaming / +200% late. Astral signs and lamp heat
 *   still stack up to +10% each on top where they apply.
 *   award = base x (1 + bonus%/100) x milestone, hundredths;
 *   milestones x1.25/x1.5/x2 at streak 50/100/200 unchanged
 *   (still do not mint Shimmer). Base 1.80/0.66/0.30/0.12
 *   (diameters 1.5/26/50.5/75%, keyboard 0.60, outside 0;
 *   0.60x old flat 3/1.1/0.5/0.2). Zero-upgrade taus/examples:
 *   bounce ceiling 100 tau 35 consecutive hits (+3% first,
 *   +25% at 10, +44% at 20, +76% at 50; 0 on miss/outside
 *   roaming); bar 34 tau 90 (+14% at 50 units, +28% full 160,
 *   overflow streak taps past 160); frozen 33 tau 6 scoring
 *   satellites (+5% first, +19% at 5, +27% at 10; drawn cap
 *   5/6); charge 33 tau 150 above 1 (+11% at charge 60,
 *   +21% at 150, +29% at 300). Sustained first-ring avg
 *   0.69/1.07/1.43/2.00 per tap over 10/100/200/400 (bonus
 *   +10/+71/+89/+99% on those taps; verified by running
 *   approachSustainedAverages); reference run 186 taps vs
 *   241.1 old flat (~129 at max Prism; approachReferenceRun).
 * - server/src/upgrades.ts: Shimmer recalibrated to 1.50
 *   bonus-progress per Shimmer (was 1.00), bullseye flat drop
 *   0.15 credit = 0.10 Shimmer, first 5-Shimmer tier ~tap 33,
 *   full fresh 340 approach ~67 Shimmer. Prism tiers raise
 *   ceilings partway at II (bar 51, frozen/charge 50) and
 *   shrink taus (bounce 35->25->18, bar 90->70->45, frozen
 *   6->4.5->3, charge 150->110->75).
 * - client/src/bouncyDot.ts + Intro.tsx: catch and throw the
 *   roaming ball at the other dot. Press on/near the ball
 *   (grab radius max(36px, hit-radius x orb radius)); holding
 *   160ms or dragging 14px grabs it (quick release stays a
 *   normal tap), ball follows the finger clamped on screen
 *   with a dotted aim line to the other dot + ring, hint
 *   "throw it at the other dot". Release flings with finger
 *   velocity (max 2600px/s; >=140px/s counts as thrown, slower
 *   just drops); thrown flight has gravity + light drag,
 *   wall/ceiling bounces, may cross the midline, landing on
 *   the floor ends the throw. Direct hit on the other dot
 *   (hit radius max(26px, 1.4x orb radius)) bounces back and
 *   scores one tap centred on the ball (bullseye base, bounce
 *   hit counts), hint "direct hit"; release click suppressed
 *   so a throw never also scores as a tap. Roaming phase
 *   only, not under reduced motion. Aria: "Tap the bouncing
 *   dot, or hold and throw it at the other dot".
 * No moto pass was reported, so Dark World / The Dark Room /
 * Transit 0 stay implemented-unverified, NOT live.
 * Pure + idempotent; marker-guarded, field caps kept. */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01921 = "ILY update vD:0.19.21 (2026-12-30)";

const CEILINGS =
  "Soft ceilings replace the vD:0.19.20 uncapped soft caps: " +
  "each bonus saturates exponentially, percent = " +
  "round(ceiling x (1 - e^(-raw/tau))). Zero upgrades core " +
  "ceilings +200% roaming (bounce hit) / +100% late (no " +
  "bounce) = bounce 100 + bar 34 + frozen 33 + charge 33; " +
  "max Prism +300% / +200% (bar/frozen/charge ceilings " +
  "double to 68/66/66, taus shrink). Signs/lamp +10% each " +
  "stack on top where they apply. award = base x " +
  "(1 + bonus%/100) x milestone, hundredths; milestones " +
  "x1.25/x1.5/x2 at streak 50/100/200 unchanged, still " +
  "not minting Shimmer. Base 1.80/0.66/0.30/0.12 " +
  "(diameters 1.5/26/50.5/75%, keyboard 0.60, outside 0; " +
  "0.60x old flat). Zero taus: bounce 35 hits (+3% first, " +
  "+25% at 10, +44% at 20, +76% at 50; 0 on miss), bar 90 " +
  "units (+14% at 50, +28% full 160 + overflow), frozen 6 " +
  "scoring satellites (+5% first, +19% at 5, +27% at 10), " +
  "charge 150 above 1 (+11% at 60, +21% at 150, +29% at " +
  "300). Sustained first-ring avg 0.69/1.07/1.43/2.00 per " +
  "tap at 10/100/200/400 (bonus +10/+71/+89/+99%); " +
  "reference run 186 taps vs 241.1 old flat (~129 max " +
  "Prism). Shimmer recalibrated 1.50 bonus-progress each " +
  "(was 1.00; bullseye drop 0.15 credit = 0.10 Shimmer, " +
  "first tier ~tap 33, fresh 340 run ~67 Shimmer).";
const THROW =
  "Hold throw ball at other: press on/near the roaming " +
  "ball, hold 160ms or drag 14px to catch it (quick " +
  "release stays a normal tap); held ball follows the " +
  "finger clamped on screen, dotted aim line to the other " +
  "dot + ring, hint \"throw it at the other dot\". Release " +
  "flings with finger velocity (max 2600px/s; >=140px/s " +
  "thrown, slower drops); thrown flight gravity + light " +
  "drag, wall/ceiling bounces, may cross the midline, " +
  "floor landing ends the throw. Direct hit on the other " +
  "dot (hit radius max(26px, 1.4x orb radius)) bounces " +
  "back and scores one tap centred on the ball (bullseye " +
  "base, bounce hit counts), hint \"direct hit\"; release " +
  "click suppressed so a throw never also scores as a tap. " +
  "Roaming phase only, not under reduced motion.";
const BLOCKERS =
  "Status unchanged, NOT implemented-live: no moto pass " +
  "reported with vD:0.19.21, moto checks still owed.";
const SHORT_NOTE =
  "ILY vD:0.19.21: ceilings +200/100 zero, +300/200 max " +
  "Prism, base 1.80/.66/.30/.12, avg .69/1.07/1.43/2.00 " +
  "at 10/100/200/400, reference 186, hold throw ball at " +
  "other dot.";
const VERIFICATION =
  "ILY vD:0.19.21 ceilings/throw recorded from ILY source " +
  "(approachTarget/upgrades/bouncyDot/Intro); averages + " +
  "reference verified by running the model. Moto checks " +
  "still owed. Not live.";

export const SOFT_CEILING_01921 = {
  version: "vD:0.19.21",
  supersedes: "vD:0.19.20 uncapped soft caps",
  formula: "percent = round(ceiling x (1 - e^(-raw/tau))); " +
    "award = base x (1 + bonus%/100) x milestone, hundredths",
  ceilingsZeroUpgrades: { roamingPercent: 200, latePercent: 100,
    bounce: 100, bar: 34, frozen: 33, charge: 33 },
  ceilingsMaxPrism: { roamingPercent: 300, latePercent: 200,
    bounce: 100, bar: 68, frozen: 66, charge: 66 },
  ceilingsTierII: { bar: 51, frozen: 50, charge: 50 },
  taus: { bounceHits: [35, 25, 18], barUnits: [90, 70, 45],
    frozenSatellites: [6, 4.5, 3], chargeAbove1: [150, 110, 75] },
  examplesZeroUpgrades: {
    bounce: { firstHit: 3, hits10: 25, hits20: 44, hits50: 76 },
    bar: { units50: 14, full160: 28 },
    frozen: { first: 5, at5: 19, at10: 27 },
    charge: { at60: 11, at150: 21, at300: 29 },
  },
  signsLampStackPercentEach: 10,
  baseAwards: { bullseye: 1.8, ring1: 0.66, ring2: 0.3,
    ring3: 0.12, keyboard: 0.6, outside: 0,
    diametersPct: [1.5, 26, 50.5, 75], scaleVsOldFlat: 0.6 },
  milestones: [
    { streakTaps: 50, multiplier: 1.25 },
    { streakTaps: 100, multiplier: 1.5 },
    { streakTaps: 200, multiplier: 2 },
  ],
  milestoneMintsShimmer: false,
  sustainedFirstRingAvg: [
    { taps: 10, avgPerTap: 0.69, bonusPercent: 10 },
    { taps: 100, avgPerTap: 1.07, bonusPercent: 71 },
    { taps: 200, avgPerTap: 1.43, bonusPercent: 89 },
    { taps: 400, avgPerTap: 2.0, bonusPercent: 99 },
  ],
  referenceRunTaps: 186,
  referenceOldFlatTaps: 241.1,
  referenceMaxPrismTapsApprox: 129,
  shimmer: { bonusProgressPerShimmer: 1.5, was: 1.0,
    bullseyeDropCredit: 0.15, bullseyeDropShimmer: 0.1,
    firstTierTapApprox: 33, freshRunShimmerApprox: 67 },
  throwBall: {
    grabHoldMs: 160, grabDragPx: 14,
    grabRadius: "max(36px, hit-radius multiplier x orb radius)",
    quickRelease: "normal tap",
    held: "follows finger clamped on screen; dotted aim " +
      "line to other dot + ring; hint \"throw it at the other dot\"",
    throwMaxSpeedPxPerSec: 2600, thrownMinSpeedPxPerSec: 140,
    slowRelease: "drops, normal roaming resumes",
    flight: "gravity + light drag, wall/ceiling bounces, " +
      "may cross midline, floor landing ends throw",
    hitRadius: "max(26px, 1.4x orb radius)",
    directHit: "bounces back, scores one tap centred on " +
      "ball (bullseye base, bounce hit counts), hint \"direct hit\"",
    releaseClickSuppressed: true,
    roamingPhaseOnly: true, reducedMotion: false,
  },
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary",
  text: string) {
  if (r[field].includes("vD:0.19.21")) return;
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

export interface Update01921Report {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyIlyUpdate01921ToData(input: SpecRec[]): Update01921Report {
  const records = input.map((r) => ({ ...r, tags: [...r.tags],
    extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };
  const note = `${UPDATE_MARKER_01921}: ${CEILINGS}`;

  // Rings carry the base awards + ceilings.
  touch("mech-accuracy-rings", (r) => {
    if (r.title.includes("base 2.07/0.76/0.35/0.14"))
      r.title = "◎ Target rings — 4, diameters 1.5/26/50.5/75%, " +
        "base 1.80/0.66/0.30/0.12 ceilings +200/100 zero " +
        "+300/200 max (owner toggle)";
    setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
    appendField(r, "summary", note);
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.21", "soft-ceilings");
  });
  // Charge/frozen/bounce ceilings: ripple + combo records.
  for (const id of ["mech-tap-ripples", "state-combo"]) {
    touch(id, (r) => {
      setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
      appendField(r, "summary", note);
      appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.21", "soft-ceilings");
    });
  }
  // Pacing averages + reference run + throw on opening Stage.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
    appendField(r, "summary", `${note} ${THROW}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.21", "soft-ceilings", "throw-ball");
  });
  // Catch-and-throw on the orb scene.
  touch("scene-listening-room-orb", (r) => {
    setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
    appendField(r, "summary",
      `${UPDATE_MARKER_01921}: ${THROW}`);
    appendField(r, "notes",
      `${UPDATE_MARKER_01921}: ${THROW} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.21", "throw-ball");
  });
  // Max-Prism ceilings + Shimmer recalibration.
  touch("system-shimmer-prism", (r) => {
    setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
    appendField(r, "summary", note);
    appendField(r, "notes",
      `${UPDATE_MARKER_01921}: max Prism ceilings +300% ` +
      `roaming / +200% late (bar/frozen/charge 68/66/66, ` +
      `taus shrink); Shimmer 1.50 bonus-progress each.`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.21", "soft-ceilings");
  });
  // World/Region short form (notes are at cap; summary carries it).
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "softCeiling01921", SOFT_CEILING_01921);
      appendField(r, "summary", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.21", "soft-ceilings");
    });
  }
  // Dev version note bumps 0.19.20 -> 0.19.21.
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (["vD:0.19.17", "vD:0.19.18", "vD:0.19.19", "vD:0.19.20"]
      .includes(String(r.extra.ilyDevVersion)))
      r.extra.ilyDevVersion = "vD:0.19.21";
    appendField(r, "summary", SHORT_NOTE);
    appendField(r, "notes", `${SHORT_NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.21");
  });
  // Moto checklist grows.
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01921}: moto checklist grows — ` +
      `ceiling bonus feel (+200/100 zero, +300/200 max), ` +
      `hold-to-catch (160ms/drag) + throw at other dot ` +
      `aim/flight/direct-hit scoring on moto g57. Dark ` +
      `World live status stays blocked until this pass.`);
    addTags(r, "vd-0.19.21");
  });

  const updated = updatedIds.size;
  const rings = byId.get("mech-accuracy-rings");
  const orb = byId.get("scene-listening-room-orb");
  const prism = byId.get("system-shimmer-prism");
  const checks = [
    `soft ceilings on rings/ripples/combo/stage/orb/prism: ` +
      `${["mech-accuracy-rings", "mech-tap-ripples", "state-combo",
        "stage-1-opening-approach", "scene-listening-room-orb",
        "system-shimmer-prism"]
        .every((id) => !!byId.get(id)?.extra.softCeiling01921)}`,
    `ceilings +200/100 zero, +300/200 max; base ` +
      `1.80/.66/.30/.12, avg .69/1.07/1.43/2.00 at ` +
      `10/100/200/400, reference 186 (rings title: ${rings?.title})`,
    `throw ball at other: grab 160ms/14px, max 2600px/s, ` +
      `direct hit scores bullseye+bounce (orb tagged: ` +
      `${orb?.tags.includes("throw-ball")})`,
    `Shimmer 1.50 bonus-progress each; prism record ` +
      `present: ${!!prism}`,
  ];
  const summary = updated
    ? `${UPDATE_MARKER_01921} recorded in Atlas: soft ` +
      `ceilings +200% roaming / +100% late zero upgrades, ` +
      `+300% / +200% max Prism (exponential saturation, ` +
      `vD:0.19.20 uncapped soft caps superseded), base ` +
      `1.80/0.66/0.30/0.12, sustained avg 0.69/1.07/1.43/` +
      `2.00 at 10/100/200/400, reference 186 taps vs 241.1 ` +
      `old flat, Shimmer 1.50 bonus-progress each, hold ` +
      `throw ball at other dot (catch 160ms/drag 14px, ` +
      `fling max 2600px/s, direct hit scores bullseye + ` +
      `bounce). ${updated} records updated. First world ` +
      `stays implemented-unverified (not live); moto ` +
      `checks owed. Atlas only — ILY runtime unchanged.`
    : `${UPDATE_MARKER_01921} already recorded, no changes ` +
      `(ceilings +200/100 zero +300/200 max, base ` +
      `1.80/.66/.30/.12, avg .69/1.07/1.43/2.00, ` +
      `reference 186, hold throw ball at other).`;
  return { records, added: 0, updated, summary, checks };
}
