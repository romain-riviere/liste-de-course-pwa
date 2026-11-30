# Mes recettes & courses

Application web (PWA) de recettes et de liste de courses triée par rayon.

## Données partagées

Les recettes, la liste de courses et les articles cochés sont enregistrés dans une base SQLite
de l'add-on (`/data/courses.db`) et **partagés par tous les appareils** qui ouvrent l'app :
un téléphone prépare le menu, un autre coche les articles au magasin. Les changements des autres
appareils apparaissent en quelques secondes. Seul l'état replié des rayons reste propre à chaque appareil.

- **Hors ligne** : l'app continue de fonctionner sur la dernière copie connue ; les modifications
  sont mises en attente (« Hors ligne · N en attente ») et envoyées au retour de la connexion.
- **Mises à jour** : la base est conservée (le dossier `/data` survit au remplacement du conteneur).
  Si une nouvelle version modifie la structure de la base, une copie `courses.db.v<N>-<date>.bak`
  est faite dans `/data` avant la migration (les 3 dernières sont gardées).
- **Sauvegardes** : `/data` fait partie des sauvegardes Home Assistant de l'add-on. L'add-on est
  brièvement arrêté pendant la sauvegarde pour copier une base cohérente. Pour revenir à une
  version précédente, restaurez la sauvegarde prise avant la mise à jour (cochez « Sauvegarder
  avant la mise à jour ») : une version plus ancienne refuse de démarrer sur une base plus récente.
- **Désinstallation** : supprime `/data`, donc toutes les données. Faites une sauvegarde avant.
- **Première mise à jour** : les données déjà présentes dans un navigateur (ancienne version
  sans base) sont envoyées au serveur à la première ouverture ; si la base contient déjà des
  données, seules les recettes inconnues sont ajoutées.
- **Pas de comptes** : toute personne qui peut ouvrir l'app peut lire et modifier les données.
  Par l'ingress, l'accès est protégé par Home Assistant ; le port direct 8480 n'a aucune
  authentification : ne l'exposez pas publiquement sur Internet (préférez `tailscale serve`
  à `tailscale funnel`).

- **Dans Home Assistant** : ouvrez « Courses » dans la barre latérale (ingress).
- **Accès direct** : `http://<hôte>:8480` (le port est modifiable dans l'onglet Réseau).
  L'installation de la PWA sur téléphone exige HTTPS : voir le README du dépôt (Tailscale Serve / Funnel).
