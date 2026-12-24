'use strict';
// ===== TÉLÉPHONE ===== petits écrans : onglets en bas, menu en haut, bouton « Annuler » à la place du clic droit.
// Rien ici ne change la partie. La mise en page est dans style.css, sous « .tel » (et « .large » quand l'écran est couché).
const Telephone = (() => {
  const $ = (i) => document.getElementById(i);
  const petit = matchMedia('(max-width:1000px),(max-height:520px)');
  const corps = document.body;
  let J = null;
  let feuille = '';
  let veille = null;
  let demande = false;
  const set = (e, t) => {
    if (e.textContent !== t) {
      e.textContent = t;
    }
  };
  // une seule feuille ouverte à la fois : bats, magies, actions ou rien
  function ouvrir(f) {
    feuille = f;
    corps.dataset.feuille = f;
    for (const b of $('onglets').children) {
      b.setAttribute('aria-expanded', b.dataset.f === f);
    }
  }
  const menu = (v) => {
    corps.classList.toggle('menu', v);
    $('bmenu').setAttribute('aria-expanded', v);
    set($('bmenu'), v ? 'Fermer' : 'Menu');
  };
  // le classement complet, sous ma place
  const rang = (v) => {
    corps.classList.toggle('rang', v);
    $('rang').setAttribute('aria-expanded', v);
  };
  function mesurer() {
    corps.classList.toggle('tel', petit.matches);
    corps.classList.toggle('large', petit.matches && innerWidth > innerHeight * 1.15);
    if (!petit.matches) {
      menu(false);
      rang(false);
    }
    J.change();
  }
  // clavier du téléphone : il recouvre la page sans la réduire, on remonte donc le tchat au-dessus
  function clavier() {
    const v = window.visualViewport;
    corps.style.setProperty(
      '--clavier',
      (v && petit.matches ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0) + 'px',
    );
  }
  // l'écran ne doit pas s'éteindre pendant une partie : la connexion avec les amis serait coupée
  async function eveil(v) {
    if (!navigator.wakeLock || document.hidden) {
      return;
    }
    if (!v) {
      demande = false;
      if (veille) {
        veille.release().catch(() => {});
        veille = null;
      }
      return;
    }
    if (demande || (veille && !veille.released)) {
      return;
    }
    demande = true;
    try {
      veille = await navigator.wakeLock.request('screen');
    } catch {
      veille = null;
    }
    setTimeout(() => (demande = false), 5000);
  }
  // après un glisser rapide, le navigateur avale parfois le toucher suivant : le doigt arrive, mais pas le clic. On le déclenche alors nous-mêmes, une seule fois
  function rattraper() {
    let d = null;
    let t = 0;
    let fait = null;
    let quand = 0;
    const lache = () => {
      clearTimeout(t);
      d = null;
    };
    addEventListener(
      'touchstart',
      (e) => {
        lache();
        const b = e.target.closest && e.target.closest('button');
        const p = e.touches[0];
        if (b && e.touches.length === 1) {
          d = { b, x: p.clientX, y: p.clientY, t: e.timeStamp };
        }
      },
      { capture: true, passive: true },
    );
    addEventListener('touchcancel', lache, true);
    addEventListener(
      'touchend',
      (e) => {
        const p = e.changedTouches[0];
        const k = d;
        d = null;
        if (!k || Math.hypot(p.clientX - k.x, p.clientY - k.y) > 10 || e.timeStamp - k.t > 600) {
          return;
        }
        t = setTimeout(() => {
          if (!k.b.isConnected || k.b.disabled || !k.b.getClientRects().length) {
            return;
          }
          fait = k.b;
          quand = performance.now();
          k.b.click();
        }, 350);
      },
      { capture: true, passive: true },
    );
    addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted) {
          return;
        }
        clearTimeout(t);
        if (fait && fait.contains(e.target) && performance.now() - quand < 1000) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
        fait = null;
      },
      true,
    );
  }
  return {
    get actif() {
      return petit.matches;
    },
    // J : change() après un changement de taille, outil() donne le nom de l'outil en main, annuler() le lâche, tester() active le mode testeur
    init(j) {
      J = j;
      for (const b of $('onglets').children) {
        b.onclick = () => {
          if (b.dataset.f === 'tchat') {
            $('btchat').click();
          } else if (b.dataset.f === 'jouer') {
            ouvrir('');
            $('jouer').click();
          } else {
            ouvrir(feuille === b.dataset.f ? '' : b.dataset.f);
          }
        };
      }
      $('bmenu').onclick = () => menu(!corps.classList.contains('menu'));
      $('annuler').onclick = () => J.annuler();
      $('rang').onclick = () => rang(!corps.classList.contains('rang'));
      for (const i of ['moi', 'btest', 'btchat', 'bplein']) {
        $(i).addEventListener('click', () => menu(false));
      }
      $('bplein').hidden = !document.fullscreenEnabled;
      $('bplein').onclick = () => {
        if (document.fullscreenElement) {
          document.exitFullscreen();
        } else {
          document.documentElement.requestFullscreen().catch(() => J.dire('Plein écran impossible ici'));
        }
      };
      // cinq petits coups sur le titre du salon : même chose que Alt+585
      let coups = [];
      $('stitre').addEventListener('pointerup', (e) => {
        if (e.pointerType === 'mouse') {
          return;
        }
        coups = [...coups.filter((t) => e.timeStamp - t < 4000), e.timeStamp];
        if (coups.length >= 5) {
          coups = [];
          J.tester();
        }
      });
      addEventListener('gesturestart', (e) => e.preventDefault());
      $('tmsg').addEventListener('blur', () => scrollTo(0, 0));
      if (window.visualViewport) {
        for (const t of ['resize', 'scroll']) {
          visualViewport.addEventListener(t, clavier);
        }
      }
      addEventListener('resize', mesurer);
      petit.addEventListener('change', mesurer);
      ouvrir('');
      mesurer();
      clavier();
      rattraper();
    },
    ouvrir,
    basculer: (f) => ouvrir(feuille === f ? '' : f),
    fermer() {
      if (corps.classList.contains('menu')) {
        menu(false);
      }
      if (corps.classList.contains('rang')) {
        rang(false);
      }
    },
    // appelé à chaque rafraîchissement de l'affichage ; p : mon pays, ou rien
    suivre(enJeu, p, infos) {
      eveil(enJeu);
      const o = enJeu ? J.outil() : '';
      corps.classList.toggle('outil', !!o);
      $('pose').hidden = !o || o === ' ';
      if (o) {
        set($('poseT'), o);
      }
      if (!p || !petit.matches) {
        return;
      }
      for (const b of $('onglets').children) {
        set(b.lastElementChild, infos[b.dataset.f] || '');
      }
    },
    // textes écrits pour la souris
    texte: (t) =>
      !petit.matches
        ? t
        : t
            .replace(/clic droit pour arrêter/, '« Annuler » pour arrêter')
            .replace(/\bClique/g, 'Touche')
            .replace(/\bclique /g, 'touche '),
  };
})();
