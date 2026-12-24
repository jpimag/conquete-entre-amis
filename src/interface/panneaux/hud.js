// Bandeaux et compteurs, mis à jour plusieurs fois par seconde
import { Net } from '../../reseau/net.js';
import { Telephone } from '../telephone.js';
import { Pub } from './reclame.js';
import { Testeur } from './testeur.js';
import { MiniJeux } from './mini-jeux.js';
import { AUTEL, REGLES, BATIMENTS, NAVIRE, ORDRE, MAGIE, HUMAIN, NATION, TRIBU } from '../../regles/index.js';
import { etat } from '../etat.js';
import { $, el, set } from '../dom.js';
import { borne } from '../../commun/nombres.js';
import { nombre, nbTroupes, orDe, boost, duree } from '../format.js';
import { svg } from '../carte/icones.js';
import { DRAPEAUX, couleur } from '../carte/drapeaux.js';
import { partie, moi, noms } from '../carte/terrain.js';
import { cam, vers, caseA } from '../carte/camera.js';
import { boutons } from './construction.js';
import { regner } from './couronne.js';
import { dire } from './messages.js';
import { boutique, malusT } from './magie.js';
import { recharge } from './actions.js';
import { hanter } from './mort.js';

const enSecondes = (tour) => Math.ceil((tour - partie.tour) / 10);

function annoncerPhase(p) {
  if (Net.rattrape) {
    dire('Rattrapage de la partie… ' + Math.floor((partie.tour / Math.max(1, Net.cible)) * 100) + ' %', 500);
  } else if (partie.phase === 0 && p) {
    const r = enSecondes(partie.finChoix);
    dire(
      p.depart === undefined
        ? 'Choisis ton emplacement de départ' + (Net.net ? ` (${r} s)` : '')
        : `Départ choisi. Tu peux encore changer (${r} s)`,
      500,
    );
  }
}

// Ce que montrent les onglets du téléphone
function onglets(p) {
  let actions = 'Prêt';
  if (p.libre) {
    actions = `${p.libre} gratuites`;
  } else if (p.action > partie.tour) {
    actions = `${enSecondes(p.action)} s`;
  }
  return {
    bats: `${boutons.filter((b, t) => p.testeur || p.or >= partie.cout(p, t)).length} dispo`,
    magies: String(p.ressources[MAGIE]),
    actions,
    jouer: boost(p),
    tchat: 'Écrire',
  };
}

function afficherMiniJeu(p) {
  const v = !$('bas').hidden || (!!Net.faux && MiniJeux.ouvert);
  $('mini').hidden = !v;
  if (!v) {
    MiniJeux.fermer();
  }
  if (p) {
    set($('boost'), boost(p));
  }
  $('jouer').disabled = MiniJeux.ouvert && !Telephone.actif;
}

// Malus en cours, en bas à droite : autel maudit et tempête
function afficherEffets(p) {
  $('effets').hidden = $('bas').hidden || !p.nbBatiments[AUTEL];
  const t = partie.tempete;
  const v = !$('bas').hidden && t && t.v === moi;
  $('effetT').hidden = !v;
  if (v) {
    set(malusT, `−${Math.round((t.f * REGLES.tempete.malus) / 100)} % de défense`);
  }
}

