// Caméra : déplacer, zoomer, passer de la carte à l'écran
import { MAPGEO } from '../donnees/carte-europe.js';
import { $ } from './dom.js';
import { borne } from '../commun/nombres.js';

export const W = MAPGEO.W;
export const H = MAPGEO.H;
export const NC = W * H;

/* --- caméra --- */
export const cv = $('vue');
export const c = cv.getContext('2d');
export const cam = { x: 0, y: 0, z: 1 };
export let lw = 0;
export let lh = 0;
export let dpr = 1;
function zmin() {
  return Math.min(lw / W, lh / H) * 0.9;
}
export function taille() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  lw = innerWidth;
  lh = innerHeight;
  cv.width = lw * dpr;
  cv.height = lh * dpr;
  caler();
}
export function caler() {
  cam.z = borne(cam.z, zmin(), 28);
  const w = W * cam.z;
  const h = H * cam.z;
  const m = 0.5;
  cam.x = borne(cam.x, lw * m - w, lw * (1 - m));
  cam.y = borne(cam.y, lh * m - h, lh * (1 - m));
}
export function zoomer(f, x, y) {
  const z = borne(cam.z * f, zmin(), 28);
  const k = z / cam.z;
  cam.x = x - (x - cam.x) * k;
  cam.y = y - (y - cam.y) * k;
  cam.z = z;
  caler();
}
export function vers(X, Y, z) {
  cam.z = z || cam.z;
  cam.x = lw / 2 - X * cam.z;
  cam.y = lh / 2 - Y * cam.z;
  caler();
}
export function tout() {
  cam.z = Math.max(lw / W, lh / H);
  vers(W / 2, H * 0.52);
}
export function caseA(x, y) {
  const X = Math.floor((x - cam.x) / cam.z);
  const Y = Math.floor((y - cam.y) / cam.z);
  return X >= 0 && Y >= 0 && X < W && Y < H ? Y * W + X : -1;
}
export function ex(i) {
  return cam.x + ((i % W) + 0.5) * cam.z;
}
export function ey(i) {
  return cam.y + (((i / W) | 0) + 0.5) * cam.z;
}
