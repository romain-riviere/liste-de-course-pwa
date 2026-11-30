import { readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

/**
 * Database schema history. The schema version is stored in the file itself (`PRAGMA user_version`).
 * At startup every step newer than that version runs once, in order, each in its own transaction.
 *
 * Rules:
 * - Never edit or reorder a step that has been released: append a new one.
 * - A step may change tables (ALTER/CREATE/copy) and/or rewrite the JSON in `state`.
 * - Small additions to the JSON shape usually need no step: give the field a default in
 *   `parseShared()` (src/state/model.ts), which runs on every read.
 */
export const MIGRATIONS: ((db: DatabaseSync) => void)[] = [
  // 1: initial schema. `state` = one row with the shared JSON document, `ops` = applied op ids.
  (db) => db.exec(`
    CREATE TABLE IF NOT EXISTS state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL,
      json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ops (
      id TEXT PRIMARY KEY,
      version INTEGER NOT NULL,
      action TEXT NOT NULL,
      at INTEGER NOT NULL
    );
  `),
];

export const SCHEMA_VERSION = MIGRATIONS.length;
const KEEP_BACKUPS = 3;

const userVersion = (db: DatabaseSync) => (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;

const hasData = (db: DatabaseSync) =>
  !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'state'").get() &&
  !!db.prepare("SELECT 1 FROM state LIMIT 1").get();

/** Consistent copy of the live database next to it (`courses.db.v1-<time>.bak`); keeps the last few. */
function backup(db: DatabaseSync, file: string, from: number) {
  const dir = dirname(file), name = basename(file);
  const target = join(dir, `${name}.v${from}-${new Date().toISOString().replace(/[:.]/g, "-")}.bak`);
  db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  const old = readdirSync(dir).filter((f) => f.startsWith(name + ".v") && f.endsWith(".bak")).sort();
  old.slice(0, Math.max(0, old.length - KEEP_BACKUPS)).forEach((f) => rmSync(join(dir, f), { force: true }));
  return target;
}

export function migrate(db: DatabaseSync, file: string) {
  const from = userVersion(db);
  if (from > SCHEMA_VERSION) {
    // Written by a newer version of the app: an older server would silently drop what it doesn't know.
    throw new Error(
      `La base ${file} est au schéma v${from}, cette version de l'app ne connaît que v${SCHEMA_VERSION}. ` +
        "Mettez l'add-on à jour, ou restaurez la sauvegarde Home Assistant prise avant la mise à jour.",
    );
  }
  if (from === SCHEMA_VERSION) return;
  if (hasData(db)) console.log(`Sauvegarde avant migration : ${backup(db, file, from)}`);
  for (let v = from; v < SCHEMA_VERSION; v++) {
    db.exec("BEGIN IMMEDIATE");
    try {
      MIGRATIONS[v](db);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw new Error(`Échec de la migration vers le schéma v${v + 1}`, { cause: e });
    }
    console.log(`Base migrée au schéma v${v + 1}`);
  }
}
