# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

French-language recipe + shopping-list PWA ("Mes recettes & courses"). Users create recipes, add ingredients, set a number of persons per recipe, and get an aggregated shopping list sorted by supermarket aisle (rayon). Works offline; data lives in `localStorage` and recipes are optionally synced to Netlify Blobs.

Stack: React 19 + TypeScript + Vite, `vite-plugin-pwa` for the service worker/manifest, one Netlify Function for sync.

## Commands

- `npm run dev` — Vite dev server (front end only; `/api` is not served).
- `npm run build` — `tsc --noEmit` then `vite build` into `dist/` (what Netlify publishes).
- `npm run preview` — serve the production build locally (use this to test the service worker).
- `npm run typecheck` — type check only.
- `netlify dev` — run with the API function (needs `APP_PASSCODE` set).

No linter or test suite.

## Recipe sync (Netlify Blobs)

`netlify/functions/recipes.mjs` serves `/api/recipes` (GET/PUT), storing `{recipes, updatedAt}` under key `recipes` in the `courses` blob store. Every request must send header `x-passcode` equal to the `APP_PASSCODE` env var (set it in the Netlify site settings). The payload shape must stay compatible with data already stored in Blobs.

Client side: `src/state/sync.ts` (fetch helpers) and `src/state/store.tsx` (orchestration). Any change that bumps `state.updatedAt` schedules a debounced (800 ms) push; `pull()` runs on load and when the tab becomes visible, last-write-wins on `updatedAt`. Only recipe changes bump `updatedAt` (checking items, folding aisles don't push). The passcode is stored in `localStorage["courses.passcode"]` and set via the ☁️ header button (`SyncDialog`); without it, sync is off. Only recipes are synced (not `extras`/`done`/`open`).

## Architecture

```
src/
  main.tsx, App.tsx          entry, view switching (rec | crs, plus editor overlay state)
  styles.css                 all CSS (no CSS-in-JS)
  data/raw.ts                raw aisle/ingredient data lines (long, edit sparingly)
  data/aisles.ts             builds AISLES + CATALOGUE from raw.ts (merge PT/X, RM/RN cleanup, dedupe), guess()
  data/tags.ts               T (tag taxonomy), EM/em() emojis, U (units), tagValue()
  lib/                       pure helpers: text.ts (norm, fq, step), shopping.ts (aggregate/qtxt/toText), ingredients.ts (addIngredient)
  state/                     types.ts, reducer.ts (all mutations), storage.ts (localStorage + migration), sync.ts, store.tsx (context, persistence, sync, toast)
  components/                Header, BottomNav, RecipeList, RecipeEditor, ShoppingList, QuickAdd, SyncDialog, Dialog, Toast
```

### Data model
- `AISLES` — `{id, n (name), e (emoji), c (color), i: ["🍎 Pommes", ...]}`. Ingredient strings are `"<emoji> <name>"`, parsed by `parseItem()`. `data/aisles.ts` splices the `pt` aisle before `ep`, merges `X` extras, applies the `RM` removals / `RN` renames (edit those sets rather than the long data lines), removes pasta items from `ep`, and de-duplicates by normalized name. `dv` ("Divers") is last and is the fallback.
- `CATALOGUE` — flat, de-duplicated autocomplete list; `guess(name)` maps a free-typed ingredient to an aisle/emoji (exact then substring match on `norm()`ed names).
- Tags are stored as `"category:value"` strings; chips display emojis via `em()`, but the stored value stays the French label.
- State `AppState = {recipes, extras, done, open, updatedAt}` persisted to `localStorage["courses.v2"]`. Recipe: `{id, name, tags, persons, ings:[{name,e,a,qty,unit}]}`. `done` is keyed by the **normalized ingredient name** (not recipe-specific); `open` stores collapsed aisles. `extras` (`Ingredient[]`, same shape as recipe ings) holds the quick-add items of the Courses tab: they are not a recipe, never shown on the Recettes tab, never scaled by persons, and **not synced** (local only; changing them does not bump `updatedAt`). Legacy data stored them as a recipe with id `"free"`; `splitFree()` in `storage.ts` moves it into `extras` on load and on `remote` replacements (also used by the `courses.v1` migration).
- Recipes are written for **1 person**; `persons` (0–99, 0 = not on the menu) multiplies quantities in the shopping list only (stored quantities are never scaled). `normalizeRecipes()` in `storage.ts` migrates the old `plan: boolean` (true → 1, false → 0) for both localStorage and data pulled from Netlify Blobs.
- If you change the persisted shape, bump the `LS` key and add a migration like the v1→v2 path.

### State and UI
All state changes go through `reducer.ts` actions (`useStore().dispatch`). The reducer stamps `updatedAt` when `recipes` changes (except for `remote` replacements). Toasts come from `useStore().notify`; `addIng()` in the store wraps the `addIngredient` action so it can toast (merging an existing ingredient bumps its qty by `step(unit)`; pasta defaults to 250 g, drinks to 1 L). The shopping list is derived: `aggregate(recipes, extras)` merges ingredients of all recipes with `persons > 0` plus the extras (×1) by `norm(name)`, summing `qty × persons` **per unit** (so "200 g + 2 boîte" stay separate). React escapes content, so never use `dangerouslySetInnerHTML` with user input.

### PWA
`vite-plugin-pwa` (`vite.config.ts`) generates `sw.js` and `manifest.webmanifest` at build time (Workbox precache, `registerType: "autoUpdate"`, `/api/` excluded from the navigation fallback). Icons live in `public/`. `netlify.toml` builds with `npm run build`, publishes `dist/`, and serves `/sw.js` with `no-cache`.

**Reserved id:** never use `id="nl-badge-frame"` for any element. `src/styles.css` has a rule `#nl-badge-frame{display:none!important}` that hides Netlify's injected "Powered by Netlify" badge iframe, so any element with that id would be hidden too.
