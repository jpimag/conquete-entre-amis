// Bâtiments, navire et missiles : prix, effets, numéros
import { REGLES } from './reglages.js';

// Le prix double à chaque exemplaire construit, avec un plafond de 1M. Les bâtiments capturés ne comptent pas.
export const echelleVille = (n) => Math.min(1e6, 125000 * 2 ** Math.min(n, 3));
export const BATIMENTS = [
  {
    id: 'ville',
    nom: 'Ville',
    info: "+25K troupes au maximum. Les trains s'y arrêtent et te paient",
    cout: echelleVille,
    temps: 20,
  },
  {
    id: 'usine',
    nom: 'Usine',
    info: "Envoie des trains : 10K d'or à chaque ville ou port, 25K chez un autre pays, 35K chez un allié",
    cout: echelleVille,
    temps: 20,
  },
  {
    id: 'port',
    nom: 'Port',
    info: "Commerce par mer : plus l'autre port est loin, plus ça rapporte. À poser sur la côte",
    cout: echelleVille,
    temps: 50,
  },
  {
    id: 'fort',
    nom: 'Fort',
    info: 'Les attaquants proches perdent 5 fois plus de troupes',
    cout: (n) => Math.min(250000, 50000 * (n + 1)),
    temps: 50,
  },
  { id: 'silo', nom: 'Silo', info: 'Nécessaire pour lancer des missiles', cout: () => 1e6, temps: 100 },
  {
    id: 'sam',
    nom: 'Antimissile',
    info: 'Abat les missiles qui visent la zone',
    cout: (n) => Math.min(3e6, 1.5e6 * (n + 1)),
    temps: 300,
  },
  {
    id: 'navire',
    nom: 'Navire de guerre',
    info: 'Coule les débarquements et capture le commerce. Il faut un port',
    cout: (n) => Math.min(1e6, 250000 * (n + 1)),
  },
  { id: 'atome', nom: 'Bombe A', info: 'Petit rayon', cout: () => 750000, rayon: [6, 15] },
  { id: 'hydro', nom: 'Bombe H', info: 'Très grand rayon', cout: () => 5e6, rayon: [40, 50] },
  {
    id: 'mirv',
    nom: 'MIRV',
    info: "Des dizaines d'ogives sur tout un pays",
    cout: (n) => 25e6 + n * 15e6,
    rayon: [6, 9],
  },
  {
    id: 'autel',
    nom: 'Autel maudit',
    info: `Ta magie tue les troupes d'un pays, mais tu gagnes ${REGLES.autelOr} % d'or en moins`,
    cout: () => 0, // s'achète en magie, voir SORTS
    temps: 50,
  },
];
export const VILLE = 0;
export const USINE = 1;
export const PORT = 2;
export const FORT = 3;
export const SILO = 4;
export const SAM = 5;
export const NAVIRE = 6;
export const ATOME = 7;
export const HYDRO = 8;
export const MIRV = 9;
export const AUTEL = 10;
// nom, longitude, latitude, couleur, drapeau (v/h = bandes, n = croix nordique, x = spécial)
