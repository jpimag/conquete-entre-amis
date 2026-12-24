// Missiles : trajectoires, antimissiles, explosions
import { BAT, SAM, MIRV, R, ATOME, HYDRO } from '../regles/index.js';
import { W, d2, couvre } from './carte.js';

export function installerMissiles(jeu) {
  const { equipe, S, terre, o, P, alea, de, batA, ev, ROC, prendre, detruire, max, allies, trahir } = jeu;

  /* --- missiles --- */
  function souffle(c, r1, r2, par_, compte, force) {
    // force : 1 = bombe A, 2 = bombe H et MIRV
    const tient = (i) => (S.roc[i] && ROC[S.roc[i]].bombe >= force) || (o[i] && P[o[i]].blinde);
    jeu.cause = 'bombe';
    jeu.tueur = par_;
    couvre(c, r2 * r2, (i, d) => {
      if (!terre[i] || (d > r1 * r1 && alea() < 0.5) || tient(i)) {
        return;
      }
      const a = o[i];
      if (a) {
        compte.set(a, (compte.get(a) || 0) + 1);
      }
      if (!S.radio[i]) {
        S.radio[i] = 1;
        S.nRadio++;
        S.sale.push(i);
      }
      if (a) {
        prendre(i, 0);
      }
    });
    for (const s of S.bat.filter((s) => d2(s.c, c) <= r2 * r2 && !tient(s.c))) {
      prendre(s.c, 0);
      if (batA.has(s.c)) {
        detruire(s);
      }
    }
    jeu.cause = '';
    jeu.tueur = 0;
    S.nav = S.nav.filter((n) => d2(n.c, c) > r2 * r2);
    S.bato = S.bato.filter((b) => d2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2);
    S.com = S.com.filter((b) => d2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2);
  }
  // 35 cases au niveau 1, de plus en plus loin, jamais plus de 75
  function portee(s) {
    return 75 - 240 / (s.niv + 5);
  }
  function explose(m) {
    const avant = P.map((p) => (p ? p.n : 0));
    const compte = new Map();
    const [r1, r2] = BAT[m.type].rayon;
    const garde = (c) =>
      S.bat.find(
        (s) =>
          s.type === SAM &&
          s.pret <= S.tour &&
          s.cd <= S.tour &&
          !allies(s.o, m.o) &&
          d2(s.c, c) <= portee(s) ** 2,
      );
    if (m.type !== MIRV) {
      const s = garde(m.c);
      if (s) {
        s.cd = S.tour + Math.ceil(R.sam.recharge / s.niv);
        ev('abattu', { p: m.o, to: s.o, c: m.c });
        return;
      }
      souffle(m.c, r1, r2, m.o, compte, m.type === ATOME ? 1 : 2);
      ev('boum', { c: m.c, r: r2, p: m.o });
    } else {
      const q = P[m.to];
      if (!q || !q.vivant) {
        return;
      }
      const [a, b, c, d] = q.bb;
      let k = 0;
      let e = 0;
      const sams = S.bat.filter((s) => s.type === SAM && s.o === m.to && s.pret <= S.tour);
      while (k < 90 && e++ < 4000 && q.vivant) {
        const i = (b + de(d - b + 1)) * W + a + de(c - a + 1);
        if (o[i] !== m.to) {
          continue;
        }
        k++;
        const s = sams.find((s) => d2(s.c, i) <= portee(s) ** 2 && (s.mirv || 0) < 12 * s.niv);
        if (s) {
          s.mirv = (s.mirv || 0) + 1;
          continue;
        }
        souffle(i, r1, r2, m.o, compte, 2);
        ev('boum', { c: i, r: r2, p: m.o });
      }
      sams.forEach((s) => (s.mirv = 0));
    }
    // chaque case touchée tue 5 fois sa part de troupes ; une ogive de MIRV en tue bien plus, tant qu'il en reste plus de 3 % du maximum
    for (const [a, n] of compte) {
      const q = P[a];
      const M = max(q);
      const x = Math.max(0, 1 - n / avant[a]);
      const reste = (tr) => {
        if (m.type !== MIRV) {
          return Math.floor(tr * x * x * x * x * x);
        }
        for (let i = n * R.echelle; i > 0 && tr > 0.03 * M; i--) {
          tr -= 500 * (1 - Math.exp((-2 * (tr - 0.03 * M)) / M));
        }
        return Math.floor(tr);
      };
      if (q.vivant) {
        q.tr = reste(q.tr);
      }
      for (const l of [S.att, S.bato]) {
        for (const e of l) {
          if (e.f === a) {
            e.tr = reste(e.tr);
          }
        }
      }
      if (a !== m.o) {
        q.rel[m.o] = -100;
        if (allies(a, m.o) && !equipe && n > (m.type === HYDRO ? 250 : 37)) {
          trahir(m.o, a);
        }
      }
    }
  }
  Object.assign(jeu, { portee, explose });
}
