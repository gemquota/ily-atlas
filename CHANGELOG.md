# Changelog

## 2027-01-01 — Latest live build export (v58)

- Exact latest live ILY Atlas source: tessellation map refinements
  (world colour schemes, hexagon resolution/grouping, smooth
  configuration glide), drawer reorganisation, Item Map chain, and
  recipient-clean owner gating (saved views / change history /
  validation issues are owner-only; recipients get the Atlas, not
  the workshop). ILY updates through vD:0.19.24.
- `docs/` GitHub Pages package rebuilt from the latest client bundle
  with a read-only recipient-clean shim (records/edges snapshot only;
  no views, changes, issues, database or history).
- Excluded by design: live database (`app.db`), data rows in source
  (empty `seed.json` / `storySnapshot.json` stubs), photos/media,
  secrets, personal recipient data, `node_modules`, audits,
  `.github/workflows`.

## 2026-12-31 — Source-only snapshot refresh

- Latest ILY Atlas source: hexagon/square/triangle tessellation map with
  multi-select Worlds, smooth configuration glide, hex-resolution slider
  and nest tiers, palettes, Story + Metaphor tabs, Upgrades/Item Map,
  Kafka House / Stage-2 reorganisation, Alice in Wonderland and
  Caldera Minima chain, ILY updates through vD:0.19.24.
- Excluded by design: live database, data rows (empty `seed.json` and
  `storySnapshot.json` stubs), photos/media, secrets, `node_modules`,
  build output, audits. Device (moto g57) verification still owed.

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
