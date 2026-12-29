/* ILY Dark Room build report (2026-12-29), relayed by Dayne for Atlas
 * update with "try get first world marked ✅".
 * Verdict recorded here, not faked: Dark World stays
 * implemented-unverified (the ? bucket), NOT implemented-live (✅ 100%),
 * because the report itself leaves two blockers open — the moto g57
 * check is still owed, and the ripple wavefront was verified by
 * model/Dev check only, never seen (too transient to screenshot).
 * Pure + idempotent: regenerates seed.json at build time and migrates
 * the live Atlas via applyDarkRoomReport, preserving user edits
 * (appends are marker-guarded; new records are insert-if-absent). */
import type { SpecRec } from "./changeSpec";

export const REPORT_MARKER = "Dark Room build report 2026-12-29";
const SOURCE = "ILY thread progress report relayed 2026-12-29 (Dark Room build completed 2026-12-29)";
const EVIDENCE =
  `${REPORT_MARKER}: audit pass, no console errors, mobile no overflow; ` +
  "sparkle arc/progress visible in probe; border tap-combo perimeter verified present/functioning " +
  "(aria press counter live; simulation bottom fills 20, sides 60, grace/drain; slow probe drains, human rate accumulates).";
const BLOCKERS =
  "NOT ✅ implemented-live — blockers: (1) moto g57 finger/device check still owed; " +
  "(2) ripple wavefront too transient to screenshot — model/Dev check verified, not visually verified. " +
  "Promote to implemented-live only after the moto pass sees the ripples working on device.";
const VERIFICATION = `${EVIDENCE} ${BLOCKERS}`;

