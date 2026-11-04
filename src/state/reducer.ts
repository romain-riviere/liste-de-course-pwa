import { addIngredient } from "../lib/ingredients";
import { newId } from "../lib/text";
import { MAX_PERSONS, normalizeRecipes } from "./storage";
import type { AppState, Ingredient, Recipe } from "./types";

export type Action =
  | { type: "newRecipe"; id: string }
  | { type: "renameRecipe"; id: string; name: string }
  | { type: "finishEdit"; id: string }
  | { type: "deleteRecipe"; id: string }
  | { type: "setPersons"; id: string; persons: number }
  | { type: "clearPlan" }
  | { type: "toggleTag"; id: string; tag: string }
  | { type: "addIngredient"; id: string; name: string; e?: string | null; a?: string | null }
  | { type: "setIngredient"; id: string; index: number; patch: Partial<Pick<Ingredient, "qty" | "unit">> }
  | { type: "removeIngredient"; id: string; index: number }
  | { type: "toggleDone"; key: string }
  | { type: "uncheckAll" }
  | { type: "toggleAisle"; id: string }
  | { type: "remote"; recipes: Recipe[]; updatedAt: number };

const mapRecipe = (s: AppState, id: string, f: (r: Recipe) => Recipe): Recipe[] =>
  s.recipes.map((r) => (r.id === id ? f(r) : r));

function apply(s: AppState, a: Action): AppState {
  switch (a.type) {
    case "newRecipe":
      return { ...s, recipes: [...s.recipes, { id: a.id, name: "", tags: [], persons: 1, ings: [] }] };
    case "renameRecipe":
      return { ...s, recipes: mapRecipe(s, a.id, (r) => ({ ...r, name: a.name })) };
    case "finishEdit": {
      const r = s.recipes.find((x) => x.id === a.id);
      if (!r || r.name.trim()) return s;
      if (!r.ings.length && !r.tags.length) return { ...s, recipes: s.recipes.filter((x) => x !== r) };
      return { ...s, recipes: mapRecipe(s, a.id, (x) => ({ ...x, name: "Recette sans nom" })) };
    }
    case "deleteRecipe":
      return { ...s, recipes: s.recipes.filter((r) => r.id !== a.id) };
    case "setPersons":
      return { ...s, recipes: mapRecipe(s, a.id, (r) => ({ ...r, persons: Math.min(MAX_PERSONS, Math.max(0, a.persons)) })) };
    case "clearPlan":
      return { ...s, recipes: s.recipes.map((r) => ({ ...r, persons: 0 })) };
    case "toggleTag":
      return {
        ...s,
        recipes: mapRecipe(s, a.id, (r) => ({
          ...r,
          tags: r.tags.includes(a.tag) ? r.tags.filter((t) => t !== a.tag) : [...r.tags, a.tag],
        })),
      };
    case "addIngredient": {
      if (a.id === "free" && !s.recipes.some((r) => r.id === "free")) {
        s = { ...s, recipes: [...s.recipes, { id: "free", name: "Ajouts rapides", tags: [], persons: 1, ings: [] }] };
      }
      const r = s.recipes.find((x) => x.id === a.id);
      if (!r) return s;
      const res = addIngredient(r.ings, a.name, a.e, a.a);
      if (!res) return s;
      return { ...s, recipes: mapRecipe(s, a.id, (x) => ({ ...x, ings: res.ings, persons: a.id === "free" && x.persons < 1 ? 1 : x.persons })) };
    }
    case "setIngredient":
      return {
        ...s,
        recipes: mapRecipe(s, a.id, (r) => ({ ...r, ings: r.ings.map((i, n) => (n === a.index ? { ...i, ...a.patch } : i)) })),
      };
    case "removeIngredient":
      return { ...s, recipes: mapRecipe(s, a.id, (r) => ({ ...r, ings: r.ings.filter((_, n) => n !== a.index) })) };
    case "toggleDone":
      return { ...s, done: { ...s.done, [a.key]: !s.done[a.key] } };
    case "uncheckAll":
      return { ...s, done: {} };
    case "toggleAisle":
      return { ...s, open: { ...s.open, [a.id]: !s.open[a.id] } };
    case "remote":
      return { ...s, recipes: normalizeRecipes(a.recipes), updatedAt: a.updatedAt };
  }
}

export function reducer(s: AppState, a: Action): AppState {
  const next = apply(s, a);
  if (a.type === "remote" || next.recipes === s.recipes) return next;
  return { ...next, updatedAt: Date.now() };
}

