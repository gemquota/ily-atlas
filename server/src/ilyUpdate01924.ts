/* ILY vD:0.19.24 (2026-12-30), relayed by Dayne for Atlas:
 * "instructions removed orbit dot36/tap hoops top
 * perspective slow, streak Lens only Lens dev default
 * owner."
 *
 * Grounded in ILY source at build time (vD:0.19.24 in
 * server/src/sync.ts):
 * - client/src/Intro.tsx + bouncyDot.ts: no approach
 *   instruction text anywhere — the dot, the orbiting glow
 *   and the hoops say it visually (ball-gone countdown
 *   stays in state/aria only, nothing on screen). A little
 *   glowing dot orbits the ball (faint circle, brighter
 *   travelled arc, pulsing glow dot starting at the top),
 *   stepping 10% of a circle = 36 degrees per counted ball
 *   tap, easing to each step; ten taps complete exactly
 *   one orbit and rotate the hoops in; the orbit resets
 *   each cycle. This replaces the vD:0.19.23 plain
 *   tap-count summon with a visible orbit counter.
 * - Hoops now sit at the very top: ballHoops rest centre
 *   y = vertical extent + 18px, so the tilted ring's top
 *   edge is just on screen (18px from the top; verified by
 *   running ballHoops(390, 844, bob off): centre y 57.75,
 *   top edge 18, x 0.255/0.745 W, diameter 183.3px = 47%
 *   of width, tilt -18/+18 degrees). Supersedes the
 *   vD:0.19.23 rest position above the midline (y 0.30 H).
 *   Entrance (1.1s rotate-in), shrink 20%/cycle, flat
 *   +0.25/hoop +0.12 dot, ball gone 20s all carry forward.
 * - Perspective slows the thrown ball, not just shrinks
 *   it: apparent-time scale = the same depth factor as
 *   drawn size (bouncyDotPerspectiveTimeScale =
 *   bouncyDotDepthScale) — x0.55 at the ceiling, x0.62 at
 *   0.12H, x1.00 at the centre line 0.46H, x1.14 at the
 *   floor 0.82H (verified by running the model). Velocity
 *   and gravity both scale, so throw reach is unchanged;
 *   only apparent pace changes — rising toward the hoops
 *   it shrinks and slows, falling it swells and speeds up.
 * - Streak shows only through the Lens: the dark-room
 *   milestone pill, the astral milestone hint (streak
 *   50/100/200 x1.25/x1.5/x2) and the chain-tapper status
 *   line (rainforest/Wonderland/Caldera/Temple) are all
 *   Lens-gated; without the Lens no streak/milestone text
 *   shows anywhere (milestones still pay, unseen). The
 *   Lens readout adds streak + milestone to the earning
 *   values it already revealed (award/bonus %/Shimmer).
 * - Lens dev default for the owner:
 *   LENS_ON_BY_DEFAULT_DURING_DEVELOPMENT = true (shared
 *   client/server in server/src/upgrades.ts) — while ILY
 *   is being built the owner gets the Lens on by default
 *   (full tree, earning values, streak; branch purchases
 *   allowed before the sparkle unlock), unpersisted and
 *   uncharged, labelled dev-default; non-owners unlock
 *   Prism and fit the Lens (5 Shimmer) normally. Set false
 *   for release so the Lens is earned as designed.
 * No moto pass was reported, so nothing here is
 * implemented-live. Pure + idempotent; marker-guarded,
 * field caps kept. */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01924 = "ILY update vD:0.19.24 (2026-12-30)";

const ORBIT =
  "No approach instruction text anywhere — the dot, the " +
  "orbiting glow and the hoops say it visually (ball-gone " +
  "countdown stays in state/aria only). A little glowing " +
  "dot orbits the ball (faint circle, brighter travelled " +
  "arc, pulsing glow starting at the top), stepping 10% " +
  "of a circle = 36 degrees per counted ball tap, easing " +
  "to each step; ten taps complete exactly one orbit and " +
  "rotate the hoops in; the orbit resets each cycle.";
