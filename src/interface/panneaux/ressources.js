// Ressources de la mine
import { RESSOURCES, REGLES, ORDRE } from '../../regles/index.js';
import { Testeur } from './testeur.js';
import { Net } from '../../reseau/net.js';
import { etat } from '../etat.js';
import { $, el } from '../dom.js';
import { nombre } from '../format.js';
import { partie, moi } from '../carte/terrain.js';
import { poser } from './construction.js';
import { dire } from './messages.js';
import { maudire } from './magie.js';
import { peut } from '../commandes.js';

/* --- ressources de la mine --- */
const LINGOT = [
  '....########',
  '...#llllllm#',
  '..#lmmmmmmd#',
  '.#lmmmmmmdd#',
  '##########d#',
  '#mmmmmmmm#d#',
  '#mmmmmmmm##.',
  '#dddddddd#..',
  '##########..',
];
const GEMME = [
  '...######...',
  '..#llmmmd#..',
  '.#llmmmmdd#.',
  '#llmmmmmmdd#',
  '.#mlmmmmdd#.',
  '..#mlmmdd#..',
  '...#mmdd#...',
  '....#dd#....',
  '.....##.....',
];
const TAILLE = [
  '....####....',
  '...#llmm#...',
  '..#llmmmm#..',
  '..#lmmmmd#..',
  '..#lmmmmd#..',
  '..#lmmmmd#..',
  '..#mmmmdd#..',
  '...#mddd#...',
  '....####....',
];
const FIOLE = [
  '....####....',
  '....#ll#....',
  '...##ll##...',
  '..#lmmmmd#..',
  '.#lmmmmmmd#.',
  '.#lmmlmmmd#.',
  '.#mmmmmmdd#.',
  '..#mmmddd#..',
  '...######...',
];
export const OBJET = {
  magie: ['Magie', FIOLE, '#f3c8ff', '#b44dff', '#6f1fb8', '#2e0a52'],
  or: ['Or', LINGOT, '#fffb9a', '#ffd23f', '#c98a12', '#6b4708'],
  fer: ['Fer', LINGOT, '#ffffff', '#d6d9de', '#8f959e', '#454b55'],
  diamant: ['Diamant', GEMME, '#d8fffb', '#4aedd9', '#1fa39a', '#0b4f4c'],
  emeraude: ['Émeraude', TAILLE, '#b4ffcc', '#2ee56b', '#12933f', '#07461d'],
  netherite: ['Netherite', LINGOT, '#b7a6ad', '#6f6167', '#4a3f44', '#1b1518'],
};
export function dessin(k) {
  const [, m, l, c, d, b] = OBJET[k];
  const v = document.createElement('canvas');
  v.width = 12;
  v.height = m.length;
  const x = v.getContext('2d');
  m.forEach((r, j) =>
    [...r].forEach((q, i) => {
      if (q !== '.') {
        x.fillStyle = q === 'l' ? l : q === 'm' ? c : q === 'd' ? d : b;
        x.fillRect(i, j, 1, 1);
      }
    }),
  );
  return v;
}
const USAGE = {
  fer: 'petite résistance aux attaques',
  diamant: "résiste un peu mieux qu'un poste de défense, et totalement à la bombe A",
  netherite: 'la meilleure résistance aux attaques, et invulnérable à toutes les bombes',
  emeraude: 'force un pays à devenir ton allié',
  magie: "gagnée avec l'action Magie",
};
export const resD = RESSOURCES.map(dessin);
export const resN = RESSOURCES.map((k, i) => {
  const e = el('button');
  const b = el('b', '', '0');
  e.type = 'button';
  e.title = `${OBJET[k][0]} : ${USAGE[k]}${REGLES.couche[k] ? `. 1 clic = ${REGLES.couche[k].cases} cases` : ''}`;
  e.setAttribute('aria-pressed', 'false');
  e.append(dessin(k), b);
  e.onclick = () => {
    if (!peut()) {
      return;
    }
    if (k === 'magie') {
      return dire(
        partie.pays[moi].ressources[i]
          ? 'Dépense ta magie dans les cases violettes, sous les bâtiments'
          : "Tu n'as pas de magie : utilise l'action Magie",
      );
    }
    if (etat.enduit === i) {
      return choisir(-1);
    }
    if (!partie.pays[moi].ressources[i]) {
      return dire(
        `Tu n'as pas ${k === 'emeraude' ? "d'" : 'de '}${OBJET[k][0].toLowerCase()} : mine pour en trouver`,
      );
    }
    choisir(i);
  };
  $('res').append(e);
  return b;
});
export function choisir(k) {
  if (k >= 0) {
    Testeur.arreter();
    maudire(false);
    poser(-1);
    etat.sel = 0;
    dire(
      k === 2
        ? 'Émeraude : clique sur un pays pour forcer une alliance'
        : `${OBJET[RESSOURCES[k]][0]} : clique sur ton territoire, plusieurs fois pour l'étaler`,
      3200,
    );
  } else if (/ : (clique|touche) sur/.test($('annonce').textContent)) {
    etat.tDire = 0;
  }
  etat.enduit = k;
  resN.forEach((b, i) => {
    b.parentNode.classList.toggle('pris', i === k);
    b.parentNode.setAttribute('aria-pressed', i === k);
  });
}
export function forcer(to) {
  const q = partie.pays[to];
  if (!to || to === moi) {
    return dire('Clique sur un pays ennemi');
  }
  if (partie.allies(moi, to)) {
    return dire(`${q.nom} est déjà ton allié`);
  }
  Net.ordre(ORDRE.FORCER_ALLIANCE, to);
  choisir(-1);
}
export function enduire(i) {
  if (partie.proprio[i] !== moi) {
    return dire('Clique sur ton territoire');
  }
  if (!partie.couvrable(moi, etat.enduit, i)) {
    return dire('Tout ce territoire est déjà renforcé');
  }
  Net.ordre(ORDRE.COUVRIR, etat.enduit, i);
}
export function chances(n) {
  return (
    `Niveau ${n + 1} : ` +
    REGLES.filons[n]
      .map(
        ([k, a, b, c]) =>
          `${OBJET[k][0].toLowerCase()} ${a === b ? nombre(a) : `${nombre(a)} à ${nombre(b)}`} (${c} %)`,
      )
      .join(', ')
  );
}
export function trouve([k, n]) {
  const t =
    OBJET[k][0].toLowerCase() + (n > 1 && k !== 'or' && (k === 'diamant' || k === 'emeraude') ? 's' : '');
  dire(`+${nombre(n)} ${t}`, 2600);
  $('annonce').prepend(dessin(k));
  const e = k === 'or' ? $('or') : resN[RESSOURCES.indexOf(k)].parentNode;
  e.classList.remove('plus');
  void e.offsetWidth;
  e.classList.add('plus');
}
