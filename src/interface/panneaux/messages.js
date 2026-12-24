// Annonces en haut et notes dans le journal
import { Telephone } from '../telephone.js';
import { etat } from '../etat.js';
import { $, el } from '../dom.js';
import { enSonge } from '../songe.js';

export function dire(t, d = 1800) {
  $('annonce').textContent = Telephone.texte(t);
  $('annonce').hidden = false;
  etat.tDire = performance.now() + d;
}
export function note(t, cl = '', d = 6000, act) {
  const e = el('div', cl, Telephone.texte(t));
  if (enSonge) {
    e.classList.add('reve');
  }
  if (act) {
    const r = el('div', 'rang');
    for (const [n, f, k] of act) {
      const b = el('button', k || '', n);
      b.onclick = () => {
        f();
        e.remove();
      };
      r.append(b);
    }
    e.append(r);
  }
  $('journal').append(e);
  while ($('journal').children.length > 3) {
    $('journal').firstChild.remove();
  }
  setTimeout(() => e.remove(), d);
  return e;
}
