import { norm } from "../lib/text";
import { emptyShared, normalizeRecipes, parseShared, splitFree } from "./model";
import type { Action } from "./reducer";
import type { Shared } from "./types";

export { MAX_PERSONS } from "./model";

/** A change made on this device, waiting to be confirmed by the server. */
export interface Op { id: string; action: Action }

/**
 * Local cache of the shared database (so the app opens instantly and works offline).
 * `base` is the last state confirmed by the server at `version`; `outbox` holds local changes
 * not yet accepted by it. What is displayed is `outbox` replayed on top of `base`.
 */
export interface Cache {
  version: number;
  base: Shared;
  outbox: Op[];
  open: Record<string, boolean>; // collapsed aisles: per device, never synced
  /** Data found in pre-database storage, offered to the server once if its database is empty. */
  legacy?: Shared;
}

export const LS = "courses.v3";
const LEGACY_KEYS = ["courses.v2", "courses.v1"];

export const newOpId = () =>
  // crypto.randomUUID only exists in secure contexts (not on plain http://homeassistant:8480).
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);

/** Reads the data stored by versions without a database (courses.v2, or the older courses.v1). */
function loadLegacy(): { shared: Shared; open: Record<string, boolean> } | null {
  try {
    const o = JSON.parse(localStorage.getItem("courses.v2") || "null");
    if (o) {
      const { recipes, legacy } = splitFree(normalizeRecipes(o.recipes));
      const extras = Array.isArray(o.extras) && o.extras.length ? o.extras : legacy;
      const shared = parseShared({ recipes, extras, done: o.done }) ?? emptyShared();
      return { shared, open: o.open && typeof o.open === "object" ? o.open : {} };
    }
    const v = JSON.parse(localStorage.getItem("courses.v1") || "null");
    if (v && v.items && v.items.length) {
      const shared = emptyShared();
      shared.extras = v.items.map((i: { name: string; e: string; a: string; qty: number }) => ({
        name: i.name, e: i.e, a: i.a, qty: i.qty, unit: "",
      }));
      v.items.forEach((i: { name: string; done?: boolean }) => {
        if (i.done) shared.done[norm(i.name)] = true;
      });
      return { shared: parseShared(shared) ?? emptyShared(), open: {} };
    }
  } catch {
    /* corrupted storage */
  }
  return null;
}

export function loadCache(): Cache {
  try {
    const c = JSON.parse(localStorage.getItem(LS) || "null");
    if (c && typeof c.version === "number") {
      return {
        version: c.version,
        base: parseShared(c.base) ?? emptyShared(),
        outbox: Array.isArray(c.outbox) ? c.outbox : [],
        open: c.open && typeof c.open === "object" ? c.open : {},
        legacy: c.legacy ? parseShared(c.legacy) ?? undefined : undefined,
      };
    }
  } catch {
    /* corrupted storage: fall through */
  }
  // First start with the database: show the old local data until the server answers.
  const old = loadLegacy();
  return old
    ? { version: 0, base: old.shared, outbox: [], open: old.open, legacy: old.shared }
    : { version: 0, base: emptyShared(), outbox: [], open: {} };
}

export function persistCache(c: Cache) {
  try {
    localStorage.setItem(LS, JSON.stringify(c));
  } catch {
    /* quota or private mode */
  }
}

/** Called once the legacy data has been handed to (or superseded by) the server. */
export function dropLegacy() {
  try {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
