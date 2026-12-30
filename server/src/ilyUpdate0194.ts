/* ILY update vD:0.19.4 (2026-12-29), relayed by Dayne for Atlas:
 * Dark World opening messages redistributed 3/6/12 → 6/6/9 — red dot
 * 6 lines (progress 1–38), orb 6 (39–112), podium 9 (151–270), plus
 * 3 lines between phases; 24 total preserved. Reset 1–20 warped with
 * the same mapping; message decay A and cumulative 5.00
 * progress/message unchanged.
 * Exact per-line thresholds/texts were NOT in the relayed update, so
 * none are invented here: pre-vD:0.19.4 threshold lists in older
 * scene notes and beat titles are flagged superseded for distribution
 * and need re-audit before exact thresholds are quoted again.
 * ✅ verdict unchanged: this update reports no moto g57 pass and no
 * visual ripple verification, so Dark World / The Dark Room /
 * Transit 0 stay implemented-unverified.
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyIlyUpdate0194, preserving user edits
 * (summary rewrites are exact-match only; appends are marker-guarded). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_0194 = "ILY update vD:0.19.4 (2026-12-29)";
const DIST =
  "Dark World opening messages redistributed 3/6/12 → 6/6/9: red dot 6 lines " +
  "(progress 1–38), orb 6 (39–112), podium 9 (151–270), plus 3 lines between " +
  "phases; 24 total preserved.";
const RESET =
  "Reset 1–20 warped with the same mapping; message decay A and cumulative " +
  "5.00 progress/message unchanged.";
const CAVEAT =
  "Exact per-line thresholds/texts were not in the relayed update — " +
  "pre-vD:0.19.4 threshold lists in older notes/beat titles are superseded " +
  "for distribution and need re-audit before exact thresholds are quoted.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update reports no moto g57 " +
  "pass and no visual ripple verification, so the existing blockers stand.";
const NOTE = `${UPDATE_MARKER_0194}: ${DIST} ${RESET} ${CAVEAT}`;
/* Compact: verification fields cap at 2000 chars and Dark World /
 * The Dark Room / Transit 0 already carry long blocker text; the
 * full note lands in notes, this is the verification-field form. */
const VERIFICATION =
  `${UPDATE_MARKER_0194}: opening messages 6/6/9 + 3 between phases, 24 total; ` +
  "Reset 1–20 warped same mapping, decay A / cumulative 5.00 unchanged; exact " +
  "thresholds flagged for re-audit. Not ✅ — moto + ripple blockers stand.";

const OPENING_MESSAGES = {
  version: "vD:0.19.4",
  previousDistribution: "3/6/12",
  totalLines: 24,
  redDot: { lines: 6, progress: [1, 38] },
  orb: { lines: 6, progress: [39, 112] },
  podium: { lines: 9, progress: [151, 270] },
  betweenPhases: 3,
  resetWarp: "Reset 1–20 warped with the same mapping",
  decayA: "unchanged",
  cumulativeProgressPerMessage: 5.0,
};

/* Scene summaries that quoted the old distribution, rewritten only
 * when they still match the pre-update text exactly (a user-edited
 * summary is left alone and gets the marker note appended instead). */
const SUMMARY_REWRITES: Record<string, { from: string; to: string }> = {
  "scene-red-dot-circle": {
    from: "First contact in darkness; narration lines 1–3 land on fresh progress thresholds 1, 14 and 28.",
    to: "First contact in darkness; 6 opening narration lines land across fresh progress 1–38 (vD:0.19.4, was 3).",
  },
  "scene-listening-room-orb": {
    from: "Progress 39–112 depth forming, 113–150 clear-orb dwell: flat circle becomes a shaded, rainbow-sparkling orb, camera walking-gait unsteady; narration lines 4–10 land on fresh progress thresholds 42–126.",
    to: "Progress 39–112 depth forming, 113–150 clear-orb dwell: flat circle becomes a shaded, rainbow-sparkling orb, camera walking-gait unsteady; 6 opening narration lines land across progress 39–112 (vD:0.19.4).",
  },
  "scene-listening-room-room": {
    from: "Diagonal room lines and planes fade in over a long approach span while narration lines 11–14 land on fresh progress thresholds 140–182.",
    to: "Diagonal room lines and planes fade in over a long approach span; opening lines on this span count toward the 3 between-phase lines and the podium phase's 9 (progress 151–270) of 24 total (vD:0.19.4).",
  },
  "scene-podium-heart-clear-heart": {
    from: "Clear upright heart dwell, progress 209–250 (42 progress): beating and glimmering while the podium finishes rising (begun progress 200, fully risen progress 250); narration lines 15–20 land on fresh progress thresholds 194–246.",
    to: "Clear upright heart dwell, progress 209–250 (42 progress): beating and glimmering while the podium finishes rising (begun progress 200, fully risen progress 250); the podium phase carries 9 opening narration lines across progress 151–270 (vD:0.19.4, was 12).",
  },
  "scene-podium-heart-mid-pitch": {
    from: "Lay-down, progress 251–270 (20 progress): the same 3D heart pitches backward — no sideways roll, no 2D swap; walking gait eases out; narration lines 21–23 land on fresh progress thresholds 252, 260 and 268.",
    to: "Lay-down, progress 251–270 (20 progress): the same 3D heart pitches backward — no sideways roll, no 2D swap; walking gait eases out; opening lines here are part of the podium phase's 9 across progress 151–270 (vD:0.19.4, was 12).",
  },
  "scene-podium-heart-laid-down": {
    from: "Laid-down final approach, progress 271–280: flat on its back on the podium, apex toward camera; camera steady; narration line 24 lands on fresh progress 276.",
    to: "Laid-down final approach, progress 271–280: flat on its back on the podium, apex toward camera; camera steady; past the podium phase (151–270, 9 lines), with 3 of the 24 opening lines falling between phases (vD:0.19.4).",
  },
  "mech-narration-decay": {
    from: "Each reset drops exactly one narration line, thresholds scale proportionally.",
    to: "Each reset drops exactly one narration line (24→4), thresholds warped with the same mapping; vD:0.19.4 distribution red dot 6 / orb 6 / podium 9 + 3 between phases, decay A + cumulative 5.00 unchanged.",
  },
};

