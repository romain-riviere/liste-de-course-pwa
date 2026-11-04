import { norm } from "../lib/text";
import type { AppState } from "./types";

export const LS = "courses.v2";
export const PK = "courses.passcode";

export const emptyState = (): AppState => ({ recipes: [], done: {}, open: {}, updatedAt: 0 });

export function loadState(): AppState {
  const base = emptyState();
  try {
    const o = JSON.parse(localStorage.getItem(LS) || "null");
    if (o) return { ...base, ...o };
    const v = JSON.parse(localStorage.getItem("courses.v1") || "null");
    if (v && v.items && v.items.length) {
      base.recipes.push({
        id: "free",
        name: "Ajouts rapides",
        tags: [],
        plan: true,
        ings: v.items.map((i: { name: string; e: string; a: string; qty: number }) => ({
          name: i.name, e: i.e, a: i.a, qty: i.qty, unit: "",
        })),
      });
      v.items.forEach((i: { name: string; done?: boolean }) => {
        if (i.done) base.done[norm(i.name)] = true;
      });
    }
  } catch {
    /* corrupted storage: start empty */
  }
  return base;
}

export function persistState(s: AppState) {
  try {
    localStorage.setItem(LS, JSON.stringify(s));
  } catch {
    /* quota or private mode */
  }
}
