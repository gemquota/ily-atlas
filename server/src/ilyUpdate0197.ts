/* ILY update vD:0.19.7 (2026-12-29), relayed by Dayne for Atlas:
 * Dark Room ripples slowed again, 160→100px/s, and drawn thinner
 * and fainter. A lone ripple is virtually transparent greyscale;
 * colour and opacity build with the crowd — ~38% saturation at 6,
 * 95% at 12+ — and drain back to grey. Moto visual check owed, so
 * Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified, NOT ✅.
 * Nothing beyond the relay is invented here: no line width, no
 * opacity numbers, no drain rate and no full-path duration were
 * relayed, so none are claimed (the vD:0.19.6 ~1.3s path figure
 * is dropped from the structured tuning rather than rescaled).
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyTerrarium0197Update, preserving
 * user edits (appends are marker-guarded and never push a field
 * past its schema cap — the World/Region/Transit 0 verification
 * fields are already at cap, so their update lands in notes). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0197 = "ILY update vD:0.19.7 (2026-12-29)";
const TUNING =
  "Dark Room ripples slowed 160→100px/s, thinner and fainter. A lone " +
  "ripple is virtually transparent greyscale; colour/opacity build " +
  "with the crowd (~38% saturation at 6, 95% at 12+) and drain back " +
  "to grey.";
const EVIDENCE =
  "Moto visual check still owed — the slower, thinner/fainter, " +
  "greyscale-to-colour ripples have not been seen on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports no " +
  "moto g57 pass, so the existing blockers stand with the 100px/s " +
  "thinner/fainter ripples and the lone-greyscale → crowd-colour " +
  "(~38% saturation at 6, 95% at 12+, draining grey) behaviour now " +
  "on the moto checklist.";
const NOTE = `${UPDATE_MARKER_0197}: ${TUNING} ${EVIDENCE}`;
/* Compact: verification fields cap at 2000 chars and Dark World /
 * The Dark Room / Transit 0 are already at 1987; the full note
 * lands in notes, this is the verification form where it fits. */
const VERIFICATION =
  `${UPDATE_MARKER_0197}: ripples 160→100px/s, thinner/fainter; lone ` +
  "virtually transparent greyscale, crowd ~38% sat at 6, 95% at 12+, " +
  "drains grey; moto visual owed. Not ✅.";

const RIPPLE_TUNING = {
  version: "vD:0.19.7",
  bouncesOff: "invisible target rings",
  rayTrace: 360,
  holes: "pass",
  ringsDrawn: "never, unless ◎ toggle",
  pathCap: "¼ phone height including bounces",
  lineStyle: "solid, thinner and fainter",
  speedPxPerSec: 100,
  previousSpeedPxPerSec: 160,
  ringHolesOpenPct: 40,
  holeWidthDeg: 7.2,
  loneRipple: "virtually transparent greyscale",
  crowdSaturationAt6: "~38%",
  crowdSaturationAt12Plus: "95%",
  crowdOpacity: "builds with crowd colour",
  drains: "back to grey",
  physicsModel: "verified",
  motoVisual: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0197)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  // Never push a field past its schema cap (the full text is in notes).
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0197Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0197ToData(input: SpecRec[]): IlyUpdate0197Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // The ripple mechanic itself: slower, thinner/fainter, colour by crowd.
  touch("mech-tap-ripples", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "summary",
      `${UPDATE_MARKER_0197}: ripples slowed 160→100px/s, thinner and ` +
      "fainter; a lone ripple is virtually transparent greyscale, colour/" +
      "opacity build with the crowd (~38% saturation at 6, 95% at 12+) " +
      "and drain back to grey.");
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.7");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // The rings: still the bounce surface; what passes/bounces is now
  // thinner, fainter and greyscale until a crowd builds.
  touch("mech-accuracy-rings", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes",
      `${NOTE} The ripples bouncing off / passing through these rings are ` +
      "now the 100px/s thinner/fainter ones: virtually transparent " +
      "greyscale when lone, colouring with the crowd (~38% saturation " +
      "at 6, 95% at 12+), draining back to grey.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.7");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // First world + region + Transit 0: the update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.7");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0197}: moto checklist grows — visually confirm on ` +
      "device: ripples travel at 100px/s and read thinner/fainter; a lone " +
      "ripple is virtually transparent greyscale; a crowd builds colour/" +
      "opacity (~38% saturation at 6, 95% at 12+) and drains back to " +
      "grey. Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.7");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0197} applied: ${updated} records updated — Dark ` +
      "Room ripples 160→100px/s, thinner/fainter; lone ripple virtually " +
      "transparent greyscale, crowd colour/opacity ~38% saturation at 6 " +
      "and 95% at 12+, draining back to grey; moto visual owed. First " +
      "world stays implemented-unverified (not ✅). Atlas only — ILY " +
      "runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0197} already in the data (ripples 100px/s, ` +
      "thinner/fainter, lone virtually transparent greyscale, crowd " +
      "~38% saturation at 6 / 95% at 12+ draining grey); first world " +
      "remains implemented-unverified (not ✅) pending moto visual check.";
  return { records, added: 0, updated, summary };
}
