// Bandeau de la couronne
import { $, el, set } from './dom.js';
import { svg } from './icones.js';
import { S, moi } from './terrain.js';
import { duree } from './format.js';

// Couronne : qui règne, et combien de temps il reste. Vu par tout le monde
const kQui = el('span');
const kT = el('b');
const kQuoi = el('small');
{
  const d = el('div');
  d.append(kQui, kQuoi);
  $('couronne').append(svg('roi'), d, kT);
}
export function regner() {
  const v = !!S.roi && S.phase === 1;
  $('couronne').hidden = !v;
  document.body.classList.toggle('regne', v);
  if (!v) {
    return;
  }
  const r = Math.max(0, Math.ceil((S.regne() - (S.tour - S.roiT)) / 10));
  const mien = moi > 0 && S.estRoi(moi);
  const eq = S.equipe && S.P[S.roi].sorte === 0;
  set(kQui, mien ? (eq ? 'Votre équipe règne' : 'Tu es le Roi') : `${S.P[S.roi].nom} est le Roi`);
  set(kQuoi, mien ? 'Garde ta couronne encore' : "Temps pour l'arrêter");
  set(kT, duree(r));
  $('couronne').classList.toggle('mien', mien);
  $('couronne').classList.toggle('urgent', r <= 15);
}
