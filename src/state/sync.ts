import { parseShared } from "./model";
import { isLocalAction, reducer, type Action } from "./reducer";
import type { Cache, Op } from "./storage";
import type { AppState, Shared } from "./types";

// ---- Cache transitions (pure) ----

export type CacheEvent =
  | { type: "local"; id: string; action: Action } // a change made on this device
  | { type: "server"; version: number; state: Shared; acked?: string[] } // fresh state from the server
  | { type: "rejected"; ids: string[] } // ops the server refused (malformed): drop them
  | { type: "legacyDone" };

export function cacheReducer(c: Cache, ev: CacheEvent): Cache {
  switch (ev.type) {
    case "local":
      if (isLocalAction(ev.action)) {
        const { open } = reducer({ ...c.base, open: c.open }, ev.action);
        return { ...c, open };
      }
      return { ...c, outbox: [...c.outbox, { id: ev.id, action: ev.action }] };
    case "server": {
      const acked = new Set(ev.acked);
      return { ...c, version: ev.version, base: ev.state, outbox: c.outbox.filter((o) => !acked.has(o.id)) };
    }
    case "rejected": {
      const ids = new Set(ev.ids);
      return { ...c, outbox: c.outbox.filter((o) => !ids.has(o.id)) };
    }
    case "legacyDone":
      return { ...c, legacy: undefined };
  }
}

/** The state shown on screen: server state + changes still waiting to be sent. */
export const view = (c: Cache): AppState =>
  c.outbox.reduce((s, o) => reducer(s, o.action), { ...c.base, open: c.open } as AppState);

// ---- HTTP API (relative URLs: works at the site root and behind Home Assistant ingress) ----

export interface Snapshot { version: number; state: Shared }

export class Rejected extends Error {}

async function call(path: string, init?: RequestInit): Promise<Snapshot | null> {
  const res = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 204) return null;
  if (res.status === 400) throw new Rejected(await res.text());
  if (!res.ok) throw new Error("HTTP " + res.status);
  const o = await res.json();
  const state = parseShared(o?.state);
  if (typeof o?.version !== "number" || !state) throw new Error("Réponse invalide");
  return { version: o.version, state };
}

export const api = {
  /** Returns null when the server is still at `since`. */
  get: (since?: number) => call("api/state" + (since === undefined ? "" : "?since=" + since)),
  push: (ops: Op[]) => call("api/ops", { method: "POST", body: JSON.stringify({ ops }) }) as Promise<Snapshot>,
  importLegacy: (state: Shared) => call("api/import", { method: "POST", body: JSON.stringify({ state }) }) as Promise<Snapshot>,
};
