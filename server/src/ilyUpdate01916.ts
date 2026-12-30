/* ILY update vD:0.19.16 (2026-12-30), relayed by Dayne for Atlas:
 * "first dot half start red→pink, half growth jump-off, half
 * rate jumping full ~87. Multiplier rings recentre orb awards
 * 3/1.1/.5/.2."
 * First dot: half start, red→pink; half growth jump-off;
 * jumping at half rate, full at ~87. What "half" measures at
 * the start (size? progress?), what the growth jump-off is,
 * half of what jumping rate, and the units of ~87 were not
 * relayed, so none is claimed — ~87 sits before the vD:0.19.14
 * second-centre-pixel merge window 98–130, which carries
 * forward. Multiplier rings recentre on the orb, awards
 * 3 / 1.1 / 0.5 / 0.2 — which ring awards which value and
 * what an award multiplies were not relayed.
 * No moto pass was reported with this update, so the owed
 * moto FPS/sequence/feel checks stand and Dark World / The
 * Dark Room / Transit 0 stay implemented-unverified, NOT ✅.
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01916 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01916 = "ILY update vD:0.19.16 (2026-12-30)";
const FIRST_DOT =
  "First dot: half start, red→pink; half growth jump-off; " +
  "jumping at half rate, full at ~87 (relayed verbatim; half " +
  "of what at the start, what the growth jump-off is, half " +
  "of what jumping rate, and the units of ~87 were not " +
  "relayed; the second centre pixel merge 98–130 carries " +
  "forward).";
const RINGS =
  "Multiplier rings recentre on the orb, awards 3 / 1.1 / " +
  "0.5 / 0.2 (relayed verbatim; which ring awards which " +
  "value and what an award multiplies were not relayed).";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: no moto pass " +
  "was reported with vD:0.19.16, so the owed moto " +
  "FPS/sequence/feel checks stand.";
const NOTE = `${UPDATE_MARKER_01916}: ${FIRST_DOT} ${RINGS}`;
const SHORT_NOTE =
  "ILY vD:0.19.16: first dot half start red→pink, half " +
  "growth jump-off, half rate jumping full ~87; multiplier " +
  "rings recentre orb, awards 3/1.1/.5/.2.";
const VERIFICATION =
  "ILY vD:0.19.16: first dot half start red→pink, half " +
  "growth jump-off, half rate jumping full ~87; multiplier " +
  "rings recentre orb awards 3/1.1/.5/.2. Moto checks still " +
  "owed. Not ✅.";

const FIRST_DOT_DATA = {
  version: "vD:0.19.16",
  start: "half start, red→pink (half of what not relayed)",
  growth: "half growth jump-off (meaning not relayed)",
  jumping: "half rate, full ~87 (rate basis and units of 87 not relayed)",
  fullAt: 87,
  fullAtApprox: true,
};

const RINGS_DATA = {
  version: "vD:0.19.16",
  recentre: "multiplier rings recentre on the orb",
  awards: [3, 1.1, 0.5, 0.2],
  awardMeaning:
    "not relayed (which ring awards which value, and what an award multiplies)",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.16")) return;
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

export interface IlyUpdate01916Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01916ToData(input: SpecRec[]): IlyUpdate01916Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  for (const id of ["dest-red-dot", "scene-red-dot-circle",
    "mech-second-centre-pixel"]) {
    touch(id, (r) => {
      if (id === "scene-red-dot-circle" && r.title === "Tiny circle")
        r.title = "Tiny circle — first dot half start red→pink, jumping full ~87";
      setExtra(r, "firstDot01916", FIRST_DOT_DATA);
      appendField(r, "summary", `${UPDATE_MARKER_01916}: ${FIRST_DOT}`);
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.16", "first-dot");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  touch("state-combo", (r) => {
    setExtra(r, "multiplierRings01916", RINGS_DATA);
    appendField(r, "summary", `${UPDATE_MARKER_01916}: ${RINGS}`);
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.16", "multiplier-rings");
  });

  touch("mech-tap-ripples", (r) => {
    setExtra(r, "multiplierRings01916", RINGS_DATA);
    appendField(r, "notes",
      `${UPDATE_MARKER_01916}: ${RINGS} Recorded in full on ` +
      "state-combo.");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.16", "multiplier-rings");
  });

  for (const id of ["dest-listening-room", "scene-listening-room-orb"]) {
    touch(id, (r) => {
      setExtra(r, "multiplierRings01916", RINGS_DATA);
      appendField(r, "summary", `${UPDATE_MARKER_01916}: ${RINGS}`);
      appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.16", "multiplier-rings", "orb");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.15")
      r.extra.ilyDevVersion = "vD:0.19.16";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.16");
  });

  for (const id of ["area-dark-room", "zone-dark-room",
    "stage-1-opening-approach"]) {
    touch(id, (r) => {
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.16");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_01916} applied: ${updated} records ` +
      "updated — first dot half start red→pink, half growth " +
      "jump-off, half rate jumping full ~87; multiplier rings " +
      "recentre orb, awards 3/1.1/.5/.2. First world stays " +
      "implemented-unverified (not ✅); moto checks still " +
      "owed. Atlas only — ILY runtime unchanged by this " +
      "Atlas edit."
    : `${UPDATE_MARKER_01916} already in the data (first dot ` +
      "half start red→pink, jumping full ~87; multiplier rings " +
      "recentre orb awards 3/1.1/.5/.2); first world remains " +
      "implemented-unverified (not ✅), moto checks still owed.";
  return { records, added: 0, updated, summary };
}
