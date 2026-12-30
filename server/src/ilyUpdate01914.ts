/* ILY update vD:0.19.14 (2026-12-30), relayed by Dayne for Atlas:
 * "satellites per-ripple streak fix, shimmer 2 passes brighter
 * iridescent, red dot +60 total340 bouncing bottom half
 * rainbow/hint, second centre pixel grows merge98-130,
 * messages every18. Moto FPS/sequence owed."
 * Satellites: the vD:0.19.12 frozen satellites (20 combo,
 * +every 20, cap 5) get a per-ripple streak fix — what the
 * bug was, and whether the thresholds/cap changed, were not
 * relayed, so 20/+20/cap 5 carry forward unstated-changed.
 * Shimmer: 2 passes, brighter, iridescent — no brightness
 * value or pass split relayed; cap 520, shared current flow
 * and ribbon bursts carry forward. Opening sequence: red dot
 * +60, total 340 (was 280 by arithmetic on the relayed
 * figures), bouncing in the bottom half, rainbow/hint as
 * relayed (a rainbow hint vs rainbow plus a hint was not
 * specified); a second centre pixel grows and merges across
 * progress 98–130 — the prior red-dot phase ended at 38, and
 * 38+60=98 aligns with the merge start (arithmetic, the
 * phase boundary was not separately relayed). Messages every
 * 18 — the unit (progress/taps/seconds) and how this sits
 * with the 24-line 6/6/9 distribution, decay A and Reset
 * 1–20 were not relayed, so those are flagged for re-audit,
 * not rewritten. "Moto FPS/sequence owed" recorded verbatim:
 * neither FPS nor the new sequence has been checked on the
 * moto g57, so Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified, NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01914 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, new record insert-if-absent, field
 * caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01914 = "ILY update vD:0.19.14 (2026-12-30)";
const SATELLITES =
  "Satellites per-ripple streak fix (\"satellites per-ripple " +
  "streak fix\" relayed verbatim; the bug fixed and whether " +
  "the vD:0.19.12 thresholds — first at 20, +1 every further " +
  "20, cap 5 — changed were not relayed, so they carry " +
  "forward unstated-changed).";
const SHIMMER =
  "Shimmer now renders in 2 passes, brighter and iridescent " +
  "(\"shimmer 2 passes brighter iridescent\" relayed " +
  "verbatim; brightness value and what each pass draws were " +
  "not relayed; cap 520, shared current flow and ribbon " +
  "bursts carry forward).";
const RED_DOT =
  "Red dot +60, total 340 (was 280), bouncing in the bottom " +
  "half, rainbow/hint as relayed (a rainbow hint vs rainbow " +
  "plus a hint was not specified; bounce speed/amplitude " +
  "not relayed).";
const CENTRE_PIXEL =
  "A second centre pixel grows and merges across progress " +
  "98–130 (\"second centre pixel grows merge98-130\" relayed " +
  "verbatim; what it merges into and its growth curve were " +
  "not relayed).";
const MESSAGES =
  "Messages every 18 (\"messages every18\" relayed verbatim; " +
  "the unit — progress, taps or seconds — and how this sits " +
  "with the 24-line 6/6/9 distribution, decay A and Reset " +
  "1–20 were not relayed, so those need re-audit).";
const EVIDENCE =
  "Moto FPS/sequence owed (relayed verbatim) — neither FPS " +
  "nor the new opening sequence has been checked on the " +
  "moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update " +
  "reports no moto g57 pass, so the existing blockers stand " +
  "with the vD:0.19.14 satellites/shimmer/sequence now on " +
  "the moto checklist.";
const NOTE =
  `${UPDATE_MARKER_01914}: ${SATELLITES} ${SHIMMER} ${RED_DOT} ` +
  `${CENTRE_PIXEL} ${MESSAGES} ${EVIDENCE}`;
const SHORT_NOTE =
  "ILY vD:0.19.14: satellites per-ripple streak fix; shimmer " +
  "2 passes brighter iridescent; red dot +60 total 340 " +
  "bouncing bottom half rainbow/hint; second centre pixel " +
  "grows merge 98–130; messages every 18; moto FPS/sequence owed.";
const VERIFICATION =
  "ILY vD:0.19.14: satellites per-ripple streak fix; shimmer " +
  "2 passes, brighter, iridescent; red dot +60 total 340 " +
  "bouncing bottom half rainbow/hint; second centre pixel " +
  "grows, merge 98–130; messages every 18; moto " +
  "FPS/sequence owed. Not ✅.";

const SATELLITES_FIX = {
  version: "vD:0.19.14",
  fix: "satellites per-ripple streak fix (verbatim; bug not relayed)",
  basis: "per-ripple streak",
  previousBasis: "frozen satellites 20 combo +every 20 cap 5 (vD:0.19.12)",
  thresholds: "not stated changed — 20/+20/cap 5 carried forward",
  motoCheck: "owed",
};

const OPENING_SEQUENCE = {
  version: "vD:0.19.14",
  redDot: {
    addedProgress: 60,
    totalProgress: 340,
    previousTotalProgress: 280,
    bouncing: "bottom half (speed/amplitude not relayed)",
    rainbowHint: "rainbow/hint as relayed (rainbow hint vs rainbow + hint not specified)",
    derived:
      "prior red-dot phase 0–38 +60 = 98, aligning with the merge start (arithmetic; phase boundary not separately relayed)",
  },
  secondCentrePixel: {
    grows: true,
    mergeProgress: [98, 130],
    mergesInto: "not relayed",
    growthCurve: "not relayed",
  },
  messages: {
    every: 18,
    unit: "not relayed (progress/taps/seconds)",
    relationshipTo24LinesDecayResets: "not relayed — re-audit",
  },
  motoFpsSequence: "owed",
};

/* Prior shimmer tuning (vD:0.19.13 form) as the fallback base
 * when a live record has no shimmers extra; an existing extra
 * is merged over, never silently dropped. */