function afficherChrono(p) {
  const s = partie.phase ? Math.max(0, ((partie.tour - partie.debut) / 10) | 0) : 0;
  set($('temps'), String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
  $('vit').hidden = $('pause').hidden = !!Net.net;
  set($('vit'), '×' + Net.vitesse);
  set($('pause'), Net.pause ? 'Reprendre' : 'Pause');
  $('moi').hidden = !p;
}

function ligneClassement(q, rang, classe) {
  const l = el('tr', classe);
  const n = el('td');
  const i = el('i');
  i.style.background = couleur(q);
  n.append(i, q.nom);
  const part = q.cases / partie.total();
  l.append(
    el('td', '', rang + 1),
    n,
    el('td', '', (part * 100).toFixed(part < 0.1 ? 2 : 1).replace('.', ',') + ' %'),
    el('td', '', orDe(q)),
    el('td', '', nbTroupes(q.cap || partie.max(q))),
  );
  l.onclick = () => {
    const v = noms[q.id];
    if (v) {
      vers(v.X, v.Y, Math.max(cam.z, 2));
    }
  };
  return l;
}

// Les 5 premiers, puis mes voisins au classement si je suis plus loin
function afficherClassement(p) {
  const r = partie.pays.filter((q) => q && q.vivant).sort((a, b) => b.cases - a.cases);
  const m = p ? r.indexOf(p) : -1;
  const rangs = [0, 1, 2, 3, 4];
  if (m > 4) {
    rangs.push(...[m - 1, m, m + 1].filter((k) => k > 4));
  }
  // « ex » et « vo » : lignes que le style cache quand la place manque
  const classe = (k) => (r[k] === p ? 'moi ' : '') + (k > 2 && m !== k ? (k < 5 ? 'ex' : 'vo') : '');
  $('classement')
    .querySelector('tbody')
    .replaceChildren(...rangs.filter((k) => r[k]).map((k) => ligneClassement(r[k], k, classe(k))));
  // téléphone : ma place parmi les pays et les joueurs (sans les petites tribus, sauf s'il n'y a qu'elles)
  if (Telephone.actif) {
    const avecPays = partie.pays.some((q) => q && q.sorte === NATION);
    const l = avecPays ? r.filter((q) => q.sorte !== TRIBU) : r;
    set($('rangN'), p && p.vivant ? `${l.indexOf(p) + 1}/${l.length}` : `${l.length} pays`);
    set($('rangT'), $('temps').textContent);
  }
}

function humeur(q) {
  const r = q.relations[moi];
  if (r < -50) {
    return 'Te déteste';
  }
  if (r < 0) {
    return 'Méfiant';
  }
  return r > 20 ? 'Amical' : 'Neutre';
}

function lienAvecMoi(p, q) {
  if (partie.allies(moi, q.id)) {
    const fin = p.allies.get(q.id);
    const reste = Math.floor(Math.max(0, fin - partie.tour) / 10);
    return el('b', 'a', fin ? `Allié, encore ${duree(reste)}` : 'Coéquipier');
  }
  return q.sorte === HUMAIN ? null : el('span', '', humeur(q));
}

// Le bandeau du pays survolé
function afficherSurvol(p) {
  const s = etat.survol && partie.pays[etat.survol];
  const q = s && s.vivant ? s : null;
  $('info').hidden = !q;
  if (!q) {
    return;
  }
  const n = el('b');
  if (q.sorte === NATION) {
    const f = el('img');
    f.src = DRAPEAUX[q.ni].url;
    f.alt = '';
    n.append(f);
  }
  n.append(q.nom);
  const l = [
    n,
    el('span', '', q === p ? 'Toi' : ['Joueur', 'Pays', 'Tribu'][q.sorte]),
    el('b', '', `${nbTroupes(q.troupes)} / ${nbTroupes(q.cap || partie.max(q))}`),
    el('b', 'o', `${orDe(q)} or (+${nombre(q.rev * 10 + q.moy)}/s)`),
  ];
  if (p && q !== p) {
    l.push(lienAvecMoi(p, q));
  }
  if (q.jeux) {
    l.push(el('b', 'a', `Résistance ${boost(q)}`));
  }
  if (q.poison > partie.tour) {
    l.push(el('b', 'a', `Empoisonné, encore ${enSecondes(q.poison)} s`));
  }
  if (partie.estTraitre(q)) {
    l.push(el('b', 't', `Traître, encore ${enSecondes(q.traitre)} s`));
  }
  q.nbBatiments.forEach((k, t) => {
    if (k) {
      const e = el('span', 'bt');
      e.append(svg(BATIMENTS[t].id), String(k));
      e.title = BATIMENTS[t].nom;
      l.push(e);
    }
  });
  const c = caseA(...etat.souris);
  const minerai = c >= 0 && partie.proprio[c] === q.id ? partie.minerais[c] : 0;
  if (minerai) {
    l.push(el('b', '', ['', 'Fer', 'Diamant', 'Netherite'][minerai]));
  }
  $('info').replaceChildren(...l.filter(Boolean));
}

// Mes troupes, mon or et le prix des bâtiments
function afficherReserves(p) {
  const cap = p.cap || partie.max(p);
  const g = p.gain || 0;
  if (p.poison > partie.tour) {
    $('gain').className = 'poison';
    set($('gain'), `Poison ${enSecondes(p.poison)} s`);
  } else {
    $('gain').className = p.troupes > cap * 0.7 ? 'lent' : '';
    set($('gain'), (g < 0 ? '' : '+') + nombre(Math.abs(g)) + '/s');
  }
  set($('tr'), `${nbTroupes(p.troupes)} / ${nbTroupes(cap)}`);
  $('jauge').firstElementChild.style.width = borne((p.troupes / cap) * 100, 0, 100) + '%';
  set($('orT'), orDe(p));
  set($('orS'), '+' + nombre(p.rev * 10 + p.moy) + '/s');
  set($('env'), `${$('pct').value} % (${nbTroupes((p.troupes * $('pct').value) / 100)})`);
  const navires = partie.navires.filter((n) => n.proprio === moi).length;
  boutons.forEach((b, t) => {
    const prix = partie.cout(p, t);
    set(b.p, nombre(prix).replace(',00', '').replace(',0', ''));
    set(b.compteur, String(t < 6 ? p.nbBatiments[t] : t === NAVIRE ? navires : ''));
    b.classList.toggle('cher', p.or < prix);
  });
}

function ligneEnvoi(icone, troupes, texte, rappel, cl = '') {
  const d = el('div', cl);
  d.append(svg(icone), el('b', '', nbTroupes(troupes)), texte);
  if (rappel) {
    const x = el('button', '', '×');
    x.title = rappel.titre;
    x.onclick = () => Net.ordre(ORDRE.RAPPELER, rappel.id);
    d.append(x);
  }
  return d;
}

// Mes attaques, mes débarquements, puis ceux qui m'attaquent
function afficherAttaques() {
  const zone = $('attaques');
  // un doigt est sur la liste : on ne la remplace pas dessous
  if (zone.matches(':active')) {
    return;
  }
  const cible = (to) => (to ? partie.pays[to].nom : 'Terres libres');
  const miennes = partie.attaques
    .filter((a) => a.f === moi && !a.fin)
    .map((a) =>
      ligneEnvoi(
        'epee',
        a.troupes,
        a.repli ? 'Repli…' : cible(a.to),
        !a.repli && { titre: 'Rappeler les troupes', id: a.id },
      ),
    );
  const bateaux = partie.bateaux
    .filter((b) => b.f === moi)
    .map((b) =>
      ligneEnvoi(
        'bateau',
        b.troupes,
        b.retour ? 'Retour…' : cible(b.to),
        !b.retour && { titre: 'Faire demi-tour', id: b.id },
      ),
    );
  const subies = partie.attaques
    .filter((a) => a.to === moi && !a.fin)
    .map((a) => ligneEnvoi('epee', a.troupes, partie.pays[a.f].nom, null, 'in'));
  zone.replaceChildren(...miennes, ...bateaux, ...subies);
  for (const s of zone.querySelectorAll('svg')) {
    s.style.width = s.style.height = '16px';
  }
}

export function tableau() {
  const now = performance.now();
  const enJeu = Net.mode === 'jeu' || Net.mode === 'fin';
  const p = moi ? partie.pays[moi] : null;
  for (const e of document.querySelectorAll('.jeu')) {
    e.hidden = !enJeu;
  }
  if (!enJeu) {
    document.body.classList.remove('regne', 'teste');
    Telephone.suivre(false);
    Pub.suivre(false);
    $('annonce').hidden = now > etat.tDire;
    return;
  }
  const actif = !!p && p.vivant && partie.phase === 1;
  annoncerPhase(p);
  hanter(p);
  regner();
  Testeur.suivre(p);
  if (Telephone.actif && (etat.survol === moi || now - etat.tVu > 6000)) {
    etat.survol = 0;
  }
  Pub.suivre(Net.mode === 'jeu');
  Telephone.suivre(Net.mode === 'jeu', actif ? p : null, p ? onglets(p) : {});
  $('annonce').hidden = now > etat.tDire;
  $('bas').hidden = $('actions').hidden = $('res').hidden = !actif;
  afficherMiniJeu(p);
  afficherEffets(p);
  afficherChrono(p);
  afficherClassement(p);
  afficherSurvol(p);
  if (actif) {
    recharge(p);
    boutique(p);
    afficherReserves(p);
    afficherAttaques();
  }
}
