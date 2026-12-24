# Comment le jeu est construit

## L'idée principale

Il n'y a pas de serveur de jeu. **Chaque joueur calcule toute la partie dans son navigateur**, et les navigateurs ne s'envoient que les ordres (« attaquer la France avec 20 % »).

Tout le monde part de la même _graine_ (un nombre) et applique les mêmes ordres au même tour : tout le monde obtient donc la même partie. Cette méthode s'appelle le _lockstep_.

Il en découle la règle la plus importante du projet :

> Dans `src/moteur/` et `src/regles/`, rien ne doit dépendre de l'ordinateur ou de l'heure : pas de `Math.random`, de `Date`, ni de page web. Le hasard passe par `tirer(n)`. ESLint le vérifie.

Même l'ordre des tirages compte : tirer un nombre de plus, ou deux choses dans l'autre sens, donne une autre partie.

## Les dossiers

```text
index.html, style.css     la page
src/
  secours.js              répare un démarrage raté juste après une mise à jour
  main.js                 démarrage : assemble tout
  regles/                 nombres, prix, textes : ce qu'on règle pour équilibrer
  donnees/                la carte compressée
  moteur/                 calcule la partie, un tour à la fois
  reseau/                 salon, ordres, reprise si l'hôte part
  interface/
    carte/                dessin de la carte, caméra
    panneaux/             tout ce qui est posé par-dessus
    commandes.js          souris et clavier
    gestes.js             doigts
    evenements.js         réagit à ce que le moteur annonce
polices/, sons/, screamer/  polices, bruits et images
tests/                    moteur/ sans navigateur, navigateur/ avec
outils/                   fabrique la carte et les screamers, serveur local
```

Chaque couche ne connaît que celles du dessous : `interface` → `reseau` → `moteur` → `regles`. Le moteur ne sait pas qu'il est affiché.

Il n'y a pas d'étape de construction : le navigateur lit les fichiers de `src/` tels quels (modules JavaScript). Ce qui est sur GitHub est ce qui tourne.

## Le moteur

`creer(cfg)` (`partie.js`) fabrique une partie ; `partie.pas(ordres)` (`tour.js`) la fait avancer d'un tour, 10 fois par seconde. Tout ce que retiennent une partie et un pays est listé et expliqué dans `etat-initial.js`.

Les modules du moteur se partagent un objet `jeu` :

```js
export function installerMagie(jeu) {
  const { partie, pays, prendre } = jeu; // ce dont il a besoin
  function autel(p) { … }
  exposer(jeu, { autel }); // ce qu'il offre aux autres
}
```

`partie.js` les installe dans l'ordre ; un module peut extraire ce que les précédents ont exposé. Pour appeler un module installé plus tard, écrire `jeu.fonction()` au moment de l'appel. `exposer` refuse deux fonctions du même nom.

Le moteur raconte ce qui se passe avec `annoncer('poison', { p, to })`. L'interface y réagit dans deux tables : `REACTIONS` (`evenements.js` : sons, effets, notes) et `RECITS` (`panneaux/tchat.js`).

## Le réseau

Un joueur est l'**hôte** : il reçoit les ordres de chacun, les range dans un journal numéroté et publie ce journal. Les autres le rejouent. S'il part, un autre prend sa place et la partie continue.

- `net.js` : salon, hôte, journal, rattrapage. Régulièrement, les joueurs comparent l'**empreinte** de leur partie ; si elles diffèrent, celui qui s'est trompé recalcule tout.
- `pair.js` : liaison directe entre navigateurs (WebRTC, avec PeerJS).

Tout ce qui vient du réseau peut être faux : `net.js` vérifie la forme des messages, et `moteur/ordres.js` que chaque ordre est permis.

## Ajouter quelque chose

**Un ordre** (une nouvelle action de joueur) :

1. lui donner un numéro dans `regles/ordres.js`, sans jamais réutiliser un ancien ;
2. écrire sa fonction dans la table `EXECUTER` de `moteur/ordres.js`, en vérifiant toutes les valeurs reçues ;
3. l'envoyer depuis l'interface avec `Net.ordre(ORDRE.…, …)`.

**Un sort** : l'ajouter dans `regles/sorts.js` ; son bouton apparaît tout seul.

**Un événement** : `annoncer('nom', …)` dans le moteur, puis une entrée `nom` dans `REACTIONS` ou `RECITS`.

Tout doit marcher sur ordinateur **et** sur téléphone, debout et couché.

## Les tests

`tests/moteur/parties.js` rejoue six parties entières et compare avec `parties.json`. S'il sonne :

- on ne voulait pas changer les règles : c'est un bug, il indique vers quel tour ;
- on le voulait : augmenter `version` dans `reglages.js`, puis `node tests/moteur/parties.js --enregistrer`.

Pour lancer un seul test : `node tests/lancer.js moteur magie` ou `node tests/lancer.js navigateur tchat`.

## Mettre en ligne

GitHub Pages publie la branche `main` en une minute environ. Les navigateurs gardent les fichiers 10 minutes ; `secours.js` s'occupe d'un mélange d'anciens et de nouveaux.

Le nom d'un fichier ne doit pas contenir « pub » ni « youtube » : un bloqueur de publicité le refuserait, et le jeu ne démarrerait plus.
