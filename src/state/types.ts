export interface Ingredient { name: string; e: string; a: string; qty: number; unit: string }
export interface Recipe { id: string; name: string; tags: string[]; persons: number; ings: Ingredient[] }
/** Data shared by every device through the server database. */
export interface Shared {
  recipes: Recipe[];
  extras: Ingredient[]; // quick-add items of the Courses tab (not a recipe)
  done: Record<string, boolean>; // checked items, keyed by norm(name)
}
/** What the UI renders: shared data + per-device collapsed aisles. */
export interface AppState extends Shared {
  open: Record<string, boolean>;
}
