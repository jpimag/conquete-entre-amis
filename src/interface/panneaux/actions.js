// Panneau Actions
import { Pub } from './reclame.js';
import { MiniJeux } from './mini-jeux.js';
import { Net } from '../../reseau/net.js';
import { ACTIONS, attente, REGLES, ORDRE, DIAMANT, HUMAIN } from '../../regles/index.js';
import { Telephone } from '../telephone.js';
import { etat } from '../etat.js';
import { $, el, set } from '../dom.js';
import { nombre } from '../format.js';
import { ICONES, svg } from '../carte/icones.js';
import { couleur } from '../carte/drapeaux.js';
import { partie, moi } from '../carte/terrain.js';
import { dire } from './messages.js';
import { resN, choisir, chances } from './ressources.js';
import { troque, troquer } from './magie.js';
import { peut } from '../commandes.js';

$('jouer').onclick = () => {
  const p = moi && partie.pays[moi];
  if (Pub.attente) {
    return dire(`Regarde d'abord la pub : encore ${Pub.attente} s`, 1500);
  }
  if (p && !MiniJeux.ouvert) {
    MiniJeux.ouvrir($('mjeu'), MiniJeux.tirer(), () => Net.ordre(ORDRE.FINIR_MINI_JEU));
  }
};
/* --- panneau Actions --- */
function petit() {
  return innerWidth < 900;
}
export let ouvert = (Net.garde('cq-actions') || (petit() ? '0' : '1')) === '1';
const cases = ACTIONS.map((a, i) => {
  const b = el('button', a ? '' : 'vide');
  b.type = 'button';
  if (a) {
    b.title = a.info || '';
    if (ICONES[a.icone]) {
      b.append(svg(a.icone));
    }
    b.append(el('span', '', a.nom));
    b.append(el('small', a.prix ? 'prix' : 'niv'));
  } else {
    b.append(el('span', '', 'Vide'));
  }
  b.onclick = () => {
    if (!peut()) {
      return;
    }
    if (partie.tour < partie.pays[moi].action && !(partie.pays[moi].libre && !(a && a.cher))) {
      return dire('Attends la fin du temps de recharge');
    }
    if (a && a.pays) {
      return troquer(!troque);
    }
    if (a && a.prix) {
      return Net.ordre(ORDRE.AGIR, i);
    }
    if (a && a.cible) {
      return viser(true);
    }
    Net.ordre(ORDRE.AGIR, i);
    if (!a) {
      dire("Case vide : pas encore d'effet");
    }
  };
  $('cases').append(b);
  return b;
});
// Screamer : on choisit un vrai joueur, encore en vie et connecté
function effrayables() {
  return partie.pays.filter(
    (q) => q && q.sorte === HUMAIN && q.vivant && !q.absent && (q.id !== moi || q.testeur),
  );
}
export function viser(v, titre = 'À qui faire peur ?', agir = (q) => Net.ordre(ORDRE.EFFRAYER, q.id)) {
  const l = v && moi && partie ? effrayables() : [];
  if (v && !l.length) {
    dire('Aucun autre vrai joueur à viser');
    v = false;
  }
  if (v && Telephone.actif) {
    Telephone.ouvrir('actions');
  } else if (v && !ouvert) {
    tiroir(true);
  }
  $('cibles').hidden = !v;
  $('cases').hidden = !!v;
  if (!v) {
    return;
  }
  const non = el('button', '', 'Annuler');
  non.type = 'button';
  non.onclick = () => viser(false);
  $('cibles').replaceChildren(
    el('b', '', titre),
    ...l.map((q) => {
      const b = el('button');
      const i = el('i');
      b.type = 'button';
      i.style.background = couleur(q);
      b.append(i, q.id === moi ? 'Moi (essai)' : q.nom);
      b.onclick = () => {
        viser(false);
        if (peut()) {
          agir(q);
        }
      };
      return b;
    }),
    non,
  );
  $('cibles').children[1].focus({ preventScroll: true });
}
export function tiroir(v) {
  ouvert = v;
  $('actions').classList.toggle('ferme', !v);
  $('tiroir').replaceChildren(svg(v ? 'droite' : 'gauche'));
  $('tiroir').setAttribute('aria-expanded', v);
  $('tiroir').setAttribute('aria-label', v ? 'Fermer les actions' : 'Ouvrir les actions');
  $('apan').inert = !v && !Telephone.actif;
}
$('tiroir').onclick = () => {
  if (Telephone.actif) {
    return Telephone.basculer('actions');
  }
  tiroir(!ouvert);
  Net.garde('cq-actions', ouvert ? '1' : '0');
};
tiroir(ouvert);
export function recharge(p) {
  p.ressources.forEach((n, i) => set(resN[i], n));
  if (etat.enduit >= 0 && !p.ressources[etat.enduit]) {
    choisir(-1);
  }
  const att = Math.max(0, p.action - partie.tour);
  const r = p.libre ? 0 : att;
  set(
    $('aetat'),
    p.libre
      ? `${p.libre} action${p.libre > 1 ? 's' : ''} gratuite${p.libre > 1 ? 's' : ''}`
      : r
        ? `Encore ${Math.ceil(r / 10)} s`
        : 'Prêt',
  );
  $('actions').classList.toggle('attend', r > 0);
  $('ajauge').firstElementChild.style.width = (1 - r / attente(p)) * 100 + '%';
  cases.forEach((b, i) => {
    const a = ACTIONS[i];
    if (a && a.cible) {
      const g = p.testeur || p.libre || p.ressources[DIAMANT] >= REGLES.screamer;
      b.disabled = r > 0 || !g;
      set(
        b.lastChild,
        p.testeur || p.libre || !REGLES.screamer
          ? 'Gratuit'
          : `${REGLES.screamer} diamant${REGLES.screamer > 1 ? 's' : ''}`,
      );
      b.title = g ? a.info : `Il te faut ${REGLES.screamer} diamant : mine pour en trouver`;
      return;
    }
    if (!a || !a.prix) {
      b.disabled = r > 0;
      if (a && a.detail) {
        set(b.lastChild, a.detail(p));
      } else if (a) {
        set(b.lastChild, `Niveau ${p.mine + 1}`);
        b.title = chances(p.mine);
      }
      return;
    }
    const c = a.prix(p);
    const g = p.libre && !a.cher && !a.pays;
    b.disabled = c === undefined || (!g && (att > 0 || p.or < c));
    set(b.lastChild, c === undefined ? a.fini || 'Niveau max' : g ? 'Gratuit' : nombre(c).replace(',0', ''));
    b.classList.toggle('choix', !!a.pays && troque);
    b.title =
      a.info && a.nom !== 'Améliorer la mine'
        ? a.info
        : c === undefined
          ? 'La mine est au niveau maximum'
          : chances(p.mine + 1);
  });
}
