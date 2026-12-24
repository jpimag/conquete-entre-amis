// Étage magie, sous les bâtiments
import { REGLES } from './reglages.js';
import { AUTEL, BATIMENTS } from './batiments.js';
import { DIAMANT } from './ressources.js';
import { attente } from './actions.js';

// Étage magie, sous les bâtiments : s'achète avec de la magie (ordre 16), sans attente. 10 cases au maximum.
// prix renvoie undefined quand il n'y a plus rien à acheter ; texte et info sont affichés dans la case.
export const prixMagie = (n) => (n === undefined ? undefined : Math.ceil(n * REGLES.magieCher));
export const SORTS = [
  {
    nom: 'Gain de magie',
    icone: 'magie',
    prix: (p) => prixMagie(REGLES.gainMagie[p.multi - 1]),
    texte: (p) => '×' + Math.min(p.multi + 1, REGLES.gainMagie.length + 1),
    info: (p) => `Multiplie la magie gagnée avec l'action Magie. Actuellement ×${p.multi}`,
    effet: (partie, p) => {
      p.multi++;
    },
    fait: (p) =>
      `Magie ×${p.multi} : l'action en rapporte ${REGLES.magie[0] * p.multi} à ${REGLES.magie[1] * p.multi}`,
  },
  // Avec « bat », on pose un bâtiment sur la carte (un seul par joueur), puis la case sert à l'utiliser
  {
    nom: 'Autel maudit',
    icone: 'autel',
    bat: AUTEL,
    prix: (p) => (p.nbBatiments[AUTEL] ? undefined : prixMagie(REGLES.autel)),
    texte: () => '',
    info: (p) =>
      p.nbBatiments[AUTEL]
        ? `Choisis un pays : 1 de magie tue ${REGLES.malediction / 1e4}K de ses troupes, sans descendre sous ${REGLES.mauditMin} % de son maximum`
        : BATIMENTS[AUTEL].info,
  },
  // Avec « cible », on choisit un vrai joueur
  {
    nom: 'Deuxième dimension',
    icone: 'portail',
    cible: 'Qui envoyer dans la deuxième dimension ?',
    prix: () => REGLES.dimension.prix,
    texte: () => '',
    info: () =>
      `Pendant ${REGLES.dimension.duree / 10} s, un joueur croit que ses voisins l'envahissent et qu'il est perdu. Tout est faux`,
  },
  {
    nom: 'Hâte',
    icone: 'sablier',
    prix: (p) => REGLES.hate[p.hate],
    texte: (p) => REGLES.attenteAction / 10 - Math.min(p.hate + 1, REGLES.hate.length) + ' s',
    info: (p) => `Réduit l'attente entre deux actions. Actuellement ${attente(p) / 10} s`,
    effet: (partie, p) => {
      p.hate++;
      p.action = Math.max(partie.tour, p.action - 10);
    },
    fait: (p) => `Hâte : plus que ${attente(p) / 10} s d'attente entre deux actions`,
  },
  {
    nom: 'Tempête géante',
    icone: 'tempete',
    prix: (p) => (p.geante ? undefined : REGLES.geante.prix),
    texte: () => '×' + REGLES.geante.taille,
    fini: 'Fait',
    info: (p) =>
      p.geante
        ? 'Déjà utilisée : une seule fois par partie'
        : `La tempête devient ${REGLES.geante.taille} fois plus large pendant ${REGLES.geante.duree / 10} s. Une seule fois par partie`,
    effet: (partie, p) => {
      p.geante = 1;
      partie.tempete.gros = partie.tour + REGLES.geante.duree + 5;
    },
    fait: () => 'La tempête devient géante !',
  },
  // Avec « pays », on clique sur un pays. Avec « laser », on clique à l'endroit où passe le rayon. « res » : payé avec cette ressource au lieu de la magie
  {
    nom: 'Empoisonner',
    icone: 'poison',
    pays: true,
    prix: () => REGLES.poison.prix,
    texte: () => REGLES.poison.duree / 10 + ' s',
    info: () => `Un pays ne gagne plus aucune troupe pendant ${REGLES.poison.duree / 10} s`,
  },
  {
    nom: 'Rayon laser',
    icone: 'laser',
    laser: true,
    res: DIAMANT,
    prix: () => REGLES.laser.prix,
    texte: () => '',
    info: () =>
      `Un rayon rase toute la carte de haut en bas. Tout ce qu'il touche devient de l'eau pour toujours, tes terres aussi`,
  },
];
