import { norm } from "../lib/text";
import type { AppState, Recipe } from "./types";

export const MAX_PERSONS = 99;

// Older data stored `plan: boolean`; `persons` is the number of guests (0 = not on the menu).
export const normalizeRecipes = (rs: unknown): Recipe[] =>
  (Array.isArray(rs) ? rs : []).map((r: Recipe & { plan?: boolean }) => {
    const { plan, ...rest } = r;
    const persons = typeof r.persons === "number" ? r.persons : plan ? 1 : 0;
    return { ...rest, persons: Math.min(MAX_PERSONS, Math.max(0, Math.round(persons))) };
  });

export const LS = "courses.v2";
export const PK = "courses.passcode";

export const emptyState = (): AppState => ({ recipes: [], done: {}, open: {}, updatedAt: 0 });

export function loadState(): AppState {
  const base = emptyState();
  try {
    const o = JSON.parse(localStorage.getItem(LS) || "null");
    if (o) return { ...base, ...o, recipes: normalizeRecipes(o.recipes) };
    const v = JSON.parse(localStorage.getItem("courses.v1") || "null");
    if (v && v.items && v.items.length) {
      base.recipes.push({
        id: "free",
        name: "Ajouts rapides",
        tags: [],
        persons: 1,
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
