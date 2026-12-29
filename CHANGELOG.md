# Changelog

## 2026-12-29 — Dark Room report + semantic rework snapshot

- Pushed latest ILY Atlas source to `gemquota/ILY-Atlas` (`main`),
  source-only, on top of `1fdd01b` (nested fullscreen map, no dead space).
- Added `server/src/darkRoomReport.ts` and the `applyDarkRoomReport` /
  `applySemanticRework` actions: Dark World contains the Region
  The Dark Room; tap-flash / sparkle / hold-growth / ripple mechanic
  records and audit evidence recorded with exact blockers (device check
  owed, ripple wavefront not visually verified) — status stays
  implemented-unverified, not implemented-live.
- Excluded by design: live database, data rows (empty `seed.json` stub),
  photos/media, secrets, `node_modules`, build output, audits.
  Scanned the staged snapshot for secrets, data and photo references
  before pushing.

## 2026-12-29 — Initial source-only snapshot

- First upload of the ILY Atlas source (client, server actions, schema,
  migrations, config) to `gemquota/ILY-Atlas` (`main`).
- Excluded by design: live database, data rows (empty `seed.json` stub),
  photos/media, secrets, `node_modules`, build output, audits.
- State of the app at snapshot: continuous START→END trail map;
  Dimension › World › Region › Chapter › Place › Moment › Interaction
  naming; 2026-12-29 change specification applied (Transit/Stage
  renumbering, fork split, diegetic menu / retention-loop / cut-line
  systems, explicit `role` column via migration `0003`).
