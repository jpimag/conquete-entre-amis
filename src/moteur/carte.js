// La carte et la géométrie des cases, communes à toutes les parties
import { HUMAIN, NATION, TRIBU } from '../regles/nations.js';
import { borne } from '../commun/nombres.js';
import { REGLES } from '../regles/index.js';

let LARGEUR;
let HAUTEUR;
let NB_CASES;
let terre;
let mer;
let genre;
let fleuve;
let relief;
let cote;
let nbTerre;
let capTroupes;
let neuve; // la carte d'origine, chaque partie en a sa copie car le laser change la terre en eau
let grandA;
let grandD;
let grandV;
function charger(octets, w, h) {
  LARGEUR = w;
  HAUTEUR = h;
  NB_CASES = w * h;
  terre = new Uint8Array(NB_CASES);
  mer = new Uint8Array(NB_CASES);
  genre = new Uint8Array(NB_CASES);
  fleuve = new Uint8Array(NB_CASES);
  relief = new Uint8Array(NB_CASES);
  cote = new Uint8Array(NB_CASES);
  nbTerre = 0;
  for (let i = 0; i < NB_CASES; i++) {
    const b = octets[i];
    if (b === 0) {
      mer[i] = 1;
    } else if (b !== 255) {
      terre[i] = 1;
      nbTerre++;
      fleuve[i] = b & 64 ? 1 : 0;
      relief[i] = (b & 63) - 1;
      genre[i] = fleuve[i] ? 3 : relief[i] < 10 ? 0 : relief[i] < 20 ? 1 : 2;
    }
  }
  for (let i = 0; i < NB_CASES; i++) {
    if (terre[i]) {
      voisines(i, (n) => {
        if (mer[n]) {
          cote[i] = 1;
        }
      });
    }
  }
  neuve = { terre, mer, cote };
  capTroupes = new Float64Array(nbTerre + 2);
  for (let n = 0; n < capTroupes.length; n++) {
    capTroupes[n] = Math.round(2 * (Math.pow(n * REGLES.echelle, 0.6) * 1000 + 50000));
  }
  // avantage des grands pays, arrondi pour donner le même résultat dans tous les navigateurs
  const G = REGLES.grand;
  const table = (prof) =>
    Float64Array.from(capTroupes, (_, n) =>
      n
        ? Math.round(
            1e5 * (1 - prof / (1 + Math.exp(-G.pente * (Math.log(n * REGLES.echelle) - Math.log(G.milieu))))),
          ) / 1e5
        : 1,
    );
  grandA = table(G.attaque);
  grandD = table(G.defense);
  grandV = table(G.vitesse);
}
// rythme des cargos et des trains (chiffres d'OpenFront) : un coup de pouce aux premiers, un frein quand il y en a trop sur la carte
function elan(niv) {
  return niv > 0 ? 1 + (0.5 * borne((6 - niv) / 5, 0, 1)) / niv : 1;
}
function foule(n, m1, p1, m2, p2) {
  const g = (m, p) => 1 - 1 / (1 + Math.exp((-Math.LN2 / p) * (n - m)));
  return Math.round(1e5 * Math.max(g(m1, p1), 0.25 * g(m2, p2))) / 1e5;
}
function voisines(i, f) {
  const x = i % LARGEUR;
  if (x) {
    f(i - 1);
  }
  if (x < LARGEUR - 1) {
    f(i + 1);
  }
  if (i >= LARGEUR) {
    f(i - LARGEUR);
  }
  if (i < NB_CASES - LARGEUR) {
    f(i + LARGEUR);
  }
}
function distance2(a, b) {
  const x = (a % LARGEUR) - (b % LARGEUR);
  const y = ((a / LARGEUR) | 0) - ((b / LARGEUR) | 0);
  return x * x + y * y;
}
function distance(a, b) {
  return Math.sqrt(distance2(a, b));
}
function couvre(c, r2, f) {
  const r = Math.ceil(Math.sqrt(r2));
  const x = c % LARGEUR;
  const y = (c / LARGEUR) | 0;
  for (let b = Math.max(0, y - r); b <= Math.min(HAUTEUR - 1, y + r); b++) {
    for (let a = Math.max(0, x - r); a <= Math.min(LARGEUR - 1, x + r); a++) {
      const d = (a - x) ** 2 + (b - y) ** 2;
      if (d <= r2) {
        f(b * LARGEUR + a, d);
      }
    }
  }
}
export {
  LARGEUR,
  HAUTEUR,
  NB_CASES,
  terre,
  mer,
  genre,
  fleuve,
  relief,
  cote,
  nbTerre,
  capTroupes,
  neuve,
  grandA,
  grandD,
  grandV,
  charger,
  elan,
  foule,
  voisines,
  distance2,
  distance,
  couvre,
};

export { HUMAIN, NATION, TRIBU };
