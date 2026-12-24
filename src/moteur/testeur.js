// Outils du mode testeur
import { OUTIL, R, ATOME, MIRV } from '../regles/index.js';
import { W, N, HUM, v4, couvre } from './carte.js';
import { borne, ent } from '../commun/nombres.js';

export function installerTesteur(jeu) {
  const { S, terre, o, P, ev, NP, prendre, max, allies, touche, attaquer, vu, file, allier, echanger } = jeu;

  /* --- panneau testeur : ordre 23, ignoré pour un joueur qui n'est pas testeur --- */
  // donne à q cette part des terres : il grandit depuis ses frontières (les autres vrais joueurs en dernier), ou ne garde que le tour de son centre
  function etendre(q, pct) {
    const but = borne(Math.round(((S.nTerre - S.nRadio) * pct) / 100), 1, Math.max(1, S.nTerre - 1));
    jeu.marque++;
    let a = 0;
    let z = 0;
    const voir = (n) => {
      if (vu[n] !== jeu.marque && terre[n]) {
        vu[n] = jeu.marque;
        file[z++] = n;
      }
    };
    if (q.n < but) {
      const ami = (i) => o[i] !== q.id && o[i] && P[o[i]].sorte === HUM;
      for (const i of [...q.bord]) {
        voir(i);
      }
      while (a < z && q.n < but) {
        const i = file[a++];
        if (ami(i)) {
          continue;
        }
        prendre(i, q.id);
        v4(i, voir);
      }
      for (const tous of [0, 1]) {
        for (let i = 0; i < N && q.n < but; i++) {
          if (terre[i] && (tous || !ami(i))) {
            prendre(i, q.id);
          }
        }
      }
      return;
    }
    const X = (q.bb[0] + q.bb[2]) / 2;
    const Y = (q.bb[1] + q.bb[3]) / 2;
    let c = -1;
    let m = 1e9;
    for (let i = 0; i < N; i++) {
      if (o[i] === q.id) {
        const d = ((i % W) - X) ** 2 + (((i / W) | 0) - Y) ** 2;
        if (d < m) {
          m = d;
          c = i;
        }
      }
    }
    voir(c);
    while (a < z && z < but) {
      v4(file[a++], (n) => {
        if (o[n] === q.id && z < but) {
          voir(n);
        }
      });
    }
    for (let i = 0; i < N; i++) {
      if (o[i] === q.id && vu[i] !== jeu.marque) {
        prendre(i, 0);
      }
    }
  }
  function tester(p, x, y, z) {
    const T = OUTIL;
    const q = ent(y, 1, NP - 1) ? P[y] : null;
    const vif = q && q.vivant;
    const la = ent(y, 0, N - 1);
    const t = S.temp;
    if (x === T.TERRES && vif && ent(z, 1, 99)) {
      etendre(q, z);
    } else if (x === T.TROUPES && vif) {
      q.tr = z ? max(q) : 1;
    } else if (x === T.OR && vif && ent(z, 0, 1000)) {
      q.or = z ? q.or + z * 1e6 : 0;
    } else if (x === T.MINERAIS && vif && ent(z, 0, 1000)) {
      q.res = q.res.map((n, i) => (i === 4 ? n : z ? n + z : 0));
    } else if (x === T.MAGIE && vif && ent(z, 0, 1000)) {
      q.res[4] = z ? q.res[4] + z : 0;
    } else if (x === T.MINE && vif && ent(z, 0, R.mine.length)) {
      q.mine = z;
    } else if (x === T.BOOST && vif && ent(z, 0, 100)) {
      q.jeux = z ? q.jeux + z : 0;
    } else if (x === T.INVINCIBLE && vif) {
      q.blinde = q.blinde ? 0 : 1;
    } else if (x === T.CHANTIERS && vif) {
      for (const s of S.bat) {
        if (s.o === y) {
          s.pret = Math.min(s.pret, S.tour);
          s.cd = 0;
        }
      }
    } else if (x === T.ALLIER && vif && p.vivant && !allies(p.id, y)) {
      allier(p.id, y, 1);
    } else if (x === T.ATTAQUER && vif && p.vivant && y !== p.id && touche(y, p.id)) {
      if (p.ally.has(y)) {
        p.ally.delete(y);
        q.ally.delete(p.id);
      }
      if (q.rel) {
        q.rel[p.id] = -100;
      }
      attaquer(y, p.id, q.tr * 0.6);
    } else if (x === T.ECHANGER && vif && p.vivant && y !== p.id) {
      echanger(p.id, y);
    } else if (x === T.TUER && vif) {
      q.blinde = 0;
      for (let i = 0; i < N; i++) {
        if (o[i] === y) {
          prendre(i, 0);
        }
      }
    } else if (x === T.PEINDRE && la && ent(z, 0, NP * 100)) {
      const a = (z / 100) | 0;
      const r = z % 100;
      const g = P[a];
      if (a && !g) {
        return;
      }
      let n = 0;
      couvre(y, r * r, (i) => {
        if (terre[i] && o[i] !== a) {
          prendre(i, a);
          n++;
        }
      });
      if (g && !g.vivant && n) {
        g.vivant = true;
        g.tr = Math.max(g.tr, 1e5);
        g.action = 0;
      }
    } else if (x === T.BOMBE && la && terre[y] && ent(z, ATOME, MIRV) && (z !== MIRV || o[y])) {
      S.mis.push({ id: jeu.ids++, o: p.id, type: z, de: y, c: y, t0: S.tour, fin: S.tour + 4, to: o[y] });
    } else if (x === T.TEMPETE && la && t) {
      Object.assign(t, { x: (y % W) * 100, y: ((y / W) | 0) * 100, vx: 0, vy: 0, but: y });
    } else if (x === T.FORCE && t && ent(z, 0, 100)) {
      t.fixe = z;
    } else if (x === T.IMMOBILE && t) {
      t.fige = t.fige ? 0 : 1;
    } else if (x === T.GEANTE && t) {
      t.gros = S.tour + R.geante.duree + 5;
    } else if (x === T.CHRONO && ent(z, 0, 3600)) {
      S.debut = z ? S.debut - z * 10 : S.tour;
    } else if (x === T.REGNE && S.roi && ent(z, 0, 3600)) {
      S.roiT -= z * 10;
    } else if (x === T.GELER) {
      S.fige = S.fige ? 0 : 1;
    } else if (x === T.NETTOYER) {
      for (let i = 0; i < N; i++) {
        if (S.radio[i]) {
          S.radio[i] = 0;
          S.sale.push(i);
        }
      }
      S.nRadio = 0;
    } else {
      return;
    }
    ev('test', { p: p.id, x, y, z });
  }
  Object.assign(jeu, { tester });
}
