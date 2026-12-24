// Panneau testeur : chaque outil fait ce qu'il dit, les comptes restent justes, refusé aux autres joueurs, même résultat chez tout le monde
import { G, M, MAPGEO, verif } from '../outils/moteur.js';

const W = MAPGEO.W;
const O = G.OUTIL;
function comptes(S) {
  const n = Array(S.pays.length).fill(0);
  const mal = [];
  let bords = 0;
  let rad = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    const p = S.proprio[i];
    n[p]++;
    if (S.radio[i]) {
      rad++;
      if (p) {
        mal.push('radio');
      }
    }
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
  if (rad !== S.nbRadio) {
    mal.push('nRadio');
  }
  for (const s of S.batiments) {
    if (S.proprio[s.c] !== s.proprio) {
      mal.push('bâtiment');
    }
  }
  return mal;
}
function partie(T = 900, g = 5) {
  const S = M.creer({
    graine: g,
    niveau: 1,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a', testeur: true },
      { nom: 'B', cle: 'b' },
    ],
  });
  let q = 1;
  S.go = (n = 1) => {
    const l = [];
    for (let i = 0; i < n; i++) {
      S.evenements = [];
      S.pas([]);
      l.push(...S.evenements);
    }
    return l;
  };
  S.t = (o, y = 0, z = 0, j = 1) => {
    S.evenements = [];
    S.pas([[S.tour + 1, j, ++q, 23, o, y, z]]);
    return S.evenements;
  };
  S.pas([
    [S.tour + 1, 1, ++q, 0, 332 * 1000 + 378, 0, 0],
    [S.tour + 1, 2, ++q, 0, 300 * 1000 + 520, 0, 0],
  ]);
  while (S.phase !== 1) {
    S.go();
  }
  S.pays[1].absent = S.pays[2].absent = true;
  S.go(T);
  S.pays[1].absent = S.pays[2].absent = false;
  return S;
}
let S = partie();
let A = S.pays[1];
const B = S.pays[2];
const part = (p) => (p.cases / S.total()) * 100;
const bon = (n) => {
  const c = comptes(S);
  verif(n + ' : comptes justes', !c.length, c.slice(0, 3).join());
};
{
  const n = B.cases;
  S.t(O.TERRES, 2, 40, 2);
  verif(
    'refusé à un joueur normal',
    Math.abs(B.cases - n) < 400 && !S.evenements.some((e) => e.t === 'test'),
  );
}
S.t(O.GELER);
S.go(5);
verif('bots gelés', S.fige === 1);
const t0 = performance.now();
S.t(O.TERRES, 1, 40);
const ms = performance.now() - t0;
verif('terres 40 %', Math.abs(part(A) - 40) < 1.5, part(A).toFixed(1) + ' % en ' + ms.toFixed(0) + ' ms');
bon('agrandir');
S.t(O.TERRES, 1, 10);
verif('terres 10 %, en rétrécissant', Math.abs(part(A) - 10) < 1, part(A).toFixed(1) + ' %');
bon('rétrécir');
S.t(O.TERRES, 1, 75);
S.go(12);
verif('75 % : Roi', S.roi === 1);
const r0 = S.tour - S.debutRegne;
S.t(O.REGNE, 0, 60);
verif("règne avancé d'une minute", S.tour - S.debutRegne >= r0 + 600);
S.t(O.TERRES, 1, 69);
S.go(45);
verif('69 % : couronne perdue', !S.roi, part(A).toFixed(1) + ' %');
verif("l'autre vrai joueur est épargné", B.vivant && B.cases > 100, B.cases + ' cases');
bon('après le règne');
S.t(O.TROUPES, 1, 0);
const vide = A.troupes;
S.t(O.TROUPES, 1, 1);
verif(
  'troupes vidées puis remplies',
  vide < 1e5 && A.troupes >= S.max(A) * 0.95,
  Math.round(vide) + ' → ' + A.troupes,
);
S.t(O.OR, 2, 100);
verif('or : +100M à B', B.or >= 1e8);
S.t(O.OR, 2, 0);
verif('or à zéro', B.or < 1e5);
S.t(O.MINERAIS, 2, 10);
S.t(O.MAGIE, 2, 100);
verif('minerais et magie', B.ressources.join() === '10,10,10,10,100', B.ressources.join());
S.t(O.MINERAIS, 2, 0);
S.t(O.MAGIE, 2, 0);
verif('remis à zéro', B.ressources.join() === '0,0,0,0,0');
S.t(O.MINE, 2, 3);
S.t(O.BOOST, 2, 5);
verif('mine niveau 4, résistance +1', B.mine === 3 && B.jeux === 5);
S.t(O.MINE, 2, 9);
verif('valeur impossible refusée', B.mine === 3);
S.t(O.CHRONO, 0, 0);
verif('chrono à zéro', S.tour - S.debut <= 1);
S.t(O.CHRONO, 0, 300);
verif('chrono +5 min', S.tour - S.debut >= 3000 && S.tempete.f === 100, 'tempête ' + S.tempete.f + ' %');
{
  const c = B.bord[0];
  S.t(O.TEMPETE, c);
  S.t(O.IMMOBILE);
  S.t(O.FORCE, 0, 10);
  const x = S.tempete.x;
  S.go(30);
  verif(
    'tempête amenée, immobile, puissance I',
    S.tempete.x === x && Math.abs(x / 100 - (c % W)) < 2 && S.tempete.f === 10,
  );
  S.t(O.GEANTE);
  S.go(8);
  verif('tempête géante', S.tempete.g === 5);
  S.t(O.IMMOBILE);
  S.t(O.FORCE, 0, 0);
  S.go(60);
  bon('tempête');
}
S = partie(1200);
A = S.pays[1];
// invincible : attaque, bombe et tempête n'y font rien
{
  const q = S.pays.find(
    (p) => p && p.vivant && p.sorte === 1 && p.cases > 300 && S.touche(1, p.id) && !S.allies(1, p.id),
  );
  S.t(O.INVINCIBLE, q.id);
  const n = q.cases;
  S.t(O.TROUPES, 1, 1);
  S.pas([[S.tour + 1, 1, 1e5, 1, q.id, 50, 0]]);
  const c = q.bord[0];
  S.t(O.TEMPETE, c);
  for (const b of [7, 8, 9]) {
    S.t(O.BOMBE, c, b);
  }
  S.go(80);
  verif('invincible : aucune terre perdue', q.cases >= n, `${q.nom} ${n} → ${q.cases}`);
  bon('invincible');
  S.t(O.INVINCIBLE, q.id);
  S.t(O.BOMBE, q.bord[0], 8);
  S.go(8);
  verif('plus invincible : la bombe H marche', q.cases < n || !q.vivant, n + ' → ' + q.cases);
  bon('bombe');
  S.t(O.NETTOYER);
  verif('carte nettoyée, sauf ce que la tempête vient de salir', S.nbRadio < 30 && !S.radio.includes(1));
  bon('nettoyer');
  const v = S.pays.find((p) => p && p.vivant && p.sorte === 1 && S.touche(p.id, 1) && !S.allies(1, p.id));
  S.t(O.ALLIER, v.id);
  verif('alliance forcée', S.allies(1, v.id));
  S.t(O.ATTAQUER, v.id);
  verif('attaque commandée', !S.allies(1, v.id) && S.attaques.some((a) => a.f === v.id && a.to === 1));
  S.go(3);
  const na = A.cases;
  const nv = v.cases;
  S.t(O.ECHANGER, v.id);
  verif('territoires échangés', Math.abs(A.cases - nv) < 200 && Math.abs(v.cases - na) < 200);
  bon('échange');
}
{
  const q = S.pays.find((p) => p && p.vivant && p.sorte === 1 && p.nbBatiments.some((n) => n) && p.id !== 1);
  if (q) {
    const id = q.id;
    const c = q.bord[0];
    S.t(O.TUER, id);
    verif('pays éliminé', !q.vivant && !q.cases, q.nom);
    bon('éliminer');
    S.t(O.PEINDRE, c, id * 100 + 20);
    verif('repeint : le pays renaît', q.vivant && q.cases > 50, q.cases + ' cases');
    S.t(O.PEINDRE, c, 8);
    bon('pinceau');
    S.t(O.CHANTIERS, id);
  }
}
{
  S.t(O.GELER);
  S.t(O.CHRONO, 0, 0);
  S.t(O.TUER, 1);
  verif('se tuer soi-même, puis fantôme possible', !A.vivant && S.peutRevenir(A));
  S.pas([[S.tour + 1, 1, 2e5, 22, 0, 0, 0]]);
  verif('revenu en fantôme', A.vivant && A.libre === 10);
  S.go(200);
  bon('la partie continue');
}
{
  const f = () => {
    const X = partie(300);
    X.t(O.TERRES, 1, 30);
    X.t(O.PEINDRE, 332 * 1000 + 378, 2 * 100 + 20);
    X.t(O.INVINCIBLE, 2);
    X.t(O.CHRONO, 0, 120);
    X.go(200);
    return X.empreinte();
  };
  verif('identique chez tout le monde', f() === f());
}
