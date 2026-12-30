# ILY Atlas

A standalone navigable database and visual world-map utility for tracking
ILY progression content: Dimension › World › Region › Chapter › Place ›
Moment › Interaction, plus states, items, routes, implemented content and
planned content, with editing and instruction export (clipboard / Markdown /
JSON).

## Layout

- `client/src/` — React client: fullscreen nested-outline Journey map
  (Dark World contains The Dark Room, contents inside, no duplicate bands),
  table, tree, inspector, dashboard and audit views (`App.tsx`, `atlas.ts`).
- `server/src/` — typed server actions (`actions.ts`), Drizzle schema
  (`schema.ts`), the 2026-12-29 change-spec transform (`changeSpec.ts`),
  and the Dark Room build-report transform (`darkRoomReport.ts`).
- `drizzle/` — SQL migrations.
- `space.json` — Muse web-artifact metadata.

## Source-only snapshot

This repository is a source-only snapshot (updated 2026-12-29). It
deliberately excludes the live database (`app.db`), all data rows,
photos/media, secrets, `node_modules`, build output and audit captures.
`server/src/seed.json` is therefore an empty stub
(`{"records":[],"edges":[]}`) so the import in `actions.ts` resolves; the
real seed data is not published. Import Atlas JSON through the app's
import flow to populate an instance.

The `@hatch/space-sdk` dependency in `package.json`/`bun.lock` points at a
local Muse runtime tarball (`file:/opt/hatch/...`) and is not available
from the public npm registry, so this snapshot does not build standalone
outside the Muse spaces runtime as-is.

## Import contract

`importData` validates the whole payload before writing any row
(`server/src/importValidation.ts`, tested by
`server/src/importValidation.test.ts`): duplicate record/edge ids, orphan
parents, broken edge endpoints, parent cycles and statuses outside the
known status list all reject the import with the issues named. In `merge`
mode parents/edge endpoints may reference records already in the database;
in `replace` mode every reference must resolve inside the payload.
The write itself is atomic: deletes (replace mode), record/edge upserts
and the change-log entry are submitted as one `db.batch` transaction
(`server/src/atomic.ts`, write order tested in `atomic.test.ts`), so a
mid-write failure leaves the previous Atlas intact and the error
propagates — no partial-success response. The same single-batch rule
covers seed, bulk status, record/edge upsert+delete, undo/redo, dedupe
and the change-spec/semantic/dark-room transforms. Batch atomicity is
the Space DB driver's contract; it is not yet live-verified in the
deployed Space (moto/browser owed).

Validation is consistent across mutations: `upsertRecord` rejects parent
cycles and off-list statuses, `bulkStatus` rejects off-list statuses and
counts only existing records, `upsertEdge` rejects missing endpoints.
Orphan parents after `deleteRecord` remain flagged by validation rather
than blocking edits, by design. Corrupt stored `tags`/`extra` JSON fails
loudly naming the record instead of reading as empty.

Standalone tests (no SDK needed): `bun test server/src/` — import
validation, atomic write planning/rollback contract, and
fresh/upgrade/rollback migrations on a disposable in-memory DB.
