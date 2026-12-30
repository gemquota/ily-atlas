/* ILY update vD:0.19.13 (2026-12-30), relayed by Dayne for Atlas:
 * "shimmer shared current flow ribbon bursts, FPS
 * allocation-free/adaptive resolution/explosion uncapped. Bench
 * shimmer5.34→1.18ms. Moto FPS owed."
 * Shimmers gain a shared current flow and ribbon bursts —
 * current strength/direction, ribbon count/size/lifetime and
 * what triggers a burst were not relayed, so none is claimed.
 * FPS work is allocation-free with adaptive resolution and an
 * uncapped explosion — which loop is allocation-free, the
 * adaptive-resolution range/steps/target, and which explosion
 * (and what cap it had) were not relayed; in particular the
 * shimmer cap 520 is not stated to have changed, and the
 * Psychedelic explosion Step is cross-referenced, not asserted
 * to be the uncapped one. The bench figure (shimmer
 * 5.34→1.18ms, ~4.5× faster / ~78% less time by arithmetic on
 * the relayed numbers) comes with no device/scene/shimmer
 * count, so it is recorded as a bench result, never as a moto
 * FPS result. "Moto FPS owed" recorded verbatim: no moto g57
 * FPS check has been done, so Dark World / The Dark Room /
 * Transit 0 stay implemented-unverified, NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01913 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, new record insert-if-absent, field
 * caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01913 = "ILY update vD:0.19.13 (2026-12-30)";
const SHIMMER =
  "Shimmers now share a current flow and burst as ribbons " +
  "(\"shimmer shared current flow ribbon bursts\" relayed " +
  "verbatim; current strength/direction, ribbon " +
  "count/size/lifetime and burst trigger not relayed).";
const FPS =
  "FPS work: allocation-free, adaptive resolution, explosion " +
  "uncapped (\"FPS allocation-free/adaptive " +
  "resolution/explosion uncapped\" relayed verbatim; which " +
  "loop is allocation-free, the adaptive-resolution " +
  "range/steps/target, and which explosion and what cap it " +
  "had were not relayed — the shimmer cap 520 is not stated " +
  "to have changed).";
const BENCH =
  "Bench: shimmer 5.34→1.18ms (~4.5× faster, ~78% less time " +
  "by arithmetic on the relayed figures; bench device, scene " +
  "and shimmer count not relayed, so this is not a moto FPS " +
  "result).";
const EVIDENCE =
  "Moto FPS owed (relayed verbatim) — the shared current " +
  "flow, ribbon bursts and FPS work have not been checked " +
  "for FPS on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update " +
  "reports no moto g57 FPS pass, so the existing blockers " +
  "stand with the vD:0.19.13 shimmer/FPS work now on the " +
  "moto checklist.";
const NOTE =
  `${UPDATE_MARKER_01913}: ${SHIMMER} ${FPS} ${BENCH} ${EVIDENCE}`;
const SHORT_NOTE =
  "ILY vD:0.19.13: shimmer shared current flow, ribbon " +
  "bursts; FPS allocation-free/adaptive resolution/explosion " +
  "uncapped; bench shimmer 5.34→1.18ms; moto FPS owed.";
const VERIFICATION =
  "ILY vD:0.19.13: shimmer shared current flow, ribbon " +
  "bursts; FPS allocation-free, adaptive resolution, " +
  "explosion uncapped; bench shimmer 5.34→1.18ms; moto FPS " +
  "owed. Not ✅.";

const SHIMMER_BENCH = {
  version: "vD:0.19.13",
  shimmerMsBefore: 5.34,
  shimmerMsAfter: 1.18,
  derived: "~4.5× faster, ~78% less time (arithmetic on the relayed figures)",
  deviceSceneCount: "not relayed — bench result, not a moto FPS result",
  motoFps: "owed",
};

const FPS_DATA = {
  version: "vD:0.19.13",
  allocationFree: "allocation-free (which loop not relayed)",
  adaptiveResolution: "adaptive resolution (range/steps/target not relayed)",
  explosion: "uncapped (which explosion / prior cap not relayed; shimmer cap 520 not stated changed)",
  benchShimmerMs: SHIMMER_BENCH,
  motoFps: "owed",
};

/* Prior shimmer tuning (vD:0.19.8 form, vD:0.19.9 retune) as the
 * fallback base when a live record has no shimmers extra; an
 * existing extra is merged over, never silently dropped. */
