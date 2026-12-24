// Effets par-dessus la carte : lasers, explosions, textes qui montent, combats aux frontières
import { REGLES, SORTS } from '../../regles/index.js';
import { borne } from '../../commun/nombres.js';
import { etat } from '../etat.js';
import { nbTroupes } from '../format.js';
import { bandeX, lance } from '../panneaux/magie.js';
import { Telephone } from '../telephone.js';
import { cam, ctx, ecranX, ecranY, HAUTEUR, LARGEUR, vueH, vueL } from './camera.js';
import { luttes, reperer } from './luttes.js';
import { cercle, disque, pointilles, POLICE, texte, visible } from './pinceau.js';
import { moi, partie } from './terrain.js';

// Effets en cours : { c: case, t: début, d: durée, r: rayon et q: couleur, x: texte et k: couleur, a: case d'où part un trait }
export const effets = [];
let tLutte = 0;

// un rayon : halo rouge, cœur blanc, et une boule de feu là où il touche. Il vient du ciel, donc du haut de l'écran
export const rayons = [];
function rayon(X, Y, a, now, z) {
  const L = (REGLES.laser.largeur + 1) * z;
  const x = cam.x + (X + 0.5) * z;
  const y = cam.y + Y * z;
  const v = 1 + Math.sin(now / 35) * 0.08;
  if (x < -L * 2 || x > vueL + L * 2 || y < 0) {
    return;
  }
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - L, 0, x + L, 0);
  for (const [p, q] of [
    [0, '#ff000000'],
    [0.25, '#ff1a1a66'],
    [0.42, '#ff6a5acc'],
    [0.5, '#ffffff'],
    [0.58, '#ff6a5acc'],
    [0.75, '#ff1a1a66'],
    [1, '#ff000000'],
  ]) {
    g.addColorStop(p, q);
  }
  ctx.fillStyle = g;
  ctx.fillRect(x - L, 0, L * 2, Math.min(y, vueH));
  const r = L * 1.5 * v;
  const h = ctx.createRadialGradient(x, y, 0, x, y, r);
  h.addColorStop(0, '#fff');
  h.addColorStop(0.3, '#ffd27acc');
  h.addColorStop(1, '#ff300000');
  ctx.fillStyle = h;
  if (y < vueH + r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

// La bande que le laser va raser, pendant qu'on vise
function dessinerVisee({ z }) {
  if (lance < 0 || !SORTS[lance].laser || !moi) {
    return;
  }
  const X = bandeX >= 0 ? bandeX : Telephone.actif ? -1 : Math.floor((etat.souris[0] - cam.x) / z);
  if (X < 0 || X >= LARGEUR || etat.souris[0] < 0) {
    return;
  }
  const g = REGLES.laser.largeur >> 1;
  const bande = [cam.x + (X - g) * z, cam.y, (2 * g + 1) * z, HAUTEUR * z];
  ctx.fillStyle = '#ff2a2a33';
  ctx.fillRect(...bande);
  ctx.strokeStyle = '#ff5a5a';
  ctx.lineWidth = 2;
  pointilles([8, 6], () => ctx.strokeRect(...bande));
}

export function dessinerLasers(vue) {
  const { z, f, now } = vue;
  dessinerVisee(vue);
  for (const l of partie.lasers) {
    rayon(l.x, Math.min(HAUTEUR, (HAUTEUR * (l.t + f)) / REGLES.laser.duree), 1, now, z);
  }
  // les rayons arrivés en bas s'éteignent
  for (let k = rayons.length - 1; k >= 0; k--) {
    const l = rayons[k];
    const a = (now - l.t) / 700;
    if (a >= 1) {
      rayons.splice(k, 1);
    } else {
      rayon(l.x, HAUTEUR, 1 - a, now, z);
    }
  }
}

// Troupes sur les frontières : bleu = j'attaque, rouge = on m'attaque
export function dessinerLuttes({ z, now }) {
  if (now > tLutte) {
    tLutte = now + 250;
    reperer();
  }
  for (const { a, q } of luttes) {
    if (a.fin) {
      continue;
    }
    q.x += (q.X - q.x) * 0.15;
    q.y += (q.Y - q.y) * 0.15;
    const x = cam.x + q.x * z;
    const y = cam.y + q.y * z;
    if (!visible(x, y)) {
      continue;
    }
    ctx.font = `900 ${borne(z * 2.6, 14, 20)}px ${POLICE}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b1220';
    ctx.fillStyle = a.to === moi ? '#ff5a5a' : '#5bb7ff';
    texte(nbTroupes(a.troupes), x, y + 5);
  }
}

export function dessinerEffets({ z, now }) {
  for (let k = effets.length - 1; k >= 0; k--) {
    const e = effets[k];
    const a = (now - e.t) / e.d;
    if (a >= 1) {
      effets.splice(k, 1);
      continue;
    }
    const x = ecranX(e.c);
    const y = ecranY(e.c);
    ctx.globalAlpha = 1 - a;
    if (e.a !== undefined) {
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ecranX(e.a), ecranY(e.a));
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    if (e.r) {
      disque(x, y, e.r * z * (0.3 + a * 0.8), e.q);
    }
    if (e.x) {
      ctx.font = `700 16px ${POLICE}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#17202e';
      ctx.fillStyle = e.k || '#ffd23f';
      texte(e.x, x, y - 10 - a * 24);
    }
    ctx.globalAlpha = 1;
  }
}

// Cercle qui bat autour du départ choisi, avant le début de la partie
export function dessinerDepart({ z, now }) {
  if (partie.phase !== 0 || !moi || partie.pays[moi].depart === undefined) {
    return;
  }
  const i = partie.pays[moi].depart;
  const r = 22 + Math.sin(now / 200) * 6;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  cercle(ecranX(i), ecranY(i), Math.max(r, z * 5));
  ctx.stroke();
}
