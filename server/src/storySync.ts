/* Story tab narration sync (2026-12-30, Dayne: "add Story tab to ILY
 * Atlas for managing narration present in every stage").
 *
 * Exact structure: one Atlas record per narration line, type
 * "Narration", parented to its Stage record (detail under a Stage,
 * like tap detail under a Step — neither map draws it; the Story tab
 * manages it). Fields: title = line text (≤300), summary = full line
 * text (canonical), order = position inside its (Stage, set),
 * area/zone/stage copied from the Stage, scene = Beat scene title
 * where known, status inherited from the Stage, tags
 * ["story","narration"], source = exact ILY source reference, and
 * extra.story = { set, setOrder, enabled, triggerKind, triggerValue,
 * phase, sceneId, syncedText, syncedOrder, syncedTriggerValue,
 * ilyMissing } where synced* is the last-synced ILY baseline.
 *
 * Sources (snapshot generated at build time from ILY source, see
 * storySnapshot.json provenance + hashes): the opening narration
 * (server/src/openingNarration.ts OPENING_NARRATION_SETS — Original
 * 24 lines + Reset 1–20 dropping one line each to the 4-line floor,
 * 294 lines, fresh progress thresholds of 340) under Transit 0.1,
 * and the 11 Beat narrations (client/src/content.ts BEATS[i]
 * .narration) under their Beat scenes' Stages. Every other Stage
 * (93 of 99) has no narration in ILY today; the Story tab still
 * lists it, empty, ready to author.
 *
 * Merge rules (pure + idempotent, user edits preserved): a line the
 * user has not edited since the baseline adopts ILY's new
 * text/order/trigger; an edited line keeps the user's
 * text/order/enabled and only its baseline moves (a conflict is
 * reported when ILY also changed it); a previously-synced line that
 * vanishes from ILY is flagged ilyMissing, never deleted; manual
 * lines (no baseline) are untouched. Deleting a synced line in the
 * Story tab is therefore temporary — sync restores it; disabling is
 * the durable "keep this out of ILY" instruction.
 *
 * Sync paths: applyStorySync merges the bundled snapshot (regenerated
 * from ILY source by a builder when ILY narration changes);
 * syncStoryLines merges a pasted line list in the same shape (the
 * Story tab's own JSON export round-trips), so once ILY exposes its
 * narration directly its export can be pasted here unchanged. */
import type { SpecRec } from "./changeSpec";
import snapshotData from "./storySnapshot.json";

export interface StoryLine {
  id: string; stageId: string; set: string; setOrder: number;
  order: number; text: string; triggerKind: string;
  triggerValue: number; phase: string; sceneTitle: string;
  sceneId?: string; sourceRef: string;
}
export interface StoryMeta {
  set: string; setOrder: number; enabled: boolean;
  triggerKind: string; triggerValue: number; phase: string;
  sceneId: string; syncedText: string; syncedOrder: number;
  syncedTriggerValue: number; ilyMissing: boolean;
}
export const STORY_SNAPSHOT = snapshotData as unknown as {
  generatedAt: string; source: string;
  files: { path: string; sha256: string }[];
  openingBaseClicks: number; lines: StoryLine[];
};

export function storyMetaOf(r: SpecRec): StoryMeta | null {
  const s = r.extra?.story as Partial<StoryMeta> | undefined;
  if (!s || typeof s !== "object") return null;
  return {
    set: String(s.set ?? "Manual"), setOrder: Number(s.setOrder ?? 0),
    enabled: s.enabled !== false,
    triggerKind: String(s.triggerKind ?? "manual"),
    triggerValue: Number(s.triggerValue ?? 0),
    phase: String(s.phase ?? ""), sceneId: String(s.sceneId ?? ""),
    syncedText: String(s.syncedText ?? ""),
    syncedOrder: Number(s.syncedOrder ?? 0),
    syncedTriggerValue: Number(s.syncedTriggerValue ?? 0),
    ilyMissing: s.ilyMissing === true,
  };
}

function narrationRecord(line: StoryLine, stage: SpecRec): SpecRec {
  const meta: StoryMeta = {
    set: line.set, setOrder: line.setOrder, enabled: true,
    triggerKind: line.triggerKind, triggerValue: line.triggerValue,
    phase: line.phase, sceneId: line.sceneId ?? "",
    syncedText: line.text, syncedOrder: line.order,
    syncedTriggerValue: line.triggerValue, ilyMissing: false,
  };
  return {
    id: line.id, type: "Narration", title: line.text.slice(0, 300),
    parentId: stage.id, area: stage.area, zone: stage.zone,
    stage: stage.stage, destination: "", scene: line.sceneTitle,
    order: line.order, status: stage.status, role: "",
    summary: line.text, entryGate: "", completionGate: "",
    minTaps: null, minActions: null, variable: "", duration: "",
    failure: "", persistence: "", rewards: "", dependencies: "",
    source: line.sourceRef,
    verification: "Synced from ILY source snapshot 2026-12-30; not device-verified in Atlas.",
    notes: "", tags: ["story", "narration"], x: 0, y: 0,
    extra: { story: meta, chapterId: stage.id },
    createdAt: "", updatedAt: "",
  };
}

