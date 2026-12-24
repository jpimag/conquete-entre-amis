// ===== PUB ===== de vraies pubs YouTube passent devant l'écran au hasard, chacun les siennes. Plusieurs peuvent se superposer.
// Pas de « pub » ni de « youtube » dans le nom de ces fichiers : un bloqueur de pub les refuserait, et le jeu entier avec.
// Les vidéos restent chez YouTube (lecteur officiel, rien n'est copié). Que de l'affichage : la partie n'est pas touchée, Math.random est donc permis.
import { el } from '../dom.js';
import { charger } from './lecteur-video.js';
// chaîne officielle @vendezvotrevoiturefr. La première passe une fois sur deux
const VIDEOS = ['aXJ5eTk_FcE', 'HBBkhMRmjaQ', '1DVs7YZQt0M', 'GrxHwjjaHIM', '3__Ai8xUHp0'];
const CHANCE = 150; // chaque seconde de jeu, une chance sur 150
const OBLIGE = 7; // secondes à regarder avant de pouvoir fermer
const SITE = 'https://jpimag.github.io/conquete-entre-amis/';
const MAX = 8; // garde-fou : jamais plus de lecteurs en même temps
// états du lecteur YouTube
const YT_FINIE = 0;
const YT_LECTURE = 1;
let J = null;
let seconde = 0;
let tirages = 0;
const pubs = new Set();
// dans la version Claude, les vidéos d'autres sites sont interdites
const surClaude = () => !!(window.claude && window.claude.use);
const VOITURE =
  '<svg viewBox="0 0 120 56" aria-hidden="true"><path d="M8 38V28l16-4 14-15h38l18 15 18 5v9z" fill="#1d3f78"/><path d="M34 24l9-10h15v10zM63 14h11l11 10H63z" fill="#cfe6ff"/><circle cx="31" cy="40" r="10" fill="#16181d"/><circle cx="31" cy="40" r="4" fill="#c9ced6"/><circle cx="91" cy="40" r="10" fill="#16181d"/><circle cx="91" cy="40" r="4" fill="#c9ced6"/></svg>';

function bouton(texte) {
  const b = el('button', '', texte);
  b.type = 'button';
  return b;
}

// Une pub à l'écran : sa fenêtre, son lecteur, et où elle en est
function creerPub(dire) {
  const P = {
    dire,
    film: Math.random() < 0.5 ? VIDEOS[0] : VIDEOS[(1 + Math.random() * (VIDEOS.length - 1)) | 0],
    boite: el('section', 'pan pub'),
    ecran: el('div', 'video'),
    bSon: bouton('Activer le son'),
    bFermer: bouton('Fermer'),
    minuteurs: [],
    lecteur: null,
    marche: null, // son déplacement à travers l'écran
    vue: false, // elle a commencé
    reste: 0, // secondes avant de pouvoir fermer
    fermer: () => fermerPub(P),
  };
  const tete = el('header');
  P.boite.setAttribute('aria-label', 'Publicité');
  P.bSon.hidden = true;
  P.bFermer.onclick = P.fermer;
  tete.append(el('span', '', 'Publicité'), P.bSon, P.bFermer);
  P.boite.append(tete, P.ecran);
  document.body.append(P.boite);
  pubs.add(P);
  return P;
}
const ouverte = (P) => pubs.has(P);
const plusTard = (P, f, ms) => P.minuteurs.push(setTimeout(f, ms));

function arreterLecteur(P) {
  if (P.lecteur) {
    try {
      P.lecteur.destroy();
    } catch {
      // le lecteur n'avait pas fini de se charger
    }
  }
  P.lecteur = null;
}
function fermerPub(P) {
  if (!pubs.delete(P)) {
    return;
  }
  P.minuteurs.forEach(clearTimeout);
  if (P.marche) {
    P.marche.cancel();
  }
  arreterLecteur(P);
  P.boite.remove();
}

// Le bouton Fermer compte à partir du moment où la pub se voit
function compter(P) {
  P.bFermer.disabled = P.reste > 0;
  P.bFermer.textContent = P.reste > 0 ? `Fermer dans ${P.reste} s` : 'Fermer';
  if (P.reste > 0) {
    plusTard(
      P,
      () => {
        P.reste--;
        compter(P);
      },
      1000,
    );
  }
}

// Elle entre à gauche, traverse lentement pendant toute la vidéo, puis sort à droite
const decalage = (x) => ({ transform: `translateX(${x}px)` });
function passer(P, duree) {
  const b = P.boite;
  if (P.marche) {
    P.marche.cancel();
  } else if (b.style.visibility !== 'visible') {
    P.reste = OBLIGE;
    compter(P);
  }
  const droite = innerWidth - b.offsetWidth;
  const haut = innerWidth < innerHeight ? 0.1 : 0.02;
  const y = Math.min(innerHeight - b.offsetHeight - 8, innerHeight * (haut + Math.random() * 0.38));
  b.style.top = Math.max(8, y) + 'px';
  b.style.visibility = 'visible';
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    b.style.left = droite / 2 + 'px';
    return;
  }
  P.marche = b.animate(
    [
      { ...decalage(-b.offsetWidth - 20), offset: 0, easing: 'ease-out' },
      { ...decalage(8), offset: Math.min(0.1, 900 / duree) },
      { ...decalage(Math.max(8, droite - 8)), offset: 1 },
    ],
    { duration: duree, fill: 'forwards' },
  );
}
function sortir(P) {
  if (!ouverte(P)) {
    return;
  }
  P.boite.animate([{ transform: getComputedStyle(P.boite).transform }, decalage(innerWidth + 20)], {
    duration: 500,
    easing: 'ease-in',
    fill: 'forwards',
  }).onfinish = P.fermer;
}