const HOOPS_TOP =
  "Hoops sit at the very top now: rest centre y = tilted " +
  "ring's vertical extent + 18px, top edge just on screen " +
  "(18px from the top on a 390x844 phone, centre y 57.75, " +
  "x 0.255/0.745 W, 47% of width each, tilt -18/+18 " +
  "degrees) — supersedes the vD:0.19.23 rest above the " +
  "midline (y 0.30 H). Entrance, 20%/cycle shrink, flat " +
  "+0.25/hoop (+0.12 dot), ball gone 20s carry forward.";
const PERSPECTIVE_SLOW =
  "Perspective slows the thrown ball, not just shrinks " +
  "it: apparent-time scale = the same depth factor as " +
  "drawn size — x0.55 at the ceiling, x0.62 at 0.12H, " +
  "x1.00 at the centre line (0.46H), x1.14 at the floor " +
  "(0.82H). Velocity and gravity both scale, so throw " +
  "reach is unchanged; only apparent pace changes — " +
  "rising toward the hoops it shrinks and slows, falling " +
  "it swells and speeds back up.";
const STREAK_LENS =
  "Streak shows only through the Lens: dark-room " +
  "milestone pill, astral milestone hint (streak " +
  "50/100/200, x1.25/x1.5/x2) and chain-tapper status " +
  "(rainforest/Wonderland/Caldera/Temple) are all " +
  "Lens-gated — without the Lens no streak/milestone " +
  "text shows anywhere, though milestones still pay " +
  "unseen. Lens readout adds streak + milestone to the " +
  "earning values (award, bonus %, Shimmer credit).";
const LENS_DEV =
  "Lens on by default for the owner during development " +
  "(LENS_ON_BY_DEFAULT_DURING_DEVELOPMENT, shared " +
  "client/server): full tree, earning values and streak " +
  "visible without buying it, branch purchases allowed " +
  "before the sparkle unlock — unpersisted, uncharged, " +
  "labelled dev-default. Non-owners unlock Prism and fit " +
  "the Lens (5 Shimmer) normally; set false for release.";
const SHORT_NOTE =
  "ILY vD:0.19.24: instructions removed, orbit dot " +
  "36deg/tap (10 taps = full orbit summons hoops), hoops " +
  "at the very top, thrown ball shrinks + slows with " +
  "perspective (x0.55 ceiling to x1.14 floor), streak " +
  "Lens-only, Lens dev-default on for the owner.";
const VERIFICATION =
  "ILY vD:0.19.24 no-instructions/orbit-dot/hoops-top/" +
  "perspective-slow/streak-Lens/Lens-dev-default recorded " +
  "from ILY source (Intro/bouncyDot/Upgrades/upgrades/" +
  "App/Rainforest); hoop-top geometry + orbit step + " +
  "time scale verified by running ballHoops / " +
  "bouncyDotPerspectiveTimeScale. Moto checks still " +
  "owed. Not live.";

