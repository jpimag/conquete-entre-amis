// Panneau Actions
import { Pub } from './pub.js';
import { MiniJeux } from './mini-jeux.js';
import { Net } from '../reseau/net.js';
import { ACTIONS, attente, R } from '../regles/index.js';
import { Telephone } from './telephone.js';
import { etat } from './etat.js';
import { $, el, set } from './dom.js';
import { nb } from './format.js';
import { IC, svg } from './icones.js';
import { coul } from './drapeaux.js';
import { S, moi } from './terrain.js';
import { dire } from './messages.js';
import { resN, choisir, chances } from './ressources.js';
import { troque, troquer } from './magie.js';
import { peut } from './commandes.js';

$('jouer').onclick = () => {
  const p = moi && S.P[moi];
  if (Pub.attente) {
    return dire(`Regarde d'abord la pub : encore ${Pub.attente} s`, 1500);
  }
  if (p && !MiniJeux.ouvert) {
    MiniJeux.ouvrir($('mjeu'), MiniJeux.tirer(), () => Net.ordre(21));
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
    if (IC[a.icone]) {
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
    if (S.tour < S.P[moi].action && !(S.P[moi].libre && !(a && a.cher))) {
      return dire('Attends la fin du temps de recharge');
    }
    if (a && a.pays) {
      return troquer(!troque);
    }
    if (a && a.prix) {
      return Net.ordre(10, i);
    }
    if (a && a.cible) {
      return viser(true);
    }
    Net.ordre(10, i);
    if (!a) {
      dire("Case vide : pas encore d'effet");
    }
  };
  $('cases').append(b);
  return b;
});
// Screamer : on choisit un vrai joueur, encore en vie et connecté
function effrayables() {
  return S.P.filter((q) => q && q.sorte === 0 && q.vivant && !q.absent && (q.id !== moi || q.testeur));
}
export function viser(v, titre = 'À qui faire peur ?', agir = (q) => Net.ordre(15, q.id)) {
  const l = v && moi && S ? effrayables() : [];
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
      i.style.background = coul(q);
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
  p.res.forEach((n, i) => set(resN[i], n));
  if (etat.enduit >= 0 && !p.res[etat.enduit]) {
    choisir(-1);
  }
  const att = Math.max(0, p.action - S.tour);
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
      const g = p.testeur || p.libre || p.res[1] >= R.screamer;
      b.disabled = r > 0 || !g;
      set(
        b.lastChild,
        p.testeur || p.libre || !R.screamer ? 'Gratuit' : `${R.screamer} diamant${R.screamer > 1 ? 's' : ''}`,
      );
      b.title = g ? a.info : `Il te faut ${R.screamer} diamant : mine pour en trouver`;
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
    set(b.lastChild, c === undefined ? a.fini || 'Niveau max' : g ? 'Gratuit' : nb(c).replace(',0', ''));
    b.classList.toggle('choix', !!a.pays && troque);
    b.title =
      a.info && a.nom !== 'Améliorer la mine'
        ? a.info
        : c === undefined
          ? 'La mine est au niveau maximum'
          : chances(p.mine + 1);
  });
}
