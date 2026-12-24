// Tchat
import { Net } from '../../reseau/net.js';
import { AUTEL, OUTIL, BATIMENTS, SORTS, MONSTRES, HYDRO, ORDRE } from '../../regles/index.js';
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
const NOMOUTIL = [
  '',
  'terres',
  'troupes',
  'or',
  'minerais',
  'magie',
  'mine',
  'résistance',
  'invincible',
  'chantiers',
  'alliance',
  'attaque',
  'échange',
  'élimination',
  'pinceau',
  'bombe',
  'tempête déplacée',
  'force de la tempête',
  'tempête immobile',
  'tempête géante',
  'chrono',
  'règne du Roi',
  'bots gelés ou dégelés',
  'carte nettoyée',
];
export function raconter(e, m, pays) {
  const N = (i) => (pays[i].sorte === 0 ? violet(pays[i].nom) : pays[i].nom);
  const h = (i) => i && pays[i].sorte === 0;
  const gros = (i) => pays[i].sorte !== 2;
  if (e.t === 'debut') {
    for (const p of pays) {
      if (p && p.sorte === 0) {
        ligne(`${violet(p.nom)} a rejoint la partie`, 'jaune');
      }
    }
    for (const p of pays) {
      if (p && p.testeur) {
        ligne(`${violet(p.nom)} est en mode testeur : or illimité, actions sans attente`, 'gris');
      }
    }
  } else if (e.t === 'mort' && gros(e.a)) {
    const a = N(e.a);
    const k = e.p ? N(e.p) : '';
    ligne(
      (!k
        ? `${a} est mort(e)`
        : e.c === 'siege'
          ? `${a} a suffoqué, encerclé(e) par ${k}`
          : e.c === 'laser'
            ? e.p === e.a
              ? `${a} s'est rasé tout seul avec son laser`
              : `${a} a été rasé(e) de la carte par le laser de ${k}`
            : e.c === 'bombe'
              ? e.p === e.a
                ? `${a} s'est fait exploser`
                : `${a} a été réduit(e) en cendres par ${k}`
              : `${a} est mort(e), éradiqué(e) par ${k}`) +
        (e.p === m && e.or ? ` (+${nombre(e.or)} or)` : ''),
    );
  } else if (e.t === 'action' && e.r && e.r[0] === 'netherite') {
    ligne([`${N(e.p)} a trouvé de la `, el('span', 'violet', '[Netherite]'), ' !']);
  } else if (e.t === 'bati' && e.type === AUTEL) {
    ligne([`${N(e.p)} a construit un `, el('span', 'violet', '[Autel maudit]')]);
  } else if (e.t === 'poison' && (gros(e.to) || h(e.p))) {
    ligne([`${N(e.p)} a empoisonné ${N(e.to)} : `, el('span', 'vert', '[Poison]')]);
  } else if (e.t === 'laser') {
    ligne([`${N(e.p)} a tiré le `, el('span', 'violet', '[Rayon laser]')]);
  } else if (e.t === 'retour') {
    ligne([
      `${N(e.p)} a envoyé ${e.p === e.to ? 'son propre esprit' : N(e.to)} dans la `,
      el('span', 'violet', '[Deuxième dimension]'),
    ]);
  } else if (e.t === 'test') {
    if (!Net.net || e.p === m || partie.tour < (vuTest.get(e.x) || 0)) {
      return;
    }
    vuTest.set(e.x, partie.tour + 200);
    const c = e.y > 0 && e.y < pays.length && e.x <= OUTIL.TUER ? pays[e.y].nom : '';
    ligne(`[Test] ${N(e.p)} : ${NOMOUTIL[e.x]}${c ? ` (${c})` : ''}`, 'gris');
  } else if (e.t === 'roi') {
    ligne([
      `${N(e.p)} est couronné : `,
      el('span', 'violet', "[Roi d'Europe]"),
      " Tous les bots l'attaquent !",
    ]);
  } else if (e.t === 'chute') {
    ligne(`${N(e.p)} a perdu sa couronne`);
  } else if (e.t === 'fantome') {
    ligne([`${N(e.p)} revient en fantôme et prend possession de : `, el('span', 'violet', `[${N(e.q)}]`)]);
  } else if (e.t === 'echange') {
    ligne([
      `${N(e.p)} a échangé son territoire avec ${N(e.to)} : `,
      el('span', 'violet', '[Changement de pays]'),
    ]);
  } else if (e.t === 'ravage' && h(e.p)) {
    ligne(`La tempête a détruit un bâtiment de ${N(e.p)} : ${BATIMENTS[e.type].nom}`);
  } else if (e.t === 'sort' && SORTS[e.x].icone === 'tempete') {
    ligne([`${N(e.p)} a rendu la tempête `, el('span', 'violet', '[Géante]')]);
  } else if (e.t === 'casse') {
    ligne([`${N(e.p)} a détruit son `, el('span', 'violet', '[Autel maudit]')]);
    if (e.p === m) {
      dire('Autel maudit détruit : tu gagnes de nouveau tout ton or', 3500);
    }
  } else if (e.t === 'screamer') {
    ligne(
      e.a === e.b
        ? `${N(e.a)} s'est fait peur tout seul avec ${MONSTRES[e.k]}`
        : `${N(e.b)} a eu la peur de sa vie : ${MONSTRES[e.k]} envoyé par ${N(e.a)}`,
    );
  } else if (e.t === 'trahison' && gros(e.a) && gros(e.b)) {
    ligne(
      e.juste ? `${N(e.a)} a rompu avec le traître ${N(e.b)}` : `${N(e.a)} a poignardé ${N(e.b)} dans le dos`,
    );
  } else if (e.t === 'allies' && e.force) {
    ligne([`${N(e.a)} a forcé ${N(e.b)} à devenir son allié avec une `, el('span', 'vert', '[Émeraude]')]);
  } else if (e.t === 'allies' && (h(e.a) || h(e.b))) {
    ligne(`${N(e.a)} et ${N(e.b)} sont maintenant alliés`);
  } else if (e.t === 'fini' && (h(e.a) || h(e.b))) {
    ligne(`L'alliance entre ${N(e.a)} et ${N(e.b)} est terminée`);
  } else if (e.t === 'coule' && (h(e.p) || h(e.to))) {
    ligne(`Les troupes de ${N(e.to)} se sont noyées sous les tirs de ${N(e.p)}`);
  } else if (e.t === 'missile' && (e.type >= HYDRO || h(e.p) || h(e.to))) {
    ligne(`${N(e.p)} a lancé : ${BATIMENTS[e.type].nom}${e.to ? ' sur ' + N(e.to) : ''}`);
  } else if (e.t === 'refus' && e.a === m) {
    ligne(`${N(e.b)} refuse ton alliance`, 'gris');
  } else if (e.t === 'don' && (e.a === m || e.b === m)) {
    const q = e.k === ORDRE.DONNER_TROUPES ? nbTroupes(e.n) + ' troupes' : nombre(e.n) + ' or';
    ligne(e.b === m ? `${N(e.a)} t'a donné ${q}` : `Tu as donné ${q} à ${N(e.b)}`, 'gris');
  } else if (e.t === 'absent') {
    ligne(e.x ? `${N(e.p)} a quitté la partie` : `${N(e.p)} a rejoint la partie`, 'jaune');
  } else if (e.t === 'fin' && partie.gagnant) {
    ligne([`${N(partie.gagnant)} a obtenu le progrès `, el('span', 'violet', "[Maître de l'Europe]")]);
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
    if (pays[e.to].sorte !== 2) {
      const N = (i) => (pays[i].sorte === 0 ? violet(pays[i].nom) : pays[i].nom);
      ligne(`${N(e.p)} a maudit ${N(e.to)} : ${nbTroupes(o.troupes)} troupes en moins`);
    }
    if (e.to === m) {
      note(`${pays[e.p].nom} te maudit : tu perds ${nbTroupes(o.troupes)} troupes !`, 'mal', 7000);
    }
  }, 1200);
  cumul.set(k, o);
}
