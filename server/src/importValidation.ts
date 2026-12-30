/**
 * Pre-write import validation (card 30). Pure and dependency-free so it can
 * be unit-tested without the Space SDK / DB layer.
 *
 * `knownIds` are record ids that already exist outside the payload (merge
 * imports may legitimately reference them as parents / edge endpoints).
 * In replace mode pass no knownIds: every reference must resolve inside
 * the payload.
 */
export const RECORD_STATUSES = [
  "implemented-live", "implemented-unverified", "in-progress/building",
  "planned-approved", "planned-proposed", "requested", "draft", "ready",
  "blocked", "deferred", "retired/superseded", "unknown/needs-audit",
] as const;

export type ValidatableRecord = { id: string; parentId: string; status: string };
export type ValidatableEdge = { id: string; fromId: string; toId: string };

export function validateImport(
  records: ValidatableRecord[],
  edges: ValidatableEdge[],
  knownIds: ReadonlySet<string> = new Set(),
): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const r of records) {
    if (ids.has(r.id)) issues.push(`Duplicate id: ${r.id}`);
    ids.add(r.id);
    if (!(RECORD_STATUSES as readonly string[]).includes(r.status))
      issues.push(`Invalid status: ${r.id} status ${JSON.stringify(r.status)}`);
  }
  const resolvable = new Set([...knownIds, ...ids]);
  for (const r of records)
    if (r.parentId && !resolvable.has(r.parentId))
      issues.push(`Orphan: ${r.id} parent ${r.parentId} missing`);
  const edgeIds = new Set<string>();
  for (const e of edges) {
    if (edgeIds.has(e.id)) issues.push(`Duplicate edge id: ${e.id}`);
    edgeIds.add(e.id);
    if (!resolvable.has(e.fromId)) issues.push(`Broken edge ${e.id}: from ${e.fromId} missing`);
    if (!resolvable.has(e.toId)) issues.push(`Broken edge ${e.id}: to ${e.toId} missing`);
  }
  const parent = new Map(records.map((r) => [r.id, r.parentId]));
  for (const r of records) {
    const seen = new Set<string>();
    let cur: string | undefined = r.id;
    while (cur && parent.has(cur)) {
      if (seen.has(cur)) { issues.push(`Cycle through ${r.id}`); break; }
      seen.add(cur);
      cur = parent.get(cur) || undefined;
    }
  }
  return [...new Set(issues)].slice(0, 200);
}
