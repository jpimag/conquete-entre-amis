# OPEN ~what?

Jeu de conquête en temps réel sur une carte de l'Europe, seul contre des bots ou à 4 avec un code de salon. Aucun compte, aucun serveur à installer.

## Modifier le jeu

| Fichier                                   | Rôle                                                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `regles.js`                               | Prix, durées, niveaux des bots, pays. À modifier en premier                                                                                          |
| `moteur.js`                               | Calcul de la partie. Pas de `Math.random` ici : tous les joueurs doivent obtenir le même résultat                                                    |
| `interface.js`, `style.css`, `index.html` | Affichage et commandes                                                                                                                               |
| `reseau.js`                               | Salon, ordres, reprise si l'hôte part                                                                                                                |
| `pair.js`                                 | Liaison directe entre navigateurs (PeerJS)                                                                                                           |
| `pub.js`                                  | La pub YouTube qui passe devant l'écran au hasard. Si YouTube est bloqué, une pub maison la remplace (liste des vidéos et délais en haut du fichier) |
| `telephone.js`                            | Petits écrans : onglets, menu, bouton Annuler, clavier, écran qui ne s'éteint pas                                                                    |
| `testeur.js`                              | Panneau « Test » du mode testeur (Alt+585 dans le salon)                                                                                             |
| `jeux.js`                                 | Les deux mini-jeux qui donnent de la résistance                                                                                                      |
| `tchat.woff2`, `chiffres.woff2`           | Polices du tchat et des chiffres du mini-jeu                                                                                                         |
| `carte.js`                                | Carte, produite par `tests/fabriquer-carte.py`                                                                                                       |
| `screamer.js`, `screamer/`                | Screamers : une planche d'images et un cri par animatronique                                                                                         |
| `outils/screamer/`                        | Fabrique la planche à partir d'un modèle 3D (`npm i three`, puis `node scene.js foxy`)                                                               |

## Tester

`node tests/test-equilibre.js 1 5 9000` fait jouer les bots entre eux.
`node tests/test-openfront.js` vérifie que les prix, l'or, les cargos, les trains et les bombes suivent OpenFront.

## Crédits

Règles inspirées d'OpenFront, code écrit pour ce projet. Carte : Natural Earth (domaine public) et Terrain Tiles. Liaison : PeerJS (licence MIT). Police du tchat : dérivée de Monocraft (licence OFL).

Screamer Foxy : « [Gen 1 Foxy, 1987 - (FNAF Rewritten 87)](https://sketchfab.com/3d-models/gen-1-foxy-1987-fnaf-rewritten-87-68c22a607eea4b2e986abc9187267763) » de [Dot-e](https://sketchfab.com/rockin.e26), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifié : pièces recalées, nouvelle mise en scène, rendu en images. Cri de Foxy : [Jumpscare 1](https://freesound.org/s/712416/) de zombyKlr (CC0). Cris prêts pour les autres, tous CC0 : [Jumpscare_Sound](https://freesound.org/s/523984/) de TheTVBunny (Bonnie), [JumpscareSound_Remake](https://freesound.org/s/753746/) de TheTVBunny (Freddy), [Demonic Woman Scream](https://freesound.org/s/333832/) de nick121087 (Chica). Jeu de fans gratuit, sans lien avec les créateurs de Five Nights at Freddy's.

Chiffres du mini-jeu : [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (licence SIL OFL), réduite aux chiffres.

Bruit de la tempête : « [Dyson V7 Cordless Stick Vacuum](https://freesound.org/people/J3TTF/sounds/651941/) » de J3TTF, domaine public ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). Modifié : boucle de 5 s.