// YouTube bloqué : une pub maison passe à la place et dit pourquoi
function montrerMaison(P) {
  if (!ouverte(P) || P.vue) {
    return;
  }
  P.vue = true;
  arreterLecteur(P);
  const claude = surClaude();
  const m = el('div', 'maison');
  const a = el('a', '', claude ? 'Jouer sur le site' : 'Voir la vraie pub sur YouTube');
  a.href = claude ? SITE : 'https://www.youtube.com/watch?v=' + P.film;
  a.target = '_blank';
  a.rel = 'noopener';
  m.innerHTML = VOITURE;
  m.append(
    el('b', '', "Ton tank t'encombre ? vendezvotrevoiture.fr"),
    el(
      'span',
      '',
      claude
        ? 'Claude interdit les vidéos YouTube. Sur le site du jeu, la vraie pub passe.'
        : 'Un bloqueur de pub ou ton réseau empêche la vraie vidéo.',
    ),
    a,
  );
  P.ecran.replaceChildren(m);
  P.bSon.hidden = true;
  passer(P, 12000);
  plusTard(P, () => sortir(P), 12000);
  if (P.dire) {
    P.dire(
      claude
        ? 'Pas de YouTube dans la version Claude : voici la pub maison'
        : 'YouTube est bloqué ici : voici la pub maison',
      4000,
    );
  }
}

async function montrerVideo(P) {
  const place = el('div');
  let pret = false;
  P.ecran.append(place);
  const YT = await charger();
  if (!ouverte(P)) {
    return;
  }
  function onReady() {
    if (!ouverte(P)) {
      return;
    }
    pret = true;
    P.lecteur.setVolume(60);
    P.lecteur.playVideo();
    // son refusé par le navigateur : on démarre en muet
    plusTard(
      P,
      () => {
        if (!P.vue) {
          P.lecteur.mute();
          P.lecteur.playVideo();
        }
      },
      2500,
    );
  }
  function onStateChange({ data }) {
    if (!ouverte(P)) {
      return;
    }
    if (data === YT_LECTURE && !P.vue) {
      P.vue = true;
      P.bSon.hidden = !P.lecteur.isMuted();
      const duree = (P.lecteur.getDuration() || 20) * 1000;
      passer(P, duree);
      plusTard(P, () => sortir(P), duree + 4000);
    } else if (data === YT_FINIE) {
      sortir(P);
    }
  }
  P.lecteur = new YT.Player(place, {
    host: 'https://www.youtube-nocookie.com',
    videoId: P.film,
    width: '100%',
    height: '100%',
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
    events: { onReady, onStateChange, onError: () => montrerMaison(P) },
  });
  P.bSon.onclick = () => {
    P.lecteur.unMute();
    P.lecteur.setVolume(60);
    P.bSon.hidden = true;
  };
  plusTard(
    P,
    () => {
      if (P.vue) {
        return;
      }
      if (!pret) {
        montrerMaison(P);
        return;
      }
      // lecture automatique refusée (iPhone en économie d'énergie) : la vraie pub passe avec son bouton lecture
      passer(P, 25000);
      plusTard(
        P,
        () => {
          if (!P.vue) {
            sortir(P);
          }
        },
        25000,
      );
    },
    12000,
  );
}

async function lancer(dire) {
  if (pubs.size >= MAX) {
    return;
  }
  const P = creerPub(dire);
  if (surClaude()) {
    montrerMaison(P);
    return;
  }
  try {
    await montrerVideo(P);
  } catch (e) {
    console.info('pub', e.message);
    montrerMaison(P);
  }
}
function fermer() {
  for (const p of [...pubs]) {
    p.fermer();
  }
}

export const Pub = {
  // J.libre() : vrai si le joueur peut voir une pub maintenant (en partie, pas dans un mini-jeu ni dans la deuxième dimension)
  init(j) {
    J = j;
  },
  suivre(enJeu) {
    if (!enJeu || !J.libre()) {
      return fermer();
    }
    if (J.pause()) {
      return;
    }
    const s = Math.floor(performance.now() / 1000);
    // pas de hasard dans les tests automatiques : ils feraient de fausses vues
    if (s === seconde || document.hidden || (navigator.webdriver && !window.__pub)) {
      return;
    }
    seconde = s;
    tirages++;
    if (Math.random() * CHANCE < 1) {
      lancer();
    }
  },
  lancer,
  fermer,
  CHANCE,
  get attente() {
    let m = 0;
    for (const p of pubs) {
      m = Math.max(m, p.reste);
    }
    return m;
  },
  get nombre() {
    return pubs.size;
  },
  get tirages() {
    return tirages;
  },
};
