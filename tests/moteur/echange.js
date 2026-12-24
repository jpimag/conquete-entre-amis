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
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, q[0], ++k, q[1], q[2] || 0, q[3] || 0, 0]));
    return S.evenements;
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
  const n = Array(S.pays.length).fill(0);
  const mal = [];
  for (let i = 0; i < S.proprio.length; i++) {
    n[S.proprio[i]]++;
  }
  for (const p of S.pays) {
    if (!p || !p.vivant) {
      continue;
    }
    if (n[p.id] !== p.cases) {
      mal.push('n ' + p.nom);
    }
    const b = new Set(p.bord);
    if (b.size !== p.bord.length) {
      mal.push('doublon ' + p.nom);
    }
    for (const i of b) {
      if (S.proprio[i] !== p.id) {
        mal.push('bord ' + p.nom);
        break;
      }
    }
    const nb = G.BATIMENTS.map(() => 0);
    const fa = G.BATIMENTS.map(() => 0);
    for (const s of S.batiments) {
      if (s.proprio === p.id) {
        nb[s.type] += s.niv;
        fa[s.type] += s.paye[p.id] || 0;
      }
    }
    if (nb.join() !== p.nbBatiments.join()) {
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
  const p = S.pays[1];
  for (const X of [S, T]) {
    X.pays[1].or = 0;
  }
  p.or = 9.9e6;
  S.go([1, 10, D]);
  verif('Or ×2 refusé sous 10M', !p.double && p.or > 9.8e6);
  p.or = 10e6;
  S.go([1, 10, D]);
  verif('acheté pour 10M', p.double === 1 && p.or < 1e4);
  const q = T.pays[1];
  S.go();
  T.pas([]);
  verif(
    'or par seconde doublé',
    Math.abs(S.pays[1].rev - 2 * T.pays[1].rev) <= 1,
    T.pays[1].rev + ' → ' + S.pays[1].rev,
  );
  verif('mine et trésors doublés', G.orNet(p, 1e5) === 2e5 && G.orNet(q, 1e5) === 1e5);
  p.nbBatiments[G.AUTEL] = 1;
  verif('avec un autel : ×2 puis −50 % = normal', G.orNet(p, 1e5) === 1e5);
  p.nbBatiments[G.AUTEL] = 0;
  while (S.tour < p.action) {
    S.go();
  }
  p.or = 9e7;
  S.go([1, 10, D]);
  verif('une seule fois', p.or >= 9e7);
}
for (const T of [60, 600, 1100]) {
  const S = partie(T);
  const A = S.pays[1];
  const bot = S.pays
    .filter((q) => q && q.vivant && q.sorte === 1 && !S.allies(1, q.id))
    .sort((a, b) => b.cases - a.cases)[0];
  if (!A.vivant) {
    verif('A vivant à ' + T, false);
    continue;
  }
  for (const q of [bot, S.pays[2]]) {
    if (!q.vivant) {
      continue;
    }
    A.allies.delete(q.id);
    q.allies.delete(1);
    while (S.tour < A.action) {
      S.go();
    }
    if (!A.vivant) {
      break;
    }
    if (S.attaques.length) {
      0;
    }
    const tiens = [...S.proprio.keys()].filter((i) => S.proprio[i] === q.id);
    A.or = 69e6;
    S.go([1, 19, q.id]);
    const non = A.or >= 69e6;
    A.or = 71e6;
    tiens.length = 0;
    for (let i = 0; i < S.proprio.length; i++) {
      if (S.proprio[i] === q.id) {
        tiens.push(i);
      }
    }
    const n1 = A.cases;
    const n2 = q.cases;
    const nb1 = A.nbBatiments.join();
    const ev = S.go([1, 19, q.id]);
    const pris = tiens.filter((i) => S.proprio[i] === 1).length;
    verif(
      `à ${T / 10} s avec ${q.nom} : terres échangées`,
      non && ev.some((e) => e.t === 'echange') && pris > tiens.length * 0.9 && A.or < 5e6,
      `A ${n1} → ${A.cases}, ${q.nom} ${n2} → ${q.cases}, bâtiments A [${nb1}] → [${A.nbBatiments}]`,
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
  const A = S.pays[1];
  const B = S.pays[2];
  A.or = 5e8;
  S.go([1, 19, 1]);
  S.go([1, 19, 0]);
  S.go([1, 19, 999]);
  S.go([1, 10, E]);
  A.allies.set(2, S.tour + 999);
  B.allies.set(1, S.tour + 999);
  S.go([1, 19, 2]);
  verif('refusé sur soi, dans le vide, sur un allié ou sans cible', A.or >= 5e8 && A.action <= S.tour);
  A.allies.clear();
  B.allies.clear();
  const t1 = A.troupes;
  const t2 = B.troupes;
  S.go([1, 19, 2]);
  verif(
    'chacun garde ses troupes',
    Math.abs(A.troupes - t1) < t1 * 0.2 + 3000 && Math.abs(B.troupes - t2) < t2 * 0.2 + 3000,
    [t1, t2] + ' → ' + [A.troupes, B.troupes],
  );
  verif('attente commune', A.action - S.tour === 150);
  const o = A.or;
  S.go([1, 19, 2]);
  verif('pas deux fois de suite', A.or >= o);
}
const suite = () => {
  const S = partie(400);
  const h = [];
  S.pays[1].or = 9e8;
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
  S.pays[1].or = F.pays[1].or = 2e8;
  const l = [[S.tour + 1, 1, 9999, 19, 2, 0, 0]];
  S.evenements = [];
  S.pas(l);
  F.pas(l);
  verif('pareil dans une copie', S.empreinte() === F.empreinte());
}