/* Beat records whose titles quote a pre-vD:0.19.4 progress threshold. */
const THRESHOLD_BEATS = [
  "beat-red-dot-circle-1", "beat-red-dot-circle-2", "beat-red-dot-circle-3",
  "beat-listening-room-orb-1", "beat-listening-room-orb-2", "beat-listening-room-orb-3",
  "beat-podium-heart-clear-heart-1", "beat-podium-heart-clear-heart-2",
  "beat-podium-heart-clear-heart-3", "beat-podium-heart-mid-pitch-1",
  "beat-podium-heart-mid-pitch-2", "beat-podium-heart-mid-pitch-3",
  "beat-podium-heart-laid-down-1",
];

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes(UPDATE_MARKER_0194)) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  // Never push a field past its schema cap (the full text is in notes).
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}

export interface IlyUpdate0194Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate0194ToData(input: SpecRec[]): IlyUpdate0194Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  // Structured distribution on the Stage + the decay mechanic, so the
  // 6/6/9 + 3 split is queryable, not only prose.
  for (const id of ["stage-1-opening-approach", "mech-narration-decay"]) {
    touch(id, (r) => {
      if (JSON.stringify(r.extra.openingMessages) !== JSON.stringify(OPENING_MESSAGES))
        r.extra.openingMessages = OPENING_MESSAGES;
    });
  }

  // Scene/mechanic summaries quoting the old split.
  for (const [id, rw] of Object.entries(SUMMARY_REWRITES)) {
    touch(id, (r) => { if (r.summary === rw.from) r.summary = rw.to; });
  }

  // Phase destinations: the per-phase counts on the Place records.
  const phaseNotes: Record<string, string> = {
    "dest-red-dot": "red dot phase now carries 6 opening lines across progress 1–38 (was 3).",
    "dest-listening-room": "orb phase carries 6 opening lines across progress 39–112.",
    "dest-podium-heart": "podium phase now carries 9 opening lines across progress 151–270 (was 12).",
  };
  for (const [id, text] of Object.entries(phaseNotes)) {
    touch(id, (r) => {
      appendField(r, "notes", `${UPDATE_MARKER_0194}: ${text} ${DIST} ${RESET}`);
      addTags(r, "vd-0.19.4");
    });
  }

  // Scenes carrying the old full threshold list in notes: correction
  // appended so the stale list is never read as current.
  for (const id of Object.keys(SUMMARY_REWRITES)) {
    if (id === "mech-narration-decay") continue;
    touch(id, (r) => { appendField(r, "notes", NOTE); addTags(r, "vd-0.19.4"); });
  }

  // Decay/reset machinery: warped same mapping, decay A + 5.00 held.
  touch("mech-narration-decay", (r) => {
    appendField(r, "notes", NOTE);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.4");
  });
  for (const id of ["mech-triple-30", "state-resets-deaths"]) {
    touch(id, (r) => {
      appendField(r, "notes",
        `${UPDATE_MARKER_0194}: ${RESET} Required-progress decay itself is untouched by the ` +
        `message redistribution. ${DIST}`);
      addTags(r, "vd-0.19.4");
    });
  }

  // Beat titles quoting old thresholds: flag, never silently retitle
  // (the new exact thresholds were not relayed).
  for (const id of THRESHOLD_BEATS) {
    touch(id, (r) => {
      appendField(r, "notes",
        `${UPDATE_MARKER_0194}: the progress threshold in this beat's title is pre-vD:0.19.4 ` +
        `and superseded for distribution (6/6/9 + 3 between phases, 24 total); exact new ` +
        `thresholds need re-audit.`);
      if (r.extra.openingThresholdsSupersededBy !== "vD:0.19.4")
        r.extra.openingThresholdsSupersededBy = "vD:0.19.4";
      addTags(r, "vd-0.19.4");
    });
  }

  // First world + region + Transit 0: the update and the ✅ verdict.
  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.4");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_0194}: moto checklist grows — opening message pacing on device ` +
      "(red dot 6 across progress 1–38, orb 6 across 39–112, podium 9 across 151–270, " +
      "3 between phases, 24 total; Reset 1–20 warped same mapping). Exact per-line " +
      "thresholds still need re-audit. Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.4");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_0194} applied: ${updated} records updated — opening messages ` +
      "3/6/12 → 6/6/9 (red dot 6 @ progress 1–38, orb 6 @ 39–112, podium 9 @ 151–270, " +
      "3 between phases, 24 total preserved); Reset 1–20 warped same mapping, decay A / " +
      "cumulative 5.00 unchanged; exact per-line thresholds flagged for re-audit (not " +
      "relayed, not invented). First world stays implemented-unverified (not ✅). " +
      "Atlas only — ILY runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_0194} already in the data (6/6/9 + 3 between phases, 24 total); ` +
      "first world remains implemented-unverified (not ✅).";
  return { records, added: 0, updated, summary };
}
