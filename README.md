# ILY Atlas

A standalone navigable database and visual world-map utility for tracking
ILY progression content: Dimension › World › Region › Chapter › Place ›
Moment › Interaction, plus states, items, routes, implemented content and
planned content, with editing and instruction export (clipboard / Markdown /
JSON).

## Layout

- `client/src/` — React client: map (one continuous START→END trail),
  table, tree, inspector, dashboard and audit views (`App.tsx`, `atlas.ts`).
- `server/src/` — typed server actions (`actions.ts`), Drizzle schema
  (`schema.ts`), and the 2026-12-29 change-spec transform
  (`changeSpec.ts`).
- `drizzle/` — SQL migrations.
- `space.json` — Muse web-artifact metadata.

## Source-only snapshot

This repository is a source-only snapshot of the latest live ILY Atlas
build (v61, 2027-01-01: all pages for every viewer, hexagon
resolution defaulting to 1 — one hexagon per World). `docs/` holds the built GitHub Pages package
(latest client bundle plus a read-only, recipient-clean data shim:
no saved views, change history or validation issues) served at
https://gemquota.github.io/ily-atlas/ . It deliberately
excludes the live database (`app.db`), all data rows, photos/media,
secrets, `node_modules`, build output outside `docs/` and audit captures.
`server/src/seed.json` is therefore an empty stub
(`{"records":[],"edges":[]}`) and `server/src/storySnapshot.json` an
empty-lines stub, so their imports resolve; the real seed/narration
data is not published. Import Atlas JSON through the app's
import flow to populate an instance.

The `@hatch/space-sdk` dependency in `package.json`/`bun.lock` points at a
local Muse runtime tarball (`file:/opt/hatch/...`) and is not available
from the public npm registry, so this snapshot does not build standalone
outside the Muse spaces runtime as-is.
