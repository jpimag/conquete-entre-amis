// Caméra : déplacer, zoomer, passer de la carte à l'écran
import { MAPGEO } from '../../donnees/carte-europe.js';
import { $ } from '../dom.js';
import { borne } from '../../commun/nombres.js';

export const LARGEUR = MAPGEO.W;
export const HAUTEUR = MAPGEO.H;
export const NB_CASES = LARGEUR * HAUTEUR;

/* --- caméra --- */
export const toile = $('vue');
export const ctx = toile.getContext('2d');
export const cam = { x: 0, y: 0, z: 1 };
export let vueL = 0;
export let vueH = 0;
export let dpr = 1;
function zmin() {
  return Math.min(vueL / LARGEUR, vueH / HAUTEUR) * 0.9;
}
export function taille() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  vueL = innerWidth;
  vueH = innerHeight;
  toile.width = vueL * dpr;
  toile.height = vueH * dpr;
  caler();
}
export function caler() {
  cam.z = borne(cam.z, zmin(), 28);
  const w = LARGEUR * cam.z;
  const h = HAUTEUR * cam.z;
  const m = 0.5;
  cam.x = borne(cam.x, vueL * m - w, vueL * (1 - m));
  cam.y = borne(cam.y, vueH * m - h, vueH * (1 - m));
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
  cam.x = vueL / 2 - X * cam.z;
  cam.y = vueH / 2 - Y * cam.z;
  caler();
}
export function tout() {
  cam.z = Math.max(vueL / LARGEUR, vueH / HAUTEUR);
  vers(LARGEUR / 2, HAUTEUR * 0.52);
}
export function caseA(x, y) {
  const X = Math.floor((x - cam.x) / cam.z);
  const Y = Math.floor((y - cam.y) / cam.z);
  return X >= 0 && Y >= 0 && X < LARGEUR && Y < HAUTEUR ? Y * LARGEUR + X : -1;
}
export function ecranX(i) {
  return cam.x + ((i % LARGEUR) + 0.5) * cam.z;
}
export function ecranY(i) {
  return cam.y + (((i / LARGEUR) | 0) + 0.5) * cam.z;
}
