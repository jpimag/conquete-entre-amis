// Barre des bâtiments
import { BATIMENTS } from '../../regles/index.js';
import { Testeur } from './testeur.js';
import { etat } from '../etat.js';
import { $, el } from '../dom.js';
import { svg } from '../carte/icones.js';
import { dire } from './messages.js';
import { choisir } from './ressources.js';
import { maudire } from './magie.js';

export const boutons = BATIMENTS.slice(0, 10).map((b, t) => {
  const e = el('button');
  e.type = 'button';
  e.title = `${b.nom} : ${b.info}`;
  e.setAttribute('aria-label', b.nom);
  const k = el('kbd', '', (t + 1) % 10);
  const n = el('em', '', '0');
  const p = el('span', '', '');
  e.append(k, n, svg(b.id), el('small', 'nom', b.nom.replace('Navire de guerre', 'Navire')), p);
  e.compteur = n;
  e.p = p;
  e.onclick = () => poser(etat.pose === t ? -1 : t);
  $('bats').append(e);
  return e;
});
export function poser(t) {
  if (t >= 0) {
    Testeur.arreter();
  }
  etat.pose = t;
  boutons.forEach((b, i) => b.classList.toggle('pris', i === t));
  if (etat.enduit >= 0) {
    choisir(-1);
  }
  if (t >= 0) {
    maudire(false);
    etat.sel = 0;
    dire(`${BATIMENTS[t].nom} : ${BATIMENTS[t].info}.`, 2600);
  }
}
