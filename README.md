# OPEN ~what?

Jeu de conquête en temps réel sur une carte de l'Europe, seul contre des bots ou à 4 avec un code de salon. Aucun compte, aucun serveur à installer.

**Jouer : <https://jpimag.github.io/conquete-entre-amis/>** (ordinateur et téléphone)

## Modifier le jeu

| Je veux changer…                     | Fichier                                                           |
| ------------------------------------ | ----------------------------------------------------------------- |
| un prix, une durée, une chance       | `src/regles/reglages.js`, à regarder en premier                   |
| un bâtiment, une action, un sort     | `src/regles/batiments.js`, `actions.js`, `sorts.js`               |
| les pays, les tribus, leurs couleurs | `src/regles/nations.js`                                           |
| le calcul de la partie, les bots     | `src/moteur/`                                                     |
| le dessin de la carte                | `src/interface/carte/`                                            |
| un panneau, le tchat, un mini-jeu    | `src/interface/panneaux/`                                         |
| les pubs (vidéos, fréquence, délais) | `src/interface/panneaux/reclame.js`, en haut du fichier           |
| les phrases du tchat, les annonces   | `src/interface/panneaux/tchat.js`, `src/interface/evenements.js`  |
| la mise en page                      | `index.html`, `style.css`                                         |
| la carte                             | `outils/carte/fabriquer-carte.py` la fabrique                     |
| un screamer                          | `outils/screamer/` en fabrique les images à partir d'un modèle 3D |

Quand une règle change, augmenter `version` dans `reglages.js`. [ARCHITECTURE.md](ARCHITECTURE.md) explique comment tout s'assemble.

## Lancer et tester sur son ordinateur

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install                  # une seule fois
npm start                    # ouvre le jeu sur http://localhost:8080
npm test                     # tests du moteur (1 à 2 min)
npm run test:navigateur      # tests dans un vrai navigateur (une fois avant : npx playwright install chromium)
npm run lint                 # vérifie le style du code
npm run format               # remet le code en forme
```

GitHub lance tous ces tests à chaque envoi (onglet **Actions**).

## Crédits

Règles inspirées d'OpenFront, code écrit pour ce projet. Carte : Natural Earth (domaine public) et Terrain Tiles. Liaison : PeerJS (licence MIT). Polices (dossier `polices/`, licence SIL OFL) : [Overpass](https://fonts.google.com/specimen/Overpass) pour le jeu, une dérivée de Monocraft pour le tchat.

Screamer Foxy : « [Gen 1 Foxy, 1987 - (FNAF Rewritten 87)](https://sketchfab.com/3d-models/gen-1-foxy-1987-fnaf-rewritten-87-68c22a607eea4b2e986abc9187267763) » de [Dot-e](https://sketchfab.com/rockin.e26), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifié : pièces recalées, nouvelle mise en scène, rendu en images. Cri de Foxy : [Jumpscare 1](https://freesound.org/s/712416/) de zombyKlr (CC0). Cris prêts pour les autres, tous CC0 : [Jumpscare_Sound](https://freesound.org/s/523984/) de TheTVBunny (Bonnie), [JumpscareSound_Remake](https://freesound.org/s/753746/) de TheTVBunny (Freddy), [Demonic Woman Scream](https://freesound.org/s/333832/) de nick121087 (Chica). Jeu de fans gratuit, sans lien avec les créateurs de Five Nights at Freddy's.

Chiffres du mini-jeu : [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (licence SIL OFL), réduite aux chiffres.

Bruit de la tempête : « [Dyson V7 Cordless Stick Vacuum](https://freesound.org/people/J3TTF/sounds/651941/) » de J3TTF, domaine public ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). Modifié : boucle de 5 s.
