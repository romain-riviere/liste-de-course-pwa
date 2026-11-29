import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { addIngredient } from "../lib/ingredients";
import { reducer, type Action } from "./reducer";
import { loadState, persistState } from "./storage";
import type { AppState } from "./types";

interface Ctx {
  state: AppState;
  dispatch: Dispatch<Action>;
  toast: string;
  notify: (m: string) => void;
  addIng: (recipeId: string, name: string, e?: string | null, a?: string | null) => void;
  addExtra: (name: string, e?: string | null, a?: string | null) => void;
}

const StoreCtx = createContext<Ctx>(null!);
export const useStore = () => useContext(StoreCtx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [toast, setToast] = useState("");
  const timer = useRef<number>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  const notify = useCallback((m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 1800);
  }, []);

  useEffect(() => persistState(state), [state]);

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

  return <StoreCtx.Provider value={{ state, dispatch, toast, notify, addIng, addExtra }}>{children}</StoreCtx.Provider>;
}
