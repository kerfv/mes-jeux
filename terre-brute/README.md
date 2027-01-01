# Terre Brute

Jeu de conduite tout-terrain en 3D, à jouer dans le navigateur. Cinq véhicules, cinq lieux, balade libre ou contre-la-montre.

## Lancer le jeu

Ouvrez `index.html` dans un navigateur récent (Chrome, Edge, Firefox ou Safari). Il faut une connexion à Internet : le moteur 3D (Three.js) est chargé depuis cdn.jsdelivr.net.

## Commandes

| | Clavier | Téléphone |
|---|---|---|
| Accélérer | Z ou ↑ | un appui sur Gaz, à gauche (reste enclenché) |
| Freiner, reculer | S ou ↓ | maintenir Frein, à gauche (coupe aussi les gaz) |
| Tourner | Q et D, ou ← et → | glisser le pouce à droite |
| Frein à main | Espace | bouton Frein à main |
| Caméra extérieure ou capot | C | bouton appareil photo |
| Remettre sur ses roues | R (deux fois : retour sur la piste) | bouton flèche ronde |
| Pause | P ou Échap | bouton pause |

Une manette de jeu branchée fonctionne aussi.

## Contenu

- Véhicules : Baroudeur (4x4), Colosse (pick-up), Frelon (buggy), Flèche (rallye), Titan (camion six roues).
- Lieux : forêt, désert, montagne, jungle, côte volcanique.
- Qualité de l'image : Bas, Moyen ou Élevé, choisie automatiquement et modifiable dans les réglages.
- Les meilleurs temps sont gardés dans le navigateur, sur l'appareil.

## Sons

Les bruits de moteur, de pneus, de choc et de nature sont de vrais enregistrements. Auteurs et licences : [`src/sons/CREDITS.md`](src/sons/CREDITS.md).

## Modifier le jeu

Le code est dans `src/`. Après une modification, reconstruire `index.html` avec :

```
node outils/construire.mjs
```
