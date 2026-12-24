// Déroulement d'un tour de jeu
import { orNet, R } from '../regles/index.js';
import { W, N, fleuve, HUM, TRI } from './carte.js';

export function installerTour(jeu) {
  const {
    joueurs,
    S,
    terre,
    o,
    P,
    L,
    de,
    ev,
    poser,
    NP,
    max,
    pousse,
    revenu,
    avancer,
    explose,
    regner,
    couler,
    penser,
    encercles,
    marine,
    nettoyer,
    caseTerre,
    tempeter,
    raser,
    ordre,
  } = jeu;

  /* --- un tour de jeu --- */
  S.pas = (ordres) => {
    S.tour++;
    for (const e of ordres) {
      ordre(e[1], e[3], e[4], e[5], e[6]);
    }
    if (S.phase === 2) {
      return;
    }
    if (S.phase === 0) {
      if (S.tour < S.finChoix) {
        return;
      }
      for (const p of P) {
        if (p && p.sorte === HUM && p.depart === undefined) {
          let c;
          do {
            c = de(N);
          } while (!terre[c] || fleuve[c] || o[c]);
          poser(p, c);
        }
      }
      S.phase = 1;
      S.debut = S.tour;
      {
        const c = caseTerre();
        S.temp = {
          x: (c % W) * 100,
          y: ((c / W) | 0) * 100,
          vx: 0,
          vy: 0,
          but: caseTerre(),
          f: 0,
          r: 0,
          v: 0,
          g: 1,
          gros: 0,
        };
      }
      ev('debut', {});
      return;
    }
    const T = S.tour;
    for (let i = 1; i < NP; i++) {
      const p = P[i];
      if (!p.vivant) {
        continue;
      }
      const m = max(p);
      p.gain = pousse(p, m);
      if (p.poison > T && p.gain > 0) {
        p.gain = 0;
      }
      p.cap = m;
      p.tr = Math.max(0, p.tr + p.gain);
      p.rev = orNet(p, revenu(p));
      p.or += p.rev;
      if (p.testeur && !p.absent) {
        p.or = R.orTesteur;
      }
      if ((T + i) % 10 === 0) {
        p.moy += (p.var - p.moy) / 25;
        p.var = 0;
      }
    }
    if (S.songe) {
      jeu.hanter();
    }
    tempeter();
    if (S.nets.length) {
      nettoyer();
    }
    for (const a of S.att) {
      if (!a.fin) {
        avancer(a);
      }
    }
    S.att = S.att.filter((a) => !a.fin && P[a.f].vivant);
    for (let i = 1; i <= joueurs.length; i++) {
      if (P[i].dimFin === T) {
        ev('retour', { p: P[i].dimPar, to: i });
      }
    }
    marine();
    if (S.coulees.length) {
      couler();
    }
    if (S.lasers.length) {
      raser();
    }
    for (const m of S.mis) {
      if (T >= m.fin) {
        explose(m);
        m.ok = 1;
      }
    }
    S.mis = S.mis.filter((m) => !m.ok);
    for (let i = 1; i < NP; i++) {
      const p = P[i];
      if (!p.vivant) {
        continue;
      }
      if (p.sorte !== HUM || p.absent) {
        if (!S.fige && (T + i * 7) % (p.sorte === TRI ? 20 : L.reflexe) === 0) {
          penser(p);
        }
      }
      if ((T + i) % 20 === 0 && p.vivant && p.bord.length && (p.perdu || p.n < 3000)) {
        p.perdu = 0;
        encercles(p);
      }
      if ((T + i) % 100 === 0) {
        for (let k = 1; k < NP; k++) {
          if (p.rel[k]) {
            p.rel[k] += p.rel[k] > 0 ? -1 : p.rel[k] < -60 ? 1 : 2;
          }
        }
      }
      if ((T + i) % 5 === 0) {
        for (const [a, f] of p.dem) {
          if (T > f) {
            p.dem.delete(a);
          }
        }
        for (const [a, f] of p.ally) {
          if (T > f) {
            p.ally.delete(a);
            P[a].ally.delete(i);
            p.renouv.delete(a);
            P[a].renouv.delete(i);
            ev('fini', { a: i, b: a });
          } else if (i < a && f - T <= 300 && f - T > 295) {
            ev('bientot', { a: i, b: a });
          }
        }
      }
    }
    if (T % 10 === 0) {
      regner();
    }
  };
}
