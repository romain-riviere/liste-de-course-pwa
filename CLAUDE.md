# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

French-language recipe + shopping-list PWA ("Mes recettes & courses"). Users create recipes, add ingredients, set a number of persons per recipe, and get an aggregated shopping list sorted by supermarket aisle (rayon). Data is **shared by all devices** (no accounts) through a small Node server with a SQLite database; the app keeps a local cache and works offline.

Stack: React 19 + TypeScript + Vite, `vite-plugin-pwa` for the service worker/manifest; server = plain `node:http` + `node:sqlite` (no runtime dependencies).

## Commands

- `npm run dev:server` — builds and starts the API server on :3000 (DB in `data/courses.db`). Run it alongside `npm run dev`.
- `npm run dev` — Vite dev server (proxies `/api` to :3000).
- `npm run build` — typecheck, `vite build` into `dist/`, then the server bundle into `dist-server/` (`vite.server.config.ts`).
- `npm start` — run `dist-server/index.js` (serves `dist/` + API). `npm run preview` also proxies `/api` to :3000.
- `npm run typecheck` — `tsconfig.json` (browser) + `tsconfig.server.json` (Node, `server/`).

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
  state/                     types.ts, model.ts (pure: normalize/validate shared data), reducer.ts (all mutations + parseAction),
                             storage.ts (localStorage cache + legacy migration), sync.ts (cache transitions + API client),
                             store.tsx (context, sync loop, toast)
server/                      index.ts (HTTP: static dist/ + /api), db.ts (SQLite), migrations.ts (schema versions)
  components/                Header, BottomNav, RecipeList, RecipeEditor, ShoppingList, QuickAdd, Dialog, Toast
