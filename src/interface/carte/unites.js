// Trains, cargos, débarquements, navires de guerre et missiles
import { BATIMENTS } from '../../regles/index.js';
import { borne } from '../../commun/nombres.js';
import { etat } from '../etat.js';
import { nbTroupes } from '../format.js';
import { ctx, ecranX, ecranY } from './camera.js';
import { couleur } from './drapeaux.js';
import { pic } from './icones.js';
import { cercle, disque, pointilles, POLICE, surChemin, texte, visible } from './pinceau.js';
import { moi, partie } from './terrain.js';

const NOIR = '#17202e';
const couleurDe = (id) => couleur(partie.pays[id]);

export function dessinerTrains({ z, f }) {
  if (z < 1.5) {
    return;
  }
  for (const t of partie.trains) {
    const k = borne((partie.tour + f - t.t0) / (t.fin - t.t0), 0, 1);
    const x = ecranX(t.a);
    const y = ecranY(t.a);
    const X = ecranX(t.b);
    const Y = ecranY(t.b);
    ctx.strokeStyle = '#3b3b46aa';
    ctx.lineWidth = Math.max(1.5, z * 0.3);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    pointilles([z, z * 0.6], () => ctx.stroke());
    ctx.strokeStyle = NOIR;
    ctx.lineWidth = 1.5;
    disque(x + (X - x) * k, y + (Y - y) * k, borne(z * 0.7, 3, 7), couleurDe(t.proprio));
    ctx.stroke();
  }
}

export function dessinerCargos({ z, f }) {
  for (const b of partie.cargos) {
    const [x, y] = surChemin(b, 1, f);
    if (!visible(x, y)) {
      continue;
    }
    const r = borne(z * 0.5, 1.6, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2);
    ctx.fillStyle = couleurDe(b.proprio);
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}

export function dessinerBateaux({ z, f }) {
  for (const b of partie.bateaux) {
    const [x, y] = surChemin(b, b.retour ? -0.75 : 0.75, f);
    const r = borne(z * 1.5, 8, 16);
    if (b.f === moi || b.to === moi) {
      // le chemin qui reste
      ctx.strokeStyle = b.f === moi ? '#ffffffb0' : '#ff6b6bd0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = b.k | 0; k < b.ch.length; k += 3) {
        ctx.lineTo(ecranX(b.ch[k]), ecranY(b.ch[k]));
      }
      pointilles([6, 5], () => ctx.stroke());
    }
    if (!visible(x, y)) {
      continue;
    }
    ctx.strokeStyle = NOIR;
    ctx.lineWidth = 2;
    disque(x, y, r, couleurDe(b.f));
    ctx.stroke();
    pic(ctx, 'bateau', x, y, r * 1.3, NOIR);
    if (z > 1.5 || b.f === moi) {
      ctx.font = `700 ${borne(r, 12, 14)}px ${POLICE}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = NOIR;
      ctx.lineWidth = 3;
      texte(nbTroupes(b.troupes), x, y + r + 13);
    }
  }
}

export function dessinerNavires({ z, f }) {
  for (const n of partie.navires) {
    const [x, y] = n.ch ? surChemin(n, 0.6, f) : [ecranX(n.c), ecranY(n.c)];
    if (!visible(x, y)) {
      continue;
    }
    const r = borne(z * 2, 9, 20);
    const allie = moi && partie.allies(moi, n.proprio);
    disque(x, y, r, n.proprio === moi ? '#f4f6f8' : allie ? '#46d66e' : NOIR);
    disque(x, y, r - 2, couleurDe(n.proprio));
    pic(ctx, 'navire', x, y, r * 1.3, NOIR);
    if (n.pv < 1000) {
      ctx.fillStyle = NOIR;
      ctx.fillRect(x - r, y + r + 2, 2 * r, 5);
      ctx.fillStyle = '#3ddc84';
      ctx.fillRect(x - r + 1, y + r + 3, ((2 * r - 2) * n.pv) / 1000, 3);
    }
    if (etat.sel === n.id) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      cercle(x, y, r + 4);
      ctx.stroke();
    }
  }
}

export function dessinerMissiles({ z, f }) {
  for (const m of partie.missiles) {
    const k = borne((partie.tour + f - m.t0) / (m.fin - m.t0), 0, 1);
    const x = ecranX(m.depart);
    const y = ecranY(m.depart);
    const X = ecranX(m.c);
    const Y = ecranY(m.c);
    const h = Math.hypot(X - x, Y - y) * 0.35 + 20;
    const arc = (q) => [x + (X - x) * q, y + (Y - y) * q - Math.sin(q * Math.PI) * h];
    ctx.strokeStyle = m.proprio === moi ? '#fff' : '#ff3b3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let q = Math.max(0, k - 0.35); q <= k; q += 0.02) {
      ctx.lineTo(...arc(q));
    }
    ctx.stroke();
    const [a, b] = arc(k);
    disque(a, b, 6, NOIR);
    disque(a, b, 3.5, '#ff5a36');
    // la zone visée
    ctx.strokeStyle = '#ff3b3b';
    cercle(X, Y, BATIMENTS[m.type].rayon[1] * z);
    pointilles([6, 5], () => ctx.stroke());
  }
}
