// Démarrage du jeu
import * as Moteur from './moteur/index.js';
import * as Regles from './regles/index.js';
import { BATIMENTS, RESSOURCES, SORTS, REGLES } from './regles/index.js';
import { Testeur } from './interface/panneaux/testeur.js';
import { Telephone } from './interface/telephone.js';
import { Net } from './reseau/net.js';
import { Aspirateur } from './interface/panneaux/aspirateur.js';
import { Screamer } from './interface/panneaux/screamer.js';
import { Pub } from './interface/panneaux/reclame.js';
import { MiniJeux } from './interface/panneaux/mini-jeux.js';
import { Pair } from './reseau/pair.js';
import { MAPGEO } from './donnees/carte-europe.js';
import { etat } from './interface/etat.js';
import './interface/gestes.js';
import { $ } from './interface/dom.js';
import { LARGEUR, HAUTEUR, cam, taille, vers, tout, ecranX, ecranY } from './interface/carte/camera.js';
import { partie, fond } from './interface/carte/terrain.js';
import { image } from './interface/carte/image.js';
import { poser } from './interface/panneaux/construction.js';
import { dire } from './interface/panneaux/messages.js';
import { OBJET, choisir } from './interface/panneaux/ressources.js';
import { vise, troque, lance, maudire } from './interface/panneaux/magie.js';
import { ouvert, tiroir } from './interface/panneaux/actions.js';
import { ecrans } from './interface/panneaux/ecrans.js';

/* --- téléphone --- */
// ce que j'ai en main ; « ' ' » : l'autel maudit a déjà son propre panneau
function enMain() {
  return etat.pose >= 0
    ? BATIMENTS[etat.pose].nom
    : etat.enduit >= 0
      ? OBJET[RESSOURCES[etat.enduit]][0]
      : troque
        ? 'Changer de pays'
        : lance >= 0
          ? SORTS[lance].nom
          : vise >= 0
            ? ' '
            : etat.sel
              ? 'Navire de guerre'
              : Testeur.actif
                ? 'Mode testeur'
                : '';
}
Telephone.init({
  dire,
  outil: enMain,
  annuler() {
    Testeur.arreter();
    poser(-1);
    if (etat.enduit >= 0) {
      choisir(-1);
    }
    maudire(false);
    etat.sel = 0;
    etat.tDire = 0;
    etat.tHud = 0;
  },
  tester() {
    if (Net.mode === 'salon') {
      Net.tester();
    }
  },
  change() {
    tiroir(ouvert);
    if (Net.mode === 'salon') {
      ecrans();
    }
  },
});

/* --- pub --- */
Pub.init({
  libre: () =>
    !MiniJeux.ouvert && !Net.faux && !Net.rattrape && partie && partie.phase === 1 && $('mort').hidden,
  pause: () => Net.pause,
});

/* --- démarrage --- */
function battre() {
  Pair.tic();
  Net.battre();
  if (etat.demo && Net.mode !== 'jeu' && Net.mode !== 'fin') {
    for (let k = 0; k < 2; k++) {
      etat.demo.pas([]);
    }
    etat.demo.evenements.length = 0;
    if (etat.demo.phase === 2) {
      creerDemo();
    }
  }
  if (Net.mode === 'salon' && Net.net) {
    const s = JSON.stringify(Net.gens().map((m) => [m.k, m.nom, m.test])) + Net.hote;
    if (s !== etat.sig) {
      etat.sig = s;
      ecrans();
    }
  }
}
function creerDemo() {
  etat.demo = Moteur.creer({ graine: (Math.random() * 2 ** 31) | 0, niveau: 2, tribus: 90, joueurs: [] });
}
let dw = 0;
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])));
  w.onmessage = () => {
    dw = Date.now();
    battre();
  };
} catch {}
setInterval(() => {
  if (Date.now() - dw > 1000) {
    battre();
  }
}, 50);
addEventListener('resize', () => {
  taille();
  $('tlignes').scrollTop = 1e6;
});
taille();
tout();
async function demarrer(d) {
  $('nom').value = (d && d.nom) || Net.garde('cq-n') || '';
  const h = location.hash.slice(1).toUpperCase();
  if (/^[A-Z]{4}$/.test(h)) {
    $('code').value = h;
  }
  ecrans();
  try {
    const b = Uint8Array.from(atob(MAPGEO.data), (x) => x.charCodeAt(0));
    const r = new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
    Moteur.charger(new Uint8Array(await r.arrayBuffer()), LARGEUR, HAUTEUR);
  } catch (e) {
    $('etat').textContent = 'La carte ne se charge pas : mets ton navigateur à jour.';
    console.error(e);
    return;
  }
  fond();
  creerDemo();
  for (let k = 0; k < 500; k++) {
    etat.demo.pas([]);
  }
  etat.demo.evenements.length = 0;
  etat.pret = true;
  $('etat').textContent = 'Connexion au multijoueur…';
  ecrans();
  requestAnimationFrame(image);
  const use = window.claude && window.claude.use;
  let r = null;
  try {
    r = use ? await window.claude.use('room') : await Pair.ouvrir();
  } catch (e) {
    console.warn('multijoueur', e);
  }
  Net.room = r;
  $('etat').textContent = r
    ? "Multijoueur prêt, jusqu'à 4 joueurs."
    : 'Multijoueur indisponible dans cette vue. Le jeu en solo marche.';
  ecrans();
  if (d && d.e && d.e.v === REGLES.version && Net.mode === 'accueil') {
    Net.reprendre(d.e);
  }
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) {
  hot.snapshot(() => ({ nom: $('nom').value, e: Net.etat() }));
}
if (hot && hot.ready) {
  hot.ready(demarrer);
} else {
  demarrer(hot && hot.data);
}

// Porte d'entrée des tests automatiques et de la console du navigateur
window.__t = {
  Net,
  cam,
  vers,
  ex: ecranX,
  ey: ecranY,
  get partie() {
    return partie;
  },
  modules: { ...Regles, Aspirateur, MAPGEO, MiniJeux, Moteur, Net, Pair, Pub, Screamer, Telephone, Testeur },
};
