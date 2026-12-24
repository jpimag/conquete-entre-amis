// Screamer : prix, attente, cibles autorisées, même résultat chez tout le monde
import { G, M, verif } from '../outils/moteur.js';

const c = (lon, lat) => Math.floor((71.6 - lat) * 13.5) * 1000 + Math.floor((lon + 25.6) * 13.5);
function partie(testeur) {
  const S = M.creer({
    graine: 5,
    niveau: 0,
    tribus: 20,
    joueurs: [
      { nom: 'Moi', cle: 'a', testeur },
      { nom: 'Bob', cle: 'b' },
    ],
  });
  S.k = 0;
  S.go = (...l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, q[0], ++S.k, q[1], q[2] || 0, 0, 0]));
    return S.evenements.filter((e) => e.t === 'screamer');
  };
  S.go([1, 0, c(2.4, 47)], [2, 0, c(-3.7, 40.2)]);
  while (S.phase !== 1) {
    S.go();
  }
  return S;
}
{
  const S = partie();
  const p = S.pays[1];
  const bot = S.pays.find((q) => q && q.sorte !== 0).id;
  p.ressources[1] = 2;
  const e = S.go([1, 15, 2]);
  verif(
    'gratuit : Bob reçoit le screamer',
    e.length === 1 &&
      e[0].a === 1 &&
      e[0].b === 2 &&
      e[0].k >= 0 &&
      e[0].k < G.MONSTRES.length &&
      p.ressources[1] === 2,
    G.MONSTRES[e[0].k],
  );
  verif(
    'il faut attendre 15 s',
    !S.go([1, 15, 2]).length && p.ressources[1] === 2 && p.action - S.tour > 140,
  );
  for (let k = 0; k < 150; k++) {
    S.go();
  }
  for (const [n, x] of [
    ['un bot', bot],
    ['soi-même', 1],
    ['personne', 0],
    ['hors liste', 9999],
    ['négatif', -1],
  ]) {
    verif('impossible sur ' + n, !S.go([1, 15, x]).length && p.ressources[1] === 2);
  }
  S.go([1, 10, 2]);
  verif('la case seule ne coûte rien et ne bloque pas', p.ressources[1] === 2 && S.tour >= p.action);
  S.go([2, 12, 1]);
  verif('impossible sur un joueur parti', !S.go([1, 15, 2]).length && p.ressources[1] === 2);
  S.go([2, 12, 0]);
  verif('à nouveau possible quand il revient', S.go([1, 15, 2]).length === 1 && p.ressources[1] === 2);
  // attente commune à toutes les actions
  const att = () => {
    while (S.tour < p.action) {
      S.go();
    }
  };
  const rien = () => {
    const m = p.mine;
    const r = p.ressources.join() + p.action;
    p.or = 9e6;
    S.go([1, 10, 1]);
    S.go([1, 10, 0]);
    S.go([1, 15, 2]);
    return p.mine === m && p.ressources.join() + p.action === r;
  };
  verif('après un screamer : ni mine, ni amélioration', rien());
  att();
  S.go([1, 10, 0]);
  verif('après un minage : ni screamer, ni amélioration', p.action - S.tour > 140 && rien());
  att();
  p.or = 9e6;
  const m = p.mine;
  S.go([1, 10, 1]);
  verif(
    'après une amélioration : ni minage, ni screamer',
    p.mine === m + 1 && p.action - S.tour > 140 && rien(),
  );
}
{
  const S = partie(true);
  const vus = new Set();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const e = S.go([1, 15, 1 + (k % 2)]);
    n += e.length;
    for (const x of e) {
      vus.add(x.k);
    }
  }
  verif('testeur : gratuit, sans attente, même sur soi', n === 60 && S.pays[1].ressources[1] === 0, n);
  verif('tous les animatroniques sortent', vus.size === G.MONSTRES.length);
}
const deux = () => {
  const S = partie();
  S.pays[1].ressources[1] = S.pays[2].ressources[1] = 9;
  const h = [];
  for (let k = 0; k < 700; k++) {
    const e = S.go(
      ...(k % 160 === 5
        ? [
            [1, 15, 2],
            [2, 15, 1],
          ]
        : []),
    );
    for (const x of e) {
      h.push(x.k);
    }
    if (k % 100 === 0) {
      h.push(S.empreinte());
    }
  }
  return h.join();
};
{
  const a = deux();
  verif('identique chez tout le monde', a === deux(), a.slice(0, 60));
}
