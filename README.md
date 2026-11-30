# Mes recettes & courses

Application web (PWA) en français : créez des recettes, ajoutez leurs ingrédients, choisissez le nombre de personnes de chaque recette et obtenez une liste de courses regroupée par rayon. Les données sont partagées entre tous les appareils via une base SQLite côté serveur (petit serveur Node intégré) ; l'app fonctionne aussi hors ligne et se resynchronise au retour de la connexion.

Stack : React 19, TypeScript, Vite, `vite-plugin-pwa`.

## Prérequis

- Node.js >= 22.13.0 (pour `node:sqlite`)
- npm

## Installation

```sh
npm install
```

## Développement

```sh
npm run dev:server   # API + base SQLite sur http://localhost:3000 (fichier data/courses.db)
npm run dev          # Vite sur http://localhost:5173, /api est relayé vers :3000
```

Le service worker n'est pas actif de façon fiable en mode dev.

## Build

```sh
npm run build
```

Vérifie les types, génère le site dans `dist/` (avec le service worker et le manifeste) et le serveur dans `dist-server/`. `npm start` lance le serveur, qui sert `dist/` et l'API ; c'est ce que fait l'image Docker de l'add-on Home Assistant (voir ci-dessous).

## Déploiement (add-on Home Assistant)

Le dépôt est aussi un dépôt d'add-ons Home Assistant (`repository.yaml` + `liste-de-courses/`). L'image Docker (`Dockerfile` : build Node, puis le serveur Node qui sert l'app et la base SQLite dans `/data`) est publiée sur GHCR pour `amd64` et `aarch64` à chaque release.

### Installation (une fois)
1. Rendre les paquets GHCR `amd64-liste-de-courses` et `aarch64-liste-de-courses` **publics** (GitHub > Packages > Package settings), sinon HA ne peut pas les télécharger.
2. HA > Paramètres > Modules complémentaires > Boutique > ⋮ > Dépôts : ajouter `https://github.com/romain-riviere/liste-de-course-pwa`.
3. Installer « Mes recettes & courses ». L'app apparaît dans la barre latérale (ingress) et reste accessible en direct sur `http://<hôte>:8480`.

### Publier une version
```sh
npm run release -- patch      # ou minor | major | 1.2.3 ; --dry-run pour simuler
```
Le script vérifie que l'arbre est propre et que l'on est sur `main`, incrémente la version dans `package.json`, `package-lock.json` et `liste-de-courses/config.yaml`, ajoute les commits au `liste-de-courses/CHANGELOG.md`, crée le commit « Release vX.Y.Z », le tag `vX.Y.Z` et pousse. Le tag déclenche `.github/workflows/release.yml` (contrôle des versions, build et push des images, GitHub Release). Une fois les images publiées, HA affiche la mise à jour dans son vérificateur de mises à jour.

### Accès depuis l'extérieur (Tailscale Funnel)
HTTPS est nécessaire pour installer la PWA sur un téléphone. Avec l'add-on Tailscale sur l'hôte HA, activez MagicDNS, les certificats HTTPS et l'attribut `funnel` dans les ACL, puis publiez le port de l'app, par exemple :
```sh
tailscale funnel --bg --https=8443 http://localhost:8480
```
L'URL `https://<hôte>.<tailnet>.ts.net:8443` est alors publique (Funnel n'accepte que les ports 443, 8443 et 10000) ; `tailscale serve` à la place de `funnel` la limite à votre tailnet. **Attention** : l'app n'a pas de comptes et ses données sont partagées ; avec Funnel, toute personne qui connaît l'URL peut lire et modifier vos recettes et votre liste. Préférez `tailscale serve`. Cette commande n'a pas été testée ici : la commande exacte dépend de la façon dont l'add-on Tailscale expose le CLI.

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
