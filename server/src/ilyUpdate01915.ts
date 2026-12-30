/* ILY update vD:0.19.15 (2026-12-30), relayed by Dayne for Atlas:
 * "shimmers 4x, bar drop 8 passes, orb third smaller flat
 * minimalist erratic faster. Moto feel owed."
 * Shimmers 4x — what is multiplied (count, frequency, size or
 * brightness) was not relayed, so none is claimed; cap 520, the
 * 2-pass brighter iridescent rendering, shared current flow and
 * ribbon bursts carry forward unstated-changed. Bar drop in 8
 * passes — what drops, what triggers it and how it sits with
 * the vD:0.19.12 bar shimmer/release timer were not relayed.
 * Orb a third smaller (×2/3 by arithmetic), flat, minimalist,
 * erratic and faster — no speed value or erratic pattern was
 * relayed; the Listening Room sequence/progress figures carry
 * forward. "Moto feel owed" recorded verbatim: the feel of
 * this on the moto g57 has not been checked, so Dark World /
 * The Dark Room / Transit 0 stay implemented-unverified,
 * NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01915 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01915 = "ILY update vD:0.19.15 (2026-12-30)";
const SHIMMERS =
  "Shimmers 4x (\"shimmers 4x\" relayed verbatim; what is " +
  "multiplied — count, frequency, size or brightness — was " +
  "not relayed; cap 520, 2 passes brighter iridescent, " +
  "shared current flow and ribbon bursts carry forward).";
const BAR_DROP =
  "Bar drop in 8 passes (\"bar drop 8 passes\" relayed " +
  "verbatim; what drops, what triggers it and how it sits " +
  "with the vD:0.19.12 bar shimmer highest→bottom / release " +
  "timer hold 350–1600ms were not relayed).";
const ORB =
  "Orb a third smaller, flat, minimalist, erratic and faster " +
  "(\"orb third smaller flat minimalist erratic faster\" " +
  "relayed verbatim; a third smaller is ×2/3 by arithmetic; " +
  "no speed value or erratic pattern was relayed).";
const EVIDENCE =
  "Moto feel owed (relayed verbatim) — the feel of the 4x " +
  "shimmers, 8-pass bar drop and smaller erratic orb has not " +
  "been checked on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update " +
  "reports no moto g57 pass, so the existing blockers stand " +
  "with the vD:0.19.15 shimmer/bar/orb feel now on the moto " +
  "checklist.";
const NOTE =
  `${UPDATE_MARKER_01915}: ${SHIMMERS} ${BAR_DROP} ${ORB} ${EVIDENCE}`;
const SHORT_NOTE =
  "ILY vD:0.19.15: shimmers 4x; bar drop 8 passes; orb a " +
  "third smaller, flat minimalist, erratic faster; moto feel owed.";
const VERIFICATION =
  "ILY vD:0.19.15: shimmers 4x; bar drop 8 passes; orb a " +
  "third smaller, flat minimalist, erratic faster; moto feel " +
  "owed. Not ✅.";

const BAR_DROP_DATA = {
  version: "vD:0.19.15",
  passes: 8,
  form: "bar drop (what drops / trigger not relayed)",
  relationToBarShimmer:
    "not relayed (vD:0.19.12 bar shimmer highest→bottom, release 350–1600ms carries unstated-changed)",
  motoFeel: "owed",
};

const ORB_DATA = {
  version: "vD:0.19.15",
  size: "a third smaller (×2/3 by arithmetic)",
  style: "flat, minimalist",
  motion: "erratic, faster (speed/pattern not relayed)",
  motoFeel: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.15")) return;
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

export interface IlyUpdate01915Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01915ToData(input: SpecRec[]): IlyUpdate01915Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  touch("mech-rainbow-sparkles", (r) => {
    if (r.title === "Rainbow shimmers — 2 passes, brighter, iridescent; shared current flow, ribbon bursts (cap 520)")
      r.title = "Rainbow shimmers — 4x, 2 passes brighter iridescent; shared current flow, ribbon bursts (cap 520)";
    const existing = (r.extra.shimmers && typeof r.extra.shimmers === "object")
      ? r.extra.shimmers as Record<string, unknown> : {};
    setExtra(r, "shimmers", {
      ...existing,
      version: "vD:0.19.15",
      multiplier: "4x (what is multiplied — count/frequency/size/brightness — not relayed)",
      motoCheck: "owed (moto feel owed)",
    });
    appendField(r, "summary",
      `${UPDATE_MARKER_01915}: ${SHIMMERS} ${EVIDENCE}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.15", "shimmers-4x");
  });

  touch("state-combo", (r) => {
    if (r.title === "Combo / perimeter — combo-bar colour, bar shimmer, satellites per-ripple streak (tether removed)")
      r.title = "Combo / perimeter — combo-bar colour, bar shimmer/drop 8 passes, satellites per-ripple streak (tether removed)";
    setExtra(r, "barDrop", BAR_DROP_DATA);
    appendField(r, "summary",
      `${UPDATE_MARKER_01915}: ${BAR_DROP} ${EVIDENCE}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.15", "bar-drop");
  });

  touch("mech-tap-ripples", (r) => {
    setExtra(r, "barDrop", BAR_DROP_DATA);
    appendField(r, "notes",
      `${UPDATE_MARKER_01915}: ${BAR_DROP} Recorded in full on ` +
      `state-combo. ${EVIDENCE}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.15", "bar-drop");
  });

  for (const id of ["dest-listening-room", "scene-listening-room-orb"]) {
    touch(id, (r) => {
      if (id === "scene-listening-room-orb" && r.title === "Orb depth")
        r.title = "Orb — a third smaller, flat minimalist, erratic faster";
      setExtra(r, "orb01915", ORB_DATA);
      appendField(r, "summary",
        `${UPDATE_MARKER_01915}: ${ORB} ${EVIDENCE}`);
      appendField(r, "notes",
        `${NOTE} ${BLOCKERS} The orb depth/room wording above ` +
        "is superseded in form (flat, minimalist, a third " +
        "smaller); sequence/progress figures carry forward.");
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.15", "orb");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  touch("mech-fps-performance", (r) => {
    const existing = (r.extra.fpsPerformance && typeof r.extra.fpsPerformance === "object")
      ? r.extra.fpsPerformance as Record<string, unknown> : {};
    setExtra(r, "fpsPerformance", {
      ...existing,
      shimmers01915: "4x (multiplied dimension and FPS cost not relayed)",
      barDropPasses01915: 8,
      motoFeel: "owed",
    });
    appendField(r, "notes",
      `${UPDATE_MARKER_01915}: ${SHIMMERS} ${BAR_DROP} Recorded ` +
      "in full on mech-rainbow-sparkles / state-combo; the FPS " +
      `cost was not relayed. ${EVIDENCE}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.15", "shimmers-4x", "bar-drop");
  });

  touch("mech-hold-growth", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01915}: ${SHIMMERS} Recorded in full on ` +
      "mech-rainbow-sparkles; how hold growth interacts with " +
      `the 4x shimmers was not relayed. ${EVIDENCE}`);
    addTags(r, "vd-0.19.15", "shimmers-4x");
  });

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.14")
      r.extra.ilyDevVersion = "vD:0.19.15";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.15");
  });

  for (const id of ["area-dark-room", "zone-dark-room",
    "stage-1-opening-approach"]) {
    touch(id, (r) => {
      /* Notes/verification are at their caps on these records;
       * the short line lands where it fits, the tag always does. */
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.15");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01915}: moto checklist grows (moto feel ` +
      "owed) — feel on the moto g57 of shimmers 4x, the bar " +
      "drop in 8 passes, and the orb a third smaller, flat " +
      "minimalist, erratic and faster. Dark World ✅ stays " +
      "blocked until this pass is done.");
    addTags(r, "vd-0.19.15");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_01915} applied: ${updated} records ` +
      "updated — shimmers 4x; bar drop 8 passes; orb a third " +
      "smaller, flat minimalist, erratic faster; moto feel " +
      "owed. First world stays implemented-unverified " +
      "(not ✅). Atlas only — ILY runtime unchanged by this " +
      "Atlas edit."
    : `${UPDATE_MARKER_01915} already in the data (shimmers ` +
      "4x; bar drop 8 passes; orb a third smaller, flat " +
      "minimalist, erratic faster); first world remains " +
      "implemented-unverified (not ✅) pending moto feel check.";
  return { records, added: 0, updated, summary };
}
