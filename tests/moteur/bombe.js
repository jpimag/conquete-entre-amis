// Missiles : bombe A, antimissile, bombe H et MIRV
import { M } from '../outils/moteur.js';

const S = M.creer({
  graine: 5,
  niveau: 0,
  tribus: 60,
  joueurs: [
    { nom: 'A', cle: 'a' },
    { nom: 'B', cle: 'b' },
  ],
});
const at = (a, b) => Math.floor((71.6 - b) * 13.5) * 1000 + Math.floor((a + 24.6) * 13.5);
let q = 1;
const go = (n, ...o) => {
  S.pas(o.map((e) => [S.tour + 1, e[0], q++, ...e.slice(1), 0, 0, 0].slice(0, 7)));
  while (--n > 0) {
    S.pas([]);
  }
};
const vu = (t) => {
  const r = S.ev.filter((e) => e.t === t);
  return r.length;
};
go(1, [1, 0, at(2, 47.6)], [2, 0, at(5.5, 46.2)]);
go(60);
const [, A, B] = S.P;
A.or = B.or = 2e8;
A.tr = B.tr = 300000;
for (let k = 0; k < 30; k++) {
  go(10, [1, 1, 0, 15, 0], [2, 1, 0, 15, 0]);
}
const pl = (p, t) => {
  for (const i of p.bord) {
    for (const d of [0, 3, 3000, -3, -3000, 6, 6000]) {
      const j = i + d;
      if (S.o[j] === p.id && !S.placer(p, t, j).non) {
        return j;
      }
    }
  }
};
const n0 = A.n;
go(130, [1, 3, 4, pl(A, 4)]);
console.log('cases', n0, 'silo', A.nb[4]);
S.ev = [];
const c = B.bord[0];
const bn = B.n;
go(90, [1, 3, 7, c]);
console.log('bombe A: impacts', vu('boum'), 'irradié', S.nRadio, 'cases de B', bn, '->', B.n);
go(330, [2, 3, 5, pl(B, 5)]);
go(1);
S.ev = [];
const s = S.bat.find((s) => s.type === 5);
go(90, [
  1,
  3,
  7,
  B.bord.find((i) => Math.hypot((i % 1000) - (s.c % 1000), ((i / 1000) | 0) - ((s.c / 1000) | 0)) < 25),
]);
console.log('avec antimissile: abattu', vu('abattu'), 'impacts', vu('boum'));
S.ev = [];
const h = S.P.find((p) => p && p.vivant && p.sorte === 1 && p.nom === 'Allemagne');
go(140, [1, 3, 8, h.bord[0]]);
console.log('bombe H: impacts', vu('boum'), 'abattu', vu('abattu'), 'irradié', S.nRadio);
S.ev = [];
const g = S.P.find((p) => p && p.vivant && p.sorte === 1 && p.nom === 'Pologne');
const gn = g.n;
const gt = g.tr;
go(160, [1, 3, 9, g.bord[0]]);
console.log('MIRV: impacts', vu('boum'), 'Pologne', gn, '->', g.n, 'troupes', gt, '->', g.tr);
go(5, [1, 4, 2]);
go(3, [2, 5, 1, 1]);
console.log(
  'alliance',
  S.allies(1, 2),
  'attaque alliée refusée',
  (() => {
    go(1, [1, 1, 2, 50, 0]);
    return !S.att.some((a) => a.f === 1 && a.to === 2);
  })(),
);
const t0 = B.tr;
go(1, [1, 8, 2, 10]);
console.log('don reçu', B.tr > t0 + 1000);
go(1, [1, 6, 2]);
console.log(
  'trahison: traître',
  S.estTraitre(A),
  'durée',
  (A.traitre - S.tour) / 10,
  's, avis de B',
  B.rel[1],
);
go(420);
go(1, [1, 4, 2]);
go(2, [2, 5, 1, 1]);
go(1, [1, 6, 2]);
console.log('2e trahison, durée', (A.traitre - S.tour) / 10, 's');
A.or = 9e7;
console.log(
  'prix ville',
  [0, 1, 2, 3, 4, 5, 6]
    .map((n) => {
      A.faits[0] = n;
      return S.cout(A, 0) / 1000 + 'K';
    })
    .join(' '),
);
