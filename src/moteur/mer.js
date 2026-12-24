// Chemins sur l'eau et débarquements
import { R } from '../regles/index.js';
import { W, N, v4, couvre } from './carte.js';

export function installerMer(jeu) {
  const { S, mer, cote, o, P, ev, allies } = jeu;

  /* --- chemins sur la mer --- */
  const vu = new Int32Array(N);
  const par = new Int32Array(N);
  const file = new Int32Array(N);
  jeu.marque = 0;
  function chemin(dep, but, lim = N) {
    jeu.marque++;
    let q = 0;
    let z = 0;
    file[z++] = dep;
    vu[dep] = jeu.marque;
    par[dep] = -1;
    while (q < z && q < lim) {
      const i = file[q++];
      if (but(i)) {
        const r = [];
        for (let k = i; k >= 0; k = par[k]) {
          r.push(k);
        }
        return r;
      }
      const x = i % W;
      const g1 = x > 0;
      const d1 = x < W - 1;
      const h1 = i >= W;
      const b1 = i < N - W;
      const go = (n) => {
        if (mer[n] && vu[n] !== jeu.marque) {
          vu[n] = jeu.marque;
          par[n] = i;
          file[z++] = n;
        }
      };
      if (g1) {
        go(i - 1);
      }
      if (d1) {
        go(i + 1);
      }
      if (h1) {
        go(i - W);
      }
      if (b1) {
        go(i + W);
      }
      if (g1 && h1 && (mer[i - 1] || mer[i - W])) {
        go(i - W - 1);
      }
      if (d1 && h1 && (mer[i + 1] || mer[i - W])) {
        go(i - W + 1);
      }
      if (g1 && b1 && (mer[i - 1] || mer[i + W])) {
        go(i + W - 1);
      }
      if (d1 && b1 && (mer[i + 1] || mer[i + W])) {
        go(i + W + 1);
      }
    }
    return null;
  }
  function eau(i) {
    let r = -1;
    v4(i, (n) => {
      if (mer[n] && r < 0) {
        r = n;
      }
    });
    return r;
  }
  function rive(c, r, ok) {
    let b = 1e9;
    let m = -1;
    couvre(c, r * r, (i, d) => {
      if (cote[i] && d < b && ok(i)) {
        b = d;
        m = i;
      }
    });
    return m;
  }
  function trajet(f, c) {
    if (S.bato.filter((b) => b.f === f).length >= R.bateaux) {
      return 'max';
    }
    const to = o[c];
    if (to === f || (allies(f, to) && to)) {
      return 'allie';
    }
    const dst = rive(c, 40, (i) => o[i] === to);
    if (dst < 0) {
      return 'loin';
    }
    const dep = eau(dst);
    const ch = chemin(dep, (i) => {
      const x = i % W;
      return (
        (x && o[i - 1] === f && cote[i - 1]) ||
        (x < W - 1 && o[i + 1] === f && cote[i + 1]) ||
        (i >= W && o[i - W] === f && cote[i - W]) ||
        (i < N - W && o[i + W] === f && cote[i + W])
      );
    });
    return ch ? { to, ch, dst } : 'mer';
  }
  function debarquer(f, c, pct) {
    const p = P[f];
    const v = trajet(f, c);
    if (typeof v === 'string') {
      return v;
    }
    const { to, ch, dst } = v;
    const tr = Math.floor((p.tr * pct) / 100);
    if (tr < 100) {
      return 'troupes';
    }
    p.tr -= tr;
    S.bato.push({ id: jeu.ids++, f, to, tr, ch, k: 0, dst });
    if (to) {
      ev('bateau', { f, to, tr });
    }
    return '';
  }
  Object.assign(jeu, { vu, par, file, chemin, eau, rive, trajet, debarquer });
}
