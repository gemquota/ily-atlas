import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const records = sqliteTable("records", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  parentId: text("parent_id").notNull().default(""),
  area: text("area").notNull().default(""),
  zone: text("zone").notNull().default(""),
  stage: text("stage").notNull().default(""),
  destination: text("destination").notNull().default(""),
  scene: text("scene").notNull().default(""),
  ord: integer("ord").notNull().default(0),
  status: text("status").notNull().default("unknown/needs-audit"),
  role: text("role").notNull().default(""),
  summary: text("summary").notNull().default(""),
  entryGate: text("entry_gate").notNull().default(""),
  completionGate: text("completion_gate").notNull().default(""),
  minTaps: integer("min_taps"),
  minActions: integer("min_actions"),
  variable: text("variable").notNull().default(""),
  duration: text("duration").notNull().default(""),
  failure: text("failure").notNull().default(""),
  persistence: text("persistence").notNull().default(""),
  rewards: text("rewards").notNull().default(""),
  dependencies: text("dependencies").notNull().default(""),
  source: text("source").notNull().default(""),
  verification: text("verification").notNull().default(""),
  notes: text("notes").notNull().default(""),
  tags: text("tags").notNull().default("[]"),
  x: real("x").notNull().default(0),
  y: real("y").notNull().default(0),
  extra: text("extra").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const edges = sqliteTable("edges", {
  id: text("id").primaryKey(),
  fromId: text("from_id").notNull(),
  toId: text("to_id").notNull(),
  kind: text("kind").notNull(),
  label: text("label").notNull().default(""),
  status: text("status").notNull().default("implemented-unverified"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const changes = sqliteTable("changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(),
  recordId: text("record_id").notNull().default(""),
  summary: text("summary").notNull().default(""),
  beforeJson: text("before_json").notNull().default(""),
  afterJson: text("after_json").notNull().default(""),
  undone: integer("undone").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const views = sqliteTable("views", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  config: text("config").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const meta = sqliteTable("meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});
