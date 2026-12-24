// Or ×2 (10M) et changement de pays (70M)
import { G, M, verif } from '../outils/moteur.js';

const D = G.ACTIONS.findIndex((a) => a.nom === 'Or ×2');
const E = G.ACTIONS.findIndex((a) => a.pays);
function partie(T) {
  const S = M.creer({
    graine: 5,
    niveau: 1,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a' },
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
function comptes(S) {
  const n = Array(S.P.length).fill(0);
  const mal = [];
  for (let i = 0; i < S.o.length; i++) {
    n[S.o[i]]++;
  }
  for (const p of S.P) {
    if (!p || !p.vivant) {
      continue;
    }
    if (n[p.id] !== p.n) {
      mal.push('n ' + p.nom);
    }
    const b = new Set(p.bord);
    if (b.size !== p.bord.length) {
      mal.push('doublon ' + p.nom);
    }
    for (const i of b) {
      if (S.o[i] !== p.id) {
        mal.push('bord ' + p.nom);
        break;
      }
    }
    const nb = G.BAT.map(() => 0);
    const fa = G.BAT.map(() => 0);
    for (const s of S.bat) {
      if (s.o === p.id) {
        nb[s.type] += s.niv;
        fa[s.type] += s.paye[p.id] || 0;
      }
    }
    if (nb.join() !== p.nb.join()) {
      mal.push('nb ' + p.nom);
    }
    if (fa.join() !== p.faits.join()) {
      mal.push('faits ' + p.nom);
    }
  }
  return mal;
}
{
  const S = partie(100);
  const T = S.copie();
  const p = S.P[1];
  for (const X of [S, T]) {
    X.P[1].or = 0;
  }
  p.or = 9.9e6;
  S.go([1, 10, D]);
  verif('Or ×2 refusé sous 10M', !p.double && p.or > 9.8e6);
  p.or = 10e6;
  S.go([1, 10, D]);
  verif('acheté pour 10M', p.double === 1 && p.or < 1e4);
  const q = T.P[1];
  S.go();
  T.pas([]);
  verif('or par seconde doublé', Math.abs(S.P[1].rev - 2 * T.P[1].rev) <= 1, T.P[1].rev + ' → ' + S.P[1].rev);
  verif('mine et trésors doublés', G.orNet(p, 1e5) === 2e5 && G.orNet(q, 1e5) === 1e5);
  p.nb[G.AUTEL] = 1;
  verif('avec un autel : ×2 puis −50 % = normal', G.orNet(p, 1e5) === 1e5);
  p.nb[G.AUTEL] = 0;
  while (S.tour < p.action) {
    S.go();
  }
  p.or = 9e7;
  S.go([1, 10, D]);
  verif('une seule fois', p.or >= 9e7);
}
for (const T of [60, 600, 1100]) {
  const S = partie(T);
  const A = S.P[1];
  const bot = S.P.filter((q) => q && q.vivant && q.sorte === 1 && !S.allies(1, q.id)).sort(
    (a, b) => b.n - a.n,
  )[0];
  if (!A.vivant) {
    verif('A vivant à ' + T, false);
    continue;
  }
  for (const q of [bot, S.P[2]]) {
    if (!q.vivant) {
      continue;
    }
    A.ally.delete(q.id);
    q.ally.delete(1);
    while (S.tour < A.action) {
      S.go();
    }
    if (!A.vivant) {
      break;
    }
    if (S.att.length) {
      0;
    }
    const tiens = [...S.o.keys()].filter((i) => S.o[i] === q.id);
    A.or = 69e6;
    S.go([1, 19, q.id]);
    const non = A.or >= 69e6;
    A.or = 71e6;
    tiens.length = 0;
    for (let i = 0; i < S.o.length; i++) {
      if (S.o[i] === q.id) {
        tiens.push(i);
      }
    }
    const n1 = A.n;
    const n2 = q.n;
    const nb1 = A.nb.join();
    const ev = S.go([1, 19, q.id]);
    const pris = tiens.filter((i) => S.o[i] === 1).length;
    verif(
      `à ${T / 10} s avec ${q.nom} : terres échangées`,
      non && ev.some((e) => e.t === 'echange') && pris > tiens.length * 0.9 && A.or < 5e6,
      `A ${n1} → ${A.n}, ${q.nom} ${n2} → ${q.n}, bâtiments A [${nb1}] → [${A.nb}]`,
    );
    const c = comptes(S);
    verif('comptes justes juste après', !c.length, c.slice(0, 4).join(' | '));
    for (let i = 0; i < 300; i++) {
      S.go();
    }
    const c2 = comptes(S);
    verif('et 30 s plus tard', !c2.length && Number.isFinite(S.empreinte()), c2.slice(0, 4).join(' | '));
  }
}
{
  const S = partie(300);
  const A = S.P[1];
  const B = S.P[2];
  A.or = 5e8;
  S.go([1, 19, 1]);
  S.go([1, 19, 0]);
  S.go([1, 19, 999]);
  S.go([1, 10, E]);
  A.ally.set(2, S.tour + 999);
  B.ally.set(1, S.tour + 999);
  S.go([1, 19, 2]);
  verif('refusé sur soi, dans le vide, sur un allié ou sans cible', A.or >= 5e8 && A.action <= S.tour);
  A.ally.clear();
  B.ally.clear();
  const t1 = A.tr;
  const t2 = B.tr;
  S.go([1, 19, 2]);
  verif(
    'chacun garde ses troupes',
    Math.abs(A.tr - t1) < t1 * 0.2 + 3000 && Math.abs(B.tr - t2) < t2 * 0.2 + 3000,
    [t1, t2] + ' → ' + [A.tr, B.tr],
  );
  verif('attente commune', A.action - S.tour === 150);
  const o = A.or;
  S.go([1, 19, 2]);
  verif('pas deux fois de suite', A.or >= o);
}
const suite = () => {
  const S = partie(400);
  const h = [];
  S.P[1].or = 9e8;
  for (let i = 0; i < 500; i++) {
    S.go(...(i === 5 ? [[1, 10, D]] : i % 160 === 20 ? [[1, 19, 2]] : []));
    if (i % 50 === 0) {
      h.push(S.empreinte());
    }
  }
  return h.join();
};
verif('identique chez tout le monde', suite() === suite());
{
  const S = partie(400);
  const F = S.copie();
  S.P[1].or = F.P[1].or = 2e8;
  const l = [[S.tour + 1, 1, 9999, 19, 2, 0, 0]];
  S.ev = [];
  S.pas(l);
  F.pas(l);
  verif('pareil dans une copie', S.empreinte() === F.empreinte());
}
