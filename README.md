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