const SHIMMER_BASE = {
  version: "vD:0.19.9",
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
  motoCheck: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.13")) return;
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

const FPS_RECORD: SpecRec = {
  id: "mech-fps-performance", type: "Mechanic",
  title: "FPS performance — allocation-free, adaptive resolution, explosion uncapped (bench shimmer 5.34→1.18ms)",
  parentId: "stage-1-opening-approach",
  area: "Dark World", zone: "The Dark Room", stage: "Transit 0.1",
  destination: "", scene: "", order: 433,
  status: "implemented-unverified", role: "transit",
  summary: `${UPDATE_MARKER_01913}: ${FPS} ${BENCH} ${EVIDENCE}`,
  entryGate: "", completionGate: "", minTaps: null, minActions: null,
  variable: "", duration: "", failure: "", persistence: "", rewards: "",
  dependencies: "",
  source: "ILY update vD:0.19.13 relayed 2026-12-30",
  verification: VERIFICATION,
  notes: `${NOTE} ${BLOCKERS} Recorded under Transit 0.1 ` +
    "(The Dark Room) beside the shimmer mechanic the bench " +
    "measures; whether the allocation-free/adaptive-resolution " +
    "work is Dark-Room-only or app-wide was not relayed.",
  tags: ["mechanic", "fps-performance", "vd-0.19.13",
    "allocation-free", "adaptive-resolution"],
  x: 563, y: 423,
  extra: { chapterId: "stage-1-opening-approach", fpsPerformance: FPS_DATA },
  createdAt: "", updatedAt: "",
};

export interface IlyUpdate01913Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01913ToData(input: SpecRec[]): IlyUpdate01913Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  let added = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  if (!byId.has(FPS_RECORD.id)) {
    records.push({ ...FPS_RECORD, tags: [...FPS_RECORD.tags],
      extra: { ...FPS_RECORD.extra } });
    byId.set(FPS_RECORD.id, records[records.length - 1]!);
    added++;
  }

  touch("mech-rainbow-sparkles", (r) => {
    if (r.title === "Rainbow shimmers — smaller/fainter, half frequency, spread full width at top (cap 520)")
      r.title = "Rainbow shimmers — shared current flow, ribbon bursts, smaller/fainter half frequency (cap 520)";
    const existing = (r.extra.shimmers && typeof r.extra.shimmers === "object")
      ? r.extra.shimmers as Record<string, unknown> : SHIMMER_BASE;
    setExtra(r, "shimmers", {
      ...existing,
      version: "vD:0.19.13",
      flow: "shared current flow (strength/direction not relayed)",
      bursts: "ribbon bursts (count/size/lifetime/trigger not relayed)",
      bench: SHIMMER_BENCH,
      motoCheck: "owed",
    });
    appendField(r, "summary",
      `${UPDATE_MARKER_01913}: ${SHIMMER} ${BENCH} ${EVIDENCE}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "Faceted leaves/paper (5–9 faces, 3D tumble, specular, " +
      "life 8–13s to the top), smaller/fainter at half " +
      "frequency spreading full width at the top, and cap 520 " +
      "carry forward (not mentioned as changed).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.13", "shared-current-flow", "ribbon-bursts", "fps");
  });

  touch("mech-hold-growth", (r) => {
    appendField(r, "notes", `${UPDATE_MARKER_01913}: ${SHIMMER} ` +
      "Recorded in full on mech-rainbow-sparkles; how hold " +
      `growth interacts with the shared flow / ribbon bursts was not relayed. ${EVIDENCE}`);
    addTags(r, "vd-0.19.13", "ribbon-bursts");
  });

  touch("scene-rainbow-bloom-explosion", (r) => {
    appendField(r, "notes", `${UPDATE_MARKER_01913}: ${FPS} ` +
      "Recorded in full on mech-fps-performance; whether the " +
      "uncapped explosion is this Psychedelic explosion was " +
      `not relayed. ${EVIDENCE}`);
    addTags(r, "vd-0.19.13", "fps");
  });

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.12")
      r.extra.ilyDevVersion = "vD:0.19.13";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.13", "fps");
  });

  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      /* Notes/verification are at their caps on these records;
       * the short line lands where it fits, the tag always does. */
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.13");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01913}: moto checklist grows (moto FPS ` +
      "owed) — FPS on the moto g57 with shimmers in a shared " +
      "current flow bursting as ribbons; allocation-free loop, " +
      "adaptive resolution and the uncapped explosion under " +
      "load; bench shimmer 5.34→1.18ms is not a device result. " +
      "Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.13", "fps");
  });

  const updated = updatedIds.size;
  const summary = added || updated
    ? `${UPDATE_MARKER_01913} applied: +${added} record, ${updated} ` +
      "records updated — shimmer shared current flow, ribbon " +
      "bursts; FPS allocation-free, adaptive resolution, " +
      "explosion uncapped; bench shimmer 5.34→1.18ms; moto " +
      "FPS owed. First world stays implemented-unverified " +
      "(not ✅). Atlas only — ILY runtime unchanged by this " +
      "Atlas edit."
    : `${UPDATE_MARKER_01913} already in the data (shimmer ` +
      "shared current flow, ribbon bursts; FPS allocation-free, " +
      "adaptive resolution, explosion uncapped; bench shimmer " +
      "5.34→1.18ms); first world remains " +
      "implemented-unverified (not ✅) pending moto FPS check.";
  return { records, added, updated, summary };
}
