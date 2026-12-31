# Cap Minuit

Un jeu d'avion en 3D : tu pilotes ton jet au-dessus de grandes villes de nuit, entre les gratte-ciel, les ponts et les néons.

## Jouer

Ouvre `index.html` dans un navigateur. Il n'y a rien à installer, et ça marche sans internet.
En ligne : https://kerfv.github.io/mes-jeux/cap-minuit/

| | Téléphone | Ordinateur |
|---|---|---|
| Piloter | pouce gauche | flèches (ou ZQSD), ou glisser la souris |
| Turbo | bouton Turbo | Espace ou Maj |
| Freiner | bouton Frein | X |
| Tonneau | les deux petites flèches rondes | A et E |
| Caméra | bouton appareil photo | C |
| Pause | bouton pause | Échap ou P |

## Ce qu'on peut faire

- **3 villes** : Cap Minuit (la plage et les canaux), Port-Jade (un port entre les collines), Mirage (un boulevard de casinos dans le désert). De nuit, au crépuscule ou sous l'orage.
- **5 avions** à débloquer, avec des peintures.
- **Des défis** dans chaque ville : 3 courses d'anneaux, un « rase-façades » et un atterrissage, avec des médailles.
- **12 étoiles cachées** par ville.
- Un mode photo et 3 radios.

La partie se sauvegarde toute seule dans le navigateur.

## Modifier le jeu

Le code est dans `src/`. Après un changement :

```
npm install
npm run build      # refait index.html
npm run verifier   # vérifie que les courses et les pistes sont dégagées
```

Les villes sont dans `src/monde/`, les avions et les prix dans `src/config.js`.
