// Noms des pays : drapeau, troupes et petites icônes au-dessus
import { NATION, TRIBU } from '../../regles/index.js';
import { nbTroupes } from '../format.js';
import { cam, ctx } from './camera.js';
import { DRAPEAUX } from './drapeaux.js';
import { pic } from './icones.js';
import { POLICE, texte, visible } from './pinceau.js';
import { moi, noms, partie } from './terrain.js';

function plusGrand() {
  let g = 0;
  for (let i = 1; i < partie.pays.length; i++) {
    if (partie.pays[i].vivant && partie.pays[i].cases > (g ? partie.pays[g].cases : 0)) {
      g = i;
    }
  }
  return g;
}

function iconesDe(p, premier) {
  const l = [];
  if (p.id === premier && partie.phase) {
    l.push(['roi', '#ffd23f']);
  }
  if (moi && p.id !== moi && partie.allies(moi, p.id)) {
    l.push(['main', '#0d7a35']);
  }
  if (partie.estTraitre(p)) {
    l.push(['traitre', '#d8233c']);
  }
  if (p.poison > partie.tour) {
    l.push(['poison', '#1f9d3a']);
  }
  if (moi && partie.pays[moi].demandes.has(p.id)) {
    l.push(['main', '#1e62d8']);
  }
  return l;
}

function encre(p) {
  if (p.id === moi) {
    return '#0b0f16';
  }
  return ['#10151f', '#33373f', '#5f5e60'][p.sorte];
}

export function dessinerNoms({ z }) {
  const premier = plusGrand();
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (let i = 1; i < partie.pays.length; i++) {
    const l = noms[i];
    const p = partie.pays[i];
    if (!l || !p.vivant) {
      continue;
    }
    // le nom glisse doucement vers sa nouvelle place
    l.x += (l.X - l.x) * 0.1;
    l.y += (l.Y - l.y) * 0.1;
    l.d += (l.D - l.d) * 0.1;
    const t = Math.min((l.d * z) / Math.max(3.2, p.nom.length * 0.5), l.d * z * 0.42, 64);
    if (t < 7.5 && !(i === moi && partie.phase)) {
      continue;
    }
    const T = Math.max(t, i === moi ? 12 : 0);
    const x = cam.x + l.x * z;
    const y = cam.y + l.y * z;
    if (!visible(x, y, 200)) {
      continue;
    }
    ctx.font = `${p.sorte === TRIBU ? 600 : 700} ${T}px ${POLICE}`;
    ctx.fillStyle = encre(p);
    ctx.lineWidth = T * 0.14;
    ctx.strokeStyle = p.sorte === TRIBU ? '#ffffff55' : '#ffffff80';
    texte(p.nom, x, y);
    if (p.sorte === NATION) {
      const w = ctx.measureText(p.nom).width;
      const h = T * 0.72;
      ctx.drawImage(DRAPEAUX[p.ni], x - w / 2 - h * 1.5 - T * 0.25, y - h * 0.95, h * 1.5, h);
    }
    ctx.font = `600 ${T * 0.62}px ${POLICE}`;
    texte(nbTroupes(p.troupes), x, y + T * 0.68);
    const icones = iconesDe(p, premier);
    let X = x - (icones.length - 1) * T * 0.5;
    const s = Math.max(12, T * 0.85);
    for (const [n, q] of icones) {
      const g = n === 'roi' && partie.roi === i ? 2.2 : 1; // le Roi couronné se voit de loin
      pic(ctx, n, X, y - T * 1.25 - (g - 1) * s * 0.45, s * g, q);
      X += s * 1.1;
    }
  }
}
