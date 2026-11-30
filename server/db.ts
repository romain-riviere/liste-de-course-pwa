import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { norm } from "../src/lib/text";
import { emptyShared, isEmptyShared, parseShared, toShared } from "../src/state/model";
import { reducer, type Action } from "../src/state/reducer";
import type { Shared } from "../src/state/types";

export interface Snapshot { version: number; state: Shared }

const KEEP_OPS = 5000; // applied op ids remembered for de-duplication of retried requests

export function openDb(file: string) {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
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
  `);

  const selState = db.prepare("SELECT version, json FROM state WHERE id = 1");
  const upsState = db.prepare(
    "INSERT INTO state (id, version, json) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET version = excluded.version, json = excluded.json",
  );
  const hasOp = db.prepare("SELECT 1 FROM ops WHERE id = ?");
  const insOp = db.prepare("INSERT INTO ops (id, version, action, at) VALUES (?, ?, ?, ?)");
  const trimOps = db.prepare(`DELETE FROM ops WHERE id IN (SELECT id FROM ops ORDER BY version DESC, at DESC LIMIT -1 OFFSET ${KEEP_OPS})`);

  const read = (): Snapshot => {
    const row = selState.get() as { version: number; json: string } | undefined;
    if (!row) return { version: 0, state: emptyShared() };
    return { version: row.version, state: parseShared(JSON.parse(row.json)) ?? emptyShared() };
  };
  const write = (s: Snapshot) => upsState.run(s.version, JSON.stringify(s.state));

  const tx = <T>(f: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const r = f();
      db.exec("COMMIT");
      return r;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };

  return {
    read,

    /** Applies client changes in order with the shared reducer. Already-seen op ids are skipped. */
    apply(ops: { id: string; action: Action }[]): Snapshot {
      return tx(() => {
        let { version, state } = read();
        const before = version;
        const now = Date.now();
        for (const op of ops) {
          if (hasOp.get(op.id)) continue;
          const next = toShared(reducer({ ...state, open: {} }, op.action));
          if (JSON.stringify(next) !== JSON.stringify(state)) {
            state = next;
            version++;
          }
          insOp.run(op.id, version, JSON.stringify(op.action), now);
        }
        if (version !== before) write({ version, state });
        trimOps.run();
        return { version, state };
      });
    },

    /**
     * Data a device had before the database existed. Into an empty database it is taken as is;
     * otherwise only its recipes that the database doesn't know yet (by id or name) are added.
     */
    importLegacy(incoming: Shared): Snapshot {
      return tx(() => {
        const cur = read();
        let state: Shared;
        if (cur.version === 0 || isEmptyShared(cur.state)) {
          state = incoming;
        } else {
          const ids = new Set(cur.state.recipes.map((r) => r.id));
          const names = new Set(cur.state.recipes.map((r) => norm(r.name)));
          const added = incoming.recipes.filter((r) => !ids.has(r.id) && !names.has(norm(r.name)));
          if (!added.length) return cur;
          state = { ...cur.state, recipes: [...cur.state.recipes, ...added] };
        }
        const snap = { version: cur.version + 1, state };
        write(snap);
        return snap;
      });
    },

    close: () => db.close(),
  };
}

export type Db = ReturnType<typeof openDb>;
