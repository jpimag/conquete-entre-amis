// Bandeau de la couronne
import { HUMAIN } from '../../regles/index.js';
import { $, el, set } from '../dom.js';
import { svg } from '../carte/icones.js';
import { partie, moi } from '../carte/terrain.js';
import { duree } from '../format.js';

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
  const v = !!partie.roi && partie.phase === 1;
  $('couronne').hidden = !v;
  document.body.classList.toggle('regne', v);
  if (!v) {
    return;
  }
  const r = Math.max(0, Math.ceil((partie.regne() - (partie.tour - partie.debutRegne)) / 10));
  const mien = moi > 0 && partie.estRoi(moi);
  const eq = partie.equipe && partie.pays[partie.roi].sorte === HUMAIN;
  set(
    kQui,
    mien ? (eq ? 'Votre équipe règne' : 'Tu es le Roi') : `${partie.pays[partie.roi].nom} est le Roi`,
  );
  set(kQuoi, mien ? 'Garde ta couronne encore' : "Temps pour l'arrêter");
  set(kT, duree(r));
  $('couronne').classList.toggle('mien', mien);
  $('couronne').classList.toggle('urgent', r <= 15);
}
