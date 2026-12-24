// Bâtiments posés sur la carte
import { ATOME, BATIMENTS, FORT, REGLES, SAM } from '../../regles/index.js';
import { borne } from '../../commun/nombres.js';
import { etat } from '../etat.js';
import { ctx, ecranX, ecranY } from './camera.js';
import { couleur } from './drapeaux.js';
import { pic } from './icones.js';
import { cercle, disque, pointilles, POLICE, texte, visible } from './pinceau.js';
import { moi, partie } from './terrain.js';

// Montrer sa portée ? Les miens quand j'en pose un autre, les antimissiles ennemis quand je vise
function porteeUtile(s) {
  const pareil = etat.pose === s.type && (s.type === FORT || s.type === SAM);
  return (
    (pareil && s.proprio === moi) || (etat.pose >= ATOME && s.type === SAM && !partie.allies(s.proprio, moi))
  );
}

export function dessinerBatiments({ z }) {
  for (const s of partie.batiments) {
    const x = ecranX(s.c);
    const y = ecranY(s.c);
    if (!visible(x, y) || (z < 1.3 && s.proprio !== moi)) {
      continue;
    }
    const r = borne(z * 2.2, 7, 17);
    const enChantier = s.pret > partie.tour;
    ctx.globalAlpha = enChantier ? 0.55 : 1;
    disque(x, y, r, s.proprio === moi ? '#fff' : '#17202ecc');
    disque(x, y, r - 1.8, couleur(partie.pays[s.proprio]));
    pic(ctx, BATIMENTS[s.type].id, x, y, r * 1.25, '#17202e');
    ctx.globalAlpha = 1;
    if (enChantier) {
      const fait = 1 - (s.pret - partie.tour) / BATIMENTS[s.type].temps;
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 3, -1.57, -1.57 + 6.283 * fait);
      ctx.stroke();
    }
    if (s.niv > 1 && r > 8) {
      ctx.font = `700 13px ${POLICE}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#17202e';
      ctx.fillStyle = '#fff';
      texte(s.niv, x + r, y - r + 6);
    }
    if (porteeUtile(s)) {
      ctx.strokeStyle = '#17202e88';
      ctx.lineWidth = 2;
      cercle(x, y, (s.type === FORT ? REGLES.fort.rayon : partie.portee(s)) * z);
      pointilles([5, 5], () => ctx.stroke());
    }
  }
}
