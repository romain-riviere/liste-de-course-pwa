// Pure data helpers shared by the browser and the Node server (no DOM / localStorage here).
import type { AppState, Ingredient, Recipe, Shared } from "./types";

export const MAX_PERSONS = 99;

const clampPersons = (n: number) => Math.min(MAX_PERSONS, Math.max(0, Math.round(n)));

// Older data stored `plan: boolean`; `persons` is the number of guests (0 = not on the menu).
export const normalizeRecipes = (rs: unknown): Recipe[] =>
  (Array.isArray(rs) ? rs : []).map((r: Recipe & { plan?: boolean }) => {
    const { plan, ...rest } = r;
    const persons = typeof r.persons === "number" ? r.persons : plan ? 1 : 0;
    return { ...rest, persons: clampPersons(persons) };
  });

// Legacy: quick-adds used to live in a recipe with id "free". Pull it out of the recipe list.
export const FREE_ID = "free";
export const splitFree = (rs: Recipe[]): { recipes: Recipe[]; legacy: Recipe["ings"] } => ({
  recipes: rs.filter((r) => r.id !== FREE_ID),
  legacy: rs.filter((r) => r.id === FREE_ID).flatMap((r) => r.ings),
});

export const emptyShared = (): Shared => ({ recipes: [], extras: [], done: {} });
export const emptyState = (): AppState => ({ ...emptyShared(), open: {} });

export const isEmptyShared = (s: Shared) => !s.recipes.length && !s.extras.length;

export const toShared = ({ recipes, extras, done }: Shared): Shared => ({ recipes, extras, done });

// ---- Validation of untrusted data (server side: request bodies; client side: server replies) ----

const isObj = (o: unknown): o is Record<string, unknown> => typeof o === "object" && o !== null && !Array.isArray(o);
const str = (o: unknown, max = 500): o is string => typeof o === "string" && o.length <= max;
const num = (o: unknown): o is number => typeof o === "number" && Number.isFinite(o);

const ingredient = (o: unknown): Ingredient | null =>
  isObj(o) && str(o.name, 200) && o.name.trim() && str(o.e, 40) && str(o.a, 20) && num(o.qty) && str(o.unit, 20)
    ? { name: o.name, e: o.e, a: o.a, qty: o.qty, unit: o.unit }
    : null;

const recipe = (o: unknown): Recipe | null => {
  if (!isObj(o) || !str(o.id, 100) || !o.id || !str(o.name, 200) || !num(o.persons)) return null;
  if (!Array.isArray(o.tags) || !Array.isArray(o.ings)) return null;
  return {
    id: o.id,
    name: o.name,
    tags: o.tags.filter((t): t is string => str(t, 100)),
    persons: clampPersons(o.persons),
    ings: o.ings.map(ingredient).filter((i): i is Ingredient => !!i),
  };
};

export function parseShared(o: unknown): Shared | null {
  if (!isObj(o)) return null;
  const recipes = normalizeRecipes(o.recipes).map(recipe).filter((r): r is Recipe => !!r);
  const extras = (Array.isArray(o.extras) ? o.extras : []).map(ingredient).filter((i): i is Ingredient => !!i);
  const done: Record<string, boolean> = {};
  if (isObj(o.done)) for (const [k, v] of Object.entries(o.done)) if (v === true && k.length <= 200) done[k] = true;
  return { recipes, extras, done };
}
