// Deuxième dimension : une copie fidèle, un cauchemar qui ne touche jamais la vraie partie
import { G, M, verif } from '../outils/moteur.js';

const D = G.SORTS.findIndex((s) => s.cible);
const m = 4;
function partie(T, testeur) {
  const S = M.creer({
    graine: 5,
    niveau: 1,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a', testeur },
      { nom: 'B', cle: 'b' },
    ],
  });
  let k = 0;
  S.go = (...l) => {
    S.ev = [];
    S.pas(l.map((q) => [S.tour + 1, q[0], ++k, q[1], q[2] || 0, q[3] || 0, 0]));
    return S.ev;
  };
  S.go([1, 0, 332 * 1000 + 378], [2, 0, ((31.6 * 13.5) | 0) * 1000 + ((20.5 * 13.5) | 0)]);
  while (S.phase !== 1) {
    S.go();
  }
  S.go([1, 12, 1], [2, 12, 1]);
  for (let i = 0; i < T; i++) {
    S.go();
  }
  S.go([1, 12, 0], [2, 12, 0]);
  return S;
}
{
  const S = partie(500);
  const A = S.P[1];
  const B = S.P[2];
  const b = S.P.find((q) => q && q.vivant && q.sorte === 1);
  const F = S.copie();
  const h = [];
  const f = [];
  for (let i = 0; i < 400; i++) {
    S.go();
    h.push(S.empreinte());
    F.ev = [];
    F.pas([]);
    f.push(F.empreinte());
  }
  verif(
    "la copie joue exactement comme l'original pendant 40 s",
    h.join() === f.join(),
    S.att.length + ' attaques, ' + S.bat.length + ' bâtiments',
  );
  A.res[m] = 99;
  S.go([1, 16, D, 2]);
  verif('refusé à 99 de magie', A.res[m] === 99 && !B.dimFin);
  A.res[m] = 350;
  S.go([1, 16, D, 1]);
  S.go([1, 16, D, b.id]);
  S.go([1, 16, D, 0]);
  S.go([1, 16, D, 9999]);
  S.go([1, 16, D, -1]);
  verif("refusé sur soi, un bot ou n'importe quoi", A.res[m] === 350);
  const e = S.go([1, 16, D, 2]);
  verif(
    'envoyé pour 100 de magie',
    A.res[m] === 250 && e.some((e) => e.t === 'dimension' && e.p === 1 && e.to === 2),
  );
  S.go([1, 16, D, 2]);
  verif('pas deux fois en même temps', A.res[m] === 250);
  let n = 1;
  let r = 0;
  while (n++ < 200 && !r) {
    r = S.go().some((e) => e.t === 'retour' && e.p === 1 && e.to === 2);
  }
  verif('retour après 6 s', n === 61, n - 1);
  S.go([1, 16, D, 2]);
  verif('puis de nouveau possible', A.res[m] === 150);
  B.absent = true;
  for (let i = 0; i < 70; i++) {
    S.go();
  }
  S.go([1, 16, D, 2]);
  verif('refusé sur un absent', A.res[m] === 150);
  B.absent = false;
}
for (const T of [60, 700, 2500]) {
  const S = partie(T);
  const q = S.P[2];
  const temoin = S.copie();
  const a = S.P.find((p) => p && p.vivant && p.sorte === 1);
  q.ally.set(a.id, S.tour + 2000);
  a.ally.set(2, S.tour + 2000);
  temoin.P[2].ally.set(a.id, S.tour + 2000);
  temoin.P[a.id].ally.set(2, S.tour + 2000);
  const F = S.copie();
  F.cauchemar(2);
  const qui = new Set();
  const voir = () => {
    for (const a of F.att) {
      if (a.to === 2) {
        qui.add(a.f);
      }
    }
    for (const b of F.bato) {
      if (b.to === 2) {
        qui.add(b.f);
      }
    }
  };
  const n0 = q.n;
  voir();
  const debut = qui.size;
  let alertes = F.ev.filter((e) => e.t === 'attaque' && e.to === 2).length;
  let ok = true;
  for (let i = 0; i < 64; i++) {
    F.ev = [];
    F.pas([]);
    voir();
    alertes += F.ev.filter((e) => e.t === 'attaque' && e.to === 2).length;
    S.go();
    temoin.ev = [];
    temoin.pas([]);
    if (S.empreinte() !== temoin.empreinte()) {
      ok = false;
    }
  }
  verif(
    `à ${T / 10} s : juste quelques attaquants`,
    debut >= 1 && debut <= 3 && qui.size <= 6,
    debut + ' au début, ' + qui.size + ' en tout, ' + alertes + ' alertes',
  );
  verif("le pays s'effondre sans mourir", F.P[2].vivant && F.P[2].n < n0 * 0.35, n0 + ' → ' + F.P[2].n);
  verif("la vraie partie n'a rien senti", ok && S.P[2].ally.has(a.id));
}
{
  const S = partie(200, true);
  S.P[1].res[m] = 100;
  S.go([1, 16, D, 1]);
  verif('mode testeur : essai sur soi', S.P[1].dimFin > S.tour);
}
