// Terrain renforcé, bombes et alliance forcée
import { G, M, MAPGEO, verif } from '../outils/moteur.js';

const W = MAPGEO.W;
function partie(fin = 900) {
  const S = M.creer({ graine: 5, niveau: 1, tribus: 100, joueurs: [{ nom: 'Moi', cle: 'a' }] });
  S.k = 0;
  S.go = (l) => S.pas((l || []).map((q) => [S.tour + 1, 1, ++S.k, q[0], q[1] || 0, q[2] || 0, 0]));
  S.go([[0, Math.floor((71.6 - 44.5) * 13.5) * 1000 + Math.floor(25.6 * 13.5)]]);
  for (let t = 2; t < fin; t++) {
    S.go(t === 25 ? [[12, 1]] : []);
    S.evenements = [];
  }
  S.go([[12, 0]]);
  S.attaques.length = 0;
  return S;
}
const compte = (S, r) => {
  let n = 0;
  let mal = 0;
  for (let i = 0; i < S.minerais.length; i++) {
    if (S.minerais[i] === r) {
      n++;
      if (S.proprio[i] !== 1) {
        mal++;
      }
    }
  }
  return [n, mal];
};
{
  const S = partie();
  const p = S.pays[1];
  const c = [...S.proprio.keys()].filter((i) => S.proprio[i] === 1);
  const mi = c[c.length >> 1];
  p.ressources = [5, 2, 2, 1];
  const etale = () => {
    let k = 0;
    while (S.coulees.length && k++ < 60) {
      S.go();
    }
    return k;
  };
  S.go([[13, 0, mi]]);
  etale();
  const a = compte(S, 1);
  S.go([
    [13, 0, mi],
    [13, 0, mi],
  ]);
  etale();
  const b = compte(S, 1);
  verif(
    '1 fer = 200 cases, 3 fers = 600',
    a[0] === 200 && b[0] === 600 && !b[1],
    `${a[0]} puis ${b[0]}, reste ${p.ressources[0]} fer`,
  );
  S.go([[13, 1, mi]]);
  const td = etale();
  verif(
    'le diamant remplace le fer',
    compte(S, 2)[0] === G.REGLES.couche.diamant.cases && p.ressources[1] === 1,
    compte(S, 2)[0],
  );
  S.go([[13, 0, mi]]);
  for (let k = 0; k < 8; k++) {
    S.go();
  }
  verif("le fer s'étale autour du diamant sans l'enlever", compte(S, 2)[0] === G.REGLES.couche.diamant.cases);
  S.go([[13, 3, mi]]);
  const tn = etale();
  console.log('      étalement : diamant', td / 10, 's, netherite', tn / 10, 's');
  verif(
    '1 netherite = 6000 cases, 1 diamant = 1350',
    compte(S, 3)[0] === 6000 && G.REGLES.couche.diamant.cases === 1350,
    compte(S, 3)[0],
  );
  const e = [...S.proprio.keys()].find((i) => S.proprio[i] > 1);
  const f = p.ressources[0];
  S.go([
    [13, 0, e],
    [13, 2, mi],
    [13, 0, -4],
  ]);
  verif('refusé hors de chez soi', p.ressources[0] === f && p.ressources[2] === 2);
  const v = S.pays.find((q) => q && q.vivant && q.sorte === 1 && !S.allies(1, q.id));
  v.relations[1] = -90;
  S.evenements = [];
  S.go([[14, v.id]]);
  verif(
    "1 émeraude force l'alliance avec un pays hostile",
    S.allies(1, v.id) && p.ressources[2] === 1 && S.evenements.some((e) => e.t === 'allies' && e.force),
    v.nom,
  );
  S.go([[14, v.id]]);
  verif("pas d'émeraude gâchée sur un allié", p.ressources[2] === 1);
  v.troupes = 9e6;
  verif("l'allié forcé ne peut pas attaquer", S.essaiAttaque(v.id, 1, 1e6) === null);
  S.pas([[S.tour + 1, v.id, 1, 6, 1, 0, 0]]);
  verif(
    "s'il trahit, il a la pénalité",
    S.estTraitre(v) && !S.allies(1, v.id),
    `${(v.traitre - S.tour) / 10} s`,
  );
  p.ressources[2] = 0;
  S.go([[14, v.id]]);
  verif('sans émeraude, rien', !S.allies(1, v.id));
}
// combat : combien de cases tombent pour la même armée ?
const essai = (rang, fort) => {
  const S = partie();
  const p = S.pays[1];
  const v = S.pays
    .filter((q) => q && q.vivant && q.sorte === 1 && S.touche(q.id, 1))
    .sort((a, b) => b.cases - a.cases)[0];
  p.allies.clear();
  v.allies.clear();
  const T = p.cases * 90;
  p.troupes = T;
  v.troupes = T * 3;
  const n0 = p.cases;
  let k = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    if (S.proprio[i] === 1) {
      if (rang) {
        S.minerais[i] = rang;
        S.nbMinerais++;
      }
      if (fort && (i % W) % 12 === 0 && ((i / W) | 0) % 12 === 0) {
        S.batiments.push({ id: 1e6 + k++, type: 3, c: i, proprio: 1, niv: 1, pret: 0, cd: 0, paye: {} });
        p.nbBatiments[3]++;
      }
    }
  }
  const a = S.essaiAttaque(v.id, 1, T);
  let t = 0;
  while (!a.fin && t < 900) {
    S.avance(a);
    t++;
  }
  let r = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    if (S.minerais[i] && S.proprio[i] !== 1) {
      r++;
    }
  }
  return { pris: n0 - p.cases, sec: t / 10, reste: r };
};
const X = {
  normal: essai(0),
  fer: essai(1),
  poste: essai(0, 1),
  diamant: essai(2),
  netherite: essai(3),
  'poste + diamant': essai(2, 1),
  'poste + fer': essai(1, 1),
};
for (const k in X) {
  console.log('      attaque sur', k.padEnd(16), X[k].pris, 'cases prises en', X[k].sec, 's');
}
verif(
  'normal > fer > poste > diamant > netherite',
  X.normal.pris > X.fer.pris &&
    X.fer.pris > X.poste.pris &&
    X.poste.pris > X.diamant.pris &&
    X.diamant.pris > X.netherite.pris,
);
verif("le poste n'améliore pas le diamant", X['poste + diamant'].pris === X.diamant.pris);
verif('mais il améliore le fer', X['poste + fer'].pris < X.poste.pris);
verif(
  'une case prise perd son minerai',
  Object.values(X).every((x) => !x.reste),
);
// bombes
const boum = (rang, type) => {
  const S = partie();
  const p = S.pays[1];
  let b = -1;
  let m = 1e9;
  const l = [...S.proprio.keys()].filter((i) => S.proprio[i] === 1);
  const cx = l.reduce((a, i) => a + (i % W), 0) / l.length;
  const cy = l.reduce((a, i) => a + ((i / W) | 0), 0) / l.length;
  for (const i of l) {
    if (rang) {
      S.minerais[i] = rang;
      S.nbMinerais++;
    }
    const d = ((i % W) - cx) ** 2 + (((i / W) | 0) - cy) ** 2;
    if (d < m) {
      m = d;
      b = i;
    }
  }
  S.batiments = S.batiments.filter((s) => s.type !== 5);
  p.troupes = 5e5;
  S.batiments.push({ id: 1e6, type: 0, c: b, proprio: 1, niv: 1, pret: 0, cd: 0, paye: {} });
  p.nbBatiments[0]++;
  const n0 = p.cases;
  S.gel = 1;
  S.missiles.push({ id: 1e6, proprio: 2, type, depart: b, c: b, t0: S.tour, fin: S.tour + 1, to: 1 });
  S.go();
  if (rang === 3) {
    const nu = l.filter((i) => S.radio[i]).length;
    verif(
      '  netherite : bâtiment visé debout, aucune case irradiée',
      S.batiments.some((s) => s.id === 1e6) && !nu,
      `bâtiment ${S.batiments.some((s) => s.id === 1e6)}, irradiées chez moi ${nu}, ailleurs ${S.nbRadio - nu}`,
    );
  }
  return n0 - p.cases;
};
for (const [t, n] of [
  [7, 'bombe A'],
  [8, 'bombe H'],
  [9, 'MIRV'],
]) {
  const r = [0, 1, 2, 3].map((g) => boum(g, t));
  console.log(
    '      ' + n + ' : cases perdues sans rien',
    r[0],
    '| fer',
    r[1],
    '| diamant',
    r[2],
    '| netherite',
    r[3],
  );
  verif(n, r[0] > 50 && r[1] > 50 && (t === 7 ? r[2] <= 5 : r[2] > 50) && r[3] === 0);
}
// même partie rejouée deux fois
const deux = () => {
  const S = partie(400);
  S.pays[1].ressources = [9, 9, 9, 9];
  const c = S.pays[1].bord[0];
  const h = [];
  for (let k = 0; k < 600; k++) {
    S.go(
      k % 50 === 7
        ? [
            [13, k % 100 === 7 ? 0 : 3, c],
            [14, 2 + (k % 30)],
          ]
        : [],
    );
    S.evenements = [];
    if (k % 100 === 0) {
      h.push(S.empreinte());
    }
  }
  return h.join();
};
verif('identique chez tout le monde', deux() === deux());
