import { addIngredient } from "../lib/ingredients";
import { norm } from "../lib/text";
import { MAX_PERSONS } from "./model";
import type { AppState, Ingredient, Recipe } from "./types";

// Ingredients are addressed by norm(name), not by index: actions are replayed on the shared
// server state, where another device may have reordered or removed items in the meantime.
export type Patch = Partial<Pick<Ingredient, "qty" | "unit">>;
const patchIng = (ings: Ingredient[], key: string, patch: Patch) =>
  ings.map((i) => (norm(i.name) === key ? { ...i, ...patch } : i));
const dropIng = (ings: Ingredient[], key: string) => ings.filter((i) => norm(i.name) !== key);

export type Action =
  | { type: "newRecipe"; id: string }
  | { type: "renameRecipe"; id: string; name: string }
  | { type: "finishEdit"; id: string }
  | { type: "deleteRecipe"; id: string }
  | { type: "setPersons"; id: string; persons: number }
  | { type: "clearPlan" }
  | { type: "clearList" }
  | { type: "toggleTag"; id: string; tag: string }
  | { type: "addIngredient"; id: string; name: string; e?: string | null; a?: string | null }
  | { type: "addExtra"; name: string; e?: string | null; a?: string | null }
  | { type: "setExtra"; key: string; patch: Patch }
  | { type: "removeExtra"; key: string }
  | { type: "setIngredient"; id: string; key: string; patch: Patch }
  | { type: "removeIngredient"; id: string; key: string }
  | { type: "setDone"; key: string; done: boolean }
  | { type: "uncheckAll" }
  | { type: "toggleAisle"; id: string }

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
    case "clearList":
      return {
        ...s,
        done: {},
        extras: [],
        recipes: s.recipes.map((r) => ({ ...r, persons: 0 })),
      };
    case "toggleTag":
      return {
        ...s,
        recipes: mapRecipe(s, a.id, (r) => ({
          ...r,
          tags: r.tags.includes(a.tag) ? r.tags.filter((t) => t !== a.tag) : [...r.tags, a.tag],
        })),
      };
    case "addIngredient": {
      const r = s.recipes.find((x) => x.id === a.id);
      if (!r) return s;
      const res = addIngredient(r.ings, a.name, a.e, a.a);
      if (!res) return s;
      return { ...s, recipes: mapRecipe(s, a.id, (x) => ({ ...x, ings: res.ings })) };
    }
    case "addExtra": {
      const res = addIngredient(s.extras, a.name, a.e, a.a);
      return res ? { ...s, extras: res.ings } : s;
    }
    case "setExtra":
      return { ...s, extras: patchIng(s.extras, a.key, a.patch) };
    case "removeExtra":
      return { ...s, extras: dropIng(s.extras, a.key) };
    case "setIngredient":
      return { ...s, recipes: mapRecipe(s, a.id, (r) => ({ ...r, ings: patchIng(r.ings, a.key, a.patch) })) };
    case "removeIngredient":
      return { ...s, recipes: mapRecipe(s, a.id, (r) => ({ ...r, ings: dropIng(r.ings, a.key) })) };
    case "setDone": {
      // Explicit value (not a toggle) so two devices checking the same item don't cancel out.
      const done = { ...s.done };
      if (a.done) done[a.key] = true;
      else delete done[a.key];
      return { ...s, done };
    }
    case "uncheckAll":
      return { ...s, done: {} };
    case "toggleAisle":
      return { ...s, open: { ...s.open, [a.id]: !s.open[a.id] } };
  }
}

export const reducer = apply;


// ---- Validation of actions received from untrusted clients (used by the server) ----

const S = (o: unknown, max = 200): o is string => typeof o === "string" && o.length <= max;
const N = (o: unknown): o is number => typeof o === "number" && Number.isFinite(o);
const optS = (o: unknown): o is string | null | undefined => o == null || S(o, 40);
const patch = (o: unknown): Patch | null => {
  if (typeof o !== "object" || o === null) return null;
  const { qty, unit } = o as Record<string, unknown>;
  const p: Patch = {};
  if (qty !== undefined) { if (!N(qty) || qty < 0) return null; p.qty = qty; }
  if (unit !== undefined) { if (!S(unit, 20)) return null; p.unit = unit; }
  return p;
};

/** Actions that only change this device's view and are never sent to the server. */
export const isLocalAction = (a: Action) => a.type === "toggleAisle";

/** Rebuilds a well-formed shared action from untrusted JSON, or returns null. */
export function parseAction(o: unknown): Action | null {
  if (typeof o !== "object" || o === null) return null;
  const a = o as Record<string, unknown>;
  const id = a.id, key = a.key;
  switch (a.type) {
    case "newRecipe": case "finishEdit": case "deleteRecipe":
      return S(id, 100) && id ? { type: a.type, id } : null;
    case "renameRecipe":
      return S(id, 100) && S(a.name) ? { type: a.type, id, name: a.name } : null;
    case "setPersons":
      return S(id, 100) && N(a.persons) ? { type: a.type, id, persons: Math.round(a.persons) } : null;
    case "clearPlan": case "clearList": case "uncheckAll":
      return { type: a.type };
    case "toggleTag":
      return S(id, 100) && S(a.tag, 100) ? { type: a.type, id, tag: a.tag } : null;
    case "addIngredient":
      return S(id, 100) && S(a.name) && optS(a.e) && optS(a.a) ? { type: a.type, id, name: a.name, e: a.e, a: a.a } : null;
    case "addExtra":
      return S(a.name) && optS(a.e) && optS(a.a) ? { type: a.type, name: a.name, e: a.e, a: a.a } : null;
    case "setExtra": {
      const p = patch(a.patch);
      return S(key) && p ? { type: a.type, key, patch: p } : null;
    }
    case "removeExtra":
      return S(key) ? { type: a.type, key } : null;
    case "setIngredient": {
      const p = patch(a.patch);
      return S(id, 100) && S(key) && p ? { type: a.type, id, key, patch: p } : null;
    }
    case "removeIngredient":
      return S(id, 100) && S(key) ? { type: a.type, id, key } : null;
    case "setDone":
      return S(key) && typeof a.done === "boolean" ? { type: a.type, key, done: a.done } : null;
    default:
      return null; // includes "toggleAisle": local only
  }
}
