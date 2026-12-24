// Souris, doigts et clavier
import { Testeur } from './panneaux/testeur.js';
import { Net } from '../reseau/net.js';
import { Pub } from './panneaux/reclame.js';
import { etat } from './etat.js';
import { $ } from './dom.js';
import { borne } from '../commun/nombres.js';
import { partie, moi, noms } from './carte/terrain.js';
import { toile, cam, caler, zoomer, vers, caseA } from './carte/camera.js';
import { poser } from './panneaux/construction.js';
import { dire } from './panneaux/messages.js';
import { choisir } from './panneaux/ressources.js';
import { vise, troque, lance, maudire } from './panneaux/magie.js';
import { ecrire } from './panneaux/tchat.js';
import { peut, clic } from './commandes.js';
import { fermer, roue } from './panneaux/roue.js';

const doigts = new Map();
let seuil = 7;
let debutX = 0;
let debutY = 0;
let bouge = 0;
let appui = 0;
export let maj = false;
let long = false;
toile.addEventListener('pointerdown', (e) => {
  toile.setPointerCapture(e.pointerId);
  if (!doigts.size) {
    bouge = 0;
    long = false;
    debutX = e.clientX;
    debutY = e.clientY;
    seuil = e.pointerType === 'mouse' ? 7 : 14;
  }
  doigts.set(e.pointerId, [e.clientX, e.clientY]);
  etat.souris = [e.clientX, e.clientY];
  clearTimeout(appui);
  if (e.pointerType !== 'mouse' && doigts.size === 1 && etat.pose < 0) {
    appui = setTimeout(() => {
      if (bouge <= seuil && doigts.size === 1) {
        long = true;
        roue(e.clientX, e.clientY);
        if (navigator.vibrate) {
          navigator.vibrate(15);
        }
      }
    }, 450);
  }
});
toile.addEventListener('pointermove', (e) => {
  etat.souris = [e.clientX, e.clientY];
  const o = doigts.get(e.pointerId);
  if (!o) {
    const i = caseA(...etat.souris);
    if (partie && e.pointerType === 'mouse') {
      etat.survol = i >= 0 ? partie.proprio[i] : 0;
    }
    return;
  }
  const n = [e.clientX, e.clientY];
  const dx = n[0] - o[0];
  const dy = n[1] - o[1];
  bouge = Math.max(bouge, Math.hypot(n[0] - debutX, n[1] - debutY)); // un doigt tremble : on mesure l'écart avec le départ, pas le chemin parcouru
  if (doigts.size === 2) {
    bouge = 99;
    const q = [...doigts].find((d) => d[0] !== e.pointerId)[1];
    const h = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    zoomer(h(n, q) / Math.max(1, h(o, q)), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2);
  } else if (bouge > seuil && !long) {
    cam.x += dx;
    cam.y += dy;
    caler();
    fermer();
  }
  doigts.set(e.pointerId, n);
});
toile.addEventListener('pointerup', (e) => {
  clearTimeout(appui);
  if (!doigts.delete(e.pointerId) || bouge > seuil || long) {
    return;
  }
  if (e.button === 2) {
    if (Testeur.arreter()) {
      dire('Terminé');
    } else if (etat.pose >= 0) {
      poser(-1);
    } else if (etat.enduit >= 0) {
      choisir(-1);
    } else if (vise >= 0 || troque || lance >= 0) {
      maudire(false);
    } else {
      roue(e.clientX, e.clientY);
    }
  } else if (e.button === 0) {
    clic(e.clientX, e.clientY);
  }
});
toile.addEventListener('pointercancel', (e) => {
  clearTimeout(appui);
  doigts.delete(e.pointerId);
});
toile.addEventListener('contextmenu', (e) => e.preventDefault());
toile.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    fermer();
    zoomer(Math.exp(-borne(e.deltaY, -120, 120) * 0.0022), e.clientX, e.clientY);
  },
  { passive: false },
);
export function centrer() {
  const n = noms[moi];
  if (n) {
    vers(n.X, n.Y, Math.max(cam.z, 3));
  }
}
addEventListener('keydown', (e) => {
  maj = e.shiftKey;
  if ((/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range') || Net.mode !== 'jeu') {
    return;
  }
  const k = /^(Digit|Numpad)(\d)$/.exec(e.code);
  if (k && peut()) {
    const t = (+k[2] + 9) % 10;
    poser(etat.pose === t ? -1 : t);
  } else if (
    (e.key === 't' || e.key === 'T' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
    ecrire(true);
  } else if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey) {
    $('tiroir').click();
  } else if (e.key === 'Escape') {
    Pub.fermer();
    Testeur.arreter();
    $('mort').hidden = true;
    poser(-1);
    maudire(false);
    etat.sel = 0;
    fermer();
  } else if (e.code === 'Space') {
    e.preventDefault();
    centrer();
  }
  const a = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
  if (a && e.target.type !== 'range') {
    cam.x += a[0];
    cam.y += a[1];
    caler();
  }
});
addEventListener('keyup', (e) => (maj = e.shiftKey));

// Alt+585 dans le salon : mode testeur (pavé numérique ou chiffres du haut)
let combi = '';
addEventListener(
  'keydown',
  (e) => {
    const k = /^(Digit|Numpad)(\d)$/.exec(e.code);
    if (Net.mode !== 'salon' || e.repeat || !k || !(e.altKey || e.getModifierState('AltGraph'))) {
      return;
    }
    e.preventDefault();
    combi = (combi + k[2]).slice(-3);
    if (combi === '585') {
      combi = '';
      Net.tester();
    }
  },
  true,
);
addEventListener(
  'keyup',
  (e) => {
    if (e.key === 'Alt' || e.key === 'AltGraph') {
      combi = '';
    }
  },
  true,
);