export interface StorySyncReport {
  records: SpecRec[]; added: number; updated: number;
  conflicts: number; missing: number; skippedStages: string[];
  summary: string; checks: string[];
}

/** Merge narration lines (snapshot or pasted) into the records. */
export function mergeStoryLines(
  records: SpecRec[], lines: StoryLine[], origin: string,
): StorySyncReport {
  const byId = new Map(records.map((r) => [r.id, r]));
  const out = records.map((r) => ({ ...r, extra: { ...r.extra } }));
  const outById = new Map(out.map((r) => [r.id, r]));
  let added = 0, updated = 0, conflicts = 0, missing = 0;
  const skippedStages: string[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    seen.add(line.id);
    const stage = byId.get(line.stageId);
    if (!stage || stage.type !== "Stage") {
      if (!skippedStages.includes(line.stageId)) skippedStages.push(line.stageId);
      continue;
    }
    const existing = outById.get(line.id);
    if (!existing) {
      const rec = narrationRecord(line, stage);
      out.push(rec); outById.set(rec.id, rec); added++;
      continue;
    }
    const meta = storyMetaOf(existing);
    if (!meta) continue; // id collision with a non-story record: leave it
    const userEdited = existing.summary !== meta.syncedText
      || existing.order !== meta.syncedOrder
      || meta.triggerValue !== meta.syncedTriggerValue;
    const ilyChanged = line.text !== meta.syncedText
      || line.order !== meta.syncedOrder
      || line.triggerValue !== meta.syncedTriggerValue;
    const nextMeta: StoryMeta = {
      ...meta, set: line.set, setOrder: line.setOrder,
      phase: line.phase, sceneId: line.sceneId ?? meta.sceneId,
      syncedText: line.text, syncedOrder: line.order,
      syncedTriggerValue: line.triggerValue, ilyMissing: false,
    };
    if (!userEdited) {
      // Adopt ILY wholesale (enabled is Atlas-side and survives).
      existing.title = line.text.slice(0, 300);
      existing.summary = line.text;
      existing.order = line.order;
      nextMeta.triggerKind = line.triggerKind;
      nextMeta.triggerValue = line.triggerValue;
    } else if (ilyChanged) {
      conflicts++;
    }
    existing.parentId = stage.id;
    existing.area = stage.area; existing.zone = stage.zone;
    existing.stage = stage.stage;
    if (line.sceneTitle) existing.scene = line.sceneTitle;
    existing.source = line.sourceRef;
    if (JSON.stringify(existing.extra.story) !== JSON.stringify(nextMeta)) {
      existing.extra = { ...existing.extra, story: nextMeta, chapterId: stage.id };
      updated++;
    }
  }

  // Previously synced lines absent from this sync: flag, never delete.
  for (const r of out) {
    if (r.type !== "Narration" || seen.has(r.id)) continue;
    const meta = storyMetaOf(r);
    if (!meta || !meta.syncedText || meta.ilyMissing) continue;
    r.extra = { ...r.extra, story: { ...meta, ilyMissing: true } };
    missing++; updated++;
  }

  const narration = out.filter((r) => r.type === "Narration");
  const stagesCovered = new Set(narration.map((r) => r.parentId)).size;
  const checks = [
    `${narration.length} narration lines under ${stagesCovered} stages`,
    `${lines.length} lines in ${origin}`,
    skippedStages.length
      ? `skipped unknown stages: ${skippedStages.join(", ")}`
      : "every line's stage exists",
  ];
  const summary = added || updated || conflicts || missing
    ? `Story sync (${origin}): +${added} lines, ${updated} updated, ` +
      `${conflicts} conflict(s) kept as Atlas edits, ${missing} now missing in ILY (flagged, kept). ` +
      `${narration.length} narration lines under ${stagesCovered} stages. Atlas only — ILY runtime unchanged.`
    : `Story sync (${origin}): already in sync — ${narration.length} narration lines under ${stagesCovered} stages, no changes.`;
  return { records: out, added, updated, conflicts, missing, skippedStages, summary, checks };
}

export function applyStorySyncToData(records: SpecRec[]): StorySyncReport {
  return mergeStoryLines(records, STORY_SNAPSHOT.lines,
    `ILY snapshot ${STORY_SNAPSHOT.generatedAt}`);
}
