// Tempête : force, mélange, malus, casse, comptes justes, même résultat chez tout le monde
import { G, M, MAPGEO, verif } from '../outils/moteur.js';

const W = MAPGEO.W;
const HU = 332 * 1000 + 378;
function partie(T, g = 5) {
  const S = M.creer({ graine: g, niveau: 1, tribus: 100, joueurs: [{ nom: 'A', cle: 'a' }] });
  S.go = (n = 1) => {
    for (let i = 0; i < n; i++) {
      S.evenements = [];
      S.pas([]);
    }
    return S.evenements;
  };
  S.pas([[1, 1, 1, 0, HU, 0, 0]]);
  while (S.phase !== 1) {
    S.go();
  }
  S.pas([[S.tour + 1, 1, 2, 12, 1, 0, 0]]);
  S.go(T);
  return S;
}
function comptes(S) {
  const n = Array(S.pays.length).fill(0);
  const mal = [];
  for (let i = 0; i < S.proprio.length; i++) {
    n[S.proprio[i]]++;
  }
  let bords = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    const p = S.proprio[i];
    if (!p) {
      continue;
    }
    const x = i % W;
    if (
      (x && S.proprio[i - 1] !== p) ||
      (x < W - 1 && S.proprio[i + 1] !== p) ||
      (i >= W && S.proprio[i - W] !== p) ||
      (i + W < S.proprio.length && S.proprio[i + W] !== p)
    ) {
      bords++;
    }
  }
  for (const p of S.pays) {
    if (!p || !p.vivant) {
      continue;
    }
    bords -= p.bord.length;
    if (n[p.id] !== p.cases) {
      mal.push('n ' + p.nom);
    }
    if (new Set(p.bord).size !== p.bord.length) {
      mal.push('doublon');
    }
    const nb = G.BATIMENTS.map(() => 0);
    for (const s of S.batiments) {
      if (s.proprio === p.id) {
        nb[s.type] += s.niv;
      }
    }
    if (nb.join() !== p.nbBatiments.join()) {
      mal.push('nb ' + p.nom);
    }
  }
  if (bords) {
    mal.push('frontières ' + bords);
  }
  for (const s of S.batiments) {
    if (S.proprio[s.c] !== s.proprio) {
      mal.push('bâtiment');
    }
  }
  return mal;
}
{
  const S = partie(0);
  const f = [];
  let avance = 0;
  let sx = S.tempete.x;
  let sy = S.tempete.y;
  let saut = 0;
  for (let i = 1; i <= 1500; i++) {
    S.go();
    const d = Math.hypot(S.tempete.x - sx, S.tempete.y - sy);
    sx = S.tempete.x;
    sy = S.tempete.y;
    saut = Math.max(saut, d);
    avance += d;
    if (i % 300 === 0) {
      f.push(S.tempete.f);
    }
  }
  verif(
    "de plus en plus forte jusqu'à 2 min, puis stable",
    f[0] < f[1] && f[1] < f[2] && f[2] < f[3] && f[3] === 100 && f[4] === 100,
    f.join(' → ') + ' %',
  );
  verif(
    'elle se promène sans sauter',
    avance > 50000 && saut < 130,
    Math.round(avance / 100) + ' cases parcourues',
  );
  const c = comptes(S);
  verif('comptes justes après 2 min 30', !c.length, c.slice(0, 3).join());
}
// posée sur la frontière de deux pays
function dessus(S, c, f = 100) {
  S.debut = S.tour - Math.ceil(((f - 10) * G.REGLES.tempete.monte) / 90);
  Object.assign(S.tempete, { x: (c % W) * 100, y: ((c / W) | 0) * 100, vx: 0, vy: 0, but: c });
}
{
  const S = partie(900);
  const A = S.pays.filter((p) => p && p.vivant).sort((a, b) => b.cases - a.cases)[0];
  const c = A.bord.find((i) => S.proprio[i + 1] && S.proprio[i + 1] !== A.id) || A.bord[0];
  const morceaux = () => {
    let m = 0;
    for (let y = -20; y <= 20; y++) {
      for (let x = -20; x < 20; x++) {
        const i = c + y * W + x;
        if (S.proprio[i] !== S.proprio[i + 1]) {
          m++;
        }
      }
    }
    return m;
  };
  const m0 = morceaux();
  for (let k = 0; k < 50; k++) {
    dessus(S, c);
    S.go();
  }
  const m1 = morceaux();
  verif('elle éparpille les territoires', m1 > m0 * 4, m0 + ' limites → ' + m1);
  const k = comptes(S);
  verif('comptes justes sous la tempête', !k.length, k.slice(0, 3).join());
  const n = new Map();
  for (let y = -25; y <= 25; y++) {
    for (let x = -25; x <= 25; x++) {
      if (x * x + y * y <= 625) {
        const p = S.proprio[c + y * W + x];
        if (p) {
          n.set(p, (n.get(p) || 0) + 1);
        }
      }
    }
  }
  const plus = [...n].sort((a, b) => b[1] - a[1])[0][0];
  verif('le malus est pour le pays le plus couvert', S.tempete.v === plus, S.pays[plus].nom);
  const loin = HU;
  const poussieres = () => {
    let n = 0;
    for (const v of S.radio) {
      if (v === 2) {
        n++;
      }
    }
    return n;
  };
  for (let k = 0; k < 45; k++) {
    dessus(S, loin);
    S.attaques.length = 0;
    S.go();
  }
  verif(
    'après son passage : des traces, comme une bombe',
    poussieres() > 150,
    poussieres() + ' cases de poussière',
  );
  let mal = 0;
  let nr = 0;
  for (let i = 0; i < S.proprio.length; i++) {
    if (S.radio[i]) {
      nr++;
      if (S.proprio[i]) {
        mal++;
      }
    }
  }
  verif(
    'traces libres et bien comptées',
    !mal && nr === S.nbRadio && !comptes(S).length,
    nr + ' = ' + S.nbRadio,
  );
}
// Un seul clic nettoie toutes les traces à portée
{
  const S = partie(700);
  const p = S.pays[1];
  p.absent = false;
  for (const q of S.pays) {
    if (q && q.id > 1 && q.vivant) {
      if (S.touche(1, q.id)) {
        q.troupes = 0;
      }
    }
  }
  const c = p.bord[p.bord.length >> 1];
  p.troupes = 3e6;
  for (let k = 0; k < 60; k++) {
    dessus(S, c);
    S.attaques.length = 0;
    S.go();
  }
  for (let k = 0; k < 45; k++) {
    dessus(S, 80 * 1000 + 850);
    S.attaques.length = 0;
    S.go();
  }
  const l = S.traces(1);
  const n0 = p.cases;
  const coul = () => {
    let n = 0;
    for (const i of l) {
      if (S.radio[i] === 2) {
        n++;
      }
    }
    return n;
  };
  const c0 = coul();
  verif('traces à portée trouvées', c0 > 40, l.length + ' cases, dont ' + c0 + ' de poussière');
  const loin = S.radio.findIndex((v, i) => !v && !S.proprio[i] && M.terre[i]);
  S.pas([[S.tour + 1, 1, 50, 20, 60, loin, 0]]);
  verif('un clic ailleurs ne lance rien', !S.nettoyages.length);
  p.troupes = 5e4;
  S.pas([[S.tour + 1, 1, 51, 20, 20, l[l.length >> 1], 0]]);
  const env = S.nettoyages[0] ? S.nettoyages[0].troupes : 0;
  let k = 0;
  let rendu = 0;
  while (S.nettoyages.length && k++ < 100) {
    S.attaques.length = 0;
    rendu = S.nettoyages[0].troupes;
    dessus(S, 80 * 1000 + 850);
    S.go();
  }
  verif(
    'un seul clic à 20 % de 5K habitants les enlève toutes',
    coul() <= c0 * 0.05 && p.cases >= n0 + c0 * 0.8 && k < 60,
    c0 + ' → ' + coul() + ' en ' + k / 10 + ' s, pays ' + n0 + ' → ' + p.cases,
  );
  verif(
    'ça coûte des troupes, le reste revient',
    env > 0 && !S.nettoyages.length && !comptes(S).length,
    'envoyé ' + env / 1e4 + 'K, reste environ ' + (rendu / 1e4).toFixed(2) + 'K',
  );
}
{
  const S = partie(500);
  const p = S.pays[1];
  const n0 = p.cases;
  let min = n0;
  for (let k = 0; k < 300; k++) {
    dessus(S, p.bord[0]);
    if (k === 50) {
      p.geante = 0;
    }
    S.attaques.length = 0;
    S.go();
    S.tempete.gros = k < 200 ? S.tour + 9 : 0;
    min = Math.min(min, p.cases);
  }
  for (let k = 0; k < 60; k++) {
    dessus(S, 80 * 1000 + 850);
    S.attaques.length = 0;
    S.go();
    min = Math.min(min, p.cases);
  }
  const record = p.maxCases;
  {
    const n1 = p.cases;
    const l = S.traces(1);
    p.absent = false;
    p.troupes = 5e6;
    S.pas([[S.tour + 1, 1, 77, 20, 80, l[0], 0]]);
    for (let k = 0; k < 120; k++) {
      dessus(S, 80 * 1000 + 850);
      S.attaques.length = 0;
      S.go();
    }
    verif(
      'ce qui est nettoyé reste acquis',
      p.cases > n1 + l.length * 0.5,
      n1 + ' → ' + p.cases + ' pour ' + l.length + ' cases à portée',
    );
  }
  verif(
    'même une géante de 20 s ne prend pas plus de la moitié du pays',
    p.vivant && min >= record / 2 - 30,
    n0 + ' → au pire ' + min + ' (record ' + record + ')',
  );
}
// Tempête géante
{
  const S = partie(1300);
  const p = S.pays[1];
  const k = G.SORTS.findIndex((s) => s.nom === 'Tempête géante');
  const o = () => S.pas([[S.tour + 1, 1, 90 + S.tour, 16, k, 0, 0]]);
  p.absent = false;
  p.ressources[4] = 19;
  o();
  verif('géante refusée à 19 de magie', !p.geante);
  p.ressources[4] = 60;
  const r0 = S.tempete.r;
  const l = [];
  o();
  l.push(S.tempete.r);
  let pire = 0;
  for (let i = 0; i < 60; i++) {
    const a = performance.now();
    S.go();
    pire = Math.max(pire, performance.now() - a);
    l.push(S.tempete.r);
  }
  const saut = Math.max(...l.map((v, i) => (i ? Math.abs(v - l[i - 1]) : 0)));
  verif(
    'diamètre ×5 pendant 3 s, avec transition',
    p.ressources[4] === 40 &&
      Math.max(...l) === r0 * 5 &&
      l.filter((v) => v === r0 * 5).length >= 29 &&
      saut <= r0 * 0.81 &&
      l.at(-1) === r0,
    l
      .slice(0, 7)
      .map((v) => Math.round(v))
      .join(' → ') +
      ' … ' +
      l
        .slice(33, 42)
        .map((v) => Math.round(v))
        .join(' → '),
  );
  verif('assez rapide', pire < 60, pire.toFixed(0) + ' ms au pire tour');
  o();
  verif('une seule fois par partie', p.ressources[4] === 40);
  verif('comptes justes après la géante', !comptes(S).length, comptes(S).slice(0, 3).join());
}
{
  const prises = (f) => {
    const S = partie(600);
    const V = S.pays.filter((p) => p && p.vivant && p.sorte === 1);
    let A;
    let d;
    for (const a of V) {
      for (const b of V) {
        if (!d && a !== b && b.cases > 600 && S.touche(a.id, b.id)) {
          A = a;
          d = b.id;
        }
      }
    }
    const D = S.pays[d];
    const n0 = D.cases;
    S.attaques.length = 0;
    A.allies.delete(d);
    D.allies.delete(A.id);
    A.troupes = 2e6;
    D.troupes = 2e5;
    S.essaiAttaque(A.id, d, 1.5e5);
    const a = S.attaques.at(-1);
    let t = 0;
    while (a && !a.fin && t++ < 400) {
      S.tempete.v = f ? d : 0;
      S.tempete.f = f;
      D.troupes = 2e5;
      S.avance(a);
    }
    return n0 - D.cases;
  };
  const x = [0, 50, 100].map(prises);
  verif(
    'plus elle est forte, plus le pays touché perd de terres',
    x[0] > 0 && x[1] > x[0] * 1.1 && x[2] > x[1] * 1.1,
    'force 0, 50, 100 % : ' + x.join(', ') + ' cases perdues',
  );
}
{
  let t = 0;
  for (let g = 5; g < 8; g++) {
    const S = partie(1500, g);
    for (const s of [...S.batiments].slice(0, 12)) {
      if (!S.batiments.includes(s)) {
        continue;
      }
      for (let k = 0; k < 60; k++) {
        dessus(S, s.c);
        S.go();
        t += S.evenements.filter((e) => e.t === 'ravage').length;
      }
    }
  }
  verif('elle casse des bâtiments', t > 4, t + ' cassés en 36 passages de 6 s');
}
{
  const S = partie(900);
  const A = S.pays.filter((p) => p && p.vivant).sort((a, b) => b.cases - a.cases)[0];
  const c = A.bord[0];
  const l = [];
  for (let y = -9; y <= 9; y++) {
    for (let x = -9; x <= 9; x++) {
      const i = c + y * W + x;
      if (S.proprio[i] === A.id) {
        if (!S.minerais[i]) {
          S.nbMinerais++;
        }
        S.minerais[i] = 3;
        l.push(i);
      }
    }
  }
  S.attaques.length = 0;
  for (let k = 0; k < 30; k++) {
    dessus(S, c);
    S.attaques.length = 0;
    S.go();
  }
  verif(
    'le diamant et la netherite ne bougent pas',
    l.filter((i) => S.proprio[i] === A.id).length >= l.length * 0.97,
    l.filter((i) => S.proprio[i] === A.id).length + ' cases sur ' + l.length,
  );
}
const deux = () => {
  const S = partie(0);
  const h = [];
  for (let i = 0; i < 15; i++) {
    S.go(100);
    h.push(S.empreinte());
  }
  return h.join();
};
verif('identique chez tout le monde', deux() === deux());
