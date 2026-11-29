# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

French-language recipe + shopping-list PWA ("Mes recettes & courses"). Users create recipes, add ingredients, set a number of persons per recipe, and get an aggregated shopping list sorted by supermarket aisle (rayon). Works offline; data lives in `localStorage`.

Stack: React 19 + TypeScript + Vite, `vite-plugin-pwa` for the service worker/manifest.

## Commands

- `npm run dev` — Vite dev server.
- `npm run build` — `tsc --noEmit` then `vite build` into `dist/` (what the Docker image serves).
- `npm run preview` — serve the production build locally (use this to test the service worker).
- `npm run typecheck` — type check only.

No linter or test suite.

## Architecture

```
src/
  main.tsx, App.tsx          entry, view switching (rec | crs, plus editor overlay state)
  styles.css                 all CSS (no CSS-in-JS)
  data/raw.ts                raw aisle/ingredient data lines (long, edit sparingly)
  data/aisles.ts             builds AISLES + CATALOGUE from raw.ts (merge PT/X, RM/RN cleanup, dedupe), guess()
  data/tags.ts               T (tag taxonomy), EM/em() emojis, U (units), tagValue()
  lib/                       pure helpers: text.ts (norm, fq, step), shopping.ts (aggregate/qtxt/toText), ingredients.ts (addIngredient)
  state/                     types.ts, reducer.ts (all mutations), storage.ts (localStorage + migration), store.tsx (context, persistence, toast)
  components/                Header, BottomNav, RecipeList, RecipeEditor, ShoppingList, QuickAdd, Dialog, Toast
```

### Data model
- `AISLES` — `{id, n (name), e (emoji), c (color), i: ["🍎 Pommes", ...]}`. Ingredient strings are `"<emoji> <name>"`, parsed by `parseItem()`. `data/aisles.ts` splices the `pt` aisle before `ep`, merges `X` extras, applies the `RM` removals / `RN` renames (edit those sets rather than the long data lines), removes pasta items from `ep`, and de-duplicates by normalized name. `dv` ("Divers") is last and is the fallback.
- `CATALOGUE` — flat, de-duplicated autocomplete list; `guess(name)` maps a free-typed ingredient to an aisle/emoji (exact then substring match on `norm()`ed names).
- Tags are stored as `"category:value"` strings; chips display emojis via `em()`, but the stored value stays the French label.
- State `AppState = {recipes, extras, done, open}` persisted to `localStorage["courses.v2"]`. Recipe: `{id, name, tags, persons, ings:[{name,e,a,qty,unit}]}`. `done` is keyed by the **normalized ingredient name** (not recipe-specific); `open` stores collapsed aisles. `extras` (`Ingredient[]`, same shape as recipe ings) holds the quick-add items of the Courses tab: they are not a recipe, never shown on the Recettes tab, never scaled by persons. Legacy data stored them as a recipe with id `"free"`; `splitFree()` in `storage.ts` moves it into `extras` on load (also used by the `courses.v1` migration).
- Recipes are written for **1 person**; `persons` (0–99, 0 = not on the menu) multiplies quantities in the shopping list only (stored quantities are never scaled). `normalizeRecipes()` in `storage.ts` migrates the old `plan: boolean` (true → 1, false → 0) for data loaded from localStorage.
- If you change the persisted shape, bump the `LS` key and add a migration like the v1→v2 path.

### State and UI
All state changes go through `reducer.ts` actions (`useStore().dispatch`). Toasts come from `useStore().notify`; `addIng()` in the store wraps the `addIngredient` action so it can toast (merging an existing ingredient bumps its qty by `step(unit)`; pasta defaults to 250 g, drinks to 1 L). The shopping list is derived: `aggregate(recipes, extras)` merges ingredients of all recipes with `persons > 0` plus the extras (×1) by `norm(name)`, summing `qty × persons` **per unit** (so "200 g + 2 boîte" stay separate). React escapes content, so never use `dangerouslySetInnerHTML` with user input.

### Deployment (Home Assistant add-on)
- `repository.yaml` + `liste-de-courses/` (`config.yaml`, `CHANGELOG.md`, `DOCS.md`) make the repo an HA add-on repository; `config.yaml` has `image: ghcr.io/romain-riviere/{arch}-liste-de-courses`, ingress on 8099 and direct port 80 → host 8480.
- Root `Dockerfile` builds with Node then serves `dist/` with nginx (`docker/nginx.conf` + `docker/app.conf`; `sw.js`/manifest/`index.html` are `no-cache`, `/assets/` immutable).
- **Never edit versions by hand.** `npm run release -- patch|minor|major|x.y.z [--dry-run] [--no-push] [--any-branch]` (`scripts/release.mjs`) bumps `package.json`, `package-lock.json` and `config.yaml` together, updates `liste-de-courses/CHANGELOG.md`, commits, tags `vX.Y.Z` and pushes. The tag triggers `.github/workflows/release.yml`, which refuses mismatched versions, pushes amd64/aarch64 images and creates the GitHub Release. HA shows the update when `config.yaml`'s version on `main` is newer than the installed one. `ci.yml` builds on PRs and `main`.

### PWA
`vite-plugin-pwa` (`vite.config.ts`) generates `sw.js` and `manifest.webmanifest` at build time (Workbox precache, `registerType: "autoUpdate"`). Icons live in `public/`. `base` is `./` so the app works at a site root and behind Home Assistant ingress.
