export interface Ingredient { name: string; e: string; a: string; qty: number; unit: string }
export interface Recipe { id: string; name: string; tags: string[]; persons: number; ings: Ingredient[] }
export interface AppState {
  recipes: Recipe[];
  extras: Ingredient[]; // quick-add items, local only (not a recipe, not synced)
  done: Record<string, boolean>;
  open: Record<string, boolean>;
  updatedAt: number;
}
