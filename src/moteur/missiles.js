// Missiles : trajectoires, antimissiles, explosions
import { BATIMENTS, SAM, MIRV, REGLES, ATOME, HYDRO } from '../regles/index.js';
import { LARGEUR, distance2, couvre } from './carte.js';

export function installerMissiles(jeu) {
  const {
    equipe,
    partie,
    terre,
    proprio,
    pays,
    alea,
    tirer,
    batimentSur,
    annoncer,
    COUCHES,
    prendre,
    detruire,
    max,
    allies,
    trahir,
  } = jeu;

  /* --- missiles --- */
  function souffle(c, r1, r2, par_, compte, force) {
    // force : 1 = bombe A, 2 = bombe H et MIRV
    const tient = (i) =>
      (partie.minerais[i] && COUCHES[partie.minerais[i]].bombe >= force) ||
      (proprio[i] && pays[proprio[i]].blinde);
    jeu.cause = 'bombe';
    jeu.tueur = par_;
    couvre(c, r2 * r2, (i, d) => {
      if (!terre[i] || (d > r1 * r1 && alea() < 0.5) || tient(i)) {
        return;
      }
      const a = proprio[i];
      if (a) {
        compte.set(a, (compte.get(a) || 0) + 1);
      }
      if (!partie.radio[i]) {
        partie.radio[i] = 1;
        partie.nbRadio++;
        partie.casesModifiees.push(i);
      }
      if (a) {
        prendre(i, 0);
      }
    });
    for (const s of partie.batiments.filter((s) => distance2(s.c, c) <= r2 * r2 && !tient(s.c))) {
      prendre(s.c, 0);
      if (batimentSur.has(s.c)) {
        detruire(s);
      }
    }
    jeu.cause = '';
    jeu.tueur = 0;
    partie.navires = partie.navires.filter((n) => distance2(n.c, c) > r2 * r2);
    partie.bateaux = partie.bateaux.filter(
      (b) => distance2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2,
    );
    partie.cargos = partie.cargos.filter(
      (b) => distance2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2,
    );
  }
  // 35 cases au niveau 1, de plus en plus loin, jamais plus de 75
  function portee(s) {
    return 75 - 240 / (s.niv + 5);
  }
  function explose(m) {
    const avant = pays.map((p) => (p ? p.cases : 0));
    const compte = new Map();
    const [r1, r2] = BATIMENTS[m.type].rayon;
    const garde = (c) =>
      partie.batiments.find(
        (s) =>
          s.type === SAM &&
          s.pret <= partie.tour &&
          s.cd <= partie.tour &&
          !allies(s.proprio, m.proprio) &&
          distance2(s.c, c) <= portee(s) ** 2,
      );
    if (m.type !== MIRV) {
      const s = garde(m.c);
      if (s) {
        s.cd = partie.tour + Math.ceil(REGLES.sam.recharge / s.niv);
        annoncer('abattu', { p: m.proprio, to: s.proprio, c: m.c });
        return;
      }
      souffle(m.c, r1, r2, m.proprio, compte, m.type === ATOME ? 1 : 2);
      annoncer('boum', { c: m.c, r: r2, p: m.proprio });
    } else {
      const q = pays[m.to];
      if (!q || !q.vivant) {
        return;
      }
      const [a, b, c, d] = q.cadre;
      let k = 0;
      let e = 0;
      const sams = partie.batiments.filter(
        (s) => s.type === SAM && s.proprio === m.to && s.pret <= partie.tour,
      );
      while (k < 90 && e++ < 4000 && q.vivant) {
        const i = (b + tirer(d - b + 1)) * LARGEUR + a + tirer(c - a + 1);
        if (proprio[i] !== m.to) {
          continue;
        }
        k++;
        const s = sams.find((s) => distance2(s.c, i) <= portee(s) ** 2 && (s.mirv || 0) < 12 * s.niv);
        if (s) {
          s.mirv = (s.mirv || 0) + 1;
          continue;
        }
        souffle(i, r1, r2, m.proprio, compte, 2);
        annoncer('boum', { c: i, r: r2, p: m.proprio });
      }
      sams.forEach((s) => (s.mirv = 0));
    }
    // chaque case touchée tue 5 fois sa part de troupes ; une ogive de MIRV en tue bien plus, tant qu'il en reste plus de 3 % du maximum
    for (const [a, n] of compte) {
      const q = pays[a];
      const M = max(q);
      const x = Math.max(0, 1 - n / avant[a]);
      const reste = (tr) => {
        if (m.type !== MIRV) {
          return Math.floor(tr * x * x * x * x * x);
        }
        for (let i = n * REGLES.echelle; i > 0 && tr > 0.03 * M; i--) {
          tr -= 500 * (1 - Math.exp((-2 * (tr - 0.03 * M)) / M));
        }
        return Math.floor(tr);
      };
      if (q.vivant) {
        q.troupes = reste(q.troupes);
      }
      for (const l of [partie.attaques, partie.bateaux]) {
        for (const e of l) {
          if (e.f === a) {
            e.troupes = reste(e.troupes);
          }
        }
      }
      if (a !== m.proprio) {
        q.relations[m.proprio] = -100;
        if (allies(a, m.proprio) && !equipe && n > (m.type === HYDRO ? 250 : 37)) {
          trahir(m.proprio, a);
        }
      }
    }
  }
  Object.assign(jeu, { portee, explose });
}