export const UPDATE_01924 = {
  version: "vD:0.19.24",
  instructions: {
    approachInstructionText: false,
    ballGoneCountdown: "state/aria only, nothing on screen",
    saysItVisually: "the dot, the orbiting glow and the hoops",
  },
  orbitDot: {
    stepDegreesPerCountedTap: 36,
    stepFractionOfCircle: 0.1,
    tapsForFullOrbit: 10,
    fullOrbitSummons: "the two hoops rotate in",
    startPosition: "top of the ball, clockwise",
    drawing: "faint circle + brighter travelled arc + " +
      "pulsing glow dot, easing to each step",
    resetsEachCycle: true,
    replaces01923: "plain tap-count summon becomes a " +
      "visible orbit counter",
  },
  hoopsTop: {
    position: "very top, tilted ring top edge just on screen",
    topEdgePxFromTop: 18,
    restCentreY390x844: 57.75,
    restXFraction: [0.255, 0.745],
    hoopWidthFraction: 0.47,
    diameter390Px: 183.3,
    restTiltDeg: [-18, 18],
    supersedes01923: "rest above the midline (y 0.30 H)",
    carriesForward: "1.1s rotate-in entrance, shrink " +
      "20%/cycle, flat +0.25/hoop +0.12 dot, ball gone 20s, " +
      "no Shimmer",
  },
  perspectiveSlow: {
    timeScaleEqualsDepthScale: true,
    timeScale: [
      { heightFraction: 0, scale: 0.55 },
      { heightFraction: 0.12, scale: 0.62 },
      { heightFraction: 0.46, scale: 1.0 },
      { heightFraction: 0.82, scale: 1.14 },
    ],
    velocityAndGravityBothScale: true,
    throwReachUnchanged: true,
    feel: "rising toward the hoops it shrinks and slows; " +
      "falling it swells and speeds back up",
  },
  streakLensOnly: {
    gatedSurfaces: [
      "dark-room milestone pill",
      "astral milestone hint",
      "chain-tapper status (rainforest/Wonderland/" +
        "Caldera/Temple)",
    ],
    milestones: [
      { streakTaps: 50, multiplier: 1.25 },
      { streakTaps: 100, multiplier: 1.5 },
      { streakTaps: 200, multiplier: 2 },
    ],
    withoutLens: "no streak/milestone text anywhere; " +
      "milestones still pay unseen",
    lensReadoutAdds: "streak + milestone alongside award / " +
      "bonus % / Shimmer credit",
  },
  lensDevDefault: {
    flag: "LENS_ON_BY_DEFAULT_DURING_DEVELOPMENT",
    value: true,
    appliesTo: "owner only, during development",
    effect: "Lens on by default — full tree, earning " +
      "values, streak; branch purchases before the " +
      "sparkle unlock",
    persisted: false,
    charged: false,
    labelled: "dev-default",
    nonOwners: "unlock Prism and fit the Lens (5 Shimmer) " +
      "normally",
    release: "set false so the Lens is earned as designed",
  },
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary",
  text: string) {
  if (r[field].includes("vD:0.19.24")) return;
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

export interface Update01924Report {
  records: SpecRec[]; added: number; updated: number;
  summary: string; checks: string[];
}

export function applyIlyUpdate01924ToData(
  input: SpecRec[],
): Update01924Report {
  const records = input.map((r) => ({ ...r, tags: [...r.tags],
    extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // Ball/orb: no instructions, orbit dot, hoops top, slow.
  touch("scene-listening-room-orb", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: ${ORBIT} ${HOOPS_TOP} ` +
      `${PERSPECTIVE_SLOW}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.24", "orbit-dot", "hoops-top",
      "perspective-slow", "no-instructions");
  });
  // Rings: milestone display is Lens-gated, pay unchanged.
  touch("mech-accuracy-rings", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: ${STREAK_LENS}`);
    addTags(r, "vd-0.19.24", "streak-lens-only");
  });
  // Prism/Lens: streak reveal + owner dev default.
  touch("system-shimmer-prism", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: ${STREAK_LENS} ${LENS_DEV}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.24", "streak-lens-only",
      "lens-dev-default");
  });
  // Opening Stage carries the whole update.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: ${ORBIT} ${HOOPS_TOP} ` +
      `${PERSPECTIVE_SLOW} ${STREAK_LENS} ${LENS_DEV}`);
    addTags(r, "vd-0.19.24", "orbit-dot", "hoops-top",
      "streak-lens-only", "lens-dev-default");
  });
  // World/Region short form.
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "update01924", UPDATE_01924);
      appendField(r, "summary", SHORT_NOTE);
      addTags(r, "vd-0.19.24", "orbit-dot", "hoops-top",
        "streak-lens-only", "lens-dev-default");
    });
  }
  // Astral + chain tapper: streak hint/status Lens-gated.
  touch("stage-4-astral-navigation", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: astral milestone hint is ` +
      `Lens-gated — streak 50/100/200 (x1.25/x1.5/x2) ` +
      `shows only through the Lens; milestones still pay ` +
      `unseen without it.`);
    addTags(r, "vd-0.19.24", "streak-lens-only");
  });
  touch("stage-3a-terrarium-wonderland", (r) => {
    setExtra(r, "update01924", UPDATE_01924);
    appendField(r, "summary",
      `${UPDATE_MARKER_01924}: chain-tapper status streak ` +
      `(rainforest/Wonderland/Caldera/Temple) shows only ` +
      `through the Lens.`);
    addTags(r, "vd-0.19.24", "streak-lens-only");
  });
  // Dev version note bumps 0.19.23 -> 0.19.24.
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (["vD:0.19.17", "vD:0.19.18", "vD:0.19.19",
      "vD:0.19.20", "vD:0.19.21", "vD:0.19.22", "vD:0.19.23"]
      .includes(String(r.extra.ilyDevVersion)))
      r.extra.ilyDevVersion = "vD:0.19.24";
    appendField(r, "summary", SHORT_NOTE);
    addTags(r, "vd-0.19.24");
  });
  // Moto checklist grows.
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01924}: moto checklist grows — ` +
      `no-instruction approach legibility (orbit dot ` +
      `36deg/tap, full orbit summons hoops), hoops at the ` +
      `very top (throw reach/feel, top edge on screen), ` +
      `perspective slowing (x0.55 ceiling / x1.14 floor, ` +
      `reach unchanged), streak invisible without Lens / ` +
      `visible with it, Lens dev-default owner-only ` +
      `(non-owner still earns it) on moto g57. Live ` +
      `status stays blocked until this pass.`);
    addTags(r, "vd-0.19.24");
  });

  const updated = updatedIds.size;
  const orb = byId.get("scene-listening-room-orb");
  const prism = byId.get("system-shimmer-prism");
  const checks = [
    `update01924 extra on orb/rings/prism/stage/world/` +
      `region/astral/chain: ` +
      `${["scene-listening-room-orb", "mech-accuracy-rings",
        "system-shimmer-prism", "stage-1-opening-approach",
        "area-dark-room", "zone-dark-room",
        "stage-4-astral-navigation",
        "stage-3a-terrarium-wonderland"]
        .every((id) => !!byId.get(id)?.extra.update01924)}`,
    `no instructions; orbit dot 36deg/tap, 10 taps = full ` +
      `orbit summons hoops (orb tagged: ` +
      `${orb?.tags.includes("orbit-dot")})`,
    `hoops at very top (top edge 18px, centre y 57.75 @` +
      `390x844); perspective slow x0.55 ceiling / x1.14 ` +
      `floor, reach unchanged`,
    `streak Lens-only + Lens dev-default owner ` +
      `(prism tagged: ${prism?.tags.includes("lens-dev-default")})`,
  ];
  const summary = updated
    ? `${UPDATE_MARKER_01924} recorded in Atlas: approach ` +
      `instruction text removed — a glowing dot orbits the ` +
      `ball stepping 36 degrees (10% of a circle) per ` +
      `counted tap, ten taps complete the orbit and rotate ` +
      `the hoops in, orbit resets each cycle; hoops now at ` +
      `the very top (top edge 18px on screen, centre y ` +
      `57.75 @390x844, superseding y 0.30 H); thrown ball ` +
      `shrinks and slows with perspective (apparent-time ` +
      `x0.55 ceiling, x0.62 high, x1.00 centre, x1.14 ` +
      `floor, reach unchanged); streak/milestone shows ` +
      `only through the Lens (dark-room pill, astral hint, ` +
      `chain-tapper status — milestones still pay unseen); ` +
      `Lens on by default for the owner during development ` +
      `(unpersisted/uncharged, labelled dev-default; ` +
      `non-owners earn it normally, set false for release). ` +
      `${updated} records updated. Nothing ` +
      `implemented-live; moto checks owed. Atlas only — ` +
      `ILY runtime unchanged.`
    : `${UPDATE_MARKER_01924} already recorded, no changes ` +
      `(instructions removed, orbit dot 36deg/tap, hoops ` +
      `top, perspective slow, streak Lens only, Lens dev ` +
      `default owner).`;
  return { records, added: 0, updated, summary, checks };
}
