/* ILY update vD:0.19.11 (2026-12-30), relayed by Dayne for Atlas:
 * "taps<350ms merge ripple held min radius, charge thickness x4
 * colour95 brightness x2.4 speed10→60, combo-bar colour + tether
 * to border. Moto streak visual owed."
 * Rapid taps (<350ms apart) merge into one ripple held at minimum
 * radius; the charge is ×4 thickness, colour 95, ×2.4 brightness,
 * speed 10→60 (px/s, matching the vD:0.19.8–0.19.10 ripple speed
 * units — 10 was the current ripple speed). The combo bar gains
 * colour and a tether to the border. "Moto streak visual owed"
 * recorded verbatim: the streak visual has not been checked on
 * the moto g57, so Dark World / The Dark Room / Transit 0 stay
 * implemented-unverified, NOT ✅. Nothing beyond the relay is
 * invented: the minimum-radius value, what "charge" attaches to
 * beyond the merged ripple, the unit/scale of colour 95, the
 * combo-bar colour value and the tether's form were not relayed;
 * ripple bounce/rings/cap and combo fill/grace/drain not
 * mentioned carry forward, and the ~21s full-path figure is
 * dropped rather than rescaled (no duration relayed).
 * Pure + idempotent: regenerates seed.json at build time and
 * migrates the live Atlas via applyIlyUpdate01911 (owner-applied
 * from Export; no viewerless path), preserving user edits
 * (appends marker-guarded, field caps kept). */
import type { SpecRec } from "./changeSpec";

export const UPDATE_MARKER_01911 = "ILY update vD:0.19.11 (2026-12-30)";
const MERGE =
  "Taps <350ms apart merge into one ripple held at minimum " +
  "radius (minimum-radius value not relayed).";
const CHARGE =
  "Charge: thickness ×4, colour 95 (unit/scale not relayed), " +
  "brightness ×2.4, speed 10→60px/s.";
const COMBO =
  "Combo bar gains colour (value not relayed) and a tether to " +
  "the border (tether form not relayed).";
const EVIDENCE =
  "Moto streak visual owed (relayed verbatim) — the merged/" +
  "held ripple, charge retune and combo-bar colour/tether " +
  "have not been checked on the moto g57.";
const BLOCKERS =
  "Status unchanged, NOT ✅ implemented-live: this update " +
  "reports no moto g57 pass, so the existing blockers stand " +
  "with the vD:0.19.11 streak visuals now on the moto checklist.";
const NOTE = `${UPDATE_MARKER_01911}: ${MERGE} ${CHARGE} ${COMBO} ${EVIDENCE}`;
const SHORT_NOTE =
  "ILY vD:0.19.11: ripple merge/charge + combo tether; moto streak owed.";
const VERIFICATION =
  "ILY vD:0.19.11: taps<350ms merge, held min radius; charge " +
  "×4/95/×2.4, 10→60px/s; combo colour+tether; moto streak " +
  "owed. Not ✅.";

const MERGE_CHARGE = {
  version: "vD:0.19.11",
  mergeWindowMs: 350,
  mergeRule: "taps <350ms apart merge into one ripple",
  heldAt: "minimum radius",
  minRadius: "not relayed",
  charge: {
    thicknessMultiplier: 4,
    colour: 95,
    colourUnit: "not relayed (95 as relayed)",
    brightnessMultiplier: 2.4,
    speedPxPerSec: 60,
    previousSpeedPxPerSec: 10,
  },
  motoStreakVisual: "owed",
};

const COMBO_BAR = {
  version: "vD:0.19.11",
  colour: "combo-bar colour (value not relayed)",
  tether: "to border (form not relayed)",
  perimeter: "bottom fills 20, sides 60, grace/drain (carried forward)",
  motoStreakVisual: "owed",
};

const FIELD_CAPS = { notes: 6000, verification: 2000, summary: 6000 } as const;
function appendField(r: SpecRec, field: "notes" | "verification" | "summary", text: string) {
  if (r[field].includes("vD:0.19.11")) return;
  const next = r[field] ? `${r[field]}\n${text}` : text;
  if (next.length > FIELD_CAPS[field]) return;
  r[field] = next;
}
function addTags(r: SpecRec, ...tags: string[]) {
  for (const t of tags) if (!r.tags.includes(t)) r.tags.push(t);
}
/* Ripple tuning carried forward from vD:0.19.10 with the
 * vD:0.19.11 speed/merge/charge applied; the ~21s path figure
 * is dropped, not rescaled. */
function rippleTuning(prev: Record<string, unknown> | undefined) {
  return {
    ...(prev ?? {}),
    version: "vD:0.19.11",
    speedPxPerSec: 60,
    previousSpeedPxPerSec: 10,
    slowdown: undefined,
    fullPathSeconds: "not relayed (speed 10→60px/s)",
    mergeWindowMs: 350,
    mergeRule: "taps <350ms apart merge into one ripple",
    heldAt: "minimum radius",
    chargeThicknessMultiplier: 4,
    chargeColour: 95,
    chargeBrightnessMultiplier: 2.4,
    motoStreakVisual: "owed",
    motoCheck: "owed (moto streak visual owed)",
  };
}

