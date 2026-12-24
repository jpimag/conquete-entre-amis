// Poison (30 s sans gagner de troupes) et rayon laser (une bande de carte devient de l'eau)
import { G, M, verif } from '../outils/moteur.js';

const W = 1000;
const H = 574;
const L2 = G.REGLES.laser.largeur >> 1;
const PO = G.SORTS.findIndex((s) => s.pays);
const LA = G.SORTS.findIndex((s) => s.laser);
function partie(T, niveau = 1) {
  const S = M.creer({
    graine: 5,
    niveau,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a' },
      { nom: 'B', cle: 'b' },
    ],
  });
  S.log = [];
  S.go = (...l) => {
    S.evenements = [];
    const o = l.map((q) => [S.tour + 1, q[0], S.log.length + 1, q[1], q[2] || 0, q[3] || 0, q[4] || 0]);
    S.log.push(...o);
    S.pas(o);
    return S.evenements;
  };
  S.go([1, 0, 332 * W + 378], [2, 0, ((31.6 * 13.5) | 0) * W + ((20.5 * 13.5) | 0)]);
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
// tout ce qui est compté doit correspondre à la carte
function sain(S) {
  const n = S.pays.map(() => 0);
  let t = 0;
  let ro = 0;
  let mal = '';
  for (let i = 0; i < W * H; i++) {
    n[S.proprio[i]]++;
    if (S.terre[i]) {
      t++;
    } else if (S.proprio[i]) {
      mal = 'eau possédée';
    }
    if (S.radio[i]) {
      if (!S.terre[i]) {
        mal = "radio sur l'eau";
      }
    }
    if (S.minerais[i]) {
      ro++;
      if (!S.terre[i]) {
        mal = "minerai sur l'eau";
      }
    }
    const c =
      S.terre[i] &&
      [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W].some(
        (k) => k >= 0 && k < W * H && S.mer[k],
      )
        ? 1
        : 0;
    if (c !== S.cote[i]) {
      mal = 'côte fausse';
    }
  }
  for (const p of S.pays) {
    if (p && (p.cases !== n[p.id] || p.vivant !== p.cases > 0)) {
      mal = 'compte de ' + p.nom;
    }
  }
  for (const s of S.batiments) {
    if (!S.terre[s.c] || S.proprio[s.c] !== s.proprio) {
      mal = "bâtiment dans l'eau";
    }
  }
  if (t !== S.nbTerre) {
    mal = 'nTerre';
  }
  if (ro !== S.nbMinerais) {
    mal = 'nRoc';
  }
  return mal;
}
{
  const S = partie(700);
  const A = S.pays[1];
  const B = S.pays[2];
  const bot = S.pays.find((q) => q && q.vivant && q.sorte === 1);
  A.ressources[4] = 199;
  S.go([1, 16, PO, 2]);
  verif('poison refusé à 199 de magie', !B.poison && A.ressources[4] === 199);
  A.ressources[4] = 900;
  S.go([1, 16, PO, 1]);
  S.go([1, 16, PO, 0]);
  S.go([1, 16, PO, 99999]);
  S.go([1, 16, PO, -1]);
  A.allies.set(bot.id, S.tour + 999);
  bot.allies.set(1, S.tour + 999);
  S.go([1, 16, PO, bot.id]);
  verif("refusé sur soi, un allié ou n'importe quoi", A.ressources[4] === 900);
  A.allies.clear();
  bot.allies.clear();
  S.fige = 1;
  S.attaques = [];
  const temoin = S.copie();
  B.troupes = temoin.pays[2].troupes = 20000;
  const e = S.go([1, 16, PO, 2]);
  temoin.pas([]);
  verif(
    'empoisonné pour 200 de magie',
    A.ressources[4] === 700 && e.some((e) => e.t === 'poison' && e.to === 2),
  );
  S.go([1, 16, PO, 2]);
  temoin.pas([]);
  verif('pas deux fois en même temps', A.ressources[4] === 700);
  let max = 0;
  for (let i = 0; i < 290; i++) {
    S.go();
    temoin.pas([]);
    max = Math.max(max, B.troupes);
  }
  verif(
    'aucune troupe gagnée pendant 30 s',
    max <= 20000,
    `${max / 1e4}K, sans poison ${(temoin.pays[2].troupes / 1e4).toFixed(1)}K`,
  );
  const bt = B.troupes;
  A.allies.set(2, S.tour + 999);
  B.allies.set(1, S.tour + 999);
  S.go([1, 8, 2, 50]);
  verif('ne peut pas recevoir de troupes', B.troupes === bt);
  while (S.tour < B.poison) {
    S.go();
  }
  const b0 = B.troupes;
  for (let i = 0; i < 20; i++) {
    S.go();
  }
  verif('puis elles repoussent', B.troupes > b0);
  A.allies.clear();
  B.allies.clear();
  S.go([1, 16, PO, bot.id]);
  verif('marche aussi sur un bot, qui nous en veut', bot.poison > S.tour && bot.relations[1] < -90);
}
{
  const S = partie(900);
  const A = S.pays[1];
  const b = A.cadre;
  const X = (b[0] + b[2]) >> 1;
  const n0 = A.cases;
  const T0 = S.total();
  verif('carte saine avant', !sain(S), sain(S));
  const seche = [];
  for (let y = 0; y < H; y++) {
    for (let x = X - L2; x <= X + L2; x++) {
      if (S.terre[y * W + x]) {
        seche.push(y * W + x);
      }
    }
  }
  A.ressources[1] = 19;
  S.go([1, 16, LA, X]);
  verif('laser refusé à 19 diamants', !S.lasers.length && A.ressources[1] === 19);
  A.ressources[1] = 60;
  S.go([1, 16, LA, -1]);
  S.go([1, 16, LA, W]);
  verif('refusé hors de la carte', A.ressources[1] === 60);
  const copie = S.copie();
  const vrais = S.nbTerre;
  const e = S.go([1, 16, LA, X]);
  verif('tiré pour 20 diamants', A.ressources[1] === 40 && e.some((e) => e.t === 'laser' && e.x === X));
  const lignes = [];
  let pire = 0;
  let k = 0;
  let fini = 0;
  while (k++ < 40 && !fini) {
    lignes.push(S.lasers[0] ? S.lasers[0].l : H);
    const t = performance.now();
    fini = S.go().some((e) => e.t === 'rase');
    pire = Math.max(pire, performance.now() - t);
  }
  verif(
    'il descend du haut en bas en 2 s',
    lignes[0] > 0 && lignes[0] < 60 && lignes.every((v, i) => !i || v > lignes[i - 1]) && k >= 18 && k <= 21,
    lignes.filter((_, i) => i % 5 === 0).join(' → ') + ' → ' + H,
  );
  verif(
    "tout est devenu de l'eau",
    seche.every((i) => !S.terre[i] && S.mer[i] && !S.proprio[i]),
    seche.length + ' cases',
  );
  verif('carte saine après', !sain(S), sain(S) + ' pire tour ' + pire.toFixed(0) + ' ms');
  verif('mes terres aussi', A.cases < n0, n0 + ' → ' + A.cases);
  verif('le total des terres baisse', S.total() < T0 - seche.length * 0.9, T0 + ' → ' + S.total());
  for (let i = 0; i < 900; i++) {
    S.go();
  }
  verif(
    "90 s plus tard, personne n'a repris la mer",
    seche.every((i) => !S.terre[i] && !S.proprio[i]) && !sain(S),
    sain(S),
  );
  verif("la copie d'avant n'a pas bougé", copie.nbTerre === vrais && seche.every((i) => copie.terre[i]));
  const g = seche[seche.length >> 1];
  S.go([1, 1, 0, 30, g]);
  S.go([1, 3, 0, g]);
  verif('impossible de bâtir ou conquérir la mer', !S.proprio[g] && !S.batiments.some((s) => s.c === g));
  // une copie prise après le laser, et la partie rejouée depuis le début
  const F = S.copie();
  let ok = true;
  for (let i = 0; i < 300; i++) {
    S.go();
    F.evenements = [];
    F.pas([]);
    if (S.empreinte() !== F.empreinte()) {
      ok = false;
    }
  }
  verif('la copie rejoue pareil après un laser', ok);
  const Z = M.creer({
    graine: 5,
    niveau: 1,
    tribus: 100,
    joueurs: [
      { nom: 'A', cle: 'a' },
      { nom: 'B', cle: 'b' },
    ],
  });
  verif(
    'une nouvelle partie retrouve toute la carte',
    seche.every((i) => Z.terre[i]) && Z.nbTerre > S.nbTerre,
    Z.nbTerre + ' cases',
  );
}
// identique chez tout le monde : deux parties avec les mêmes ordres, plusieurs lasers à la fois, bots en guerre et bateaux
{
  const jeu = () => {
    const S = partie(600, 2);
    const h = [];
    for (const i of [1, 2]) {
      S.pays[i].ressources[1] = 200;
      S.pays[i].ressources[4] = 900;
    }
    for (let t = 0; t < 500; t++) {
      const l = [];
      if (t % 60 === 5) {
        l.push([1, 16, LA, (t * 37) % W]);
      }
      if (t % 60 === 7) {
        l.push([2, 16, LA, (t * 53 + 200) % W]);
      }
      if (t === 90) {
        l.push([1, 16, PO, 2]);
      }
      S.go(...l);
      h.push(S.empreinte());
    }
    return [h, S];
  };
  const [a, S] = jeu();
  const [b] = jeu();
  verif('identique chez tout le monde', a.join() === b.join(), S.nbTerre + ' cases restantes');
  verif('carte saine après une pluie de lasers', !sain(S), sain(S));
}
// raser toute l'Europe ne plante pas
{
  const S = partie(60);
  const A = S.pays[1];
  A.ressources[1] = 1e6;
  S.go(...Array.from({ length: 41 }, (_, k) => [1, 16, LA, Math.min(W - 1, k * 25)]));
  for (let i = 0; i < 200; i++) {
    S.go();
  }
  verif(
    'toute la carte rasée : la partie tient',
    S.nbTerre === 0 || S.phase === 2,
    'phase ' + S.phase + ', ' + S.nbTerre + ' cases',
  );
}
