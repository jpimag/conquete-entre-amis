// ===== MINI-JEUX ===== chacun fini donne de la résistance (ORDRE.FINIR_MINI_JEU). Tout se passe chez le joueur, le hasard ici est donc libre.
// 0 : appuyer sur les nombres de 1 à 40 dans l'ordre. 1 : relier 16 câbles par couleur. Une erreur et on recommence.
import { el } from '../dom.js';
import { cables } from './cables.js';
import { melange } from './melange.js';

const NB = 40;
let zone = null;
let mot = null;
let fin = 0;

function nombres(gagne, rate) {
  const g = el('div', 'mnb');
  let n = 1;
  let stop = false;
  for (const x of melange(Array.from({ length: NB }, (_, i) => i + 1))) {
    const b = el('button', '', x);
    const appui = () => {
      if (stop || b.classList.contains('ok')) {
        return;
      }
      if (x === n) {
        b.classList.add('ok');
        if (n++ === NB) {
          stop = true;
          gagne();
        }
        return;
      }
      stop = true;
      b.classList.add('non');
      rate();
      setTimeout(() => {
        for (const e of g.children) {
          e.className = '';
        }
        n = 1;
        stop = false;
      }, 450);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button === 0) {
        appui();
      }
    });
    b.addEventListener('click', (e) => {
      if (!e.detail) {
        appui();
      }
    });
    g.append(b);
  }
  const cadre = el('div', 'mcadre');
  cadre.append(g);
  return cadre;
}

const JEUX = [
  { nom: `Appuie de 1 à ${NB} dans l'ordre`, faire: nombres },
  { nom: 'Relie les câbles de la même couleur', faire: cables },
];
function ouvrir(z, n, gagne) {
  fermer();
  zone = z;
  const j = JEUX[n];
  const t = el('h3', '', j.nom);
  const p = el('p', '', 'Une erreur et tu recommences');
  p.setAttribute('role', 'status');
  const rate = () => {
    p.textContent = 'Raté, recommence !';
    p.className = 'non';
    clearTimeout(mot);
    mot = setTimeout(() => {
      p.textContent = 'Une erreur et tu recommences';
      p.className = '';
    }, 1600);
  };
  const ok = () => {
    clearTimeout(mot);
    p.textContent = 'Terminé !';
    p.className = 'oui';
    gagne();
    fin = setTimeout(fermer, 800);
  };
  const x = el('button', 'mfermer', 'Fermer');
  x.type = 'button';
  x.onclick = fermer;
  z.replaceChildren(t, p, x, j.faire(ok, rate));
  z.hidden = false;
  document.body.classList.add('joue');
}
function fermer() {
  if (!zone) {
    return;
  }
  clearTimeout(mot);
  clearTimeout(fin);
  zone.hidden = true;
  zone.replaceChildren();
  zone = null;
  document.body.classList.remove('joue');
}

export const MiniJeux = {
  ouvrir,
  fermer,
  tirer: () => (Math.random() * JEUX.length) | 0, // une chance sur deux
  get ouvert() {
    return !!zone;
  },
};
