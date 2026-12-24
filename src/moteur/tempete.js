// La tempête et les traces qu'elle laisse
import { R } from '../regles/index.js';
import { W, H, N, genre, v4, couvre } from './carte.js';
import { borne } from '../commun/nombres.js';

export function installerTempete(jeu) {
  const { S, terre, o, P, de, batA, ev, prendre, detruire, vu, par } = jeu;

  /* --- tempête : elle va d'un point de terre à un autre, mélange les pays et casse des bâtiments --- */
  // traces de la tempête : comme après une bombe, la case est libre et marquée (2 = poussière, 1 = bombe)
  function ternir(i) {
    if (!S.radio[i]) {
      S.nRadio++;
    }
    S.radio[i] = 2;
    S.sale.push(i);
  }
  function poussiere(i) {
    prendre(i, 0);
    ternir(i);
  }
  // Nettoyage : un clic sur une trace envoie l'armée sur toutes celles que le pays peut atteindre, en enjambant au plus 2 cases libres
  function traces(p, c) {
    const r = [];
    const mis = new Set();
    const avant = new Map();
    jeu.marque++;
    let q = 0;
    const l = [...P[p].bord].map((i) => [i, 0]);
    while (q < l.length) {
      const [i, g] = l[q++];
      v4(i, (n) => {
        if (!terre[n] || o[n]) {
          return;
        }
        const e = S.radio[n] ? 0 : g + 1;
        if (e > 2 || (vu[n] === jeu.marque && par[n] <= e)) {
          return;
        }
        vu[n] = jeu.marque;
        par[n] = e;
        if (!mis.has(n)) {
          avant.set(n, i);
          if (!e) {
            const ch = [];
            for (let k = n; k !== undefined && !mis.has(k) && !o[k]; k = avant.get(k)) {
              ch.push(k);
            }
            for (const k of ch.reverse()) {
              mis.add(k);
              r.push(k);
            }
          }
        }
        l.push([n, e]);
      });
    }
    return c === undefined || mis.has(c) ? r : [];
  }
  function nettoyer() {
    for (const e of S.nets) {
      const p = P[e.p];
      let k = Math.max(12, Math.ceil(e.l.length / 15));
      if (!p.vivant) {
        e.fin = 1;
        continue;
      }
      while (k-- > 0 && e.k < e.l.length) {
        const i = e.l[e.k++];
        if (o[i]) {
          continue;
        }
        const x = i % W;
        if (!(
          (x && o[i - 1] === p.id) ||
          (x < W - 1 && o[i + 1] === p.id) ||
          (i >= W && o[i - W] === p.id) ||
          (i < N - W && o[i + W] === p.id)
        )) {
          continue;
        }
        const pa = Math.round(
          ((R.pertes[genre[i]] * (S.radio[i] === 1 ? 3 : S.radio[i] === 2 ? 1 / R.tempete.nettoyage : 1)) /
            5) *
            R.echelle,
        );
        if (e.tr < pa) {
          ev('epuise', { p: p.id });
          e.k = e.l.length;
          break;
        }
        e.tr -= pa;
        prendre(i, p.id);
      }
      if (e.k >= e.l.length) {
        p.tr += e.tr;
        e.fin = 1;
      }
    }
    S.nets = S.nets.filter((e) => !e.fin);
  }
  function caseTerre() {
    let c;
    if (!S.nTerre) {
      return 0;
    }
    do {
      c = de(N);
    } while (!terre[c]);
    return c;
  }
  function sousTempete(i) {
    const t = S.temp;
    return !!t && ((i % W) - t.x / 100) ** 2 + (((i / W) | 0) - t.y / 100) ** 2 <= (t.r + 2) ** 2;
  }
  function tempeter() {
    const t = S.temp;
    const c = R.tempete;
    if (!t) {
      return;
    }
    t.f = t.fixe || borne(10 + Math.floor(((S.tour - S.debut) * 90) / c.monte), 10, 100);
    t.g = S.tour < t.gros ? Math.min(R.geante.taille, t.g + 0.8) : Math.max(1, t.g - 0.8);
    t.r = (c.rayon[0] + ((c.rayon[1] - c.rayon[0]) * t.f) / 100) * t.g;
    const dx = (t.but % W) * 100 - t.x;
    const dy = ((t.but / W) | 0) * 100 - t.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 800) {
      t.but = caseTerre();
    } else {
      t.vx += Math.round(((dx / d) * c.vitesse - t.vx) / 15);
      t.vy += Math.round(((dy / d) * c.vitesse - t.vy) / 15);
    }
    if (!t.fige) {
      t.x = borne(t.x + t.vx, 0, (W - 1) * 100);
    }
    if (!t.fige) {
      t.y = borne(t.y + t.vy, 0, (H - 1) * 100);
    }
    const r = Math.ceil(t.r);
    const cx = Math.round(t.x / 100);
    const cy = Math.round(t.y / 100);
    // une case au hasard sous la tempête : ni bâtiment, ni diamant, ni netherite, ni très petit pays
    const tire = (X, Y, e) => {
      const x = X + de(2 * e + 1) - e;
      const y = Y + de(2 * e + 1) - e;
      if ((x - cx) ** 2 + (y - cy) ** 2 > t.r * t.r || x < 0 || y < 0 || x >= W || y >= H) {
        return -1;
      }
      const i = y * W + x;
      return !terre[i] || batA.has(i) || S.roc[i] > 1 || (o[i] && P[o[i]].n < 30) ? -1 : i;
    };
    for (
      let k = Math.round(c.melange[0] + ((c.melange[1] - c.melange[0]) * t.f) / 100) * t.g * t.g;
      k > 0;
      k--
    ) {
      const i = tire(cx, cy, r);
      if (i < 0) {
        continue;
      }
      const j = tire(i % W, (i / W) | 0, Math.min(r, 20));
      if (j < 0 || o[i] === o[j] || (P[o[i]] && P[o[i]].blinde) || (P[o[j]] && P[o[j]].blinde)) {
        continue;
      }
      const a = o[i];
      const b = o[j];
      prendre(i, b);
      prendre(j, a);
      for (const n of [i, j]) {
        S.mele[n] = 1;
        v4(n, (m) => {
          if (terre[m]) {
            S.mele[m] = 1;
          }
        });
        if (!o[n]) {
          ternir(n);
        }
      }
    }
    if (S.tour % 5 === 0) {
      const n = new Map();
      couvre(cy * W + cx, t.r * t.r, (i) => {
        const p = o[i];
        if (p) {
          n.set(p, (n.get(p) || 0) + 1);
        }
      });
      let v = 0;
      let m = 0;
      for (const [p, k] of n) {
        if (k > m || (k === m && p < v)) {
          m = k;
          v = p;
        }
      }
      t.v = v;
    }
    if (S.tour % 10 === 0) {
      for (const s of S.bat.filter((s) => sousTempete(s.c) && !(S.roc[s.c] > 1))) {
        if (de(100000) < c.casse * t.f) {
          ev('ravage', { p: s.o, type: s.type, c: s.c });
          detruire(s);
        }
      }
    }
  }
  Object.assign(jeu, { poussiere, traces, nettoyer, caseTerre, sousTempete, tempeter });
}
