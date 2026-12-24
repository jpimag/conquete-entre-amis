// Nos chiffres face à ceux du vrai jeu (OpenFront, décembre 2026). Une case chez nous = 4 cases là-bas, donc les distances sont divisées par 2
import { G, M, verif } from '../outils/moteur.js';

const { BAT } = G;
const pres = (a, b, t = 0.02) => Math.abs(a - b) <= Math.abs(b) * t;
const W = 1000;
const S0 = M.creer({ graine: 5, niveau: 1, tribus: 60, joueurs: [{ nom: 'A', cle: 'a' }] });
const prix = (t, n) => BAT[t].cout(n);
const K = (l) => l.map((x) => x / 1e3 + 'K').join(' ');
// prix
for (const [t, l] of [
  [0, [125, 250, 500, 1000, 1000]],
  [1, [125, 250, 500, 1000, 1000]],
  [2, [125, 250, 500, 1000, 1000]],
  [3, [50, 100, 150, 200, 250, 250]],
  [4, [1000, 1000]],
  [5, [1500, 3000, 3000]],
  [6, [250, 500, 750, 1000, 1000]],
  [7, [750, 750]],
  [8, [5000, 5000]],
  [9, [25000, 40000, 55000]],
]) {
  verif(
    'prix ' + BAT[t].nom,
    l.every((v, n) => prix(t, n) === v * 1e3),
    K(l.map((v) => v * 1e3)),
  );
}
verif(
  'chantiers : 2, 2, 5, 5, 10 et 30 s',
  [0, 1, 2, 3, 4, 5].map((t) => BAT[t].temps / 10).join() === '2,2,5,5,10,30',
);
verif('rayons des bombes', [7, 8, 9].map((t) => BAT[t].rayon.join('/')).join() === '6/15,40/50,6/9');
verif(
  'antimissile : 35, 41, 45 cases, jamais plus de 75',
  [1, 2, 3, 99].map((niv) => Math.round(S0.portee({ niv }))).join() === '35,41,45,73',
);
// or d'un cargo : 75 000 / (1 + e^(-0,03 (d - 300))) + 50 d
for (const d of [40, 100, 300, 600]) {
  const ch = Array.from({ length: d / 2 + 1 }, (_, i) => i);
  const v = 75000 / (1 + Math.exp(-0.03 * (d - 300))) + 50 * d;
  verif(`cargo sur ${d} cases du vrai jeu`, Math.abs(S0.fret(ch) - v) < 1, (v / 1e3).toFixed(1) + 'K');
}
verif('une diagonale compte double', S0.fret([0, 1001, 2002]) === S0.fret([0, 1, 2, 3, 4]));
// partie : revenu fixe, cadence des cargos et des trains, partage de l'or
{
  const S = M.creer({
    graine: 5,
    niveau: 0,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a' },
      { nom: 'B', cle: 'b' },
    ],
  });
  let k = 0;
  const go = (...l) => {
    S.ev = [];
    S.sale.length = 0;
    S.pas(l.map((q) => [S.tour + 1, q[0], ++k, q[1], q[2] || 0, q[3] || 0, q[4] || 0]));
  };
  go([1, 0, 332 * W + 378], [2, 0, ((31.6 * 13.5) | 0) * W + ((20.5 * 13.5) | 0)]);
  while (S.phase !== 1) {
    go();
  }
  const [, A, B] = S.P;
  A.or = B.or = 0;
  go();
  verif(
    'revenu fixe : 1K/s, bots compris, 0,5K/s pour les tribus',
    A.rev === 100 && S.P.filter((p) => p && p.vivant).every((p) => p.rev === (p.sorte === 2 ? 50 : 100)),
  );
  for (const p of [A, B]) {
    p.blinde = 1;
  }
  S.fige = 1;
  for (let t = 0; t < 900; t++) {
    go(
      ...(t % 30 === 0
        ? [
            [1, 1, 0, 30],
            [2, 1, 0, 30],
          ]
        : []),
    );
  }
  const cotes = (p) => p.bord.filter((i) => S.cote[i]);
  const mes = (p, type, l) =>
    l.forEach((c) => {
      S.bat.push({ id: 5e5 + S.bat.length, type, c, o: p.id, niv: 1, pret: 0, cd: 0, paye: {} });
      p.nb[type]++;
    });
  S.bat.length = 0;
  for (const p of S.P) {
    if (p) {
      p.nb.fill(0);
    }
  }
  const ca = cotes(A);
  const cb = cotes(B);
  console.log('      côtes', ca.length, cb.length);
  mes(A, 2, [ca[0]]);
  mes(B, 2, [cb[0]]);
  let n = 0;
  let g1 = 0;
  const T = 6000;
  let ega = true;
  for (let t = 0; t < T; t++) {
    go();
    for (const e of S.ev) {
      if (e.t === 'commerce') {
        n++;
        g1 += e.or;
        if (e.or !== e.or2) {
          ega = false;
        }
      }
    }
  }
  verif(
    'un cargo toutes les 8 s environ avec un seul port',
    pres(T / 10 / (n / 2), 8, 0.25),
    (T / 10 / (n / 2)).toFixed(1) + ' s',
  );
  verif('les deux ports gagnent pareil', ega && n > 0, `${(g1 / n / 1e3).toFixed(1)}K par cargo`);
  // trains : une usine et trois villes alignées
  S.bat.length = 0;
  S.com.length = 0;
  for (const p of S.P) {
    if (p) {
      p.nb.fill(0);
    }
  }
  let mi = -1;
  for (let i = 0, k = 0; i < S.o.length && mi < 0; i++) {
    k = S.o[i] === 1 && i % W ? k + 1 : 0;
    if (k > 31) {
      mi = i - 31;
    }
  }
  mes(A, 1, [mi]);
  mes(A, 0, [mi + 10, mi + 20, mi + 30]);
  let tr = 0;
  let ar = 0;
  let or = 0;
  for (let t = 0; t < 6000; t++) {
    const vus = new Set(S.trains);
    go();
    for (const x of S.trains) {
      if (!vus.has(x)) {
        tr++;
      }
    }
    for (const e of S.ev) {
      if (e.t === 'train') {
        ar++;
        or = Math.max(or, e.or);
      }
    }
  }
  verif(
    'un train toutes les 11 s environ avec une seule usine',
    pres(600 / tr, 11, 0.2),
    (600 / tr).toFixed(1) + ' s',
  );
  verif(
    '10K à chaque arrêt chez soi, 1 à 3 arrêts',
    or === 10000 && pres(ar / tr, 2, 0.15),
    (ar / tr).toFixed(1) + ' arrêts par train',
  );
  // chez l'autre : 25K, allié : 35K, et lui touche pareil
  const essai = (ami) => {
    S.trains.length = 0;
    A.ally.clear();
    B.ally.clear();
    if (ami) {
      A.ally.set(2, S.tour + 999);
      B.ally.set(1, S.tour + 999);
    }
    S.bat.length = 0;
    mes(B, 0, [cb[0]]);
    S.trains.push({ o: 1, a: cb[0], b: cb[0], l: [], n: 0, t0: S.tour, fin: S.tour + 1 });
    go();
    return S.ev
      .filter((e) => e.t === 'train')
      .map((e) => e.p + ':' + e.or)
      .join();
  };
  verif(
    '25K chez un autre pays, 35K chez un allié, pour les deux',
    essai() === '1:25000,2:25000' && essai(1) === '1:35000,2:35000',
  );
  S.trains.length = 0;
  S.trains.push({ o: 1, a: cb[0], b: cb[0], l: [], n: 12, t0: S.tour, fin: S.tour + 1 });
  go();
  verif(
    'après 10 arrêts, ça baisse',
    S.ev.some((e) => e.t === 'train' && e.or === 20000),
    '35K → 20K au 13e',
  );
  A.ally.clear();
  B.ally.clear();
  // bombe A : (part restante)^5 des troupes
  S.bat.length = 0;
  S.gel = 1;
  B.blinde = 0;
  B.tr = 1e6;
  const n0 = B.n;
  const m = (c) => c[c.length >> 1];
  const cb2 = [...S.o.keys()].filter((i) => S.o[i] === 2);
  S.mis.push({ id: 9e6, o: 1, type: 7, de: m(cb2), c: m(cb2), t0: S.tour, fin: S.tour + 1, to: 2 });
  go();
  const x = B.n / n0;
  verif(
    'une bombe A tue 5 fois la part de terres touchée',
    x < 1 && pres(B.tr, 1e6 * x ** 5, 0.03),
    `${((1 - x) * 100).toFixed(1)} % des terres, ${((1 - B.tr / 1e6) * 100).toFixed(0)} % des troupes`,
  );
}
