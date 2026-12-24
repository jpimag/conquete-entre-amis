// Accueil, salon et fin de partie
import { Net } from '../../reseau/net.js';
import { Aspirateur } from './aspirateur.js';
import { MiniJeux } from './mini-jeux.js';
import { REGLES, NIVEAU, orNet, AUTEL, HUMAIN } from '../../regles/index.js';
import { Telephone } from '../telephone.js';
import { etat } from '../etat.js';
import { $, el } from '../dom.js';
import { nombre } from '../format.js';
import { partie, moi } from '../carte/terrain.js';
import { tout } from '../carte/camera.js';
import { dire } from './messages.js';
import { fermer } from './roue.js';
import { centrer } from '../gestes.js';

/* --- écrans --- */
function err(t) {
  $('erreur').textContent = t || '';
  $('erreur').hidden = !t;
}

export function ecrans() {
  const m = Net.mode;
  $('accueil').hidden = m !== 'accueil' && m !== 'attente';
  $('salon').hidden = m !== 'salon';
  $('fin').hidden = m !== 'fin' || vuFin;
  if (m !== 'fin') {
    vuFin = false;
  }
  if (m !== 'jeu') {
    $('mort').hidden = $('effets').hidden = $('effetT').hidden = true;
  }
  if (m !== 'jeu') {
    Aspirateur.regler(0);
    MiniJeux.fermer();
  }
  fermer();
  const occ = m === 'attente';
  for (const b of ['creer', 'rejoindre']) {
    $(b).disabled = !etat.pret || !Net.room || occ;
  }
  $('solo').disabled = !etat.pret || occ;
  $('rejoindre').textContent = occ ? 'Recherche…' : 'Rejoindre';
  const e = m === 'accueil' && Net.lire();
  $('reprendre').hidden = !e;
  $('reprendre').disabled = !etat.pret || (e && e.code && !Net.room);
  if (m === 'salon') {
    const lead = Net.hote || !Net.net;
    const g = Net.net ? Net.gens() : [];
    $('scode').hidden = !Net.net;
    $('stitre').textContent = Net.net ? 'Salon privé' : 'Partie en solo';
    $('lecode').textContent = Net.code;
    $('copier').hidden = !!window.claude;
    $('places').hidden = $('avis').hidden = !Net.net;
    $('places').replaceChildren(
      ...Array.from({ length: REGLES.maxHumains }, (_, i) =>
        el(
          'li',
          g[i] ? '' : 'vide',
          g[i] ? g[i].nom + (g[i].k === Net.K ? ' (toi)' : g[i].test ? ' · testeur' : '') : 'Place libre',
        ),
      ),
    );
    $('niveau').value = Net.cfg.niveau;
    $('nations').value = Net.cfg.nations;
    $('tribus').value = Net.cfg.tribus;
    $('mode').value = Net.cfg.equipe;
    $('mode').parentElement.hidden = !Net.net;
    for (const i of ['niveau', 'nations', 'tribus', 'mode']) {
      $(i).disabled = !lead;
    }
    $('testeur').hidden = !Net.testeur;
    $('lancer').hidden = !lead;
    $('attente').textContent = !lead
      ? "L'hôte lance la partie quand tout le monde est là."
      : g.length > REGLES.maxHumains
        ? 'Les 4 premiers jouent, les autres regardent.'
        : Net.net
          ? 'Garde cette page ouverte pendant la partie.'
          : Telephone.actif
            ? 'Astuce : laisse ton doigt appuyé sur la carte pour les alliances et la construction. Deux doigts pour zoomer.'
            : 'Astuce : clic droit (ou appui long) sur la carte pour les alliances et la construction.';
  }
  if (m === 'fin' && Net.partie) {
    const w = Net.partie.pays[Net.partie.gagnant];
    const eq = Net.cfg.equipe && Net.siege && w && w.sorte === HUMAIN;
    const g = w && (w.id === Net.siege || eq);
    $('ftitre').textContent = g ? 'Victoire !' : (w ? w.nom : 'Personne') + ' gagne';
    $('ftexte').textContent = g
      ? eq
        ? "Votre équipe domine l'Europe."
        : "L'Europe est à toi."
      : "Personne n'a réussi à lui reprendre la couronne.";
    $('encore').hidden = !!Net.net && !Net.hote;
  }
}
let vuFin = false;
Net.change = ecrans;
Net.erreur = err;
function pseudo() {
  Net.nom = $('nom').value.trim().slice(0, 14) || 'Joueur';
  Net.garde('cq-n', Net.nom);
  err();
  $('journal').replaceChildren();
  $('tlignes').replaceChildren();
}
$('niveau').replaceChildren(...NIVEAU.map((n, i) => new Option(n.nom, i)));
$('creer').onclick = () => {
  pseudo();
  Net.creer();
};
$('solo').onclick = () => {
  pseudo();
  Net.salon();
};
$('rejoindre').onclick = () => {
  pseudo();
  const c = $('code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) {
    return err('Le code fait 4 lettres.');
  }
  Net.rejoindre(c);
};
$('code').onkeydown = (e) => {
  if (e.key === 'Enter' && !$('rejoindre').disabled) {
    $('rejoindre').click();
  }
};
$('reprendre').onclick = () => {
  const e = Net.lire();
  if (e) {
    err();
    Net.reprendre(e);
  }
};
function regler() {
  Net.cfg = {
    niveau: +$('niveau').value,
    tribus: +$('tribus').value,
    nations: +$('nations').value,
    equipe: Net.net ? +$('mode').value : 0,
  };
  if (!Net.cfg.nations && !Net.cfg.tribus) {
    Net.cfg.tribus = 50;
  }
  Net.publier();
  ecrans();
}
for (const i of ['niveau', 'nations', 'tribus', 'mode']) {
  $(i).onchange = regler;
}
$('lancer').onclick = () => {
  regler();
  Net.lancer();
  tout();
};
$('copier').onclick = async () => {
  const u = location.href.split('#')[0] + '#' + Net.code;
  try {
    await navigator.clipboard.writeText(u);
    $('copier').textContent = 'Lien copié';
  } catch {
    $('copier').textContent = u;
  }
  setTimeout(() => ($('copier').textContent = "Copier le lien d'invitation"), 4000);
};
$('encore').onclick = () => Net.salon();
$('regarder').onclick = () => {
  vuFin = true;
  ecrans();
};
$('retour').onclick = $('sortir').onclick = () => Net.sortir();
let surQ = 0;
$('quitter').onclick = () => {
  if (Date.now() - surQ < 3000) {
    $('quitter').textContent = 'Quitter';
    surQ = 0;
    Net.sortir();
  } else {
    surQ = Date.now();
    $('quitter').textContent = 'Sûr ?';
    setTimeout(() => ($('quitter').textContent = 'Quitter'), 3000);
  }
};
$('or').onclick = () => {
  const p = partie && moi && partie.pays[moi];
  if (p) {
    dire(
      `Or par seconde : base ${nombre(orNet(p, REGLES.or * 10))}, commerce et trains ${nombre(p.moy)}${p.double ? ' (×2 acheté)' : ''}${p.nbBatiments[AUTEL] ? ` (−${REGLES.autelOr} % avec l'autel maudit)` : ''}`,
      5000,
    );
  }
};
$('vit').onclick = () => (Net.vitesse = (Net.vitesse % 3) + 1);
$('pause').onclick = () => (Net.pause = !Net.pause);
$('moi').onclick = centrer;
$('pct').oninput = () => (etat.tHud = 0);
