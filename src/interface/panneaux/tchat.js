// Tchat
import { Net } from '../../reseau/net.js';
import { AUTEL, OUTIL, BATIMENTS, SORTS, MONSTRES, HYDRO, ORDRE, HUMAIN, TRIBU } from '../../regles/index.js';
import { $, el } from '../dom.js';
import { nombre, nbTroupes } from '../format.js';
import { partie } from '../carte/terrain.js';
import { dire, note } from './messages.js';
import { enSonge } from '../songe.js';

/* --- tchat --- */
export const boite = $('tchat');
// Le nom d'un vrai joueur est entouré de \u0001 pour s'afficher en violet
function violet(n) {
  return `\u0001${n.replaceAll('\u0001', '')}\u0001`;
}
function ligne(parts, cl = '') {
  const e = el('div', cl);
  if (enSonge) {
    e.classList.add('reve');
  }
  for (const x of [].concat(parts)) {
    if (typeof x === 'string') {
      x.split('\u0001').forEach((s, i) => {
        if (s) {
          e.append(i % 2 ? el('span', 'violet', s) : s);
        }
      });
    } else {
      e.append(x);
    }
  }
  $('tlignes').append(e);
  while ($('tlignes').children.length > 80) {
    $('tlignes').firstChild.remove();
  }
  setTimeout(() => e.classList.add('vieux'), 10000);
  $('tlignes').scrollTop = 1e6;
}
export function ecrire(v) {
  boite.classList.toggle('ouvert', v);
  $('tform').hidden = !v;
  if (v) {
    $('tmsg').focus();
  } else {
    $('tmsg').value = '';
    $('tmsg').blur();
  }
  $('tlignes').scrollTop = 1e6;
}
$('btchat').onclick = () => ecrire($('tform').hidden);
$('tform').onsubmit = (e) => {
  e.preventDefault();
  Net.parler($('tmsg').value);
  ecrire(false);
};
$('tmsg').onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') {
    ecrire(false);
  }
};
Net.tchat = (n, t) => ligne(`<${violet(n)}> ${t.replaceAll('\u0001', '')}`);
export const vuTest = new Map(); // les autres joueurs voient ce que fait le testeur, au plus une ligne par outil toutes les 20 s
const NOMOUTIL = {
  [OUTIL.TERRES]: 'terres',
  [OUTIL.TROUPES]: 'troupes',
  [OUTIL.OR]: 'or',
  [OUTIL.MINERAIS]: 'minerais',
  [OUTIL.MAGIE]: 'magie',
  [OUTIL.MINE]: 'mine',
  [OUTIL.BOOST]: 'résistance',
  [OUTIL.INVINCIBLE]: 'invincible',
  [OUTIL.CHANTIERS]: 'chantiers',
  [OUTIL.ALLIER]: 'alliance',
  [OUTIL.ATTAQUER]: 'attaque',
  [OUTIL.ECHANGER]: 'échange',
  [OUTIL.TUER]: 'élimination',
  [OUTIL.PEINDRE]: 'pinceau',
  [OUTIL.BOMBE]: 'bombe',
  [OUTIL.TEMPETE]: 'tempête déplacée',
  [OUTIL.FORCE]: 'force de la tempête',
  [OUTIL.IMMOBILE]: 'tempête immobile',
  [OUTIL.GEANTE]: 'tempête géante',
  [OUTIL.CHRONO]: 'chrono',
  [OUTIL.REGNE]: 'règne du Roi',
  [OUTIL.GELER]: 'bots gelés ou dégelés',
  [OUTIL.NETTOYER]: 'carte nettoyée',
};
const nom = (i) => (partie.pays[i].sorte === HUMAIN ? violet(partie.pays[i].nom) : partie.pays[i].nom);
const estJoueur = (i) => !!i && partie.pays[i].sorte === HUMAIN;
const estTribu = (i) => partie.pays[i].sorte === TRIBU;
const objet = (texte, teinte = 'violet') => el('span', teinte, `[${texte}]`);

