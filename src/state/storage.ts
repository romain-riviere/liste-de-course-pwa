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

// Legacy: quick-adds used to live in a recipe with id "free". Pull it out of the recipe list.
export const FREE_ID = "free";
export const splitFree = (rs: Recipe[]): { recipes: Recipe[]; legacy: Recipe["ings"] } => ({
  recipes: rs.filter((r) => r.id !== FREE_ID),
  legacy: rs.filter((r) => r.id === FREE_ID).flatMap((r) => r.ings),
});

export const LS = "courses.v2";

export const emptyState = (): AppState => ({ recipes: [], extras: [], done: {}, open: {} });

export function loadState(): AppState {
  const base = emptyState();
  try {
    const o = JSON.parse(localStorage.getItem(LS) || "null");
    if (o) {
      const { recipes, legacy } = splitFree(normalizeRecipes(o.recipes));
      const extras = Array.isArray(o.extras) ? o.extras : [];
      const { updatedAt: _legacyStamp, ...rest } = o;
      return { ...base, ...rest, recipes, extras: extras.length ? extras : legacy };
    }
    const v = JSON.parse(localStorage.getItem("courses.v1") || "null");
    if (v && v.items && v.items.length) {
      base.extras = v.items.map((i: { name: string; e: string; a: string; qty: number }) => ({
        name: i.name, e: i.e, a: i.a, qty: i.qty, unit: "",
      }));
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
