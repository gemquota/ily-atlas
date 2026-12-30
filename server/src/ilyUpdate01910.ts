/* ILY update vD:0.19.10 (2026-12-30), relayed by Dayne for Atlas:
 * "rings half: diameters1.5/26/50.5/75 awards3/1.1/.5/.2 mean1.41,
 * gaps2.5 every7.5 tiled13 32.5open. Sidebar FPS always visible
 * owner, rings toggle moved, instant full reset owner. Moto rail
 * owed."
 * Target rings halved from the vD:0.19.9 seven to four (every other
 * diameter kept: 1.5/26/50.5/75%), awards +3/+1.1/+0.5/+0.2, mean
 * 1.41 (was 1.39); gaps 2.5 every 7.5, tiled 13, 32.5% open
 * (superseding the 50/50 gaps). Owner sidebar: FPS always visible
 * for the owner, the ◎ rings toggle moved (destination not relayed
 * — not invented), instant full reset for the owner. "Moto rail
 * owed" recorded verbatim: the moto check is still owed, so Dark
 * World / The Dark Room / Transit 0 stay implemented-unverified,
 * NOT ✅. Nothing beyond the relay is invented: gap units/tiling
 * denominator, toggle destination and reset scope were not relayed
 * beyond the words above; shimmer/ripple tuning not mentioned
 * carries forward.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01910, preserving user
 * edits (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01910 = "ILY update vD:0.19.10 (2026-12-30)";
const RINGS =
  "Target rings halved, 7 → 4: diameters 1.5/26/50.5/75%, awards " +
  "+3/+1.1/+0.5/+0.2 (mean 1.41, was 1.39); gaps 2.5 every 7.5, " +
  "tiled 13, 32.5% open.";
const SIDEBAR =
  "Owner sidebar: FPS always visible for the owner; the ◎ rings " +
  "toggle moved (destination not relayed); instant full reset " +
  "for the owner.";
const EVIDENCE =
  "Moto rail owed (relayed verbatim) — the 4-ring awards/gaps, " +
  "always-visible owner sidebar FPS, moved rings toggle and " +
  "instant full reset have not been checked on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports " +
  "no moto g57 pass, so the existing blockers stand with the " +
  "vD:0.19.10 ring halving and owner sidebar changes now on the " +
  "moto checklist.";
const NOTE = `${UPDATE_MARKER_01910}: ${RINGS} ${SIDEBAR} ${EVIDENCE}`;
const VERIFICATION =
  `${UPDATE_MARKER_01910}: rings half — 4 at diameters ` +
  "1.5/26/50.5/75%, awards +3/+1.1/+0.5/+0.2, mean 1.41, gaps " +
  "2.5 every 7.5 tiled 13, 32.5% open; sidebar FPS always " +
  "visible owner, rings toggle moved, instant full reset owner; " +
  "moto rail owed. Not ✅.";

const RING_TUNING = {
  version: "vD:0.19.10",
  count: 4,
  previousCount: 7,
  halved: "every other vD:0.19.9 diameter kept",
  diametersPct: [1.5, 26, 50.5, 75],
  awards: [3, 1.1, 0.5, 0.2],
  meanAwardPerTap: 1.41,
  previousMeanAwardPerTap: 1.39,
  gaps: "2.5 every 7.5, tiled 13, 32.5% open",
  gapWidth: 2.5,
  gapEvery: 7.5,
  gapTiles: 13,
  holesOpenPct: 32.5,
  previousGaps: "50/50 solid/gap every 10% of circumference (vD:0.19.9)",
  toggle: "moved (vD:0.19.10; destination not relayed)",
  motoCheck: "owed (moto rail owed)",
};

const RIPPLE_TUNING = {
  version: "vD:0.19.10",
  bouncesOff: "invisible target rings",
  rayTrace: 360,
  holes: "pass",
  ringsDrawn: "never, unless ◎ toggle (toggle moved in vD:0.19.10)",
  pathCap: "¼ phone height including bounces",
  lineStyle: "solid, thinner and fainter",
  speedPxPerSec: 10,
  previousSpeedPxPerSec: 100,
  slowdown: "10x",
  fullPathSeconds: "~21",
  cap: 36,
  ringCount: 4,
  ringPreviousCount: 7,
  ringDiametersPct: [1.5, 26, 50.5, 75],
  ringAwards: [3, 1.1, 0.5, 0.2],
  ringMeanAwardPerTap: 1.41,
  ringPreviousMeanAwardPerTap: 1.39,
  ringGaps: "2.5 every 7.5, tiled 13, 32.5% open",
  ringHolesOpenPct: 32.5,
  loneRipple: "virtually transparent greyscale",
  crowdSaturationAt6: "~38%",
  crowdSaturationAt12Plus: "95%",
  crowdOpacity: "builds with crowd colour",
  drains: "back to grey",
  physicsModel: "verified",
  motoVisual: "owed",
  motoFpsLook: "owed",
  motoCheck: "owed (moto rail owed)",
};

const SIDEBAR_TUNING = {
  version: "vD:0.19.10",
  fps: "always visible (owner)",
  ringsToggle: "moved (destination not relayed)",
  instantFullReset: "owner",
  motoCheck: "owed (moto rail owed)",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_01910)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate01910Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01910ToData(input: SpecRec[]): IlyUpdate01910Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  touch("mech-accuracy-rings", (r) => {
    if (r.title === "◎ Target rings — 7 evenly spaced, diameters 1.5–75%, awards +3…+0.1 (owner toggle)")
      r.title = "◎ Target rings — 4 (halved), diameters 1.5/26/50.5/75%, awards +3…+0.2 (owner toggle, moved)";
    if (r.summary.startsWith("7 evenly spaced rings, diameters 1.5/13.75/26/38.25/50.5/62.75/75%"))
      r.summary = "4 rings (halved from 7), diameters 1.5/26/50.5/75%, " +
        "awards +3/+1.1/+0.5/+0.2 (mean 1.41, was 1.39); gaps 2.5 " +
        "every 7.5, tiled 13, 32.5% open. Owner toggle moved " +
        "(vD:0.19.10).";
    if (JSON.stringify(r.extra.rings) !== JSON.stringify(RING_TUNING))
      r.extra.rings = RING_TUNING;
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "The 32.5%-open gaps supersede the vD:0.19.9 50/50 gaps.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.10", "rings");
  });

  touch("mech-tap-ripples", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "Ripples bounce off / pass through the 4 rings' gaps " +
      "(2.5 every 7.5, tiled 13, 32.5% open).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.10");
  });

  /* Owner sidebar: FPS always visible, rings toggle moved, instant
   * full reset — recorded on the Dev navigation note. */
  touch("note-ily-dev-navigation-v0193", (r) => {
    if (JSON.stringify(r.extra.ownerSidebar) !== JSON.stringify(SIDEBAR_TUNING))
      r.extra.ownerSidebar = SIDEBAR_TUNING;
    if (r.extra.ilyDevVersion === "vD:0.19.3")
      r.extra.ilyDevVersion = "vD:0.19.10";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.10", "owner-sidebar", "fps", "reset");
  });

  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.10");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01910}: moto checklist grows (moto rail ` +
      "owed) — 4 rings at diameters 1.5/26/50.5/75% award " +
      "+3/+1.1/+0.5/+0.2 (mean 1.41) with gaps 2.5 every 7.5 " +
      "tiled 13, 32.5% open; sidebar FPS always visible for the " +
      "owner; ◎ rings toggle in its moved home; instant full " +
      "reset for the owner. Dark World ✅ stays blocked until " +
      "this pass is done.");
    addTags(r, "vd-0.19.10");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_01910} applied: ${updated} records updated — ` +
      "rings halved 7 → 4 (diameters 1.5/26/50.5/75%, awards " +
      "+3/+1.1/+0.5/+0.2, mean 1.41, gaps 2.5 every 7.5 tiled " +
      "13, 32.5% open); sidebar FPS always visible owner, rings " +
      "toggle moved, instant full reset owner; moto rail owed. " +
      "First world stays implemented-unverified (not ✅). Atlas " +
      "only — ILY runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_01910} already in the data (rings half: 4 ` +
      "at 1.5/26/50.5/75, awards 3/1.1/0.5/0.2, mean 1.41, gaps " +
      "32.5% open; owner sidebar FPS/reset); first world remains " +
      "implemented-unverified (not ✅) pending moto check.";
  return { records, added: 0, updated, summary };
}
