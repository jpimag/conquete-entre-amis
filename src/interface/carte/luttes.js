// Troupes en combat, affichées sur la frontière
import { LARGEUR, NB_CASES } from './camera.js';
import { partie, moi } from './terrain.js';

/* --- troupes en combat, affichées sur la frontière --- */
export let luttes = [];
const placeLutte = new Map();
export function reperer() {
  luttes = [];
  const vus = new Set();
  if (!moi) {
    return;
  }
  for (const a of partie.attaques) {
    if (a.fin || a.repli || !a.to || (a.f !== moi && a.to !== moi)) {
      continue;
    }
    const l = [];
    const o = partie.proprio;
    let X = 0;
    let Y = 0;
    for (const i of partie.pays[a.f].bord) {
      const x = i % LARGEUR;
      if (
        (x && partie.terre[i - 1] && o[i - 1] === a.to) ||
        (x < LARGEUR - 1 && partie.terre[i + 1] && o[i + 1] === a.to) ||
        (i >= LARGEUR && partie.terre[i - LARGEUR] && o[i - LARGEUR] === a.to) ||
        (i < NB_CASES - LARGEUR && partie.terre[i + LARGEUR] && o[i + LARGEUR] === a.to)
      ) {
        l.push(i);
        X += x;
        Y += (i / LARGEUR) | 0;
      }
    }
    if (!l.length) {
      continue;
    }
    const p = placeLutte.get(a.id);
    const x0 = p ? p.X : a.src ? a.c % LARGEUR : X / l.length;
    const y0 = p ? p.Y : a.src ? (a.c / LARGEUR) | 0 : Y / l.length;
    let b = l[0];
    let m = 1e9;
    for (const i of l) {
      const d = ((i % LARGEUR) - x0) ** 2 + (((i / LARGEUR) | 0) - y0) ** 2;
      if (d < m) {
        m = d;
        b = i;
      }
    }
    const bx = (b % LARGEUR) + 0.5;
    const by = ((b / LARGEUR) | 0) + 0.5;
    const q = p || { x: bx, y: by };
    q.X = bx;
    q.Y = by;
    placeLutte.set(a.id, q);
    vus.add(a.id);
    luttes.push({ a, q });
  }
  for (const k of placeLutte.keys()) {
    if (!vus.has(k)) {
      placeLutte.delete(k);
    }
  }
}
