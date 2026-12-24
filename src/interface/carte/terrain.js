// La partie affichée et les couleurs de chaque case
import { TRIBU } from '../../regles/index.js';
import * as Moteur from '../../moteur/index.js';
import { Net } from '../../reseau/net.js';
import { Testeur } from '../panneaux/testeur.js';
import { etat } from '../etat.js';
import { borne } from '../../commun/nombres.js';
import { LARGEUR, HAUTEUR, NB_CASES } from './camera.js';
import { couleur } from './drapeaux.js';
import { poser } from '../panneaux/construction.js';
import { vuTest } from '../panneaux/tchat.js';
import { fermer } from '../panneaux/roue.js';

/* --- terrain --- */

export let partie = null;
export let moi = 0;
export let base = null;
let img;
let px;
export let tc;
let tx;
let rgb = [];
let nuit = [];
export let noms = [];
let plein = true;
export function vueS() {
  return Net.mode === 'jeu' || Net.mode === 'fin' ? Net.faux || Net.partie : etat.demo;
}
export function fond() {
  base = new Uint8ClampedArray(NB_CASES * 3);
  const T = Moteur;
  const d = new Uint8Array(NB_CASES).fill(99);
  const q = [];
  for (let i = 0; i < NB_CASES; i++) {
    if (T.terre[i]) {
      d[i] = 0;
      q.push(i);
    }
  }
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    const x = i % LARGEUR;
    const v = d[i] + 1;
    if (v > 6) {
      continue;
    }
    for (const n of [x ? i - 1 : -1, x < LARGEUR - 1 ? i + 1 : -1, i - LARGEUR, i + LARGEUR]) {
      if (n >= 0 && n < NB_CASES && d[n] > v) {
        d[n] = v;
        q.push(n);
      }
    }
  }
  for (let i = 0; i < NB_CASES; i++) {
    let c;
    if (!T.terre[i]) {
      const f = T.mer[i] ? borne((7 - d[i]) / 7, 0, 1) : 0.6;
      c = [63 + f * 45, 123 + f * 38, 171 + f * 32];
    } else if (T.fleuve[i]) {
      c = [116, 164, 206];
    } else {
      const h = T.relief[i];
      if (h < 10) {
        const f = borne((h - 4) / 6, 0, 1) * 0.6;
        c = [186 + f * 40, 212 - f * 8, 138 + f * 26];
      } else if (h < 20) {
        c = [228 - (h - 10) * 1.5, 208 - (h - 10) * 1.8, 164 - (h - 10) * 1.2];
      } else {
        const g = 226 + Math.min(20, (h - 20) * 2.5);
        c = [g, g, g];
      }
      const o =
        i > LARGEUR && T.terre[i - LARGEUR - 1] ? borne((h - T.relief[i - LARGEUR - 1]) * 1.6, -12, 12) : 0;
      c = c.map((v) => v + o);
    }
    base[i * 3] = c[0];
    base[i * 3 + 1] = c[1];
    base[i * 3 + 2] = c[2];
  }
  tc = document.createElement('canvas');
  tc.width = LARGEUR;
  tc.height = HAUTEUR;
  tx = tc.getContext('2d');
  img = tx.createImageData(LARGEUR, HAUTEUR);
  px = img.data;
  for (let i = 3; i < px.length; i += 4) {
    px[i] = 255;
  }
}
function lire(h) {
  return [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
}
function teinte(i) {
  const o = partie.proprio;
  const p = o[i];
  const k = i * 4;
  const b = i * 3;
  let r = base[b];
  let g = base[b + 1];
  let u = base[b + 2];
  // rasé par un laser
  if (!partie.terre[i] && Moteur.terre[i]) {
    const f = (i * 7 + ((i / LARGEUR) | 0) * 13) % 7 < 2 ? 6 : 0;
    px[k] = 74 + f;
    px[k + 1] = 134 + f;
    px[k + 2] = 180 + f;
    return;
  }
  if (p) {
    const x = i % LARGEUR;
    const bo =
      (x && o[i - 1] !== p) ||
      (x < LARGEUR - 1 && o[i + 1] !== p) ||
      (i >= LARGEUR && o[i - LARGEUR] !== p) ||
      (i < NB_CASES - LARGEUR && o[i + LARGEUR] !== p);
    const c = rgb[p];
    if (bo) {
      let q = nuit[p];
      if (p === moi) {
        q = [244, 246, 248];
      } else if (moi && partie.allies(moi, p)) {
        q = [70, 214, 110];
      }
      r = q[0];
      g = q[1];
      u = q[2];
    } else {
      const a = Moteur.fleuve[i] ? 0.22 : partie.pays[p].sorte === TRIBU ? 0.56 : 0.62;
      r += (c[0] - r) * a;
      g += (c[1] - g) * a;
      u += (c[2] - u) * a;
    }
  } else if (partie.radio[i] === 2) {
    const f = (i * 7 + ((i / LARGEUR) | 0) * 13) % 5 < 2 ? 0.8 : 1;
    r = (r * 0.4 + 66) * f;
    g = (g * 0.4 + 58) * f;
    u = (u * 0.4 + 62) * f;
  } else if (partie.radio[i]) {
    // poussière de la tempête
    r = r * 0.45 + 70;
    g = g * 0.45 + 110;
    u = u * 0.3 + 20;
  }
  const m = partie.minerais[i];
  if (m) {
    const q = GRAIN[m];
    const x = i % LARGEUR;
    const y = (i / LARGEUR) | 0;
    const a = (x + 2 * y) % 5 === 0 ? 0.85 : p && (r === nuit[p][0] || (r > 243 && g > 245)) ? 0.25 : 0.42;
    r += (q[0] - r) * a;
    g += (q[1] - g) * a;
    u += (q[2] - u) * a;
  }
  px[k] = r;
  px[k + 1] = g;
  px[k + 2] = u;
}
const GRAIN = [0, [236, 240, 246], [52, 232, 224], [52, 36, 46]]; // fer, diamant, netherite : la nuance et les points sur la carte
let sigAl = '';
export function peindre() {
  if (partie.refait) {
    partie.refait = false;
    plein = true;
  }
  if (plein) {
    for (let i = 0; i < NB_CASES; i++) {
      teinte(i);
    }
    partie.casesModifiees.length = 0;
    tx.putImageData(img, 0, 0);
    plein = false;
    return;
  }
  const al = moi ? [...partie.pays[moi].allies.keys()].join() : '';
  if (al !== sigAl) {
    sigAl = al;
    plein = true;
    return peindre();
  }
  const s = partie.casesModifiees;
  if (!s.length) {
    return;
  }
  let y0 = HAUTEUR;
  let y1 = 0;
  for (const i of s) {
    const x = i % LARGEUR;
    const y = (i / LARGEUR) | 0;
    if (y < y0) {
      y0 = y;
    }
    if (y > y1) {
      y1 = y;
    }
    teinte(i);
    if (x) {
      teinte(i - 1);
    }
    if (x < LARGEUR - 1) {
      teinte(i + 1);
    }
    if (y) {
      teinte(i - LARGEUR);
    }
    if (y < HAUTEUR - 1) {
      teinte(i + LARGEUR);
    }
  }
  y0 = Math.max(0, y0 - 1);
  y1 = Math.min(HAUTEUR - 1, y1 + 1);
  tx.putImageData(img, 0, 0, 0, y0, LARGEUR, y1 - y0 + 1);
  s.length = 0;
}
export function adopter(s) {
  // vers la deuxième dimension ou retour : rien ne doit clignoter
  if (partie && (s.source === partie || partie.source === s) && Net.siege === moi) {
    partie = s;
    plein = true;
    sigAl = '';
    etat.tHud = 0;
    fermer();
    return;
  }
  partie = s;
  moi = s === etat.demo ? 0 : Net.siege;
  rgb = partie.pays.map((p) => (p ? lire(couleur(p)) : 0));
  nuit = rgb.map((c, i) => c && (partie.pays[i].sorte === TRIBU ? [172, 166, 156] : c.map((v) => v * 0.62)));
  noms = [];
  plein = true;
  sigAl = '';
  etat.sel = 0;
  poser(-1);
  Testeur.nouvelle();
  vuTest.clear();
}
const DP = new Uint8Array(NB_CASES);
export function nommer() {
  const o = partie.proprio;
  const m = partie.pays.map(() => [0, 0]);
  for (let i = 0; i < NB_CASES; i++) {
    const p = o[i];
    if (!p) {
      DP[i] = 0;
      continue;
    }
    const x = i % LARGEUR;
    let v = 1;
    if (x && i >= LARGEUR) {
      const a = o[i - 1] === p ? DP[i - 1] : 0;
      const b = o[i - LARGEUR] === p ? DP[i - LARGEUR] : 0;
      const c = o[i - LARGEUR - 1] === p ? DP[i - LARGEUR - 1] : 0;
      v = 1 + Math.min(a, b, c);
      if (v > 250) {
        v = 250;
      }
    }
    DP[i] = v;
    if (v > m[p][0]) {
      m[p] = [v, i];
    }
  }
  m.forEach(([d, i], p) => {
    if (!d || p === 0) {
      noms[p] = null;
      return;
    }
    const X = (i % LARGEUR) + 1 - d / 2;
    const Y = ((i / LARGEUR) | 0) + 1 - d / 2;
    const a = noms[p];
    noms[p] = { x: a ? a.x : X, y: a ? a.y : Y, d: a ? a.d : d, X, Y, D: d };
  });
}
