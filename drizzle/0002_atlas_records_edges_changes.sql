DROP TABLE IF EXISTS entries;
--> statement-breakpoint
DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
CREATE TABLE records (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, title TEXT NOT NULL, parent_id TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT '', zone TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '', scene TEXT NOT NULL DEFAULT '', ord INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unknown/needs-audit', summary TEXT NOT NULL DEFAULT '',
  entry_gate TEXT NOT NULL DEFAULT '', completion_gate TEXT NOT NULL DEFAULT '',
  min_taps INTEGER, min_actions INTEGER, variable TEXT NOT NULL DEFAULT '', duration TEXT NOT NULL DEFAULT '',
  failure TEXT NOT NULL DEFAULT '', persistence TEXT NOT NULL DEFAULT '', rewards TEXT NOT NULL DEFAULT '',
  dependencies TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '', verification TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]', x REAL NOT NULL DEFAULT 0, y REAL NOT NULL DEFAULT 0,
  extra TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE edges (
  id TEXT PRIMARY KEY, from_id TEXT NOT NULL, to_id TEXT NOT NULL, kind TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'implemented-unverified',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, record_id TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '', before_json TEXT NOT NULL DEFAULT '', after_json TEXT NOT NULL DEFAULT '',
  undone INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE views (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, config TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