function commentMort(e) {
  const a = nom(e.a);
  if (!e.p) {
    return `${a} est mort(e)`;
  }
  const seul = e.p === e.a;
  const k = nom(e.p);
  switch (e.c) {
    case 'siege':
      return `${a} a suffoqué, encerclé(e) par ${k}`;
    case 'laser':
      return seul
        ? `${a} s'est rasé tout seul avec son laser`
        : `${a} a été rasé(e) de la carte par le laser de ${k}`;
    case 'bombe':
      return seul ? `${a} s'est fait exploser` : `${a} a été réduit(e) en cendres par ${k}`;
    default:
      return `${a} est mort(e), éradiqué(e) par ${k}`;
  }
}

// Ce que le tchat raconte de chaque événement : (e, m) avec m = mon numéro de pays. Les affaires des seuls bots
// n'y sont pas, sinon il défilerait trop vite
const RECITS = {
  debut() {
    const presents = partie.pays.filter(Boolean);
    for (const p of presents.filter((p) => p.sorte === HUMAIN)) {
      ligne(`${violet(p.nom)} a rejoint la partie`, 'jaune');
    }
    for (const p of presents.filter((p) => p.testeur)) {
      ligne(`${violet(p.nom)} est en mode testeur : or illimité, actions sans attente`, 'gris');
    }
  },
  absent: (e) => ligne(`${nom(e.p)} a ${e.x ? 'quitté' : 'rejoint'} la partie`, 'jaune'),
  mort(e, m) {
    if (!estTribu(e.a)) {
      ligne(commentMort(e) + (e.p === m && e.or ? ` (+${nombre(e.or)} or)` : ''));
    }
  },
  fin() {
    if (partie.gagnant) {
      ligne([`${nom(partie.gagnant)} a obtenu le progrès `, objet("Maître de l'Europe")]);
    }
  },
  roi: (e) => ligne([`${nom(e.p)} est couronné : `, objet("Roi d'Europe"), " Tous les bots l'attaquent !"]),
  chute: (e) => ligne(`${nom(e.p)} a perdu sa couronne`),

  // alliances
  allies(e) {
    if (e.force) {
      ligne([`${nom(e.a)} a forcé ${nom(e.b)} à devenir son allié avec une `, objet('Émeraude', 'vert')]);
    } else if (estJoueur(e.a) || estJoueur(e.b)) {
      ligne(`${nom(e.a)} et ${nom(e.b)} sont maintenant alliés`);
    }
  },
  fini(e) {
    if (estJoueur(e.a) || estJoueur(e.b)) {
      ligne(`L'alliance entre ${nom(e.a)} et ${nom(e.b)} est terminée`);
    }
  },
  refus(e, m) {
    if (e.a === m) {
      ligne(`${nom(e.b)} refuse ton alliance`, 'gris');
    }
  },
  trahison(e) {
    if (!estTribu(e.a) && !estTribu(e.b)) {
      ligne(
        e.juste
          ? `${nom(e.a)} a rompu avec le traître ${nom(e.b)}`
          : `${nom(e.a)} a poignardé ${nom(e.b)} dans le dos`,
      );
    }
  },
  don(e, m) {
    const quoi = e.k === ORDRE.DONNER_TROUPES ? nbTroupes(e.n) + ' troupes' : nombre(e.n) + ' or';
    if (e.b === m) {
      ligne(`${nom(e.a)} t'a donné ${quoi}`, 'gris');
    } else if (e.a === m) {
      ligne(`Tu as donné ${quoi} à ${nom(e.b)}`, 'gris');
    }
  },

  // combats
  coule(e) {
    if (estJoueur(e.p) || estJoueur(e.to)) {
      ligne(`Les troupes de ${nom(e.to)} se sont noyées sous les tirs de ${nom(e.p)}`);
    }
  },
  missile(e) {
    if (e.type >= HYDRO || estJoueur(e.p) || estJoueur(e.to)) {
      ligne(`${nom(e.p)} a lancé : ${BATIMENTS[e.type].nom}${e.to ? ' sur ' + nom(e.to) : ''}`);
    }
  },
  ravage(e) {
    if (estJoueur(e.p)) {
      ligne(`La tempête a détruit un bâtiment de ${nom(e.p)} : ${BATIMENTS[e.type].nom}`);
    }
  },

  // actions et magie
  action(e) {
    if (e.r && e.r[0] === 'netherite') {
      ligne([`${nom(e.p)} a trouvé de la `, objet('Netherite'), ' !']);
    }
  },
  bati(e) {
    if (e.type === AUTEL) {
      ligne([`${nom(e.p)} a construit un `, objet('Autel maudit')]);
    }
  },
  casse(e, m) {
    ligne([`${nom(e.p)} a détruit son `, objet('Autel maudit')]);
    if (e.p === m) {
      dire('Autel maudit détruit : tu gagnes de nouveau tout ton or', 3500);
    }
  },
  sort(e) {
    if (SORTS[e.x].icone === 'tempete') {
      ligne([`${nom(e.p)} a rendu la tempête `, objet('Géante')]);
    }
  },
  poison(e) {
    if (!estTribu(e.to) || estJoueur(e.p)) {
      ligne([`${nom(e.p)} a empoisonné ${nom(e.to)} : `, objet('Poison', 'vert')]);
    }
  },
  laser: (e) => ligne([`${nom(e.p)} a tiré le `, objet('Rayon laser')]),
  screamer: (e) =>
    ligne(
      e.a === e.b
        ? `${nom(e.a)} s'est fait peur tout seul avec ${MONSTRES[e.k]}`
        : `${nom(e.b)} a eu la peur de sa vie : ${MONSTRES[e.k]} envoyé par ${nom(e.a)}`,
    ),
  retour: (e) =>
    ligne([
      `${nom(e.p)} a envoyé ${e.p === e.to ? 'son propre esprit' : nom(e.to)} dans la `,
      objet('Deuxième dimension'),
    ]),
  fantome: (e) =>
    ligne([`${nom(e.p)} revient en fantôme et prend possession de : `, objet(partie.pays[e.q].nom)]),
  echange: (e) =>
    ligne([`${nom(e.p)} a échangé son territoire avec ${nom(e.to)} : `, objet('Changement de pays')]),

  // mode testeur : dit aux autres ce qui a été changé, une fois toutes les 20 s au plus par outil
  test(e, m) {
    if (!Net.net || e.p === m || partie.tour < (vuTest.get(e.x) || 0)) {
      return;
    }
    vuTest.set(e.x, partie.tour + 200);
    const cible = e.x <= OUTIL.TUER && partie.pays[e.y];
    ligne(`[Test] ${nom(e.p)} : ${NOMOUTIL[e.x]}${cible ? ` (${cible.nom})` : ''}`, 'gris');
  },
};
export function raconter(e, m) {
  if (Object.hasOwn(RECITS, e.t)) {
    RECITS[e.t](e, m);
  }
}
// Les malédictions qui se suivent sont regroupées en une seule ligne
const cumul = new Map();
export function maudits(e, m, pays) {
  const k = e.p + '>' + e.to;
  const o = cumul.get(k) || { troupes: 0 };
  o.troupes += e.troupes;
  clearTimeout(o.t);
  o.t = setTimeout(() => {
    cumul.delete(k);
    if (pays[e.to].sorte !== TRIBU) {
      const N = (i) => (pays[i].sorte === HUMAIN ? violet(pays[i].nom) : pays[i].nom);
      ligne(`${N(e.p)} a maudit ${N(e.to)} : ${nbTroupes(o.troupes)} troupes en moins`);
    }
    if (e.to === m) {
      note(`${pays[e.p].nom} te maudit : tu perds ${nbTroupes(o.troupes)} troupes !`, 'mal', 7000);
    }
  }, 1200);
  cumul.set(k, o);
}
