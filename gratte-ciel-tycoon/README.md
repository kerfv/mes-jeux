# Gratte-Ciel Tycoon

Un jeu de tycoon en 3D : tu pars d'un terrain vague et tu construis une tour, étage par étage, jusqu'à l'espace. Arrivé à 100 étages, tu recommences dans une nouvelle ville avec un bonus : Paris, New York, Tokyo, Dubaï, puis la Lune.

## Jouer

En ligne : <https://kerfv.github.io/mes-jeux/gratte-ciel-tycoon/>

Ou ouvre `index.html` dans un navigateur (ordinateur ou téléphone). Tout est dans ce seul fichier : pas besoin d'internet ni d'installation.

La partie se sauvegarde toute seule. Dans les réglages (la roue), tu peux aussi copier un code de sauvegarde et le recoller ailleurs.

## Commandes

| | Téléphone | Ordinateur |
| --- | --- | --- |
| Gagner des pièces | toucher la tour | clic sur la tour, ou Espace |
| Tourner autour de la tour | glisser de côté | glisser, ou flèches gauche et droite |
| Monter et descendre | glisser de haut en bas | glisser, Maj + molette, ou flèches haut et bas |
| Zoomer | pincer | molette, ou + et - |
| Améliorer / construire | gros boutons | gros boutons, ou touches A et C |

## Modifier le jeu

- `src/config.js` : tous les prix, gains, niveaux, villes et missions. Rien d'autre à toucher pour l'équilibrage.
- `src/sim.js` : les règles du jeu, sans aucun affichage.
- `src/rendu/` : la 3D.
- `config.json` : les mêmes chiffres, prêts à être relus par une version Roblox.

Après un changement :

```
npm install
npm run build       # refait index.html et config.json
npm run simuler     # joue une partie en accéléré pour vérifier le rythme
```