```

### Data model
- `AISLES` — `{id, n (name), e (emoji), c (color), i: ["🍎 Pommes", ...]}`. Ingredient strings are `"<emoji> <name>"`, parsed by `parseItem()`. `data/aisles.ts` splices the `pt` aisle before `ep`, merges `X` extras, applies the `RM` removals / `RN` renames (edit those sets rather than the long data lines), removes pasta items from `ep`, and de-duplicates by normalized name. `dv` ("Divers") is last and is the fallback.
- `CATALOGUE` — flat, de-duplicated autocomplete list; `guess(name)` maps a free-typed ingredient to an aisle/emoji (exact then substring match on `norm()`ed names).
- Tags are stored as `"category:value"` strings; chips display emojis via `em()`, but the stored value stays the French label.
- `Shared = {recipes, extras, done}` is what the server stores; `AppState = Shared & {open}` is what the UI renders (`open` = collapsed aisles, per device, never synced). Recipe: `{id, name, tags, persons, ings:[{name,e,a,qty,unit}]}`. `done` is keyed by the **normalized ingredient name** (not recipe-specific); `open` stores collapsed aisles. `extras` (`Ingredient[]`, same shape as recipe ings) holds the quick-add items of the Courses tab: they are not a recipe, never shown on the Recettes tab, never scaled by persons. Legacy data stored them as a recipe with id `"free"`; `splitFree()` in `model.ts` moves it into `extras` when legacy storage is read.
- Recipes are written for **1 person**; `persons` (0–99, 0 = not on the menu) multiplies quantities in the shopping list only (stored quantities are never scaled). `normalizeRecipes()` in `model.ts` migrates the old `plan: boolean` (true → 1, false → 0) for data loaded from localStorage.
- If you change the shared shape, keep `parseShared()` (model.ts) able to read old server rows and old caches (a default there is enough for added fields); bump the client cache key `LS` (`courses.v3`) only for cache-format changes.
- Table changes or rewrites of the stored JSON go in `server/migrations.ts`: **append** a step to `MIGRATIONS` (never edit or reorder a released one). The schema version is `PRAGMA user_version`; at startup each missing step runs once in its own transaction, after a `VACUUM INTO` copy `courses.db.v<N>-<time>.bak` next to the DB (last 3 kept). A DB with a newer schema than the code knows makes the server refuse to start (protects against downgrades). When renaming or reshaping an action, keep accepting the old shape in `parseAction()` for a while: phones with an old cached app may still send it.

### Database and sync
- Server (`server/db.ts`): SQLite at `DB_PATH` (`/data/courses.db` in the add-on, `data/courses.db` by default). Table `state` = one row `{version, json}` with the current `Shared`; table `ops` = ids of applied ops (dedupe of retried requests, last 5000).
- API (relative URLs `api/...`, so it works behind HA ingress): `GET api/state[?since=v]` (204 if unchanged), `POST api/ops {ops:[{id, action}]}` (validated by `parseAction`, applied in order with the **same `reducer`** as the client, version bumped when the state changes), `POST api/import {state}` (legacy localStorage data: replaces an empty DB, otherwise only adds unknown recipes).
- Client cache `localStorage["courses.v3"] = {version, base, outbox, open, legacy?}`: `base` = last server state, `outbox` = pending local ops; the UI shows `outbox` replayed on `base` (`view()` in sync.ts). `store.tsx` pushes the outbox right after each change and polls every 5 s while visible (plus focus/online); offline it shows "Hors ligne · N en attente" in the header.
- Because actions are replayed on a state other devices may have changed, they must be deterministic and position-independent: ids are generated by the caller (`newId()`), ingredients are addressed by `key: norm(name)` (never an index), and checks use `setDone {key, done}` (not a toggle). New actions need a case in `parseAction()`; device-only actions go in `isLocalAction()`.
- First start after the database was introduced: `loadCache()` reads `courses.v2`/`courses.v1` into `legacy`, the sync loop sends it to `api/import` once, then deletes those keys.

### State and UI
All state changes go through `reducer.ts` actions (`useStore().dispatch`). Toasts come from `useStore().notify`; `addIng()` in the store wraps the `addIngredient` action so it can toast (merging an existing ingredient bumps its qty by `step(unit)`; pasta defaults to 250 g, drinks to 1 L). The shopping list is derived: `aggregate(recipes, extras)` merges ingredients of all recipes with `persons > 0` plus the extras (×1) by `norm(name)`, summing `qty × persons` **per unit** (so "200 g + 2 boîte" stay separate). React escapes content, so never use `dangerouslySetInnerHTML` with user input.

### Deployment (Home Assistant add-on)
- `repository.yaml` + `liste-de-courses/` (`config.yaml`, `CHANGELOG.md`, `DOCS.md`) make the repo an HA add-on repository; `config.yaml` has `image: ghcr.io/romain-riviere/{arch}-liste-de-courses`, ingress on 8099 and direct port 80 → host 8480.
- Root `Dockerfile` builds with Node, then runs `dist-server/index.js` on `node:24-alpine` (`PORT=80`, `INGRESS_PORT=8099` accepting only the Supervisor `172.30.32.2`, `DB_PATH=/data/courses.db`). The server serves `dist/` with `no-cache` for `index.html`/`sw.js`/manifest and `immutable` for `/assets/`. `/data` persists across updates and is included in HA backups (`backup: cold` in `config.yaml` stops the add-on during backups so the SQLite file is consistent); uninstalling the add-on deletes it. There is no authentication: anyone reaching port 8480 can read/write.
- **Never edit versions by hand.** `npm run release -- patch|minor|major|x.y.z [--dry-run] [--no-push] [--any-branch]` (`scripts/release.mjs`) bumps `package.json`, `package-lock.json` and `config.yaml` together, updates `liste-de-courses/CHANGELOG.md`, commits, tags `vX.Y.Z` and pushes. The tag triggers `.github/workflows/release.yml`, which refuses mismatched versions, pushes amd64/aarch64 images and creates the GitHub Release. HA shows the update when `config.yaml`'s version on `main` is newer than the installed one. `ci.yml` builds on PRs and `main`.

### PWA
`vite-plugin-pwa` (`vite.config.ts`) generates `sw.js` and `manifest.webmanifest` at build time (Workbox precache, `registerType: "autoUpdate"`). Icons live in `public/`. `base` is `./` so the app works at a site root and behind Home Assistant ingress. `/api/` is excluded from the navigation fallback and never cached.
