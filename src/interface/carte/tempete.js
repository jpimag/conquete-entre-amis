// Dessin de la tempête
import { Net } from '../../reseau/net.js';
import { Aspirateur } from '../panneaux/aspirateur.js';
import { borne } from '../../commun/nombres.js';
import { partie } from './terrain.js';
import { ctx, cam, vueL, vueH } from './camera.js';

// La tempête : un tourbillon en gros pixels, un par case de la carte, assez transparent pour voir les pays dessous.
// Que du dessin, rien ici ne change la partie. Sa puissance s'écrit au milieu, de I à VIII
const ROMAIN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
function puissance(f) {
  return borne(1 + Math.floor(((f - 10) * 7) / 90), 1, 8);
}
const PX = 272;
const tvC = document.createElement('canvas');
tvC.width = tvC.height = PX;
const tvX = tvC.getContext('2d');
const tvI = tvX.createImageData(PX, PX);
let tvT = 0;
let rVu = 0;
// du plus sombre au plus clair : rouge, vert, bleu, opacité
const TEINTES = [
  [24, 30, 46, 165],
  [58, 68, 92, 140],
  [122, 136, 164, 130],
  [226, 234, 248, 165],
];
function pixeliser(r, now) {
  const d = tvI.data;
  const a = now / 420;
  const m = PX / 2;
  const m0 = Math.max(0, Math.floor(m - r - 2));
  const m1 = PX - m0;
  d.fill(0);
  for (let y = m0; y < m1; y++) {
    for (let x = m0; x < m1; x++) {
      const X = x - m;
      const Y = y - m;
      const l = Math.sqrt(X * X + Y * Y) / r;
      const q = Math.imul(Math.imul(x, 374761393) ^ Math.imul(y, 668265263), 1274126177);
      const h = (((q ^ (q >>> 15)) >>> 8) & 1023) / 1023;
      // bord effiloché
      if (l > 1 || (l > 0.74 && h < (l - 0.74) * 3.2)) {
        continue;
      }
      const v = Math.sin(3 * Math.atan2(Y, X) + l * 7.5 + a * 2);
      const t = TEINTES[l < 0.24 ? 0 : v > 0.62 ? 3 : v > 0.1 ? 2 : v > -0.5 ? 1 : 0];
      const i = (y * PX + x) * 4;
      d[i] = t[0];
      d[i + 1] = t[1];
      d[i + 2] = t[2];
      d[i + 3] = t[3] * (l < 0.24 ? 1 : 1.08 - l * 0.45);
    }
  }
  // débris
  for (let b = 0; b < 14; b++) {
    const l = r * (0.32 + 0.6 * ((b * 0.618) % 1));
    const w = -a * (1.5 - (0.8 * l) / r) + b * 2.4;
    const i = (Math.round(m + Math.sin(w) * l) * PX + Math.round(m + Math.cos(w) * l)) * 4;
    const q = b % 3 ? [201, 180, 138] : [93, 107, 82];
    d[i] = q[0];
    d[i + 1] = q[1];
    d[i + 2] = q[2];
    d[i + 3] = 235;
  }
  tvX.putImageData(tvI, 0, 0);
}
// Volume : nul de loin ou dézoomé, maximum quand la tempête est au milieu de l'écran et la caméra très proche
export function aspirer(z) {
  const t = partie.tempete;
  let v = 0;
  if (t && t.r && Net.mode === 'jeu' && !Net.pause && !document.hidden) {
    const d =
      Math.hypot(cam.x + (t.x / 100) * z - vueL / 2, cam.y + (t.y / 100) * z - vueH / 2) - t.r * z * 0.5;
    const pres = borne(1 - d / (Math.hypot(vueL, vueH) * 0.55), 0, 1);
    const zoom = borne((z - 1.5) / 16, 0, 1);
    v = 0.5 * Math.pow(zoom, 1.3) * pres * pres;
  }
  Aspirateur.regler(v);
}
export function tornade(z, now, f) {
  const t = partie.tempete;
  if (!t || !t.r) {
    return;
  }
  const X = Math.round((t.x + t.vx * f) / 100);
  const Y = Math.round((t.y + t.vy * f) / 100);
  const x = cam.x + (X + 0.5) * z;
  const y = cam.y + (Y + 0.5) * z;
  rVu = rVu ? rVu + (t.r - rVu) * 0.18 : t.r;
  const r = rVu * z;
  if (x < -r - 40 || y < -r - 40 || x > vueL + r + 40 || y > vueH + r + 40) {
    return;
  }
  if (now - tvT > 80) {
    tvT = now;
    pixeliser(rVu, now);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tvC, cam.x + (X - PX / 2) * z, cam.y + (Y - PX / 2) * z, PX * z, PX * z);
  ctx.restore();
  return () => {
    ctx.save();
    const n = ROMAIN[puissance(t.f) - 1];
    const p = borne(r * (n.length > 3 ? 0.42 : 0.55), 14, 90);
    ctx.font = `700 ${p}px Overpass,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, p * 0.14);
    ctx.strokeStyle = '#17202e';
    ctx.fillStyle = '#fff';
    ctx.strokeText(n, x, y + p * 0.05);
    ctx.fillText(n, x, y + p * 0.05);
    ctx.restore();
  };
}