export interface IlyUpdate01911Result {
  records: SpecRec[]; added: number; updated: number; summary: string;
}

export function applyIlyUpdate01911ToData(input: SpecRec[]): IlyUpdate01911Result {
  const records = input.map((r) => ({ ...r, tags: [...r.tags], extra: { ...r.extra } }));
  const byId = new Map(records.map((r) => [r.id, r]));
  const updatedIds = new Set<string>();
  const touch = (id: string, fn: (r: SpecRec) => void) => {
    const r = byId.get(id); if (!r) return;
    const before = JSON.stringify(r); fn(r);
    if (JSON.stringify(r) !== before) updatedIds.add(id);
  };

  touch("mech-tap-ripples", (r) => {
    if (r.title === "Tap ripples — 10px/s, ~21s path ≤¼ phone height, bounce off invisible ◎ rings (cap 36)")
      r.title = "Tap ripples — taps<350ms merge held at min radius, charge 60px/s, bounce off invisible ◎ rings (cap 36)";
    appendField(r, "summary",
      `${UPDATE_MARKER_01911}: ${MERGE} ${CHARGE} ${COMBO} ${EVIDENCE}`);
    const tuning = rippleTuning(r.extra.rippleBounce as Record<string, unknown> | undefined);
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(tuning))
      r.extra.rippleBounce = tuning;
    if (JSON.stringify(r.extra.rippleMergeCharge) !== JSON.stringify(MERGE_CHARGE))
      r.extra.rippleMergeCharge = MERGE_CHARGE;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "The 10→60px/s speed supersedes the vD:0.19.8 10px/s " +
      "retune; bounce off the 4 rings, cap 36 and crowd colour " +
      "carry forward (not mentioned).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.11", "ripple-merge", "charge");
  });

  touch("mech-accuracy-rings", (r) => {
    const tuning = rippleTuning(r.extra.rippleBounce as Record<string, unknown> | undefined);
    if (JSON.stringify(r.extra.rippleBounce) !== JSON.stringify(tuning))
      r.extra.rippleBounce = tuning;
    appendField(r, "notes", `${NOTE} ${BLOCKERS} ` +
      "Ring count/diameters/awards/gaps unchanged (not mentioned).");
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.11");
  });

  touch("state-combo", (r) => {
    if (r.title === "Combo / perimeter")
      r.title = "Combo / perimeter — combo-bar colour + tether to border";
    appendField(r, "summary",
      `${UPDATE_MARKER_01911}: ${COMBO} ${EVIDENCE}`);
    if (JSON.stringify(r.extra.comboBar) !== JSON.stringify(COMBO_BAR))
      r.extra.comboBar = COMBO_BAR;
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.11", "combo-bar", "tether");
  });

  touch("note-ily-dev-navigation-v0193", (r) => {
    if (r.extra.ilyDevVersion === "vD:0.19.10")
      r.extra.ilyDevVersion = "vD:0.19.11";
    appendField(r, "notes", `${NOTE} ${BLOCKERS}`);
    appendField(r, "verification", VERIFICATION);
    addTags(r, "vd-0.19.11");
  });

  for (const id of ["area-dark-room", "zone-dark-room", "stage-1-opening-approach"]) {
    touch(id, (r) => {
      /* Notes/verification are at their caps on these records;
       * the short line lands where it fits, the tag always does. */
      appendField(r, "notes", SHORT_NOTE);
      appendField(r, "verification", VERIFICATION);
      addTags(r, "vd-0.19.11");
      // Status deliberately untouched: implemented-unverified, not ✅.
    });
  }
  touch("note-moto-verification", (r) => {
    appendField(r, "notes",
      `${UPDATE_MARKER_01911}: moto checklist grows (moto streak ` +
      "visual owed) — taps <350ms apart merge into one ripple " +
      "held at minimum radius; charge thickness ×4, colour 95, " +
      "brightness ×2.4, speed 10→60px/s; combo-bar colour and " +
      "its tether to the border, seen as a streak on device. " +
      "Dark World ✅ stays blocked until this pass is done.");
    addTags(r, "vd-0.19.11");
  });

  const updated = updatedIds.size;
  const summary = updated
    ? `${UPDATE_MARKER_01911} applied: ${updated} records updated — ` +
      "taps <350ms merge into a ripple held at minimum radius; " +
      "charge thickness ×4, colour 95, brightness ×2.4, speed " +
      "10→60px/s; combo-bar colour + tether to border; moto " +
      "streak visual owed. First world stays " +
      "implemented-unverified (not ✅). Atlas only — ILY runtime " +
      "unchanged by this Atlas edit."
    : `${UPDATE_MARKER_01911} already in the data (taps<350ms ` +
      "merge held min radius; charge ×4/95/×2.4, 10→60px/s; " +
      "combo-bar colour + tether to border); first world remains " +
      "implemented-unverified (not ✅) pending moto streak check.";
  return { records, added: 0, updated, summary };
}
