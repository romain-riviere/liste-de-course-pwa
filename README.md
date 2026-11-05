# Mes recettes & courses

[![Netlify Status](https://api.netlify.com/api/v1/badges/5b6d9252-a9b0-4a1b-a9cb-422e914bbfdf/deploy-status)](https://app.netlify.com/projects/liste-de-course-pwa/deploys)

Application web (PWA) en français : créez des recettes, ajoutez leurs ingrédients, choisissez le nombre de personnes de chaque recette et obtenez une liste de courses regroupée par rayon. Fonctionne hors ligne ; les données sont dans le `localStorage` et les recettes peuvent être synchronisées via Netlify Blobs.

Stack : React 19, TypeScript, Vite, `vite-plugin-pwa`, une fonction Netlify pour la synchronisation.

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

Lance le serveur Vite (http://localhost:5173). L'API `/api/recipes` n'est pas servie dans ce mode : la synchronisation est donc indisponible. Le service worker n'est pas non plus actif de façon fiable en mode dev.

### Avec l'API de synchronisation

```sh
APP_PASSCODE=test npx netlify-cli dev
```

Démarre Vite et la fonction `netlify/functions/recipes.mjs`. Saisissez ensuite le même code (`test`) via le bouton ☁️ de l'application. La première exécution peut demander de se connecter à Netlify ou de lier un site ; le stockage Blobs peut ne pas fonctionner sans site lié.

## Build

```sh
npm run build
```

Vérifie les types (`tsc --noEmit`) puis génère le site dans `dist/`, avec le service worker et le manifeste.

Netlify exécute cette commande et publie `dist/` (voir `netlify.toml`). Définissez la variable d'environnement `APP_PASSCODE` dans les paramètres du site pour activer la synchronisation.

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
6. **Synchronisation** (avec `netlify dev` ou le site déployé) : saisir un mauvais code → « Code incorrect » ; saisir le bon code → les recettes sont poussées et récupérées sur un autre navigateur.

## Structure

Voir [CLAUDE.md](CLAUDE.md) pour l'architecture détaillée (modèle de données, store, synchronisation, PWA).
