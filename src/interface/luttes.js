// Troupes en combat, affichées sur la frontière
import { W, NC } from './camera.js';
import { S, moi } from './terrain.js';

/* --- troupes en combat, affichées sur la frontière --- */
export let luttes = [];
const placeLutte = new Map();
export function reperer() {
  luttes = [];
  const vus = new Set();
  if (!moi) {
    return;
  }
  for (const a of S.att) {
    if (a.fin || a.repli || !a.to || (a.f !== moi && a.to !== moi)) {
      continue;
    }
    const l = [];
    const o = S.o;
    let X = 0;
    let Y = 0;
    for (const i of S.P[a.f].bord) {
      const x = i % W;
      if (
        (x && S.terre[i - 1] && o[i - 1] === a.to) ||
        (x < W - 1 && S.terre[i + 1] && o[i + 1] === a.to) ||
        (i >= W && S.terre[i - W] && o[i - W] === a.to) ||
        (i < NC - W && S.terre[i + W] && o[i + W] === a.to)
      ) {
        l.push(i);
        X += x;
        Y += (i / W) | 0;
      }
    }
    if (!l.length) {
      continue;
    }
    const p = placeLutte.get(a.id);
    const x0 = p ? p.X : a.src ? a.c % W : X / l.length;
    const y0 = p ? p.Y : a.src ? (a.c / W) | 0 : Y / l.length;
    let b = l[0];
    let m = 1e9;
    for (const i of l) {
      const d = ((i % W) - x0) ** 2 + (((i / W) | 0) - y0) ** 2;
      if (d < m) {
        m = d;
        b = i;
      }
    }
    const bx = (b % W) + 0.5;
    const by = ((b / W) | 0) + 0.5;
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
