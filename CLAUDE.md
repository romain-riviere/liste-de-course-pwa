# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

French-language recipe + shopping-list PWA ("Mes recettes & courses"). Users create recipes, add ingredients, mark recipes "Au menu", and get an aggregated shopping list sorted by supermarket aisle (rayon). Works offline; data lives in `localStorage` and recipes are optionally synced to Netlify Blobs.

## Commands

No build step, linter, or test suite. The only dependency is `@netlify/blobs` (used by the function). Static files are published from the repo root by Netlify. To run locally with the API, use `netlify dev` (needs `APP_PASSCODE` set); for the front end alone, serve the directory over HTTP (service workers don't work on `file://`), e.g. `python3 -m http.server 8000`.

## Recipe sync (Netlify Blobs)

`netlify/functions/recipes.mjs` serves `/api/recipes` (GET/PUT), storing `{recipes, updatedAt}` under key `recipes` in the `courses` blob store. Every request must send header `x-passcode` equal to the `APP_PASSCODE` env var (set it in the Netlify site settings). In `index.html`, `save()` stamps `S.updatedAt` and debounces `push()`; `pull()` runs on load and when the tab becomes visible, last-write-wins on `updatedAt`. The passcode is stored in `localStorage["courses.passcode"]` and set via the ☁️ header button; without it, sync is off. Only recipes are synced (not `done`/`open`). `sw.js` bypasses `/api/` requests.

## Architecture

Everything app-related is in a single `index.html` (inline `<style>` and one inline `<script>`, minified-style code, no framework, no modules). Other files: `sw.js` (service worker), `manifest.webmanifest`, icons.

### Data model (inside `index.html` script)
- `A` — aisle catalogue: `{id, n (name), e (emoji), c (color), i: ["🍎 Pommes", ...]}`. Ingredient strings are `"<emoji> <name>"` and parsed by `P()`. `PT` (pasta/rice/starches) and `X` (extra items per aisle id) are merged into `A` at load time; the `pt` aisle is spliced in before `ep`, and items are de-duplicated by normalized name (pasta items are removed from `ep`). `dv` ("Divers") is the last aisle and the fallback.
- `cat` — flat, de-duplicated autocomplete catalogue derived from `A`; `guess(name)` maps a free-typed ingredient to an aisle/emoji (exact then substring match on `norm()`ed names).
- A cleanup block after the merge (`RM` removals, `RN` renames into specific items) prunes duplicates/vague entries; edit those sets rather than the long data lines.
- `T` — recipe tag taxonomy; tags are stored as `"category:value"` strings. Chips and tags display emojis via `EM`/`em()`, but the stored value stays the French label. `U` — unit list.
- State `S = {recipes, done, open}` persisted to `localStorage["courses.v2"]` by `save()`. Recipe: `{id, name, tags, plan, ings:[{name,e,a,qty,unit}]}`. `S.done` is keyed by the **normalized ingredient name** (not recipe-specific), `S.open` stores collapsed aisles. A one-time migration from `courses.v1` creates the special recipe with id `"free"` ("Ajouts rapides"), which also backs the quick-add box on the Courses tab (`free()`).
- If you change the persisted shape, bump/migrate the `LS` key like the v1→v2 path does.

### Shopping list
`agg()` merges ingredients of all recipes with `plan: true` by `norm(name)`, summing quantities **per unit** (so "200 g + 2 boîte" stay separate); `qtxt()` formats them. `renderCrs()` groups by aisle in `A` order; `text()` builds the shareable plain-text list (unchecked items only).

### UI
Three views (`#v-rec`, `#v-crs`, `#v-edit`) toggled by `view()`; bottom `<nav>` switches Recettes/Courses, edit view is entered via `openEdit()`/`closeEdit()`. Rendering is full `innerHTML` regeneration (`render()` → `renderRec/renderCrs/renderEdit`) with user content escaped via `esc()`. Interaction uses event delegation: a single document `click` handler dispatches on `data-act` attributes, and a `change` handler covers plan/qty/unit inputs (the click handler must ignore those three, otherwise its re-render resets the input before `change` fires). New actions = add a `data-act` in a template string and a branch in those handlers.

**Reserved id:** never use `id="nl-badge-frame"` for any element. `index.html` has a CSS rule `#nl-badge-frame{display:none!important}` that hides Netlify's injected "Powered by Netlify" badge iframe, so any element with that id would be hidden too.

### Service worker / PWA
`sw.js` is network-first with cache fallback (falls back to cached `index.html`). Cache name is `V="courses-v3"` and the precache list `F` is hard-coded. When adding a new static asset, add it to `F`; bump `V` if cached assets need to be invalidated. `netlify.toml` serves `/sw.js` with `no-cache` so updates are picked up, and sets the manifest content type.