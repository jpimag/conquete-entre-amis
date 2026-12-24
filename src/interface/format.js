// Mise en forme des nombres et des durées
import { REGLES } from '../regles/index.js';

export function nombre(n) {
  n = Math.floor(n);
  const c = (v, s) =>
    (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)).toString().replace('.', ',') + s;
  return n >= 1e6 ? c(n / 1e6, 'M') : n >= 1e3 ? c(n / 1e3, 'K') : String(n);
}
export function nbTroupes(n) {
  return nombre(n / 10);
}

/* --- panneaux --- */
export function orDe(p) {
  return p.testeur && !p.absent ? '∞' : nombre(p.or);
}
export function duree(r) {
  return `${(r / 60) | 0}:${String(r % 60).padStart(2, '0')}`;
}
export function boost(p) {
  return '×' + (1 + (p.jeux * REGLES.jeu.gain) / 100).toFixed(1).replace('.', ',');
}