const SHIMMER_BASE = {
  version: "vD:0.19.13",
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
  flow: "shared current flow (strength/direction not relayed)",
  bursts: "ribbon bursts (count/size/lifetime/trigger not relayed)",
  motoCheck: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.14")) return;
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

const CENTRE_PIXEL_RECORD: SpecRec = {
  id: "mech-second-centre-pixel", type: "Mechanic",
  title: "Second centre pixel — grows, merges across progress 98–130",
  parentId: "stage-1-opening-approach",
  area: "Dark World", zone: "The Dark Room", stage: "Transit 0.1",
  destination: "", scene: "", order: 434,
  status: "implemented-unverified", role: "transit",
  summary: `${UPDATE_MARKER_01914}: ${CENTRE_PIXEL} ${RED_DOT} ${EVIDENCE}`,
  entryGate: "", completionGate: "", minTaps: null, minActions: null,
  variable: "", duration: "", failure: "", persistence: "", rewards: "",
  dependencies: "",
  source: "ILY update vD:0.19.14 relayed 2026-12-30",
  verification: VERIFICATION,
  notes: `${NOTE} ${BLOCKERS} Recorded under Transit 0.1 ` +
    "(The Dark Room) as the second-centre-pixel home; the " +
    "prior red-dot phase ended at progress 38 and 38+60=98 " +
    "aligns with the merge start, but the phase boundary and " +
    "what the pixel merges into were not separately relayed.",
  tags: ["mechanic", "second-centre-pixel", "vd-0.19.14",
    "opening-sequence"],
  x: 640, y: 423,
  extra: { chapterId: "stage-1-opening-approach",
    openingSequence01914: OPENING_SEQUENCE },
  createdAt: "", updatedAt: "",
};

export interface IlyUpdate01914Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01914ToData(input: SpecRec[]): IlyUpdate01914Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  let added = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  if (!byId.has(CENTRE_PIXEL_RECORD.id)) {
    records.push({ ...CENTRE_PIXEL_RECORD, tags: [...CENTRE_PIXEL_RECORD.tags],
      extra: { ...CENTRE_PIXEL_RECORD.extra } });
    byId.set(CENTRE_PIXEL_RECORD.id, records[records.length - 1]!);
    added++;
  }

  touch("state-combo", (r) => {
    if (r.title === "Combo / perimeter — combo-bar colour, bar shimmer, frozen satellites (tether removed)")
      r.title = "Combo / perimeter — combo-bar colour, bar shimmer, satellites per-ripple streak (tether removed)";
    appendField(r, "summary",
      `${UPDATE_MARKER_01914}: ${SATELLITES} ${EVIDENCE}`);
    const existing = (r.extra.frozenSatellites && typeof r.extra.frozenSatellites === "object")
      ? r.extra.frozenSatellites as Record<string, unknown> : {};
    setExtra(r, "frozenSatellites", {
      ...existing,
      version: "vD:0.19.14",
      basis: "per-ripple streak (fix; bug/threshold changes not relayed)",
      motoCheck: "owed",
    });
    setExtra(r, "satellitesStreakFix", SATELLITES_FIX);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14", "per-ripple-streak");
  });

  touch("mech-tap-ripples", (r) => {
    setExtra(r, "satellitesStreakFix", SATELLITES_FIX);
    appendField(r, "notes",
      `${UPDATE_MARKER_01914}: ${SATELLITES} Recorded in full ` +
      `on state-combo. ${EVIDENCE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14", "per-ripple-streak");
  });

  touch("mech-rainbow-sparkles", (r) => {
    if (r.title === "Rainbow shimmers — shared current flow, ribbon bursts, smaller/fainter half frequency (cap 520)")
      r.title = "Rainbow shimmers — 2 passes, brighter, iridescent; shared current flow, ribbon bursts (cap 520)";
    const existing = (r.extra.shimmers && typeof r.extra.shimmers === "object")
      ? r.extra.shimmers as Record<string, unknown> : SHIMMER_BASE;
    setExtra(r, "shimmers", {
      ...existing,
      version: "vD:0.19.14",
      passes: 2,
      brightness: "brighter (value not relayed)",
      finish: "iridescent",
      motoCheck: "owed",
    });
    appendField(r, "summary",
      `${UPDATE_MARKER_01914}: ${SHIMMER} ${EVIDENCE}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14", "iridescent", "two-passes");
  });

  touch("mech-fps-performance", (r) => {
    const existing = (r.extra.fpsPerformance && typeof r.extra.fpsPerformance === "object")
      ? r.extra.fpsPerformance as Record<string, unknown> : {};
    setExtra(r, "fpsPerformance", {
      ...existing,
      shimmerPasses01914: "2 passes, brighter, iridescent (FPS cost not relayed)",
      motoFps: "owed",
    });
    appendField(r, "notes",
      `${UPDATE_MARKER_01914}: ${SHIMMER} Recorded in full on ` +
      `mech-rainbow-sparkles; the FPS cost of the second pass ` +
      `was not relayed. ${EVIDENCE}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14", "two-passes");
  });

  touch("mech-hold-growth", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01914}: ${SHIMMER} Recorded in full on ` +
      "mech-rainbow-sparkles; how hold growth interacts with " +
      `the 2-pass brighter iridescent shimmer was not relayed. ${EVIDENCE}`);
    addTags(r, "vd-0.19.14", "iridescent");
  });

  for (const id of ["dest-red-dot", "scene-red-dot-circle"]) {
    touch(id, (r) => {
      setExtra(r, "openingSequence01914", OPENING_SEQUENCE);
      appendField(r, "summary",
        `${UPDATE_MARKER_01914}: ${RED_DOT} ${CENTRE_PIXEL} ${EVIDENCE}`);
      appendField(r, "notes",
        `${NOTE} ${BLOCKERS} The progress 0–38 / of-280 wording ` +
        "above is superseded by +60 / total 340; exact new " +
        "phase boundaries were not relayed beyond merge 98–130.");
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.14", "opening-sequence");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  for (const id of ["dest-listening-room", "scene-listening-room-orb"]) {
    touch(id, (r) => {
      setExtra(r, "openingSequence01914", OPENING_SEQUENCE);
      appendField(r, "notes",
        `${UPDATE_MARKER_01914}: ${CENTRE_PIXEL} ${RED_DOT} ` +
        "Recorded in full on mech-second-centre-pixel; how the " +
        "98–130 merge sits against the orb phase (previously " +
        `progress 39–112) was not relayed. ${EVIDENCE}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.14", "opening-sequence");
    });
  }

  touch("mech-narration-decay", (r) => {
    if (r.title === "Narration decay (24→4 lines)")
      r.title = "Narration decay (24→4 lines) — messages every 18";
    setExtra(r, "messageCadence01914", {
      version: "vD:0.19.14",
      every: 18,
      unit: "not relayed (progress/taps/seconds)",
      relationshipTo24LinesDecayResets: "not relayed — re-audit",
      motoSequence: "owed",
    });
    appendField(r, "summary",
      `${UPDATE_MARKER_01914}: ${MESSAGES} ${EVIDENCE}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14", "messages-every-18");
  });

  touch("stage-1-opening-approach", (r) => {
    if (r.completionGate === "Progress 280 → top-down ILY → tap to explode into Revelation.")
      r.completionGate = "Progress 340 → top-down ILY → tap to explode into Revelation.";
    setExtra(r, "openingSequence01914", OPENING_SEQUENCE);
    appendField(r, "summary",
      `${UPDATE_MARKER_01914}: ${RED_DOT} ${CENTRE_PIXEL} ` +
      `${MESSAGES} The 280-progress / reset figures above are ` +
      `superseded in total (340); reset/decay re-audit owed. ${EVIDENCE}`);
    appendField(r, "notes", SHORT_NOTE);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14");
    // Status deliberately untouched: implemented-unverified, not ✅.
  });

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.13")
      r.extra.ilyDevVersion = "vD:0.19.14";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.14");
  });

  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      /* Notes/verification are at their caps on these records;
       * the short line lands where it fits, the tag always does. */
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.14");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01914}: moto checklist grows (moto ` +
      "FPS/sequence owed) — FPS with the 2-pass brighter " +
      "iridescent shimmer and per-ripple-streak satellites; " +
      "the opening sequence on device: red dot +60 to total " +
      "340 bouncing in the bottom half with rainbow/hint, " +
      "second centre pixel growing and merging 98–130, " +
      "messages every 18. Dark World ✅ stays blocked until " +
      "this pass is done.");
    addTags(r, "vd-0.19.14", "opening-sequence");
  });

  const updated = updatedIds.size;
  const summary = added || updated
    ? `${UPDATE_MARKER_01914} applied: +${added} record, ${updated} ` +
      "records updated — satellites per-ripple streak fix; " +
      "shimmer 2 passes, brighter, iridescent; red dot +60 " +
      "total 340 bouncing bottom half rainbow/hint; second " +
      "centre pixel grows, merge 98–130; messages every 18; " +
      "moto FPS/sequence owed. First world stays " +
      "implemented-unverified (not ✅). Atlas only — ILY " +
      "runtime unchanged by this Atlas edit."
    : `${UPDATE_MARKER_01914} already in the data (satellites ` +
      "per-ripple streak fix; shimmer 2 passes brighter " +
      "iridescent; red dot +60 total 340; second centre pixel " +
      "merge 98–130; messages every 18); first world remains " +
      "implemented-unverified (not ✅) pending moto " +
      "FPS/sequence check.";
  return { records, added, updated, summary };
}
