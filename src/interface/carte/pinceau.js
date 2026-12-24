// Petits gestes de dessin partagés
import { ctx, ecranX, ecranY, vueH, vueL } from './camera.js';
import { borne } from '../../commun/nombres.js';

export const POLICE = 'Overpass,sans-serif';

export function cercle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
}
export function disque(x, y, r, teinte) {
  ctx.fillStyle = teinte;
  cercle(x, y, r);
  ctx.fill();
}
// Texte centré avec un contour, pour rester lisible sur la carte
export function texte(t, x, y) {
  ctx.strokeText(t, x, y);
  ctx.fillText(t, x, y);
}
export function pointilles(motif, tracer) {
  ctx.setLineDash(motif);
  tracer();
  ctx.setLineDash([]);
}
// Ce point est-il à l'écran, à une marge près ?
export function visible(x, y, marge = 40) {
  return x > -marge && y > -marge && x < vueL + marge && y < vueH + marge;
}
// Où est sur l'écran un bateau qui suit son chemin (b.ch), à v cases par tour, f tour plus tard
export function surChemin(b, v, f) {
  const n = b.ch.length - 1;
  const k = borne(b.k + v * f, 0, n);
  const i = k | 0;
  const a = b.ch[i];
  const z = b.ch[Math.min(n, i + 1)];
  const t = k - i;
  return [ecranX(a) + (ecranX(z) - ecranX(a)) * t, ecranY(a) + (ecranY(z) - ecranY(a)) * t];
}
