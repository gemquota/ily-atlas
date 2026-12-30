/* ILY update vD:0.19.17 (2026-12-30), relayed by Dayne for Atlas:
 * "all4 progress bonus bounce8 bar10 frozen10 charge8 max36,
 * base x0.81 pacing241 taps preserved."
 * All four mechanisms now give a progress bonus: bounce 8,
 * bar 10, frozen 10, charge 8, max 36 — 8+10+10+8 = 36, so
 * max reads as the combined ceiling when all four are maxed
 * (arithmetic, recorded as such). Base progress scaled ×0.81
 * so pacing is preserved at 241 taps.
 * Not relayed, so not claimed: the bonus units (progress
 * points? percent?), whether each number is a cap, a rate or
 * a per-event award, what triggers each bonus, base of what
 * exactly the ×0.81 scales, and what endpoint the 241 taps
 * paces to. Bounce/charge sit on the ripple records (bounce
 * off the target rings, merged-ripple charge), bar/frozen on
 * the combo record (combo bar, frozen satellites) — that
 * placement follows the existing records, not new relayed
 * detail.
 * No moto pass was reported with this update, so the owed
 * moto FPS/sequence/feel checks stand and Dark World / The
 * Dark Room / Transit 0 stay implemented-unverified, NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01917 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01917 = "ILY update vD:0.19.17 (2026-12-30)";
const BONUS =
  "All four mechanisms give a progress bonus: bounce 8, bar " +
  "10, frozen 10, charge 8, max 36 (8+10+10+8 = 36, so max " +
  "reads as the combined ceiling; relayed verbatim — bonus " +
  "units, whether each number is a cap/rate/per-event award, " +
  "and what triggers each bonus were not relayed).";
const PACING =
  "Base progress ×0.81, pacing preserved at 241 taps " +
  "(relayed verbatim; base of what exactly, and what " +
  "endpoint the 241 taps paces to, were not relayed).";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: no moto pass " +
  "was reported with vD:0.19.17, so the owed moto " +
  "FPS/sequence/feel checks stand.";
const NOTE = `${UPDATE_MARKER_01917}: ${BONUS} ${PACING}`;
const SHORT_NOTE =
  "ILY vD:0.19.17: all-4 progress bonus bounce 8 · bar 10 · " +
  "frozen 10 · charge 8, max 36; base ×0.81, pacing 241 " +
  "taps preserved.";
const VERIFICATION =
  "ILY vD:0.19.17: all-4 progress bonus bounce 8/bar 10/" +
  "frozen 10/charge 8, max 36; base ×0.81, pacing 241 taps " +
  "preserved. Moto checks still owed. Not ✅.";

const BONUS_DATA = {
  version: "vD:0.19.17",
  bounce: 8,
  bar: 10,
  frozen: 10,
  charge: 8,
  max: 36,
  maxMeaning:
    "8+10+10+8 = 36 (arithmetic); reads as the combined " +
    "ceiling when all four are maxed — not separately relayed",
  baseMultiplier: 0.81,
  pacingTaps: 241,
  pacing: "241 taps preserved (endpoint not relayed)",
  units:
    "not relayed (progress points vs percent; cap vs rate " +
    "vs per-event award; triggers; base of the ×0.81)",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.17")) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
function setExtra(r: SpecRec, key: string, value: unknown) {
  if (JSON.stringify(r.extra[key]) !== JSON.stringify(value)) r.extra[key] = value;
}

export interface IlyUpdate01917Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01917ToData(input: SpecRec[]): IlyUpdate01917Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // Bounce + charge: the ripple mechanisms.
  touch("mech-tap-ripples", (r) => {
    setExtra(r, "progressBonus01917", BONUS_DATA);
    appendField(r, "summary",
      `${UPDATE_MARKER_01917}: bounce progress bonus 8, ` +
      `charge progress bonus 8. ${BONUS} ${PACING}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.17", "progress-bonus");
  });

  // The rings are the bounce surface.
  touch("mech-accuracy-rings", (r) => {
    setExtra(r, "progressBonus01917", BONUS_DATA);
    appendField(r, "notes",
      `${UPDATE_MARKER_01917}: bounce progress bonus 8 off ` +
      `these rings. ${BONUS} ${PACING} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.17", "progress-bonus");
  });

  // Bar + frozen: the combo mechanisms.
  touch("state-combo", (r) => {
    setExtra(r, "progressBonus01917", BONUS_DATA);
    appendField(r, "summary",
      `${UPDATE_MARKER_01917}: bar progress bonus 10, ` +
      `frozen progress bonus 10. ${BONUS} ${PACING}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.17", "progress-bonus");
  });

  // Pacing lives on the opening Stage.
  touch("stage-1-opening-approach", (r) => {
    setExtra(r, "progressBonus01917", BONUS_DATA);
    appendField(r, "summary", `${UPDATE_MARKER_01917}: ${BONUS} ${PACING}`);
    appendField(r, "notes", SHORT_NOTE);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.17", "progress-bonus");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.16")
      r.extra.ilyDevVersion = "vD:0.19.17";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.17");
  });

  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      setExtra(r, "progressBonus01917", BONUS_DATA);
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.17", "progress-bonus");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_01917} applied: ${updated} records ` +
      "updated — all-4 progress bonus bounce 8/bar 10/frozen " +
      "10/charge 8, max 36; base ×0.81, pacing 241 taps " +
      "preserved. First world stays implemented-unverified " +
      "(not ✅); moto checks still owed. Atlas only — ILY " +
      "runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_01917} already in the data (all-4 ` +
      "progress bonus bounce 8/bar 10/frozen 10/charge 8, " +
      "max 36; base ×0.81, pacing 241 taps preserved); first " +
      "world remains implemented-unverified (not ✅), moto " +
      "checks still owed.";
  return { records, added: 0, updated, summary };
}