function appendField(r: SpecRec, field: "notes" | "verification", text: string) {
  if (r[field].includes(REPORT_MARKER)) return;
  r[field] = r[field] ? `${r[field]}\n${text}` : text;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
function mechanic(partial: Partial<SpecRec> & { id: string; title: string }): SpecRec {
  return {
    type: "Mechanic", parentId: "stage-1-opening-approach",
    area: "Dark World", zone: "The Dark Room", stage: "Transit 0",
    destination: "", scene: "", order: 428, status: "implemented-unverified",
    role: "transit", summary: "", entryGate: "", completionGate: "",
    minTaps: null, minActions: null, variable: "", duration: "", failure: "",
    persistence: "", rewards: "", dependencies: "", source: SOURCE,
    verification: VERIFICATION, notes: "", tags: ["mechanic", "dark-room-report"],
    x: 323, y: 423, extra: { chapterId: "stage-1-opening-approach" },
    createdAt: "", updatedAt: "", ...partial,
  };
}

const NEW_MECHANICS: SpecRec[] = [
  mechanic({
    id: "mech-tap-flash", title: "Tap flash chance 100/50/25/12.5/0%", order: 428, x: 243,
    summary: "Tap flash chance terminates 100/50/25/12.5/0% — the sequence ends at 0%, it does not keep halving.",
  }),
  mechanic({
    id: "mech-rainbow-sparkles", title: "Rainbow sparkles — ambient arc + tap fan", order: 429, x: 323,
    summary:
      "Ambient: virtually none at first; top-centred 90° arc, ~30px ring, trending straight up. " +
      "Tapping ejects a larger fan across the top 180°, slower to turn up, wider spread; " +
      "count scales with taps/sec over the trailing 3s.",
  }),
  mechanic({
    id: "mech-hold-growth", title: "Hold growth — sparkles ×1→×2.6, then brightness/rotation steps", order: 430, x: 403,
    summary:
      "Holding at ≥90% of the 3s baseline grows sparkles ×1→×2.6 over 3–15s, then brightness + " +
      "rotational velocity step every 15s up to a 1min cap.",
  }),
  mechanic({
    id: "mech-tap-ripples", title: "Tap ripples — ¼ phone-height reach, rings/shimmers/holes", order: 431, x: 483,
    summary:
      "Ripples originate at the tap location with max reach ¼ phone height — farther taps never reach the target. " +
      "They interact with invisible award rings; solid shimmers/blocks; holes every 5% of circumference pass a rainbow glint.",
    dependencies: "mech-accuracy-rings (invisible award rings the ripples interact with)",
    notes: `${REPORT_MARKER}: ripple wavefront too transient to screenshot — model/Dev check verified, not visual. Visual confirmation is a ✅ blocker (see Verification).`,
  }),
];

export interface DarkRoomReportResult {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyDarkRoomReportToData(input: SpecRec[]): DarkRoomReportResult {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  let added = 0, updated = 0;
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updated++;
  };

  for (const m of NEW_MECHANICS) {
    if (byId.has(m.id)) continue; // never overwrite a user-edited copy
    records.push(m); byId.set(m.id, m); added++;
  }

  // First world + its region: evidence and the exact ✅ blockers.
  for (const id of ["area-dark-room", "zone-dark-room"]) {
    touch(id, (r) => {
      appendField(r, "verification", VERIFICATION);
      appendField(r, "notes",
        `${REPORT_MARKER}: Dark Room build completed 2026-12-29 — tap flash, rainbow sparkles, hold growth, ` +
        "tap ripples and border tap-combo perimeter recorded on Transit 0 mechanics/state. " +
        "ILY data at report time: photos 7, progress 1, journal 1. " + BLOCKERS);
      addTags(r, "dark-room-report");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("stage-1-opening-approach", (r) => {
    appendField(r, "verification", VERIFICATION);
    appendField(r, "notes",
      `${REPORT_MARKER}: mechanics landed — tap flash 100/50/25/12.5/0% terminating; rainbow sparkles ` +
      "(ambient top-centred 90° arc ~30px ring trending up; tap fan top 180°, count scales taps/sec trailing 3s); " +
      "hold ≥90% of 3s baseline grows sparkles ×1→×2.6 over 3–15s then brightness/rotation steps every 15s to 1min cap; " +
      "tap ripples from tap point, max reach ¼ phone height, interact invisible award rings / solid shimmers-blocks / " +
      "holes every 5% circumference pass rainbow glint; border tap-combo perimeter verified functioning.");
    addTags(r, "dark-room-report");
  });
  touch("state-combo", (r) => {
    if (r.summary === "Centred-tap streak shown on combo perimeter.")
      r.summary =
        "Border tap-combo perimeter: centred-tap streak fills the screen border — simulation bottom fills 20, " +
        "sides 60, with grace/drain; slow probe drains, human rate accumulates.";
    appendField(r, "verification", VERIFICATION);
    appendField(r, "notes",
      `${REPORT_MARKER}: perimeter verified present/functioning — aria press counter live; ` +
      "simulation bottom fills 20, sides 60, grace/drain.");
    addTags(r, "dark-room-report");
  });
  touch("mech-accuracy-rings", (r) => {
    appendField(r, "notes",
      `${REPORT_MARKER}: these are the invisible award rings tap ripples interact with (mech-tap-ripples); ` +
      "ripple max reach ¼ phone height, so farther taps never reach the target.");
    addTags(r, "dark-room-report");
  });
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${REPORT_MARKER}: Dark World ✅ is blocked on this pass — moto g57 check owed, and the ripple ` +
      "wavefront has only model/Dev verification (too transient to screenshot), so the moto pass must " +
      "visually confirm ripples on device before Dark World / The Dark Room / Transit 0 promote to implemented-live.");
    addTags(r, "dark-room-report");
  });

  const summary = added || updated
    ? `${REPORT_MARKER} applied: +${added} mechanic records, ${updated} records updated with evidence/blockers. ` +
      "Dark World NOT marked ✅ — moto g57 check owed and ripple wavefront not visually verified; " +
      "status stays implemented-unverified. Atlas only — ILY runtime unchanged."
    : `${REPORT_MARKER} already in the data; Dark World remains implemented-unverified (not ✅) pending moto + visual ripple check.`;
  return { records, added, updated, summary };
}
