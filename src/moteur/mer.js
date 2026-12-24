// Chemins sur l'eau et débarquements
import { REGLES } from '../regles/index.js';
import { LARGEUR, NB_CASES, voisines, couvre } from './carte.js';
import { exposer } from './exposer.js';

export function installerMer(jeu) {
  const { partie, mer, cote, proprio, pays, annoncer, allies } = jeu;

  /* --- chemins sur la mer --- */
  const vu = new Int32Array(NB_CASES);
  const par = new Int32Array(NB_CASES);
  const file = new Int32Array(NB_CASES);
  jeu.marque = 0;
  function chemin(dep, but, lim = NB_CASES) {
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
      const x = i % LARGEUR;
      const g1 = x > 0;
      const d1 = x < LARGEUR - 1;
      const h1 = i >= LARGEUR;
      const b1 = i < NB_CASES - LARGEUR;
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
        go(i - LARGEUR);
      }
      if (b1) {
        go(i + LARGEUR);
      }
      if (g1 && h1 && (mer[i - 1] || mer[i - LARGEUR])) {
        go(i - LARGEUR - 1);
      }
      if (d1 && h1 && (mer[i + 1] || mer[i - LARGEUR])) {
        go(i - LARGEUR + 1);
      }
      if (g1 && b1 && (mer[i - 1] || mer[i + LARGEUR])) {
        go(i + LARGEUR - 1);
      }
      if (d1 && b1 && (mer[i + 1] || mer[i + LARGEUR])) {
        go(i + LARGEUR + 1);
      }
    }
    return null;
  }
  function eau(i) {
    let r = -1;
    voisines(i, (n) => {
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
    if (partie.bateaux.filter((b) => b.f === f).length >= REGLES.bateaux) {
      return 'max';
    }
    const to = proprio[c];
    if (to === f || (allies(f, to) && to)) {
      return 'allie';
    }
    const dst = rive(c, 40, (i) => proprio[i] === to);
    if (dst < 0) {
      return 'loin';
    }
    const dep = eau(dst);
    const ch = chemin(dep, (i) => {
      const x = i % LARGEUR;
      return (
        (x && proprio[i - 1] === f && cote[i - 1]) ||
        (x < LARGEUR - 1 && proprio[i + 1] === f && cote[i + 1]) ||
        (i >= LARGEUR && proprio[i - LARGEUR] === f && cote[i - LARGEUR]) ||
        (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] === f && cote[i + LARGEUR])
      );
    });
    return ch ? { to, ch, dst } : 'mer';
  }
  function debarquer(f, c, pct) {
    const p = pays[f];
    const v = trajet(f, c);
    if (typeof v === 'string') {
      return v;
    }
    const { to, ch, dst } = v;
    const tr = Math.floor((p.troupes * pct) / 100);
    if (tr < 100) {
      return 'troupes';
    }
    p.troupes -= tr;
    partie.bateaux.push({ id: jeu.ids++, f, to, troupes: tr, ch, k: 0, dst });
    if (to) {
      annoncer('bateau', { f, to, troupes: tr });
    }
    return '';
  }
  exposer(jeu, { vu, par, file, chemin, eau, rive, trajet, debarquer });
}
