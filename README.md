# Mes recettes & courses

Application web (PWA) en français : créez des recettes, ajoutez leurs ingrédients, choisissez le nombre de personnes de chaque recette et obtenez une liste de courses regroupée par rayon. Fonctionne hors ligne ; les données sont dans le `localStorage`.

Stack : React 19, TypeScript, Vite, `vite-plugin-pwa`.

## Prérequis

- Node.js >= 22.12.0
- npm

## Installation

```sh
npm install
```

## Développement

```sh
npm run dev
```

Lance le serveur Vite (http://localhost:5173). Le service worker n'est pas actif de façon fiable en mode dev.

## Build

```sh
npm run build
```

Vérifie les types (`tsc --noEmit`) puis génère le site dans `dist/`, avec le service worker et le manifeste.

Netlify exécute cette commande et publie `dist/` (voir `netlify.toml`).

## Tester

Il n'y a pas de suite de tests automatisés. Vérifications disponibles :

```sh
npm run typecheck   # vérification des types
npm run build       # typecheck + build de production
npm run preview     # sert le build sur http://localhost:4173
```

Utilisez `npm run preview` (et non `dev`) pour tester le service worker et le mode hors ligne.

### Checklist manuelle

1. **Recettes** : créer une recette, choisir des catégories, ajouter des ingrédients (suggestions, saisie libre, rayon forcé), modifier quantités et unités. Une nouvelle recette laissée vide est supprimée à la fermeture.
2. **Courses** : régler le nombre de personnes (+ / −) sur des recettes (0 = pas au menu), vérifier que les quantités sont multipliées par ce nombre (les recettes sont écrites pour 1 personne) et agrégées par rayon (elles s'additionnent par unité), cocher des articles, replier un rayon, « Tout décocher », « Copier en texte ».
3. **Ajout rapide** : ajouter un article hors recette depuis l'onglet Courses ; en rajouter un identique incrémente sa quantité.
4. **Persistance** : recharger la page, les données sont conservées (`localStorage["courses.v2"]`).
5. **Hors ligne** : avec `npm run preview`, charger la page une fois, puis DevTools > Application > Service Workers > Offline, et recharger.

## Structure

Voir [CLAUDE.md](CLAUDE.md) pour l'architecture détaillée (modèle de données, store, PWA).
