// Action Magie : 1 à 5 par clic, attente commune, même résultat chez tout le monde
import { G, M, verif } from '../outils/moteur.js';

const x = G.ACTIONS.findIndex((a) => a && a.nom === 'Magie');
const m = G.RESSOURCES.indexOf('magie');
function partie(testeur) {
  const S = M.creer({ graine: 5, niveau: 0, tribus: 20, joueurs: [{ nom: 'Moi', cle: 'a', testeur }] });
  S.k = 0;
  S.go = (...l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, 1, ++S.k, q[0], q[1] || 0, 0, 0]));
    return S.evenements.filter((e) => e.t === 'action');
  };
  S.go([0, 332 * 1000 + 378]);
  while (S.phase !== 1) {
    S.go();
  }
  return S;
}
{
  const S = partie();
  const p = S.pays[1];
  const [e] = S.go([10, x]);
  verif(
    'un clic donne 1 à 5 de magie',
    e.r[0] === 'magie' &&
      e.r[1] >= 1 &&
      e.r[1] <= 5 &&
      p.ressources[m] === e.r[1] &&
      p.ressources.length === G.RESSOURCES.length,
    p.ressources.join(),
  );
  const a = p.ressources.join();
  S.go([10, x]);
  S.go([10, 0]);
  p.or = 9e6;
  S.go([10, 1]);
  verif('attente de 15 s commune', p.ressources.join() === a && p.mine === 0 && p.action - S.tour > 140);
  while (S.tour < p.action) {
    S.go();
  }
  verif('puis de nouveau possible', S.go([10, x]).length === 1);
}
{
  const S = partie(true);
  const c = Array(7).fill(0);
  for (let k = 0; k < 30; k++) {
    for (const e of S.go(...Array(100).fill([10, x]))) {
      c[e.r[1]]++;
    }
  }
  verif(
    '1 à 5 aussi fréquents',
    !c[0] && !c[6] && c.slice(1, 6).every((n) => Math.abs(n - 600) < 90),
    c.slice(1, 6).join(' / '),
  );
}
// Étage magie : gain de magie ×2 à ×7
{
  const S = partie();
  const p = S.pays[1];
  const prix = [];
  S.go([16, 0]);
  verif('sans magie, rien', p.multi === 1);
  p.ressources[m] = 1000;
  for (let k = 0; k < 8; k++) {
    const a = p.ressources[m];
    S.go([16, 0]);
    prix.push(a - p.ressources[m]);
  }
  verif(
    'prix ×1,5 puis plus rien après ×7',
    prix.join() === '8,15,30,45,60,75,0,0' && p.multi === 7,
    prix.join(),
  );
  S.go([16, 9]);
  S.go([16, -1]);
  verif('pas de case inconnue', p.multi === 7);
}
{
  const S = partie(true);
  const p = S.pays[1];
  const v = { magie: new Set() };
  p.multi = 7;
  p.mine = 3;
  for (let k = 0; k < 20; k++) {
    for (const e of S.go(...Array(50).fill([10, k % 2 ? 0 : x]))) {
      (v[e.r[0]] = v[e.r[0]] || new Set()).add(e.r[1]);
    }
  }
  const l = (k) => [...v[k]].sort((a, b) => a - b).join('-');
  verif(
    '×7 sur la magie seulement',
    l('magie') === '7-14-21-28-35' &&
      l('or') === '1000000' &&
      l('fer') === '3' &&
      l('diamant') === '3' &&
      l('emeraude') === '1',
    Object.keys(v)
      .map((k) => k + ' ' + l(k))
      .join(', '),
  );
}
// Autel maudit
{
  const S = partie();
  const p = S.pays[1];
  const q = S.pays.find((q) => q && q.vivant && q.sorte === 1);
  const A = G.AUTEL;
  const ici = () => S.batiments.filter((s) => s.type === A);
  const go = (...l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, 1, ++S.k, q[0], q[1] || 0, q[2] || 0, 0]));
    return S.evenements;
  };
  for (let k = 0; k < 40; k++) {
    go([1, 0, 20]);
  }
  const c = [...S.proprio.keys()].filter((i) => S.proprio[i] === 1);
  const mi = c[c.length >> 1];
  const mer = [...S.proprio.keys()].find((i) => M.mer[i]);
  const loin = q.bord[0];
  p.ressources[m] = 100;
  go([17, q.id, 5]);
  verif('pas de malédiction sans autel', p.ressources[m] === 100);
  go([16, 1, loin]);
  go([16, 1, mer]);
  go([16, 1, -3]);
  verif('se pose seulement chez soi', !ici().length && p.ressources[m] === 100);
  p.ressources[m] = 14;
  go([16, 1, mi]);
  verif('refusé à 14 de magie', !ici().length);
  p.ressources[m] = 100;
  go([16, 1, mi]);
  verif('posé pour 15 de magie', ici().length === 1 && p.ressources[m] === 85 && p.nbBatiments[A] === 1);
  go([17, q.id, 5]);
  verif('inutilisable pendant le chantier', p.ressources[m] === 85);
  go([16, 1, c[0]]);
  verif('un seul par joueur', ici().length === 1 && p.ressources[m] === 85);
  for (let k = 0; k < 55; k++) {
    go();
  }
  for (let k = 0; k < 3; k++) {
    S.batiments.push({ id: 9e5 + k, type: 0, c: q.bord[0], proprio: q.id, niv: 1, pret: 0, cd: 0, paye: {} });
  }
  q.nbBatiments[0] += 3;
  const plancher = () => Math.ceil((S.max(q) * G.REGLES.mauditMin) / 100);
  q.troupes = S.max(q);
  const v = q.troupes;
  const e = go([17, q.id, 5]).find((e) => e.t === 'maudit');
  verif(
    '5 de magie = 5K troupes',
    e && e.troupes === 50000 && e.n === 5 && p.ressources[m] === 80 && q.troupes < v - 45000,
    v / 1e4 + 'K → ' + q.troupes / 1e4 + 'K',
  );
  verif('le pays nous en veut', q.relations[1] < 0);
  q.troupes = plancher() + 25000;
  const f = go([17, q.id, 80]).find((e) => e.t === 'maudit');
  verif(
    'pas de magie gaspillée près du minimum',
    f.n === 3 && f.troupes === 25000 && p.ressources[m] === 77,
    f.n + ' de magie pour ' + f.troupes / 1e4 + 'K',
  );
  const av = p.ressources[m];
  q.troupes = S.max(q);
  go([17, 1, 5]);
  go([17, 0, 5]);
  go([17, q.id, 0]);
  go([17, q.id, -5]);
  go([17, 99999, 5]);
  verif('cibles et montants invalides refusés', p.ressources[m] === av);
  p.ressources[m] = 500;
  {
    q.troupes = S.max(q);
    const M0 = S.max(q);
    const pl = plancher();
    const g = go([17, q.id, 1e6]).find((e) => e.t === 'maudit');
    verif(
      "« Tout » descend juste à 10 % du maximum, d'un coup",
      g.troupes === M0 - pl,
      (M0 - g.troupes) / 1e4 + 'K restants sur ' + M0 / 1e4 + 'K pour ' + g.n + ' de magie',
    );
    const r = p.ressources[m];
    q.troupes = plancher();
    go([17, q.id, 5]);
    verif('au minimum : refusé, rien de dépensé', p.ressources[m] === r);
    q.troupes = plancher() >> 1;
    go([17, q.id, 5]);
    verif('en dessous du minimum : refusé aussi', p.ressources[m] === r && q.troupes > 0);
    p.ressources[m] = 7;
    q.troupes = S.max(q);
    const h = go([17, q.id, 1e6]).find((e) => e.t === 'maudit');
    verif("limité par la magie qu'on a", h.n === 7 && h.troupes === 70000 && !p.ressources[m]);
  }
  p.ressources[m] = 50;
  p.allies.set(q.id, S.tour + 999);
  q.allies.set(1, S.tour + 999);
  go([17, q.id, 5]);
  verif('jamais sur un allié', p.ressources[m] === 50);
  p.allies.clear();
  q.allies.clear();
  q.troupes = 0;
  for (let k = 0; k < 30; k++) {
    go();
  }
  verif('à 0 troupe le pays continue sans bug', Number.isFinite(q.troupes) && Number.isFinite(S.empreinte()));
  const s = ici()[0];
  S.missiles.push({
    id: 1e6,
    proprio: q.id,
    type: 7,
    depart: s.c,
    c: s.c,
    t0: S.tour,
    fin: S.tour + 1,
    to: 1,
  });
  S.batiments = S.batiments.filter((b) => b.type !== 5);
  go();
  go();
  verif(
    "une bombe détruit l'autel, on peut le refaire",
    !ici().length && p.nbBatiments[A] === 0 && G.SORTS[1].prix(p) === 15,
  );
}
// Hâte : 14, 13, 12, 11 puis 10 s, commune à toutes les actions
{
  const S = partie();
  const p = S.pays[1];
  const k = G.SORTS.findIndex((s) => s.nom === 'Hâte');
  const prix = [];
  const durees = [];
  p.ressources[m] = 4;
  S.go([16, k]);
  verif('hâte refusée à 4 de magie', p.ressources[m] === 4 && !p.hate);
  for (let n = 0; n < 6; n++) {
    p.ressources[m] = 500;
    while (S.tour < p.action) {
      S.go();
    }
    S.go([16, k]);
    prix.push(500 - p.ressources[m]);
    S.go([10, 0]);
    const t = S.tour;
    while (S.tour < p.action) {
      S.go();
    }
    durees.push((S.tour - t) / 10);
  }
  verif(
    'prix et durées',
    prix.join() === '5,15,30,60,90,0' && durees.join() === '14,13,12,11,10,10',
    prix.join('-') + ' → ' + durees.join('-') + ' s',
  );
}
{
  const S = partie();
  const p = S.pays[1];
  const k = G.SORTS.findIndex((s) => s.nom === 'Hâte');
  p.ressources[m] = 5;
  S.go([10, 0]);
  const a = p.action;
  S.go([16, k]);
  verif("l'attente en cours raccourcit aussi", p.action === a - 10);
}
// Détruire son propre autel
{
  const S = partie();
  const p = S.pays[1];
  const A = G.AUTEL;
  const ici = (o) => S.batiments.filter((s) => s.type === A && (!o || s.proprio === o));
  const go = (...l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, 1, ++S.k, q[0], q[1] || 0, q[2] || 0, 0]));
    return S.evenements;
  };
  for (let k = 0; k < 40; k++) {
    go([1, 0, 20]);
  }
  p.ressources[m] = 100;
  verif("sans autel, l'ordre ne fait rien", !go([18]).some((e) => e.t === 'casse'));
  const c = [...S.proprio.keys()].filter((i) => S.proprio[i] === 1);
  go([16, 1, c[c.length >> 1]]);
  for (let k = 0; k < 55; k++) {
    go();
  }
  const r = p.rev;
  const mg = p.ressources[m];
  const q = S.pays.find((q) => q && q.vivant && q.sorte === 1);
  S.batiments.push({ id: 9e5, type: A, c: q.bord[0], proprio: q.id, niv: 1, pret: 0, cd: 0, paye: {} });
  q.nbBatiments[A] = 1;
  S.batiments.push({ id: 9e5 + 1, type: 0, c: p.bord[0], proprio: 1, niv: 1, pret: 0, cd: 0, paye: {} });
  p.nbBatiments[0]++;
  const e = go([18]);
  verif(
    'autel détruit, les autres bâtiments restent',
    e.some((e) => e.t === 'casse') &&
      !ici(1).length &&
      p.nbBatiments[A] === 0 &&
      ici(q.id).length === 1 &&
      S.batiments.some((s) => s.proprio === 1 && s.type === 0),
  );
  p.nbBatiments[0] = 0;
  go();
  verif("tout l'or revient aussitôt", Math.abs(p.rev - 2 * r) <= 2, r + ' → ' + p.rev);
  verif('magie non remboursée', p.ressources[m] === mg);
  S.batiments = S.batiments.filter((s) => s.id !== 9e5 + 1);
  p.ressources[m] = 15;
  go([16, 1, c[c.length >> 1]]);
  verif('on peut le reconstruire', ici(1).length === 1 && p.nbBatiments[A] === 1 && p.ressources[m] === 0);
  go([18]);
  verif('se détruit aussi pendant le chantier', !ici(1).length && p.nbBatiments[A] === 0);
}
// Deux joueurs sur la même cible au même tour : le minimum tient
{
  const S = M.creer({
    graine: 5,
    niveau: 0,
    tribus: 20,
    joueurs: [
      { nom: 'A', cle: 'a' },
      { nom: 'B', cle: 'b' },
    ],
  });
  let k = 0;
  const go = (...l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, q[0], ++k, q[1], q[2] || 0, q[3] || 0, 0]));
    return S.evenements.filter((e) => e.t === 'maudit');
  };
  go([1, 0, 332 * 1000 + 378], [2, 0, 300 * 1000 + 520]);
  while (S.phase !== 1) {
    go();
  }
  const q = S.pays.find((q) => q && q.vivant && q.sorte === 1);
  for (const i of [1, 2]) {
    S.pays[i].ressources[m] = 300;
    go([i, 16, 1, S.pays[i].bord[0]]);
  }
  for (let j = 0; j < 55; j++) {
    go();
  }
  q.troupes = S.max(q);
  const v = q.troupes;
  const pl = Math.ceil((v * G.REGLES.mauditMin) / 100);
  const e = go([1, 17, q.id, 1], [2, 17, q.id, 200], [1, 17, q.id, 200]);
  verif(
    'à deux, jamais sous 10 %',
    e.length === 2 && e.reduce((s, e) => s + e.troupes, 0) === v - pl,
    e.map((e) => 'joueur ' + e.p + ' : ' + e.troupes / 1e4 + 'K').join(', '),
  );
}
// Malus d'or : deux parties identiques, l'une avec un autel, comparées source par source
{
  const A = G.AUTEL;
  const un = () => {
    const S = partie();
    S.pays[1].or = 0;
    return S;
  };
  const avec = (f) => {
    const r = [];
    for (const n of [0, 1]) {
      const S = un();
      const p = S.pays[1];
      p.nbBatiments[A] = n;
      r.push(f(S, p));
    }
    return r;
  };
  const moitie = (nom, [a, b]) => verif('−50 % : ' + nom, a > 0 && Math.abs(b - a / 2) <= 1, a + ' → ' + b);
  moitie(
    'revenu fixe',
    avec((S, p) => {
      S.go();
      return p.or;
    }),
  );
  moitie(
    'chiffre affiché',
    avec((S, p) => {
      S.go();
      return p.rev;
    }),
  );
  moitie(
    'mine',
    avec((S, p) => {
      let t = 0;
      for (let k = 0; k < 400; k++) {
        const v = p.or;
        const [q, n] = G.ACTIONS[0].effet(S, p);
        if (q === 'or') {
          if (p.or - v !== n) {
            throw Error('montant affiché faux');
          }
          t += n;
        } else if (p.or !== v) {
          throw Error('or faux');
        }
      }
      return t;
    }),
  );
  moitie(
    'train',
    avec((S, p) => {
      S.go();
      const v = p.or;
      const c = p.bord[0];
      S.batiments.push({ id: 8e5, type: 0, c, proprio: 1, niv: 1, pret: 0, cd: 0, paye: {} });
      S.trains.push({ a: c, b: c, l: [], n: 0, t0: S.tour, fin: S.tour + 1, proprio: 1 });
      S.go();
      const e = S.evenements.find((e) => e.t === 'train' && e.p === 1);
      if (e.or !== p.or - v - p.rev) {
        throw Error('affichage train');
      }
      return e.or;
    }),
  );
  moitie(
    'commerce, vendeur',
    avec((S) => {
      S.cargos.push({
        id: 9,
        proprio: 1,
        to: 2,
        ch: [S.proprio.findIndex((v, i) => M.mer[i])],
        k: 5,
        or: 40000,
      });
      S.pas([]);
      return S.evenements.find((e) => e.t === 'commerce').or;
    }),
  );
  moitie(
    'commerce, acheteur',
    avec((S) => {
      S.cargos.push({
        id: 9,
        proprio: 2,
        to: 1,
        ch: [S.proprio.findIndex((v, i) => M.mer[i])],
        k: 5,
        or: 40000,
      });
      S.pas([]);
      return S.evenements.find((e) => e.t === 'commerce').or2;
    }),
  );
  moitie(
    "trésor d'un pays éliminé",
    avec((S, p) => {
      const n = p.nbBatiments[A];
      for (let k = 0; k < 900; k++) {
        p.troupes = S.max(p);
        p.nbBatiments[A] = n;
        const x = k % 10 ? 0 : S.pays.findIndex((q) => q && q.vivant && q.id > 1 && S.touche(1, q.id));
        if (x > 0) {
          S.pays[x].troupes = 0;
          S.pays[x].or = 500000;
        }
        S.pas([[S.tour + 1, 1, ++S.k, 1, x > 0 ? x : 0, x > 0 ? 60 : 10, 0]]);
        const e = S.evenements.find((e) => e.t === 'mort' && e.p === 1 && e.or > 9e4);
        if (e) {
          return e.or;
        }
        S.evenements = [];
      }
      return 0;
    }),
  );
  const S = un();
  const p = S.pays[1];
  const g = [0, 1].map((n) => {
    p.nbBatiments[A] = n;
    p.troupes = S.max(p) >> 1;
    S.go();
    return p.gain;
  });
  verif('plus de bonus de troupes', Math.abs(g[0] - g[1]) <= 1, g.join(' = '));
}
const deux = () => {
  const S = partie();
  const h = [];
  S.pays[1].ressources[m] = 400;
  const go = (l) => {
    S.evenements = [];
    S.pas(l.map((q) => [S.tour + 1, 1, ++S.k, q[0], q[1] || 0, q[2] || 0, 0]));
  };
  for (let k = 0; k < 500; k++) {
    go(
      k % 160 === 3
        ? [[10, x]]
        : k === 40
          ? [[16, 1, S.pays[1].bord[0]]]
          : k === 460
            ? [[18]]
            : k > 100 && k % 7 === 0
              ? [[17, 2 + (k % 60), 1 + (k % 9)]]
              : [],
    );
    if (k === 499) {
      h.push('magie ' + S.pays[1].ressources[m]);
    }
    if (k % 100 === 0) {
      h.push(S.empreinte());
    }
  }
  return h.join();
};
{
  const a = deux();
  verif(
    'identique chez tout le monde, avec malédictions',
    a === deux(),
    a.split(',').pop() + ' (400 au départ)',
  );
}
