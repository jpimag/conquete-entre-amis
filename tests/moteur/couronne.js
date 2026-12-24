// Couronne : pas de victoire immédiate, 3 minutes à tenir, coalition des bots, chute, vol par échange, équipe, même résultat chez tout le monde
import { G, M, verif } from '../outils/moteur.js';

const R = G.REGLES;
// R.victoire est abaissé ou remonté pour couronner ou faire tomber sans jouer 20 minutes
function partie(T = 1500, equipe = 0, g = 5) {
  R.victoire = 0.7;
  const S = M.creer({
    graine: g,
    niveau: 1,
    tribus: 100,
    equipe,
    joueurs: [
      { nom: 'A', cle: 'a' },
      { nom: 'B', cle: 'b' },
    ],
  });
  let q = 1;
  S.go = (n = 1) => {
    const l = [];
    for (let i = 0; i < n; i++) {
      S.evenements = [];
      S.pas([]);
      l.push(...S.evenements);
    }
    return l;
  };
  S.ordre = (j, ...o) => {
    S.evenements = [];
    S.pas([[S.tour + 1, j, ++q, ...o, 0, 0, 0].slice(0, 7)]);
    return S.evenements;
  };
  S.ordre(1, 0, 332 * 1000 + 378);
  S.ordre(2, 0, 300 * 1000 + 520);
  while (S.phase !== 1) {
    S.go();
  }
  S.pays[1].absent = S.pays[2].absent = true;
  while (S.tour - S.debut < T) {
    S.go();
  }
  S.pays[1].absent = S.pays[2].absent = false;
  return S;
}
const grand = (S) => S.pays.filter((p) => p && p.vivant).reduce((a, b) => (b.cases > a.cases ? b : a));
const part = (S, p) => p.cases / S.total();
{
  const S = partie();
  const K = grand(S);
  const amis = S.pays.filter((p) => p && p.sorte && p.vivant && p.id !== K.id).slice(0, 1)[0];
  K.allies.set(amis.id, S.tour + 3000);
  amis.allies.set(K.id, S.tour + 3000);
  R.victoire = part(S, K) * 0.6;
  const ev = S.go(10);
  const e = ev.find((e) => e.t === 'roi');
  verif(
    '70 % : couronné, mais la partie continue',
    e && e.p === K.id && S.phase === 1 && S.roi === K.id,
    K.nom,
  );
  const bots = S.pays.filter((p) => p && p.vivant && p.sorte && p.id !== K.id);
  verif(
    'tous les bots se retournent contre lui',
    bots.every((b) => b.relations[K.id] <= -99 && !b.allies.has(K.id)),
    bots.length + ' bots',
  );
  verif(
    'ils arrêtent de se battre entre eux',
    !S.attaques.some((a) => !a.fin && a.to && a.to !== K.id && a.f !== K.id && S.pays[a.f].sorte),
  );
  const t0 = S.debutRegne;
  let sur = 0;
  let autres = 0;
  const tenir = () => {
    K.troupes = Math.max(K.troupes, 3e6);
    R.victoire = part(S, K) * 0.6;
  };
  for (let k = 0; k < 700; k++) {
    tenir();
    for (const e of S.go()) {
      if (e.t === 'attaque' && e.f !== K.id && S.pays[e.f].sorte) {
        if (e.to === K.id) {
          sur++;
        } else if (e.to) {
          autres++;
        }
      }
    }
  }
  verif(
    "pendant le règne, ils n'attaquent que le Roi",
    sur > 5 && !autres,
    sur + ' attaques contre lui, ' + autres + ' entre eux',
  );
  if (K.cases > 0) {
    (() => {
      while (S.phase === 1 && S.tour - t0 < 1790) {
        tenir();
        S.go();
      }
      verif('un seul Roi du début à la fin', S.roi === K.id && S.debutRegne === t0);
      verif('toujours pas gagné à 2 min 59', S.phase === 1);
      const f = S.go(12);
      verif(
        'gagné à 3 minutes',
        S.phase === 2 && f.some((e) => e.t === 'fin') && S.gagnant === S.roi,
        (S.tour - t0) / 10 + ' s',
      );
    })();
  }
}
{
  const S = partie();
  const K = grand(S);
  R.victoire = part(S, K) * 0.6;
  S.go(300);
  R.victoire = 0.99;
  const e0 = S.go(20).some((e) => e.t === 'chute');
  verif('2 s sous le seuil : encore Roi', !e0 && S.roi > 0);
  const e = S.go(20).find((e) => e.t === 'chute');
  verif('sous le seuil 3 s : couronne perdue', !!e && !S.roi && S.phase === 1);
  R.victoire = part(S, grand(S)) * 0.6;
  S.go(10);
  verif(
    'règne suivant : compteur reparti, 15 s de moins',
    S.roi > 0 && S.tour - S.debutRegne <= 10 && S.regne() === 1650,
    S.regne() / 10 + ' s',
  );
  S.chutes = 40;
  verif("jamais moins d'une minute", S.regne() === 600);
}
{
  const S = partie();
  const A = S.pays[1];
  const K = grand(S);
  R.victoire = part(S, K) * 0.75;
  S.go(30);
  const roi = S.roi;
  if (roi === 1) {
    console.log('      A est déjà Roi, vol non testé');
  } else {
    A.or = R.echange;
    const n = S.pays[roi].cases;
    S.ordre(1, 19, roi);
    const ev = S.go(10);
    verif(
      '« Changer de pays » vole la couronne',
      S.roi === 1 &&
        ev.concat(S.evenements).some((e) => e.t === 'roi' && e.p === 1) &&
        S.tour - S.debutRegne <= 10,
      n + ' cases',
    );
  }
}
{
  const S = partie(1500, 1);
  const h = [S.pays[1], S.pays[2]].filter((p) => p.vivant);
  const s = h.reduce((a, p) => a + p.cases, 0) / S.total();
  const g = grand(S);
  if (g.sorte) {
    g.absentTest = 1;
  }
  R.victoire = s * 0.95;
  const max =
    S.pays.filter((p) => p && p.vivant && p.sorte).reduce((a, p) => Math.max(a, p.cases), 0) / S.total();
  S.go(10);
  verif(
    "en équipe, les terres s'additionnent",
    h.length === 2 && (S.roi === 1 || S.roi === 2) && S.estRoi(1) && S.estRoi(2),
    `équipe ${(s * 100).toFixed(1)} %, plus gros bot ${(max * 100).toFixed(1)} %`,
  );
  verif(
    "les bots visent toute l'équipe",
    S.pays
      .filter((p) => p && p.vivant && p.sorte)
      .every((b) => b.relations[1] <= -99 && b.relations[2] <= -99),
  );
}
{
  const f = () => {
    const S = partie(900);
    R.victoire = part(S, grand(S)) * 0.6;
    S.go(400);
    const c = S.copie();
    if (c.roi !== S.roi || c.regne() !== S.regne()) {
      return 'copie';
    }
    return S.empreinte();
  };
  const a = f();
  const b = f();
  verif('identique chez tout le monde', a === b && a !== 'copie', a);
}
