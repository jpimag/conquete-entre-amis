// Panneau Actions
import { R } from './reglages.js';
import { miner } from './ressources.js';

export const attente = (p) => R.attenteAction - 10 * p.hate; // en tours (10 par seconde)
// Panneau Actions : null = case vide. Pour en remplir une : {nom:'…',info:'…',icone:'ville',effet:(S,p)=>{…}}
// Avec « prix », l'action s'achète. Toutes les actions partagent la même attente (attenteAction).
// « cher » : jamais compris dans les actions gratuites d'un fantôme.
// Avec « pays », on choisit un adversaire sur la carte.
// Avec « cible », on choisit d'abord un vrai joueur (ordre 15 du moteur).
// L'effet est calculé par tous les joueurs : pas de Math.random dedans, utiliser S.de(n) (nombre de 0 à n-1).
export const ACTIONS = [
  { nom: 'Miner', icone: 'pioche', info: 'Miner', effet: miner },
  {
    nom: 'Améliorer la mine',
    info: 'Améliorer la mine',
    prix: (p) => R.mine[p.mine],
    niveau: (p) => p.mine,
    effet: (S, p) => {
      p.mine++;
    },
  },
  {
    nom: 'Screamer',
    icone: 'cri',
    info: "Un animatronique surgit sur l'écran d'un vrai joueur",
    cible: true,
  },
  {
    nom: 'Magie',
    icone: 'magie',
    info: 'Produit de la magie',
    detail: (p) => `+${R.magie[0] * p.multi} à ${R.magie[1] * p.multi}`,
    effet: (S, p) => {
      const n = (R.magie[0] + S.de(R.magie[1] - R.magie[0] + 1)) * p.multi;
      p.res[4] += n;
      return ['magie', n];
    },
  },
  {
    nom: 'Or ×2',
    icone: 'pieces',
    info: "Double tout l'or que tu gagnes, mine comprise, pour toute la partie",
    cher: true,
    prix: (p) => (p.double ? undefined : R.orDouble),
    fini: 'Acheté',
    effet: (S, p) => {
      p.double = 1;
    },
  },
  {
    nom: 'Changer de pays',
    info: "Échange ton territoire contre celui d'un adversaire, avec ses bâtiments et ses minerais. Chacun garde ses troupes et son or",
    pays: true,
    prix: () => R.echange,
  },
];
// Tirés au sort à chaque screamer. Il faut screamer/<nom en minuscules>.webp et .mp3 (cris prêts pour freddy, bonnie et chica)
export const MONSTRES = ['Foxy'];
