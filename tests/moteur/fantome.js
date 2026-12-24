// Revenir en fantôme : quel pays, ce qu'on en reprend, 5 minutes au plus, 10 actions gratuites, même résultat chez tout le monde
import { G, M, MAPGEO, verif } from '../outils/moteur.js';

const W = MAPGEO.W;
const ACT = (n) => G.ACTIONS.findIndex((a) => a && a.nom === n);
function comptes(S) {
  const n = Array(S.pays.length).fill(0);
  const mal = [];
  let bords = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    const p = S.proprio[i];
    n[p]++;
    if (!p) {
      continue;
    }
    const x = i % W;
    if (
      (x && S.proprio[i - 1] !== p) ||
      (x < W - 1 && S.proprio[i + 1] !== p) ||
      (i >= W && S.proprio[i - W] !== p) ||
      (i + W < S.proprio.length && S.proprio[i + W] !== p)
    ) {
      bords++;
    }
  }
  for (const p of S.pays) {
    if (!p) {
      continue;
    }
    if (!p.vivant) {
      if (n[p.id]) {
        mal.push('mort avec terres');
      }
      continue;
    }
    bords -= p.bord.length;
    if (n[p.id] !== p.cases) {
      mal.push('n ' + p.nom);
    }
    const nb = G.BATIMENTS.map(() => 0);
    for (const s of S.batiments) {
      if (s.proprio === p.id) {
        nb[s.type] += s.niv;
      }
    }
    if (nb.join() !== p.nbBatiments.join()) {
      mal.push('nb ' + p.nom);
    }
  }
  if (bords) {
    mal.push('frontières ' + bords);
  }
  for (const s of S.batiments) {
    if (S.proprio[s.c] !== s.proprio) {
      mal.push('bâtiment');
    }
  }
  return mal;
}
// A et B jouent, A se fait éliminer pour de vrai
function partie(g = 5, T = 900, seul) {
  const S = M.creer({
    graine: g,
    niveau: 1,
    tribus: 100,
    joueurs: [{ nom: 'A', cle: 'a' }, ...(seul ? [] : [{ nom: 'B', cle: 'b' }])],
  });
  let q = 1;
  S.go = (n = 1) => {
    for (let i = 0; i < n; i++) {
      S.evenements = [];
      S.pas([]);
    }
  };
  S.ordre = (j, ...o) => {
    S.evenements = [];
    S.pas([[S.tour + 1, j, ++q, ...o, 0, 0, 0].slice(0, 7)]);
    return S.evenements;
  };
  S.ordre(1, 0, 332 * 1000 + 378);
  if (!seul) {
    S.ordre(2, 0, 300 * 1000 + 520);
  }
  while (S.phase !== 1) {
    S.go();
  }
  if (!seul) {
    for (let k = 0; k < 12; k++) {
      S.ordre(2, 1, 0, 40);
      S.go(20);
    }
  }
  while (S.tour - S.debut < T) {
    S.go();
  }
  const p = S.pays[1];
  for (let k = 0; k < 4000 && p.vivant; k++) {
    p.troupes = 1;
    const v = S.pays.find((q) => q && q.vivant && q.sorte === 1 && !S.allies(1, q.id) && S.touche(q.id, 1));
    if (v && k % 20 === 0) {
      S.essaiAttaque(v.id, 1, v.troupes * 0.5);
    }
    S.go();
  }
  if (p.vivant) {
    throw Error('A vit encore');
  }
  return S;
}
const S = partie();
const A = S.pays[1];
const B = S.pays[2];
const bots = (X) => X.pays.filter((q) => q && q.vivant && q.sorte);
console.log(
  '   A est mort à',
  ((S.tour - S.debut) / 600).toFixed(1),
  'min | B',
  B.cases,
  'cases | bots plus petits',
  bots(S).filter((q) => q.cases < B.cases).length,
  'sur',
  bots(S).length,
);
verif('un vivant ne peut pas revenir', !S.peutRevenir(B) && S.peutRevenir(A));
{
  const choix = new Map();
  let ok = true;
  for (let k = 0; k < 25; k++) {
    const C = S.copie();
    for (let j = 0; j < k; j++) {
      C.tirer(7);
    }
    const avant = new Map(C.pays.map((q) => q && [q.id, q.cases]).filter(Boolean));
    C.evenements = [];
    C.pas([[C.tour + 1, 1, 999, 22, 0, 0, 0]]);
    const e = C.evenements.find((e) => e.t === 'fantome');
    if (!e) {
      ok = false;
      break;
    }
    choix.set(e.q, avant.get(e.q));
    if (
      !(avant.get(e.q) < B.cases && avant.get(e.q) >= G.REGLES.fantome.mini) ||
      C.pays[e.q].vivant ||
      !C.pays[1].vivant
    ) {
      ok = false;
    }
  }
  verif(
    'au hasard parmi les pays plus petits que le plus petit joueur',
    ok && choix.size > 4,
    choix.size +
      ' pays différents sur 25 essais, de ' +
      Math.min(...choix.values()) +
      ' à ' +
      Math.max(...choix.values()) +
      ' cases (B : ' +
      B.cases +
      ')',
  );
}
{
  const C = S.copie();
  const b = C.pays[2];
  const vrai = b.cases;
  b.cases = 1;
  const petit = bots(C)
    .filter((q) => q.cases >= G.REGLES.fantome.mini)
    .sort((x, y) => x.cases - y.cases || x.id - y.id)[0].id;
  C.evenements = [];
  C.pas([[C.tour + 1, 1, 999, 22, 0, 0, 0]]);
  const e = C.evenements.find((e) => e.t === 'fantome');
  b.cases += vrai - 1;
  verif('personne de plus petit : le plus faible de tous', e && e.q === petit);
}
{
  const C = S.copie();
  C.debut -= 3000;
  C.evenements = [];
  C.pas([[C.tour + 1, 1, 999, 22, 0, 0, 0]]);
  verif('refusé après 5 minutes', !C.pays[1].vivant && !C.peutRevenir(C.pays[1]));
}
// avec des bâtiments et une attaque en cours contre ce pays
{
  const X = partie(5, 2300);
  let vu = 0;
  let mal = 0;
  let arret = true;
  const b = X.pays[2];
  const vrai = b.cases;
  for (let k = 0; k < 30; k++) {
    const C = X.copie();
    for (let j = 0; j < k; j++) {
      C.tirer(7);
    }
    C.pays[2].cases = 1e5;
    C.evenements = [];
    C.pas([[C.tour + 1, 1, 999, 22, 0, 0, 0]]);
    C.pays[2].cases -= 1e5 - vrai;
    const p = C.pays[1];
    if (p.nbBatiments.some((n) => n)) {
      vu++;
      if (comptes(C).length) {
        mal++;
      }
    }
    if (
      C.attaques.some(
        (x) =>
          !x.fin &&
          x.to === 1 &&
          C.evenements.some((e) => e.t === 'attaque' && e.f === x.f && e.to === 1) === false,
      )
    ) {
      arret = false;
    }
  }
  verif('bâtiments transmis, comptes justes', vu > 3 && !mal, vu + ' pays avec bâtiments sur 30');
  verif('attaques en cours arrêtées', arret);
}
// on reprend tout du pays
{
  A.ressources = [3, 1, 0, 0, 7];
  const avant = bots(S).map((q) => ({
    id: q.id,
    cases: q.cases,
    troupes: q.troupes,
    or: q.or,
    nbBatiments: q.nbBatiments.join(),
  }));
  const ev = S.ordre(1, 22);
  const e = ev.find((e) => e.t === 'fantome');
  const h = avant.find((q) => q.id === e.q);
  verif(
    'reprend terres, troupes, or et bâtiments',
    A.vivant &&
      Math.abs(A.cases - h.cases) <= 30 &&
      A.troupes >= h.troupes * 0.8 &&
      A.or >= h.or * 0.9 &&
      A.nbBatiments.join() === h.nbBatiments,
    `${S.pays[e.q].nom} : ${h.cases} cases, ${h.troupes / 1e4}K, bâtiments ${h.nbBatiments}`,
  );
  verif('garde ses minerais et sa magie', A.ressources.join() === '3,1,0,0,7');
  verif('comptes justes', !comptes(S).length, comptes(S).slice(0, 3).join());
  S.ordre(1, 22);
  verif('pas de deuxième réincarnation en étant vivant', A.libre === 10);
  A.or = 1000;
  const or0 = A.or;
  for (let k = 0; k < 3; k++) {
    S.ordre(1, 10, ACT('Améliorer la mine'));
  }
  verif(
    'améliorer la mine : gratuit, sans attente',
    A.mine === 3 && A.libre === 7 && A.or >= or0 && A.action <= S.tour,
  );
  S.ordre(1, 10, ACT('Or ×2'));
  verif("l'or ×2 reste payant", !A.double && A.libre === 7);
  S.ordre(1, 15, 2);
  verif('screamer compté', A.libre === 6);
  for (let k = 0; k < 3; k++) {
    S.ordre(1, 10, ACT('Magie'));
  }
  for (let k = 0; k < 3; k++) {
    S.ordre(1, 10, ACT('Miner'));
  }
  verif('les 10 sont utilisées à la suite', A.libre === 0 && A.action <= S.tour);
  S.ordre(1, 10, ACT('Miner'));
  const a1 = A.action;
  S.ordre(1, 10, ACT('Miner'));
  verif("la 11e remet l'attente", a1 > S.tour && A.action === a1, (a1 - S.tour) / 10 + ' s');
  S.go(300);
  verif(
    'la partie continue, comptes justes',
    !comptes(S).length,
    'A : ' + (A.vivant ? A.cases + ' cases' : 're-mort'),
  );
}
{
  const x = partie(8, 600, true);
  const n = bots(x)
    .map((q) => q.cases)
    .sort((a, b) => a - b);
  const ev = x.ordre(1, 22);
  const e = ev.find((e) => e.t === 'fantome');
  verif(
    'seul contre les bots : possible aussi',
    !!e && x.pays[1].vivant && x.pays[1].cases <= n[Math.ceil(n.length / 2)] + 30,
    x.pays[1].cases + ' cases, médiane ' + n[n.length >> 1],
  );
}
{
  const f = () => {
    const X = partie(6, 500);
    X.ordre(1, 22);
    X.ordre(1, 10, 0);
    X.go(150);
    return X.empreinte();
  };
  verif('identique chez tout le monde', f() === f());
}
