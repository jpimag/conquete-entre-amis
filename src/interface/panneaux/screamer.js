// ===== SCREAMER =====
// Chaque animatronique est une planche d'images (screamer/<nom>.webp) et un cri (screamer/<nom>.mp3).
// Tout est chargé au début de la partie, puis décodé au moment du screamer.
import { MONSTRES } from '../../regles/index.js';

// la planche : n images sur col colonnes, de w × h, à ips images par seconde
const PL = { n: 36, col: 6, w: 960, h: 540, ips: 24 };
const VOLUME = 0.55;
const noms = MONSTRES.map((m) => m.toLowerCase());
const img = [];
const son = [];
let ctx = null;
let boucle = 0;
let charge = null;
let encours = null;
// Le navigateur n'autorise le son qu'après un premier clic
addEventListener(
  'pointerdown',
  () => {
    try {
      ctx = ctx || new AudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    } catch {}
  },
  true,
);
const prendre = async (u) => {
  const r = await fetch(u);
  if (!r.ok) {
    throw Error(u + ' ' + r.status);
  }
  return r.blob();
};
const charger = () =>
  (charge =
    charge ||
    Promise.all(
      noms.map(async (n, k) => {
        try {
          [img[k], son[k]] = await Promise.all([prendre(`screamer/${n}.webp`), prendre(`screamer/${n}.mp3`)]);
        } catch (e) {
          console.warn('screamer', e.message);
          charge = null;
        }
      }),
    ));
async function crier(k) {
  if (!ctx || !son[k]) {
    return null;
  }
  try {
    return await ctx.decodeAudioData(await son[k].arrayBuffer());
  } catch {
    return null;
  }
}
async function jouer(k) {
  if (!img[k]) {
    await charger();
  }
  if (!img[k]) {
    return false;
  }
  const [pl, cri] = await Promise.all([createImageBitmap(img[k]), crier(k)]);
  arreter();
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  c.id = 'screamer';
  c.setAttribute('aria-hidden', 'true');
  document.body.append(c);
  const doux = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const t0 = performance.now();
  const duree = (PL.n / PL.ips) * 1000;
  if (cri) {
    const src = ctx.createBufferSource();
    const v = ctx.createGain();
    v.gain.value = VOLUME;
    src.buffer = cri;
    src.connect(v).connect(ctx.destination);
    src.start();
    encours = src;
  }
  const moi = ++boucle;
  return new Promise((fin) => {
    (function image() {
      const t = performance.now() - t0;
      if (moi !== boucle || t >= duree) {
        c.remove();
        pl.close();
        return fin(true);
      }
      const L = (c.width = innerWidth);
      const H = (c.height = innerHeight);
      const f = Math.min(PL.n - 1, ((t / 1000) * PL.ips) | 0);
      // Le noir arrive et repart en fondu, une seule fois : jamais de clignotement
      g.fillStyle = `rgba(0,0,0,${Math.min(1, t / 90, (duree - t) / 160)})`;
      g.fillRect(0, 0, L, H);
      const z = Math.max(L / PL.w, H / PL.h) * 1.06;
      const s = doux ? 0 : 14 * Math.min(1, t / 200);
      const x = Math.sin(t * 0.09) * s;
      const y = Math.cos(t * 0.117) * s;
      g.globalAlpha = Math.min(1, (duree - t) / 160);
      g.drawImage(
        pl,
        (f % PL.col) * PL.w,
        ((f / PL.col) | 0) * PL.h,
        PL.w,
        PL.h,
        (L - PL.w * z) / 2 + x,
        (H - PL.h * z) / 2 + y,
        PL.w * z,
        PL.h * z,
      );
      g.globalAlpha = 1;
      requestAnimationFrame(image);
    })();
  });
}
// Le cri finit de résonner après l'image, sauf si un autre screamer arrive
function arreter() {
  boucle++;
  if (encours) {
    try {
      encours.stop();
    } catch {}
  }
  encours = null;
  const c = document.getElementById('screamer');
  if (c) {
    c.remove();
  }
}
export const Screamer = { charger, jouer, PL, audio: () => ctx };
