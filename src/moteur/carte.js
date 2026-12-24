// La carte et la géométrie des cases, communes à toutes les parties
import { borne } from '../commun/nombres.js';
import { R } from '../regles/index.js';

let W;
let H;
let N;
let terre;
let mer;
let genre;
let fleuve;
let relief;
let cote;
let nbTerre;
let capT;
let neuve; // la carte d'origine, chaque partie en a sa copie car le laser change la terre en eau
let grandA;
let grandD;
let grandV;
const HUM = 0;
const NAT = 1;
const TRI = 2;
function charger(octets, w, h) {
  W = w;
  H = h;
  N = w * h;
  terre = new Uint8Array(N);
  mer = new Uint8Array(N);
  genre = new Uint8Array(N);
  fleuve = new Uint8Array(N);
  relief = new Uint8Array(N);
  cote = new Uint8Array(N);
  nbTerre = 0;
  for (let i = 0; i < N; i++) {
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
  for (let i = 0; i < N; i++) {
    if (terre[i]) {
      v4(i, (n) => {
        if (mer[n]) {
          cote[i] = 1;
        }
      });
    }
  }
  neuve = { terre, mer, cote };
  capT = new Float64Array(nbTerre + 2);
  for (let n = 0; n < capT.length; n++) {
    capT[n] = Math.round(2 * (Math.pow(n * R.echelle, 0.6) * 1000 + 50000));
  }
  // avantage des grands pays, arrondi pour donner le même résultat dans tous les navigateurs
  const G = R.grand;
  const table = (prof) =>
    Float64Array.from(capT, (_, n) =>
      n
        ? Math.round(
            1e5 * (1 - prof / (1 + Math.exp(-G.pente * (Math.log(n * R.echelle) - Math.log(G.milieu))))),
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
function v4(i, f) {
  const x = i % W;
  if (x) {
    f(i - 1);
  }
  if (x < W - 1) {
    f(i + 1);
  }
  if (i >= W) {
    f(i - W);
  }
  if (i < N - W) {
    f(i + W);
  }
}
function d2(a, b) {
  const x = (a % W) - (b % W);
  const y = ((a / W) | 0) - ((b / W) | 0);
  return x * x + y * y;
}
function dist(a, b) {
  return Math.sqrt(d2(a, b));
}
function couvre(c, r2, f) {
  const r = Math.ceil(Math.sqrt(r2));
  const x = c % W;
  const y = (c / W) | 0;
  for (let b = Math.max(0, y - r); b <= Math.min(H - 1, y + r); b++) {
    for (let a = Math.max(0, x - r); a <= Math.min(W - 1, x + r); a++) {
      const d = (a - x) ** 2 + (b - y) ** 2;
      if (d <= r2) {
        f(b * W + a, d);
      }
    }
  }
}
export {
  W,
  H,
  N,
  terre,
  mer,
  genre,
  fleuve,
  relief,
  cote,
  nbTerre,
  capT,
  neuve,
  grandA,
  grandD,
  grandV,
  HUM,
  NAT,
  TRI,
  charger,
  elan,
  foule,
  v4,
  d2,
  dist,
  couvre,
};
