// Vérifie les chances de la mine à chaque niveau, avec le vrai ordre « Miner »
import { G, M } from '../outils/moteur.js';

const S = M.creer({
  graine: 7,
  niveau: 1,
  tribus: 0,
  nations: 0,
  joueurs: [
    { nom: 'A', cle: 'a' },
    { nom: 'B', cle: 'b' },
  ],
});
for (let t = 0; t < 900 && S.phase !== 1; t++) {
  S.pas([]);
}
const p = S.pays[1];
const T = 20000;
let seq = 0;
for (let n = 0; n < 4; n++) {
  p.mine = n;
  const c = {};
  for (let k = 0; k < T; k++) {
    p.action = 0;
    const r0 = [...p.ressources];
    const o0 = p.or;
    S.evenements = [];
    S.casesModifiees.length = 0;
    S.pas([[S.tour + 1, 1, ++seq, 10, 0, 0, 0]]);
    const e = S.evenements.find((e) => e.t === 'action');
    const [q, x] = e.r;
    const d = (c[q] = c[q] || { n: 0, min: 1e9, max: 0 });
    d.n++;
    d.min = Math.min(d.min, x);
    d.max = Math.max(d.max, x);
    const i = G.RESSOURCES.indexOf(q);
    if (i >= 0 ? p.ressources[i] !== r0[i] + x : p.or - o0 < x) {
      throw Error('gain mal compté');
    }
  }
  const l = G.REGLES.filons[n];
  console.log(
    'niveau',
    n + 1,
    'total',
    l.reduce((a, f) => a + f[3], 0) + '%',
    l
      .map(
        ([q, a, b, pc]) =>
          `${q} ${c[q].min}-${c[q].max} ${((c[q].n / T) * 100).toFixed(1)}% (voulu ${a}-${b} ${pc}%)`,
      )
      .join(' | '),
  );
  if (Object.keys(c).length !== l.length) {
    throw Error('objet en trop');
  }
}
p.action = 0;
S.evenements = [];
S.pas([
  [S.tour + 1, 1, ++seq, 10, 0, 0, 0],
  [S.tour + 1, 1, seq + 1, 10, 0, 0, 0],
]);
console.log("2 clics d'un coup :", S.evenements.filter((e) => e.t === 'action').length, 'minage');
const b = S.pays.filter((q) => q && q.sorte !== 0 && (q.mine || q.ressources.some((x) => x)));
console.log('bots avec ressources', b.length);
