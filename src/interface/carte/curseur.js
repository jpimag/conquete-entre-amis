// Ce qui suit la souris : pinceau du testeur, minerai choisi, bâtiment à poser
import { AUTEL, BATIMENTS, FORT, MAGIE, prixMagie, REGLES, SAM } from '../../regles/index.js';
import { etat } from '../etat.js';
import { nombre } from '../format.js';
import { Testeur } from '../panneaux/testeur.js';
import { resD } from '../panneaux/ressources.js';
import { caseA, ctx, ecranX, ecranY } from './camera.js';
import { pic } from './icones.js';
import { cercle, disque, pointilles, POLICE, texte } from './pinceau.js';
import { moi, partie } from './terrain.js';

export function dessinerPinceauTesteur({ z }) {
  const r = Testeur.rayon();
  if (r && etat.souris[0] > 0) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    cercle(etat.souris[0], etat.souris[1], r * z);
    pointilles([6, 5], () => ctx.stroke());
  }
}

export function dessinerMinerai() {
  if (etat.enduit < 0 || !moi) {
    return;
  }
  const [x, y] = etat.souris;
  const v = resD[etat.enduit];
  ctx.imageSmoothingEnabled = false;
  disque(x + 26, y + 24, 20, '#0f1a2ee0');
  ctx.drawImage(v, x + 13, y + 24 - (v.height * 13) / 12, 26, (v.height * 26) / 12);
}

function rayonDe(type) {
  if (type === FORT) {
    return REGLES.fort.rayon;
  }
  if (type === SAM) {
    return REGLES.sam.rayon;
  }
  return BATIMENTS[type].rayon ? BATIMENTS[type].rayon[1] : 0;
}

export function dessinerPose({ z }) {
  const i = etat.pose >= 0 && moi ? caseA(...etat.souris) : -1;
  if (i < 0) {
    return;
  }
  const p = partie.pays[moi];
  const place = partie.placer(p, etat.pose, i);
  const enMagie = etat.pose === AUTEL;
  const prix = enMagie ? prixMagie(REGLES.autel) : partie.cout(p, etat.pose);
  const assez = (enMagie ? p.ressources[MAGIE] : p.or) >= prix;
  const ok = !place.non && assez;
  const c = place.c ?? i;
  const x = ecranX(c);
  const y = ecranY(c);
  const r = rayonDe(etat.pose);
  const teinte = ok ? '#3ddc84' : '#ff6b6b';
  if (r) {
    ctx.strokeStyle = teinte;
    ctx.globalAlpha = 0.18;
    disque(x, y, r * z, teinte);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  disque(x, y, 16, teinte);
  pic(ctx, BATIMENTS[etat.pose].id, x, y, 20, '#17202e');
  let t = place.non;
  if (ok) {
    t = (place.s ? 'Améliorer : ' : '') + (enMagie ? prix + ' de magie' : nombre(prix) + ' or');
  } else if (!t) {
    t = enMagie ? 'Pas assez de magie' : "Pas assez d'or";
  }
  ctx.font = `700 15px ${POLICE}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#17202e';
  ctx.fillStyle = '#fff';
  texte(t, x, y - 24);
}
