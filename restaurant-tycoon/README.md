# Restaurant Tycoon

Un jeu de gestion en 3D : tu commences avec un stand de hot-dogs et tu construis un empire de restaurants, de la France jusqu'à l'espace.

**Pour jouer :** télécharge `index.html` et ouvre-le dans un navigateur (ordinateur ou téléphone). Tout est dedans, même sans Internet.

**En ligne :** https://kerfv.github.io/mes-jeux/restaurant-tycoon/ (sur téléphone, ajoute-le à l'écran d'accueil pour l'avoir comme une appli).

**Commandes :** touche le gros bouton rouge (ou la barre d'espace), fais glisser pour tourner la vue, pince ou utilise la molette pour zoomer.

## Pour modifier le jeu
- `src/config.js` : tous les prix, plats, niveaux et bonus (aussi en `donnees.json`, pratique pour Roblox).
- `src/jeu.js` et `src/economie.js` : les règles, sans aucune 3D.
- `src/rendu/` : la 3D. `src/interface.js` : les menus. `src/son.js` : les sons.
- `npm install` puis `npm run build` refabrique `index.html`.
- `npm run simuler` joue une partie toute seule pour vérifier le rythme.
