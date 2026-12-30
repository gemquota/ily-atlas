/* ILY update vD:0.19.9 (2026-12-29), relayed by Dayne for Atlas:
 * "shimmers smaller/fainter/half frequency, spread full width top;
 * cube room no rotation/roll. Rings 7 evenly spaced diameters
 * 1.5/13.75/26/38.25/50.5/62.75/75%, awards
 * +3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1 mean1.39 vs1.46, 50/50 gaps
 * every10% alternating adjacent offset. Moto owed."
 * Shimmers (vD:0.19.8 faceted leaves/paper) are retuned smaller,
 * fainter, half the frequency, spreading to the full width at the
 * top. The cube room is the Dark Room's room perspective (standard
 * cube-shaped room in the distance): no rotation, no roll. The
 * target rings go from 5 to 7, roughly evenly spaced by diameter,
 * awards rebalanced (mean 1.39 vs 1.46), and the ring gaps become
 * 50/50 solid/gap every 10% of circumference with adjacent rings
 * offset alternately — superseding the 40%-open holes. Moto check
 * owed, so Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified, NOT ✅. Nothing beyond the relay is
 * invented: no new shimmer size/opacity/frequency numbers, no ring
 * diameter denominator beyond the relayed %, no cap changes (the
 * shimmer cap 520 and ripple tuning not mentioned carry forward).
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyPlannedWorlds (chained there),
 * preserving user edits (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0199 = "ILY update vD:0.19.9 (2026-12-29)";
const SHIMMERS =
  "Shimmers are smaller and fainter, at half the frequency, and " +
  "spread to the full width at the top.";
const CUBE_ROOM =
  "The cube room (the Dark Room's standard cube-shaped room in the " +
  "distance) has no rotation and no roll.";
const RINGS =
  "Target rings are now 7, evenly spaced, diameters " +
  "1.5/13.75/26/38.25/50.5/62.75/75%, awards " +
  "+3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1 (mean 1.39 vs 1.46); gaps are " +
  "50/50 solid/gap every 10% of circumference, adjacent rings " +
  "offset alternately.";
const EVIDENCE =
  "Moto check still owed — the smaller/fainter half-frequency " +
  "shimmers spreading full-width at the top, the unrotated cube " +
  "room, and the 7-ring awards/gaps have not been seen on the " +
  "moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports no " +
  "moto g57 pass, so the existing blockers stand with the " +
  "vD:0.19.9 shimmer retune, cube-room no-rotation/no-roll, and " +
  "7-ring rebalance now on the moto checklist.";
const NOTE = `${UPDATE_MARKER_0199}: ${SHIMMERS} ${CUBE_ROOM} ${RINGS} ${EVIDENCE}`;
const VERIFICATION =
  `${UPDATE_MARKER_0199}: shimmers smaller/fainter, half frequency, ` +
  "spread full width at top; cube room no rotation/roll; rings 7 " +
  "evenly spaced 1.5–75%, awards +3…+0.1 mean 1.39 vs 1.46, 50/50 " +
  "gaps every 10% alternating adjacent offset; moto owed. Not ✅.";

const SHIMMER_TUNING = {
  version: "vD:0.19.9",
  form: "crumpled faceted rainbow leaves/paper",
  facesPerShimmer: "5-9",
  motion: "3D tumble",
  shading: "specular",
  lifeSeconds: "8-13",
  travel: "to top, spreading to full width at the top",
  size: "smaller (vD:0.19.9)",
  opacity: "fainter (vD:0.19.9)",
  frequency: "half (vD:0.19.9)",
  cap: 520,
  motoCheck: "owed",
};

const RING_TUNING = {
  version: "vD:0.19.9",
  count: 7,
  spacing: "evenly spaced",
  diametersPct: [1.5, 13.75, 26, 38.25, 50.5, 62.75, 75],
  awards: [3, 1.1, 0.7, 0.5, 0.3, 0.2, 0.1],
  meanAwardPerTap: 1.39,
  previousMeanAwardPerTap: 1.46,
  gaps: "50/50 solid/gap every 10% of circumference",
  adjacentOffset: "alternating",
  motoCheck: "owed",
};

const RIPPLE_TUNING = {
  version: "vD:0.19.9",
  bouncesOff: "invisible target rings",
  rayTrace: 360,
  holes: "pass",
  ringsDrawn: "never, unless ◎ toggle",
  pathCap: "¼ phone height including bounces",
  lineStyle: "solid, thinner and fainter",
  speedPxPerSec: 10,
  previousSpeedPxPerSec: 100,
  slowdown: "10x",
  fullPathSeconds: "~21",
  cap: 36,
  ringCount: 7,
  ringDiametersPct: [1.5, 13.75, 26, 38.25, 50.5, 62.75, 75],
  ringAwards: [3, 1.1, 0.7, 0.5, 0.3, 0.2, 0.1],
  ringMeanAwardPerTap: 1.39,
  ringPreviousMeanAwardPerTap: 1.46,
  ringGaps: "50/50 solid/gap every 10% of circumference, adjacent rings offset alternately",
  ringHolesOpenPct: 50,
  loneRipple: "virtually transparent greyscale",
  crowdSaturationAt6: "~38%",
  crowdSaturationAt12Plus: "95%",
  crowdOpacity: "builds with crowd colour",
  drains: "back to grey",
  physicsModel: "verified",
  motoVisual: "owed",
  motoFpsLook: "owed",
  motoCheck: "owed",
};

const CUBE_ROOM_TUNING = {
  version: "vD:0.19.9",
  form: "standard cube-shaped room in the distance",
  rotation: "none",
  roll: "none",
  motoCheck: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0199)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0199Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0199ToData(input: SpecRec[]): IlyUpdate0199Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  touch("mech-rainbow-sparkles", (r) => {
    if (r.title === "Rainbow shimmers — crumpled faceted leaves/paper, 3D tumble to top (cap 520)")
      r.title = "Rainbow shimmers — smaller/fainter, half frequency, spread full width at top (cap 520)";
    if (JSON.stringify(r.extra.shimmers) !== JSON.stringify(SHIMMER_TUNING))
      r.extra.shimmers = SHIMMER_TUNING;
    appendField(r, "summary", `${UPDATE_MARKER_0199}: ${SHIMMERS}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.9", "shimmers");
  });

  touch("mech-hold-growth", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0199}: the shimmers this growth multiplies are ` +
      "now smaller/fainter at half frequency, spreading to the full " +
      "width at the top. How growth interacts with the retune/cap " +
      `was not relayed — not claimed here. ${EVIDENCE}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.9");
  });

  touch("mech-accuracy-rings", (r) => {
    if (r.title === "◎ Target rings — accuracy 75/15/7.5/3/1.5% (owner toggle)")
      r.title = "◎ Target rings — 7 evenly spaced, diameters 1.5–75%, awards +3…+0.1 (owner toggle)";
    if (r.summary === "Awards 0.1/0.5/1/2/3 progress; outside 75% awards 0.")
      r.summary = "7 evenly spaced rings, diameters 1.5/13.75/26/38.25/50.5/62.75/75%, " +
        "awards +3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1 (mean 1.39 vs 1.46); " +
        "50/50 solid/gap every 10% of circumference, adjacent rings offset alternately.";
    if (JSON.stringify(r.extra.rings) !== JSON.stringify(RING_TUNING))
      r.extra.rings = RING_TUNING;
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "The 50/50 gaps supersede the earlier 40%-open ring holes.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.9", "rings");
  });

  touch("mech-tap-ripples", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "Ripples bounce off / pass through the 7 rings' 50/50 gaps " +
      "(every 10% of circumference, adjacent rings offset alternately).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.9");
  });

  /* The cube room itself: the room lines around the orb. */
  touch("scene-listening-room-room", (r) => {
    if (JSON.stringify(r.extra.cubeRoom) !== JSON.stringify(CUBE_ROOM_TUNING))
      r.extra.cubeRoom = CUBE_ROOM_TUNING;
    appendField(r, "notes", `${UPDATE_MARKER_0199}: ${CUBE_ROOM} ${EVIDENCE}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.9", "cube-room");
  });

  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.9");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0199}: moto checklist grows — shimmers read ` +
      "smaller/fainter at half frequency and spread to the full " +
      "width at the top; cube room sits unrotated with no roll; " +
      "7 rings at diameters 1.5/13.75/26/38.25/50.5/62.75/75% award " +
      "+3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1 (mean 1.39 vs 1.46) with " +
      "50/50 gaps every 10% alternating adjacent offset. Dark " +
      "World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.9");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0199} applied: ${updated} records updated — ` +
      "shimmers smaller/fainter at half frequency, spreading full " +
      "width at the top; cube room no rotation/roll; rings 7 evenly " +
      "spaced (diameters 1.5/13.75/26/38.25/50.5/62.75/75%, awards " +
      "+3/+1.1/+0.7/+0.5/+0.3/+0.2/+0.1, mean 1.39 vs 1.46, 50/50 " +
      "gaps every 10% alternating adjacent offset); moto owed. " +
      "First world stays implemented-unverified (not ✅). Atlas " +
      "only — ILY runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0199} already in the data (shimmers ` +
      "smaller/fainter half frequency full-width top; cube room no " +
      "rotation/roll; 7 rings 1.5–75% awards +3…+0.1 mean 1.39 vs " +
      "1.46, 50/50 gaps every 10%); first world remains " +
      "implemented-unverified (not ✅) pending moto check.";
  return { records, added: 0, updated, summary };
}
