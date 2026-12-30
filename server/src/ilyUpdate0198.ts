/* ILY update vD:0.19.8 (2026-12-29), relayed by Dayne for Atlas:
 * "shimmers crumpled faceted rainbow leaves/paper 5-9 faces, 3D
 * tumble specular, life 8-13s travel to top, cap520. Ripples 10x
 * slower 10px/s ~21s path, cap36. Moto FPS/look owed."
 * The shimmers are recorded on the rainbow-sparkles mechanic (the
 * Dark Room's rainbow particles; retitled, id kept). Ripples slow
 * another 10x, 100→10px/s, ~21s for the full path, capped at 36
 * concurrent. Moto FPS and look are owed, so Dark World / The Dark
 * Room / Transit 0 stay implemented-unverified, NOT ✅.
 * Nothing beyond the relay is invented here: no shimmer size, spawn
 * rate, tumble rate or specular strength, no ripple easing, and no
 * claim about how the 520 cap interacts with hold-growth — none
 * were relayed. Prior ripple tuning not mentioned (bounce, holes,
 * lone-greyscale → crowd colour) is carried forward unchanged.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate0198, preserving user
 * edits (appends are marker-guarded and never push a field past
 * its schema cap — the World/Region/Transit 0 and ripple
 * verification fields are near cap, so their update lands in
 * notes). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0198 = "ILY update vD:0.19.8 (2026-12-29)";
const SHIMMERS =
  "Shimmers are now crumpled faceted rainbow leaves/paper, 5–9 faces " +
  "each, tumbling in 3D with specular shading; life 8–13s travelling " +
  "to the top; cap 520.";
const RIPPLES =
  "Ripples are 10x slower again, 100→10px/s, ~21s for the full path; " +
  "cap 36.";
const EVIDENCE =
  "Moto FPS/look still owed — neither the faceted shimmers at cap 520 " +
  "nor the 10px/s ripples have been seen or frame-rated on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports no " +
  "moto g57 pass, so the existing blockers stand with the crumpled " +
  "faceted rainbow shimmers (5–9 faces, 3D tumble, specular, 8–13s " +
  "life to the top, cap 520) and the 10px/s ~21s-path ripples (cap 36) " +
  "now on the moto FPS/look checklist.";
const NOTE = `${UPDATE_MARKER_0198}: ${SHIMMERS} ${RIPPLES} ${EVIDENCE}`;
/* Compact: verification fields cap at 2000 chars and Dark World /
 * The Dark Room / Transit 0 are already at 1987, ripples at 1854;
 * the full note lands in notes, this is the verification form
 * where it fits. */
const VERIFICATION =
  `${UPDATE_MARKER_0198}: shimmers crumpled faceted rainbow ` +
  "leaves/paper 5–9 faces, 3D tumble specular, life 8–13s to top, " +
  "cap 520; ripples 10px/s ~21s path, cap 36; moto FPS/look owed. Not ✅.";

const SHIMMER_TUNING = {
  version: "vD:0.19.8",
  form: "crumpled faceted rainbow leaves/paper",
  facesPerShimmer: "5-9",
  motion: "3D tumble",
  shading: "specular",
  lifeSeconds: "8-13",
  travel: "to top",
  cap: 520,
  motoFpsLook: "owed",
};

const RIPPLE_TUNING = {
  version: "vD:0.19.8",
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
  ringHolesOpenPct: 40,
  holeWidthDeg: 7.2,
  loneRipple: "virtually transparent greyscale",
  crowdSaturationAt6: "~38%",
  crowdSaturationAt12Plus: "95%",
  crowdOpacity: "builds with crowd colour",
  drains: "back to grey",
  physicsModel: "verified",
  motoVisual: "owed",
  motoFpsLook: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0198)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  // Never push a field past its schema cap (the full text is in notes).
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0198Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0198ToData(input: SpecRec[]): IlyUpdate0198Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // The shimmers themselves (rainbow sparkles mechanic, retitled).
  touch("mech-rainbow-sparkles", (r) => {
    if (r.title === "Rainbow sparkles — ambient arc + tap fan")
      r.title = "Rainbow shimmers — crumpled faceted leaves/paper, 3D tumble to top (cap 520)";
    if (JSON.stringify(r.extra.shimmers) !== JSON.stringify(SHIMMER_TUNING))
      r.extra.shimmers = SHIMMER_TUNING;
    appendField(r, "summary", `${UPDATE_MARKER_0198}: ${SHIMMERS}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.8", "shimmers");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // Hold growth grows these particles; how its multiplier meets the
  // 520 cap was not relayed, so it is flagged, not claimed.
  touch("mech-hold-growth", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0198}: the particles this growth multiplies are ` +
      "now the crumpled faceted rainbow shimmers (5–9 faces, 3D tumble, " +
      "specular, 8–13s life to the top, cap 520). How the ×1→×2.6 growth " +
      "interacts with the 520 cap was not relayed — not claimed here. " +
      EVIDENCE);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.8");
  });

  // The ripples: 10x slower, ~21s path, cap 36.
  touch("mech-tap-ripples", (r) => {
    if (r.title === "Tap ripples — solid lines bounce off invisible ◎ rings, path ≤¼ phone height")
      r.title = "Tap ripples — 10px/s, ~21s path ≤¼ phone height, bounce off invisible ◎ rings (cap 36)";
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "summary", `${UPDATE_MARKER_0198}: ${RIPPLES}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.8");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // The rings: still the bounce surface; what passes/bounces is now
  // the 10px/s, cap-36 ripple.
  touch("mech-accuracy-rings", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes",
      `${NOTE} The ripples bouncing off / passing through these rings are ` +
      "now the 10px/s ones (~21s full path, cap 36).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.8");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // First world + region + Transit 0: the update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.8");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0198}: moto checklist grows — FPS and look on ` +
      "device: shimmers read as crumpled faceted rainbow leaves/paper " +
      "(5–9 faces) tumbling in 3D with specular shading, live 8–13s " +
      "travelling to the top, and hold frame rate at cap 520; ripples " +
      "travel at 10px/s (~21s full path) and hold frame rate at cap 36. " +
      "Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.8");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0198} applied: ${updated} records updated — ` +
      "shimmers are crumpled faceted rainbow leaves/paper (5–9 faces, " +
      "3D tumble, specular, life 8–13s travelling to the top, cap 520); " +
      "ripples 10x slower at 10px/s (~21s path, cap 36); moto FPS/look " +
      "owed. First world stays implemented-unverified (not ✅). Atlas " +
      "only — ILY runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0198} already in the data (faceted rainbow ` +
      "shimmers 5–9 faces, 3D tumble specular, 8–13s to top, cap 520; " +
      "ripples 10px/s ~21s path, cap 36); first world remains " +
      "implemented-unverified (not ✅) pending moto FPS/look check.";
  return { records, added: 0, updated, summary };
}
