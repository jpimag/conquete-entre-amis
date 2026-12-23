# OPEN ~what?

Jeu de conquête en temps réel sur une carte de l'Europe, seul contre des bots ou à 4 avec un code de salon. Aucun compte, aucun serveur à installer.

## Modifier le jeu
| Fichier | Rôle |
|---|---|
| `regles.js` | Prix, durées, niveaux des bots, pays. À modifier en premier |
| `moteur.js` | Calcul de la partie. Pas de `Math.random` ici : tous les joueurs doivent obtenir le même résultat |
| `interface.js`, `style.css`, `index.html` | Affichage et commandes |
| `reseau.js` | Salon, ordres, reprise si l'hôte part |
| `pair.js` | Liaison directe entre navigateurs (PeerJS) |
| `tchat.woff2` | Police pixel du tchat |
| `carte.js` | Carte, produite par `tests/fabriquer-carte.py` |

## Tester
`node tests/test-equilibre.js 1 5 9000` fait jouer les bots entre eux.

## Crédits
Règles inspirées d'OpenFront, code écrit pour ce projet. Carte : Natural Earth (domaine public) et Terrain Tiles. Liaison : PeerJS (licence MIT). Police du tchat : dérivée de Monocraft (licence OFL).
