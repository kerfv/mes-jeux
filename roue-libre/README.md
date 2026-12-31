# Roue libre

Un petit vélo, huit villes suspendues dans le ciel. Tu descends une crête de montagne au milieu des sapins et des moutons, puis tu plonges dans une ville géante : on roule dans la rue, sur les murs des tours et même au plafond, la tête en bas.

Les huit villes : Prague, Paris, Kyoto, Marrakech, New York, Santorin, Reykjavik et la Lune. Termine une ville pour ouvrir la suivante.

## Jouer

En ligne : <https://kerfv.github.io/mes-jeux/roue-libre/>

Ou ouvre `index.html` dans un navigateur (ordinateur ou téléphone). Tout est dans ce seul fichier : pas besoin d'internet ni d'installation.

Le vélo avance tout seul. Ramasse les grelots, double les autres cyclistes, évite les obstacles et fais des saltos. Les grelots servent à acheter d'autres vélos au garage. La partie se sauvegarde toute seule.

## Commandes

| | Téléphone | Ordinateur |
| --- | --- | --- |
| Tourner | glisser le doigt à gauche ou à droite | flèches, ou Q et D |
| Sauter | bouton Sauter, ou glisser vers le haut | Espace |
| Salto arrière | Sauter une 2e fois en l'air | Espace en l'air |
| Sonner (les bêtes et les gens s'écartent) | bouton Sonner | Entrée ou B |
| Tour de guidon | Sonner en l'air | Entrée ou B en l'air |
| Vrille | | V en l'air |
| Freiner | | flèche bas, ou S |
| Pause | bouton en haut à droite | Échap ou P |

Une manette marche aussi. Si l'image bouge trop, active « Image calme » dans la pause.

## Modifier le jeu

- `src/mondes.js` : les villes (couleurs, arbres, animaux, monuments) et les vélos.
- `src/sim.js` : les règles du jeu, sans aucun affichage.
- `src/route.js` : le tracé de la piste.
- `src/rendu/` : la 3D.

Après un changement :

```
npm install
npm run build       # refait index.html
npm run simuler     # joue 16 parties en accéléré pour vérifier que tout se termine
```
