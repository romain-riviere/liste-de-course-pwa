import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { addIngredient } from "../lib/ingredients";
import { isEmptyShared } from "./model";
import type { Action } from "./reducer";
import { dropLegacy, loadCache, newOpId, persistCache } from "./storage";
import { api, cacheReducer, Rejected, view, type CacheEvent } from "./sync";
import type { AppState } from "./types";

export type SyncStatus = "synced" | "syncing" | "offline";

interface Ctx {
  state: AppState;
  dispatch: (a: Action) => void;
  toast: string;
  notify: (m: string) => void;
  addIng: (recipeId: string, name: string, e?: string | null, a?: string | null) => void;
  addExtra: (name: string, e?: string | null, a?: string | null) => void;
  sync: { status: SyncStatus; pending: number };
}

const StoreCtx = createContext<Ctx>(null!);
export const useStore = () => useContext(StoreCtx);

const POLL_MS = 5000;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cache, dispatchCache] = useReducer(cacheReducer, undefined, loadCache);
  const state = useMemo(() => view(cache), [cache]);
  const [status, setStatus] = useState<SyncStatus>("syncing");
  const [toast, setToast] = useState("");
  const timer = useRef<number>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;
  // The sync loop reads the cache between awaits, before React re-renders: keep a synchronous copy
  // by running the same (pure) transition here and in React.
  const cacheRef = useRef(cache);
  const send = useCallback((ev: CacheEvent) => {
    cacheRef.current = cacheReducer(cacheRef.current, ev);
    dispatchCache(ev);
  }, []);

  const notify = useCallback((m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 1800);
  }, []);

  useEffect(() => persistCache(cache), [cache]);

  // One sync round at a time: hand over legacy data once, push pending changes, then pull.
  const running = useRef(false);
  const again = useRef(false);
  const syncNow = useCallback(async () => {
    if (running.current) { again.current = true; return; }
    running.current = true;
    try {
      do {
        again.current = false;
        const c = cacheRef.current;
        if (c.legacy) {
          const cur = await api.get();
          const snap = cur && !isEmptyShared(c.legacy) ? await api.importLegacy(c.legacy) : cur;
          if (snap) send({ type: "server", ...snap });
          send({ type: "legacyDone" });
          dropLegacy();
        }
        const ops = cacheRef.current.outbox;
        if (ops.length) {
          try {
            const snap = await api.push(ops);
            send({ type: "server", ...snap, acked: ops.map((o) => o.id) });
          } catch (e) {
            if (!(e instanceof Rejected)) throw e;
            send({ type: "rejected", ids: ops.map((o) => o.id) });
            notify("Modification refusée par le serveur");
          }
        } else {
          const snap = await api.get(cacheRef.current.version);
          if (snap) send({ type: "server", ...snap });
        }
      } while (again.current || cacheRef.current.outbox.length);
      setStatus("synced");
    } catch {
      setStatus("offline");
    } finally {
      running.current = false;
    }
  }, [notify, send]);

  // Push local changes right away.
  useEffect(() => {
    if (cache.outbox.length) { setStatus("syncing"); void syncNow(); }
  }, [cache.outbox, syncNow]);

  // Pull other devices' changes: on start, every few seconds while visible, on focus / back online.
  useEffect(() => {
    void syncNow();
    const tick = () => { if (document.visibilityState === "visible") void syncNow(); };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
      window.removeEventListener("focus", tick);
    };
  }, [syncNow]);

  const dispatch = useCallback((action: Action) => send({ type: "local", id: newOpId(), action }), [send]);

  const addIng = useCallback((id: string, name: string, e?: string | null, a?: string | null) => {
    const r = stateRef.current.recipes.find((x) => x.id === id);
    const res = addIngredient(r ? r.ings : [], name, e, a);
    if (!res) return;
    notify(res.msg);
    dispatch({ type: "addIngredient", id, name, e, a });
  }, [notify, dispatch]);

  const addExtra = useCallback((name: string, e?: string | null, a?: string | null) => {
    const res = addIngredient(stateRef.current.extras, name, e, a);
    if (!res) return;
    notify(res.msg);
    dispatch({ type: "addExtra", name, e, a });
  }, [notify, dispatch]);

  const sync = useMemo(() => ({ status, pending: cache.outbox.length }), [status, cache.outbox.length]);

  return <StoreCtx.Provider value={{ state, dispatch, toast, notify, addIng, addExtra, sync }}>{children}</StoreCtx.Provider>;
}
