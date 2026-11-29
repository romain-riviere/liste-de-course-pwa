import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { addIngredient } from "../lib/ingredients";
import { reducer, type Action } from "./reducer";
import { loadState, persistState } from "./storage";
import { clearPasscode, getPasscode, pullRecipes, pushRecipes, setPasscode, type SyncResult } from "./sync";
import type { AppState } from "./types";

interface Ctx {
  state: AppState;
  dispatch: Dispatch<Action>;
  toast: string;
  notify: (m: string) => void;
  hasPasscode: boolean;
  configureSync: (code: string | null) => Promise<void>;
  addIng: (recipeId: string, name: string, e?: string | null, a?: string | null) => void;
  addExtra: (name: string, e?: string | null, a?: string | null) => void;
}

const StoreCtx = createContext<Ctx>(null!);
export const useStore = () => useContext(StoreCtx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [toast, setToast] = useState("");
  const [hasPasscode, setHas] = useState(!!getPasscode());
  const timer = useRef<number>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;
  const synced = useRef(state.updatedAt);

  const notify = useCallback((m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 1800);
  }, []);

  const report = useCallback((r: SyncResult) => {
    if (r === "unauthorized") { setHas(false); notify("Code incorrect"); }
    else if (r === "error") notify("Sync impossible");
  }, [notify]);

  useEffect(() => persistState(state), [state]);

  useEffect(() => {
    if (state.updatedAt === synced.current) return;
    const t = setTimeout(async () => {
      const { recipes, updatedAt } = stateRef.current;
      const r = await pushRecipes(recipes, updatedAt);
      if (r === "ok") synced.current = updatedAt;
      else if (r !== "off") report(r);
    }, 800);
    return () => clearTimeout(t);
  }, [state.updatedAt, report]);

  const pull = useCallback(async () => {
    const d = await pullRecipes();
    if (d.result === "unauthorized") return report("unauthorized");
    if (d.result !== "ok") return;
    const local = stateRef.current.updatedAt;
    if (d.updatedAt > local) {
      synced.current = d.updatedAt;
      dispatch({ type: "remote", recipes: d.recipes, updatedAt: d.updatedAt });
    } else if (local > d.updatedAt) {
      const r = await pushRecipes(stateRef.current.recipes, local);
      if (r === "ok") synced.current = local;
    }
  }, [report]);

  useEffect(() => {
    pull();
    const onVis = () => { if (!document.hidden) pull(); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [pull]);

  const configureSync = useCallback(async (code: string | null) => {
    if (code === null) return;
    if (!code.trim()) { clearPasscode(); setHas(false); notify("Synchronisation désactivée"); return; }
    setPasscode(code.trim());
    setHas(true);
    notify("Synchronisation…");
    await pull();
    if (getPasscode()) {
      const { recipes, updatedAt } = stateRef.current;
      const r = await pushRecipes(recipes, updatedAt);
      if (r === "ok") { synced.current = updatedAt; notify("Synchronisé"); } else report(r);
    }
  }, [notify, pull, report]);

  const addIng = useCallback((id: string, name: string, e?: string | null, a?: string | null) => {
    const r = stateRef.current.recipes.find((x) => x.id === id);
    const res = addIngredient(r ? r.ings : [], name, e, a);
    if (!res) return;
    notify(res.msg);
    dispatch({ type: "addIngredient", id, name, e, a });
  }, [notify]);

  const addExtra = useCallback((name: string, e?: string | null, a?: string | null) => {
    const res = addIngredient(stateRef.current.extras, name, e, a);
    if (!res) return;
    notify(res.msg);
    dispatch({ type: "addExtra", name, e, a });
  }, [notify]);

  return <StoreCtx.Provider value={{ state, dispatch, toast, notify, hasPasscode, configureSync, addIng, addExtra }}>{children}</StoreCtx.Provider>;
}
