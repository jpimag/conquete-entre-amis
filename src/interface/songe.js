// Deuxième dimension, côté affichage
import { Net } from '../reseau/net.js';
import { REGLES } from '../regles/index.js';
import { Screamer } from './panneaux/screamer.js';
import { etat } from './etat.js';
import { $ } from './dom.js';
import { partie, adopter } from './carte/terrain.js';
import { effets } from './carte/effets.js';
import { evenements } from './evenements.js';

/* --- deuxième dimension : la victime voit une copie de la partie où tout le monde l'attaque.
   Ses ordres vont dans la copie, la vraie partie continue sans elle et ses nouvelles attendent le retour --- */
export let enSonge = false;
let retard = [];
let blanchit = false;
export function partir() {
  if (Net.faux) {
    return;
  }
  const F = Net.partie.copie();
  F.cauchemar(Net.siege);
  Net.fauxOrdres = [];
  Net.finFaux = Net.partie.tour + REGLES.dimension.duree;
  Net.faux = F;
  retard = [];
  blanchit = false;
  adopter(F);
  const l = F.evenements;
  F.evenements = [];
  Net.songer(l);
}
function blanchir() {
  if (blanchit) {
    return;
  }
  blanchit = true;
  $('blanc').classList.add('on');
  const F = Net.faux;
  setTimeout(() => {
    if (Net.faux === F) {
      revenir();
    }
    setTimeout(() => $('blanc').classList.remove('on'), 450);
  }, 450);
}
export function revenir() {
  Net.faux = null;
  blanchit = false;
  for (const e of document.querySelectorAll('.reve')) {
    e.remove();
  }
  effets.length = 0;
  $('annonce').hidden = true;
  etat.tDire = 0;
  const l = retard;
  retard = [];
  if (Net.partie && Net.mode === 'jeu') {
    adopter(Net.partie);
    evenements(l);
  }
}
Net.songer = (evs) => {
  if (!Net.faux) {
    return;
  }
  const m = Net.siege;
  enSonge = true;
  try {
    evenements(
      evs.filter(
        (e) =>
          !(
            (e.t === 'mort' && e.a === m) ||
            e.t === 'retour' ||
            e.t === 'fin' ||
            e.t === 'maudit' ||
            (e.t === 'screamer' && e.a !== m)
          ),
      ),
    );
  } finally {
    enSonge = false;
  }
  if (Net.partie.tour >= Net.finFaux || evs.some((e) => e.t === 'mort' && e.a === m)) {
    blanchir();
  }
};
Net.evts = (evs) => {
  if (!Net.faux) {
    return partie === Net.partie && evenements(evs);
  }
  const m = Net.siege;
  if (evs.some((e) => e.t === 'mort' && e.a === m)) {
    retard.push(...evs);
    return revenir();
  }
  for (const e of evs) {
    if (e.t === 'screamer' && e.b === m) {
      Screamer.jouer(e.k);
    }
  }
  retard.push(...evs.map((e) => (e.t === 'screamer' ? { ...e, vu: 1 } : e)));
};
