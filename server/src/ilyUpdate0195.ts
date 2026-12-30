/* ILY update vD:0.19.5 (2026-12-29), relayed by Dayne for Atlas:
 * Dark Room ripples bounce off the invisible target rings — 360-ray
 * trace, holes pass, rings never drawn unless the ◎ toggle is on —
 * with the total path including bounces capped at ¼ phone height,
 * drawn as a solid line.
 * Verification split, recorded not blurred: the physics model is
 * verified, but the bounce has NOT been seen on the moto g57, so
 * moto visual bounce verification is still owed and Dark World /
 * The Dark Room / Transit 0 stay implemented-unverified, NOT ✅.
 * Nothing beyond the relay is invented here: no bounce-count cap, no
 * reflection law, no per-ring behaviour was relayed, so none is
 * claimed.
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyIlyUpdate0195, preserving user edits
 * (title/dependency rewrites are exact-match only; appends are
 * marker-guarded and never push a field past its schema cap). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0195 = "ILY update vD:0.19.5 (2026-12-29)";
const BOUNCE =
  "Dark Room ripples bounce off the invisible target rings (360-ray trace; " +
  "holes pass; rings never drawn unless the ◎ toggle is on); total path " +
  "including bounces capped at ¼ phone height; solid line.";
const EVIDENCE =
  "Physics model verified; moto visual bounce unverified — the bounce has " +
  "not been seen on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: physics-model verification is " +
  "not visual verification, and this update reports no moto g57 pass, so " +
  "the existing blockers stand with the ripple bounce now on the moto checklist.";
const NOTE = `${UPDATE_MARKER_0195}: ${BOUNCE} ${EVIDENCE}`;
/* Compact: verification fields cap at 2000 chars and Dark World /
 * The Dark Room / Transit 0 already carry long blocker text; the
 * full note lands in notes, this is the verification-field form. */
const VERIFICATION =
  `${UPDATE_MARKER_0195}: ripples bounce off invisible ◎ rings (360-ray trace, ` +
  "holes pass, rings never drawn unless ◎ toggle), path incl. bounces capped " +
  "¼ phone height, solid line; physics model verified, moto visual bounce " +
  "unverified. Not ✅.";

const RIPPLE_BOUNCE = {
  version: "vD:0.19.5",
  bouncesOff: "invisible target rings",
  rayTrace: 360,
  holes: "pass",
  ringsDrawn: "never, unless ◎ toggle",
  pathCap: "¼ phone height including bounces",
  lineStyle: "solid",
  physicsModel: "verified",
  motoVisualBounce: "unverified",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0195)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  // Never push a field past its schema cap (the full text is in notes).
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0195Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0195ToData(input: SpecRec[]): IlyUpdate0195Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // The ripple mechanic itself: bounce is now its headline behaviour.
  // The ¼-phone-height cap now bounds the whole path incl. bounces,
  // not just the straight-line reach recorded earlier.
  touch("mech-tap-ripples", (r) => {
    if (r.title === "Tap ripples — solid lines, ¼ phone-height reach, rings/shimmers/holes")
      r.title = "Tap ripples — solid lines bounce off invisible ◎ rings, path ≤¼ phone height";
    if (r.dependencies === "mech-accuracy-rings (invisible award rings the ripples interact with)")
      r.dependencies =
        "mech-accuracy-rings (invisible ◎ target rings the ripples bounce off; holes pass)";
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_BOUNCE))
      r.extra.rippleBounce = RIPPLE_BOUNCE;
    appendField(r, "summary",
      `${UPDATE_MARKER_0195}: ripples bounce off the invisible target rings ` +
      "(360-ray trace, holes pass, rings never drawn unless ◎ toggle); the " +
      "¼-phone-height cap covers the total path including bounces.");
    appendField(r, "notes",
      `${NOTE} Earlier wording ("max reach ¼ phone height") is superseded on ` +
      `scope: the cap is on path length incl. bounces. ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "ripple-bounce", "vd-0.19.5");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // The rings: bounce surface, still invisible by default.
  touch("mech-accuracy-rings", (r) => {
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(RIPPLE_BOUNCE))
      r.extra.rippleBounce = RIPPLE_BOUNCE;
    appendField(r, "notes",
      `${NOTE} These rings are the bounce surface for mech-tap-ripples: a ray ` +
      "hitting ring material bounces, a ray through a hole passes; the rings " +
      "themselves are never drawn unless the owner ◎ toggle is on.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "ripple-bounce", "vd-0.19.5");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  // First world + region + Transit 0: the update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.5");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0195}: moto checklist grows — visually confirm the ripple ` +
      "bounce on device: solid-line ripples bounce off the invisible target rings " +
      "(rings never drawn unless ◎ toggle), rays through holes pass, total path " +
      "incl. bounces stays within ¼ phone height. Physics model is verified; the " +
      "visual bounce is not. Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.5");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0195} applied: ${updated} records updated — Dark Room ripples ` +
      "bounce off the invisible target rings (360-ray trace, holes pass, rings never " +
      "drawn unless ◎ toggle), total path incl. bounces capped at ¼ phone height, " +
      "solid line; physics model verified, moto visual bounce unverified. First " +
      "world stays implemented-unverified (not ✅). Atlas only — ILY runtime " +
      "unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0195} already in the data (ripple bounce off invisible ◎ ` +
      "rings, path incl. bounces ≤¼ phone height); first world remains " +
      "implemented-unverified (not ✅) pending moto visual bounce check.";
  return { records, added: 0, updated, summary };
}
