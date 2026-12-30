/* ILY update vD:0.19.12 (2026-12-30), relayed by Dayne for Atlas:
 * "ripple tether removed, bar shimmer highest→bottom release
 * timer hold350-1600ms by bar height, speed x1.5 max, frozen
 * satellites 20combo +every20 cap5. Astral space FX
 * stardust/orbital rings/moonlets nebula dust comets pulsar
 * diffraction. Moto owed."
 * The tether added in vD:0.19.11 (combo-bar colour + tether to
 * border) is removed — relayed as "ripple tether removed", so
 * the removal is recorded on both the ripple mechanic and the
 * combo state, and the vD:0.19.11 tether wording is superseded,
 * not deleted from history. The bar shimmer runs
 * highest→bottom; a release timer holds 350–1600ms by bar
 * height; speed ×1.5 max (what the multiplier applies to —
 * shimmer, release or ripple — was not relayed, so none is
 * claimed and the 60px/s ripple speed is left unchanged).
 * Frozen satellites: first at 20 combo, +1 every further 20,
 * cap 5 (thresholds 20/40/60/80/100 are that arithmetic).
 * Astral space FX gain stardust, orbital rings, moonlets,
 * nebula dust, comets and pulsar diffraction — recorded as a
 * new Mechanic under Transit 1.1 (The Astral Plane), since no
 * Astral FX mechanic existed; counts/rates/colours not relayed.
 * "Moto owed" recorded verbatim: none of this has been checked
 * on the moto g57, so Dark World / The Dark Room / Transit 0
 * and The Astral Interior stay implemented-unverified, NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01912 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, new record insert-if-absent, field
 * caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01912 = "ILY update vD:0.19.12 (2026-12-30)";
const TETHER =
  "Ripple tether removed (supersedes the vD:0.19.11 combo-bar " +
  "tether to the border; combo-bar colour carries forward).";
const BAR_SHIMMER =
  "Bar shimmer runs highest→bottom; release timer hold " +
  "350–1600ms by bar height; speed ×1.5 max (what the " +
  "multiplier applies to was not relayed).";
const SATELLITES =
  "Frozen satellites: first at 20 combo, +1 every further 20 " +
  "combo, cap 5.";
const ASTRAL_FX =
  "Astral space FX: stardust, orbital rings, moonlets, nebula " +
  "dust, comets, pulsar diffraction (counts/rates/colours not " +
  "relayed).";
const EVIDENCE =
  "Moto owed (relayed verbatim) — the tether removal, bar " +
  "shimmer/release timer, frozen satellites and Astral FX " +
  "have not been checked on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update " +
  "reports no moto g57 pass, so the existing blockers stand " +
  "with the vD:0.19.12 visuals now on the moto checklist.";
const NOTE =
  `${UPDATE_MARKER_01912}: ${TETHER} ${BAR_SHIMMER} ${SATELLITES} ` +
  `${ASTRAL_FX} ${EVIDENCE}`;
const SHORT_NOTE =
  "ILY vD:0.19.12: tether removed, bar shimmer/release, " +
  "frozen satellites, Astral FX; moto owed.";
const VERIFICATION =
  "ILY vD:0.19.12: ripple tether removed; bar shimmer " +
  "highest→bottom, release hold 350–1600ms by bar height, " +
  "speed ×1.5 max; frozen satellites 20 combo +every 20 " +
  "cap 5; Astral FX stardust/orbital rings/moonlets/nebula " +
  "dust/comets/pulsar diffraction; moto owed. Not ✅.";

const BAR_SHIMMER_DATA = {
  version: "vD:0.19.12",
  direction: "highest→bottom",
  releaseTimerHoldMs: [350, 1600],
  releaseTimerBy: "bar height",
  speedMultiplierMax: 1.5,
  speedAppliesTo: "not relayed (bar-shimmer clause; ripple 60px/s unchanged)",
  motoCheck: "owed",
};

const FROZEN_SATELLITES = {
  version: "vD:0.19.12",
  firstAtCombo: 20,
  everyFurtherCombo: 20,
  cap: 5,
  thresholdsCombo: [20, 40, 60, 80, 100],
  motoCheck: "owed",
};

const COMBO_BAR = {
  version: "vD:0.19.12",
  colour: "combo-bar colour (value not relayed; carried forward from vD:0.19.11)",
  tether: "removed (vD:0.19.12 ripple tether removed; supersedes vD:0.19.11 tether to border)",
  perimeter: "bottom fills 20, sides 60, grace/drain (carried forward)",
  barShimmer: BAR_SHIMMER_DATA,
  frozenSatellites: FROZEN_SATELLITES,
  motoCheck: "owed",
};

const ASTRAL_FX_DATA = {
  version: "vD:0.19.12",
  effects: ["stardust", "orbital rings", "moonlets", "nebula dust",
    "comets", "pulsar diffraction"],
  countsRatesColours: "not relayed",
  motoCheck: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.12")) return;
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

const ASTRAL_FX_RECORD: SpecRec = {
  id: "mech-astral-space-fx", type: "Mechanic",
  title: "Astral space FX — stardust, orbital rings, moonlets, nebula dust, comets, pulsar diffraction",
  parentId: "stage-4-astral-navigation",
  area: "The Astral Interior", zone: "The Astral Plane", stage: "Transit 1.1",
  destination: "", scene: "", order: 432,
  status: "implemented-unverified", role: "transit",
  summary: `${UPDATE_MARKER_01912}: ${ASTRAL_FX} ${EVIDENCE}`,
  entryGate: "", completionGate: "", minTaps: null, minActions: null,
  variable: "", duration: "", failure: "", persistence: "", rewards: "",
  dependencies: "",
  source: "ILY update vD:0.19.12 relayed 2026-12-30",
  verification: VERIFICATION,
  notes: `${NOTE} ${BLOCKERS} Recorded under Transit 1.1 ` +
    "(The Astral Plane) as the Astral space FX home; which " +
    "Transit 1 Steps each effect appears in was not relayed.",
  tags: ["mechanic", "astral-fx", "vd-0.19.12"],
  x: 1103, y: 383,
  extra: { chapterId: "stage-4-astral-navigation", astralSpaceFx: ASTRAL_FX_DATA },
  createdAt: "", updatedAt: "",
};

export interface IlyUpdate01912Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01912ToData(input: SpecRec[]): IlyUpdate01912Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  let added = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  if (!byId.has(ASTRAL_FX_RECORD.id)) {
    records.push({ ...ASTRAL_FX_RECORD, tags: [...ASTRAL_FX_RECORD.tags],
      extra: { ...ASTRAL_FX_RECORD.extra } });
    byId.set(ASTRAL_FX_RECORD.id, records[records.length - 1]!);
    added++;
  }

  touch("mech-tap-ripples", (r) => {
    appendField(r, "summary",
      `${UPDATE_MARKER_01912}: ${TETHER} ${BAR_SHIMMER} ${EVIDENCE}`);
    setExtra(r, "rippleTether", {
      version: "vD:0.19.12", tether: "removed",
      supersedes: "vD:0.19.11 combo-bar tether to border",
      motoCheck: "owed",
    });
    setExtra(r, "barShimmer", BAR_SHIMMER_DATA);
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "Ripple merge/charge (taps<350ms, ×4/95/×2.4, 60px/s), " +
      "bounce off the 4 rings and cap 36 carry forward (not " +
      "mentioned); speed ×1.5 max is not applied to the ripple " +
      "speed here because its target was not relayed.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.12", "tether-removed", "bar-shimmer");
  });

  touch("state-combo", (r) => {
    if (r.title === "Combo / perimeter — combo-bar colour + tether to border")
      r.title = "Combo / perimeter — combo-bar colour, bar shimmer, frozen satellites (tether removed)";
    appendField(r, "summary",
      `${UPDATE_MARKER_01912}: ${TETHER} ${BAR_SHIMMER} ${SATELLITES} ${EVIDENCE}`);
    setExtra(r, "comboBar", COMBO_BAR);
    setExtra(r, "barShimmer", BAR_SHIMMER_DATA);
    setExtra(r, "frozenSatellites", FROZEN_SATELLITES);
    /* The vD:0.19.11 tether tag no longer describes the state. */
    r.tags = r.tags.filter((t) => t !== "tether");
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.12", "bar-shimmer", "frozen-satellites");
  });

  touch("mech-rainbow-sparkles", (r) => {
    appendField(r, "notes", `${UPDATE_MARKER_01912}: ${BAR_SHIMMER} ` +
      "Recorded in full on state-combo / mech-tap-ripples; " +
      "whether the bar shimmer is this shimmer system was not " +
      `relayed. ${EVIDENCE}`);
    addTags(r, "vd-0.19.12", "bar-shimmer");
  });

  for (const id of ["area-astral-interior", "zone-astral",
    "stage-4-astral-navigation", "dest-astral-plane"]) {
    touch(id, (r) => {
      appendField(r, "notes",
        `${UPDATE_MARKER_01912}: ${ASTRAL_FX} ${EVIDENCE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.12", "astral-fx");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.11")
      r.extra.ilyDevVersion = "vD:0.19.12";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.12");
  });

  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      /* Notes/verification are at their caps on these records;
       * the short line lands where it fits, the tag always does. */
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.12");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01912}: moto checklist grows (moto owed) — ` +
      "ripple tether gone; bar shimmer highest→bottom with " +
      "release-timer hold 350–1600ms by bar height and speed " +
      "×1.5 max; frozen satellites at 20 combo +every 20, " +
      "cap 5; Astral space FX stardust, orbital rings, " +
      "moonlets, nebula dust, comets, pulsar diffraction. " +
      "Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.12");
  });

  const updated = updatedIds.size;
  const summary = added || updated
    ? `${UPDATE_MARKER_01912} applied: +${added} record, ${updated} ` +
      "records updated — ripple tether removed; bar shimmer " +
      "highest→bottom, release hold 350–1600ms by bar height, " +
      "speed ×1.5 max; frozen satellites 20 combo +every 20 " +
      "cap 5; Astral space FX stardust/orbital rings/moonlets/" +
      "nebula dust/comets/pulsar diffraction; moto owed. First " +
      "world and Astral Interior stay implemented-unverified " +
      "(not ✅). Atlas only — ILY runtime unchanged by this " +
      "Atlas edit."
    : `${UPDATE_MARKER_01912} already in the data (tether removed; ` +
      "bar shimmer highest→bottom, release 350–1600ms, speed " +
      "×1.5 max; frozen satellites 20 +every 20 cap 5; Astral " +
      "FX); first world remains implemented-unverified (not ✅) " +
      "pending moto check.";
  return { records, added, updated, summary };
}
