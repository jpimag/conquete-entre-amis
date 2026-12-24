// Écran de mort
import { Net } from '../../reseau/net.js';
import { REGLES, ORDRE } from '../../regles/index.js';
import { $, el, set } from '../dom.js';
import { svg } from '../carte/icones.js';
import { partie, moi } from '../carte/terrain.js';
import { fermer } from './roue.js';

/* --- écran de mort --- */
// Revenir en fantôme : sur l'écran de mort, et en bas de l'écran quand on regarde la suite
const revenants = ['mfantome', 'fantome'].map((i) => {
  const b = $(i);
  const t = el('span');
  const s = el('small');
  b.append(svg('fantome'), t, s);
  t.textContent = 'Revenir en fantôme';
  b.onclick = () => {
    if (moi && partie.peutRevenir(partie.pays[moi])) {
      Net.ordre(ORDRE.REVENIR);
    }
  };
  return { b, s };
});
export function hanter(p) {
  const v = Net.mode === 'jeu' && !Net.faux && !Net.rattrape && !!p && !p.vivant && partie.peutRevenir(p);
  const r = v ? Math.ceil((REGLES.fantome.limite - (partie.tour - partie.debut)) / 10) : 0;
  for (const { b, s } of revenants) {
    b.hidden = !v || (b.id === 'fantome' && !$('mort').hidden);
    if (v) {
      set(s, `dans un petit pays au hasard, encore ${(r / 60) | 0}:${String(r % 60).padStart(2, '0')}`);
    }
  }
}
let bilan = '';
export function mourir() {
  const s = Math.max(0, ((partie.tour - partie.debut) / 10) | 0);
  const t = `${(s / 60) | 0}min ${s % 60}s`;
  const r = `#${partie.pays.filter((q) => q && q.vivant && q.id !== moi).length + 1}/${partie.pays.length - 1}`;
  $('mtemps').replaceChildren(svg('sablier'), t);
  $('mrang').replaceChildren(svg('barres'), r);
  $('mpart').replaceChildren(svg('partage'));
  bilan =
    `J'ai survécu ${t} (${r}) dans OPEN ~what? ` +
    (window.claude ? 'https://jpimag.github.io/conquete-entre-amis/' : location.href.split('#')[0]);
  fermer();
  $('mort').hidden = false;
  hanter(partie.pays[moi]);
  ($('mfantome').hidden ? $('mvoir') : $('mfantome')).focus();
}
$('mvoir').onclick = () => ($('mort').hidden = true);
$('mquit').onclick = () => {
  $('mort').hidden = true;
  Net.sortir();
};
$('mpart').onclick = async () => {
  try {
    await navigator.clipboard.writeText(bilan);
    $('mpart').replaceChildren(svg('ok'));
    setTimeout(() => $('mpart').replaceChildren(svg('partage')), 2000);
  } catch {
    prompt('Copie ce texte :', bilan);
  }
};
