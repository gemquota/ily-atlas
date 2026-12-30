/* ILY update vD:0.19.6 (2026-12-29), relayed by Dayne for Atlas:
 * Dark Room ripples slowed 260→160px/s (~1.3s for the full path) and
 * the target-ring holes doubled back open, 20%→40% open (7.2° per
 * hole) — reversing the vD:0.19.3 tightening that took them 40%→20%.
 * Explicitly unchanged: the bounce off the invisible rings, the
 * rings staying invisible unless the ◎ toggle is on, and the
 * ¼-phone-height cap on the total path including bounces.
 * Verification split, recorded not blurred: moto visual check is
 * still owed, so Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified, NOT ✅.
 * Nothing beyond the relay is invented here: no easing curve, no
 * per-ring hole behaviour, no reason for the retune was relayed, so
 * none is claimed.
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyIlyUpdate0196, preserving user edits
 * (appends are marker-guarded and never push a field past its
 * schema cap). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0196 = "ILY update vD:0.19.6 (2026-12-29)";
const TUNING =
  "Dark Room ripples slowed 260→160px/s (~1.3s for the full path); " +
  "target-ring holes doubled 20%→40% open (7.2° per hole), reversing " +
  "the vD:0.19.3 tightening. Bounce, invisible rings and the " +
  "¼-phone-height path cap are unchanged.";
const EVIDENCE =
  "Moto visual check still owed — the slower ripple and wider holes " +
  "have not been seen on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports no " +
  "moto g57 pass, so the existing blockers stand with the 160px/s " +
  "ripple speed and 40%-open (7.2°) holes now on the moto checklist.";
const NOTE = `${UPDATE_MARKER_0196}: ${TUNING} ${EVIDENCE}`;
/* Compact: verification fields cap at 2000 chars and Dark World /
 * The Dark Room / Transit 0 already carry ~1836 chars of blocker
 * text; the full note lands in notes, this is the verification form. */
const VERIFICATION =
  `${UPDATE_MARKER_0196}: ripples 260→160px/s (~1.3s path), holes ` +
  "20%→40% open (7.2°); bounce/invisible/¼ unchanged; moto visual " +
  "owed. Not ✅.";

const RIPPLE_TUNING = {
  version: "vD:0.19.6",
  bouncesOff: "invisible target rings",
  rayTrace: 360,
  holes: "pass",
  ringsDrawn: "never, unless ◎ toggle",
  pathCap: "¼ phone height including bounces",
  lineStyle: "solid",
  speedPxPerSec: 160,
  previousSpeedPxPerSec: 260,
  fullPathSeconds: "~1.3",
  ringHolesOpenPct: 40,
  previousRingHolesOpenPct: 20,
  holeWidthDeg: 7.2,
  unchanged: "bounce, invisible rings, ¼ phone-height path cap",
  physicsModel: "verified",
  motoVisual: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0196)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  // Never push a field past its schema cap (the full text is in notes).
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0196Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0196ToData(input: SpecRec[]): IlyUpdate0196Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // The ripple mechanic itself: slower travel, same bounce/path cap.
  touch("mech-tap-ripples", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "summary",
      `${UPDATE_MARKER_0196}: ripples slowed 260→160px/s (~1.3s full path); ` +
      "bounce off the invisible ◎ rings and the ¼-phone-height path cap unchanged.");
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.6");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // The rings: holes doubled back open, still invisible by default.
  touch("mech-accuracy-rings", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_TUNING))
      r.extra.rippleBounce = RIPPLE_TUNING;
    appendField(r, "notes",
      `${NOTE} The 20%-open holes recorded at vD:0.19.3 are superseded: ` +
      "holes are 40% open again (7.2° each), so more of each ripple passes " +
      "through instead of bouncing. Rings still never drawn unless the " +
      "owner ◎ toggle is on.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.6");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // First world + region + Transit 0: the update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.6");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0196}: moto checklist grows — visually confirm on ` +
      "device: ripples travel at the slower 160px/s (~1.3s full path), ring " +
      "holes are 40% open (7.2°) so more rays pass through, bounce off the " +
      "invisible rings and the ¼-phone-height path cap unchanged. Dark " +
      "World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.6");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0196} applied: ${updated} records updated — Dark Room ` +
      "ripples slowed 260→160px/s (~1.3s full path), target-ring holes " +
      "doubled 20%→40% open (7.2°); bounce, invisible rings and ¼-phone-" +
      "height path cap unchanged; moto visual owed. First world stays " +
      "implemented-unverified (not ✅). Atlas only — ILY runtime " +
      "unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0196} already in the data (ripples 160px/s, ring ` +
      "holes 40% open at 7.2°, bounce/invisible/¼ reach unchanged); first " +
      "world remains implemented-unverified (not ✅) pending moto visual check.";
  return { records, added: 0, updated, summary };
}
