// La tempête et les traces qu'elle laisse
import { REGLES } from '../regles/index.js';
import { LARGEUR, HAUTEUR, NB_CASES, genre, voisines, couvre } from './carte.js';
import { borne } from '../commun/nombres.js';
import { exposer } from './exposer.js';

export function installerTempete(jeu) {
  const { partie, terre, proprio, pays, tirer, batimentSur, annoncer, prendre, borde, detruire, vu, par } =
    jeu;

  /* --- tempête : elle va d'un point de terre à un autre, mélange les pays et casse des bâtiments --- */
  // traces de la tempête : comme après une bombe, la case est libre et marquée (2 = poussière, 1 = bombe)
  function ternir(i) {
    if (!partie.radio[i]) {
      partie.nbRadio++;
    }
    partie.radio[i] = 2;
    partie.casesModifiees.push(i);
  }
  function poussiere(i) {
    prendre(i, 0);
    ternir(i);
  }
  // Nettoyage : un clic sur une trace envoie l'armée sur toutes celles que le pays peut atteindre, en enjambant au plus 2 cases libres
  function traces(p, c) {
    const r = [];
    const mis = new Set();
    const avant = new Map();
    jeu.marque++;
    let q = 0;
    const l = [...pays[p].bord].map((i) => [i, 0]);
    while (q < l.length) {
      const [i, g] = l[q++];
      voisines(i, (n) => {
        if (!terre[n] || proprio[n]) {
          return;
        }
        const e = partie.radio[n] ? 0 : g + 1;
        if (e > 2 || (vu[n] === jeu.marque && par[n] <= e)) {
          return;
        }
        vu[n] = jeu.marque;
        par[n] = e;
        if (!mis.has(n)) {
          avant.set(n, i);
          if (!e) {
            const ch = [];
            for (let k = n; k !== undefined && !mis.has(k) && !proprio[k]; k = avant.get(k)) {
              ch.push(k);
            }
            for (const k of ch.reverse()) {
              mis.add(k);
              r.push(k);
            }
          }
        }
        l.push([n, e]);
      });
    }
    return c === undefined || mis.has(c) ? r : [];
  }
  function nettoyer() {
    for (const e of partie.nettoyages) {
      const p = pays[e.p];
      let k = Math.max(12, Math.ceil(e.l.length / 15));
      if (!p.vivant) {
        e.fin = 1;
        continue;
      }
      while (k-- > 0 && e.k < e.l.length) {
        const i = e.l[e.k++];
        if (proprio[i]) {
          continue;
        }
        if (!borde(i, p.id)) {
          continue;
        }
        const pa = Math.round(
          ((REGLES.pertes[genre[i]] *
            (partie.radio[i] === 1 ? 3 : partie.radio[i] === 2 ? 1 / REGLES.tempete.nettoyage : 1)) /
            5) *
            REGLES.echelle,
        );
        if (e.troupes < pa) {
          annoncer('epuise', { p: p.id });
          e.k = e.l.length;
          break;
        }
        e.troupes -= pa;
        prendre(i, p.id);
      }
      if (e.k >= e.l.length) {
        p.troupes += e.troupes;
        e.fin = 1;
      }
    }
    partie.nettoyages = partie.nettoyages.filter((e) => !e.fin);
  }
  function caseTerre() {
    let c;
    if (!partie.nbTerre) {
      return 0;
    }
    do {
      c = tirer(NB_CASES);
    } while (!terre[c]);
    return c;
  }
  // f : force en %, r : rayon, g : grossissement (tempête géante), v : pays le plus touché, but : où elle va.
  // Positions et vitesses en centièmes de case
  function nouvelleTempete() {
    const c = caseTerre();
    return {
      x: (c % LARGEUR) * 100,
      y: ((c / LARGEUR) | 0) * 100,
      vx: 0,
      vy: 0,
      but: caseTerre(),
      f: 0,
      r: 0,
      v: 0,
      g: 1,
      gros: 0,
    };
  }
  function sousTempete(i) {
    const t = partie.tempete;
    return !!t && ((i % LARGEUR) - t.x / 100) ** 2 + (((i / LARGEUR) | 0) - t.y / 100) ** 2 <= (t.r + 2) ** 2;
  }
  // Elle grossit avec le temps et dérive vers son but ; arrivée, elle en choisit un autre
  function avancerTempete(t) {
    const R = REGLES.tempete;
    t.f = t.fixe || borne(10 + Math.floor(((partie.tour - partie.debut) * 90) / R.monte), 10, 100);
    t.g = partie.tour < t.gros ? Math.min(REGLES.geante.taille, t.g + 0.8) : Math.max(1, t.g - 0.8);
    t.r = (R.rayon[0] + ((R.rayon[1] - R.rayon[0]) * t.f) / 100) * t.g;
    const dx = (t.but % LARGEUR) * 100 - t.x;
    const dy = ((t.but / LARGEUR) | 0) * 100 - t.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 800) {
      t.but = caseTerre();
    } else {
      t.vx += Math.round(((dx / d) * R.vitesse - t.vx) / 15);
      t.vy += Math.round(((dy / d) * R.vitesse - t.vy) / 15);
    }
    if (!t.fige) {
      t.x = borne(t.x + t.vx, 0, (LARGEUR - 1) * 100);
      t.y = borne(t.y + t.vy, 0, (HAUTEUR - 1) * 100);
    }
  }
  const estBlinde = (i) => !!proprio[i] && !!pays[proprio[i]].blinde;
  // Une case au hasard sous la tempête, à e cases au plus de (X, Y). Jamais un bâtiment, un diamant, de la
  // netherite ni un très petit pays : -1
  function caseSousTempete(t, X, Y, e) {
    const x = X + tirer(2 * e + 1) - e;
    const y = Y + tirer(2 * e + 1) - e;
    const loin = (x - Math.round(t.x / 100)) ** 2 + (y - Math.round(t.y / 100)) ** 2 > t.r * t.r;
    if (loin || x < 0 || y < 0 || x >= LARGEUR || y >= HAUTEUR) {
      return -1;
    }
    const i = y * LARGEUR + x;
    const garde =
      !terre[i] ||
      batimentSur.has(i) ||
      partie.minerais[i] > 1 ||
      (proprio[i] && pays[proprio[i]].cases < 30);
    return garde ? -1 : i;
  }
  function remuer(i) {
    partie.melanges[i] = 1;
    voisines(i, (n) => {
      if (terre[n]) {
        partie.melanges[n] = 1;
      }
    });
    if (!proprio[i]) {
      ternir(i);
    }
  }
  // Échange les propriétaires de cases voisines
  function melanger(t) {
    const R = REGLES.tempete;
    const r = Math.ceil(t.r);
    const cx = Math.round(t.x / 100);
    const cy = Math.round(t.y / 100);
    let k = Math.round(R.melange[0] + ((R.melange[1] - R.melange[0]) * t.f) / 100) * t.g * t.g;
    for (; k > 0; k--) {
      const i = caseSousTempete(t, cx, cy, r);
      if (i < 0) {
        continue;
      }
      const j = caseSousTempete(t, i % LARGEUR, (i / LARGEUR) | 0, Math.min(r, 20));
      if (j < 0 || proprio[i] === proprio[j] || estBlinde(i) || estBlinde(j)) {
        continue;
      }
      const a = proprio[i];
      const b = proprio[j];
      prendre(i, b);
      prendre(j, a);
      remuer(i);
      remuer(j);
    }
  }
  // Le pays qui a le plus de cases dessous : c'est lui qui perd de la défense
  function plusTouche(t) {
    const cases = new Map();
    couvre(Math.round(t.y / 100) * LARGEUR + Math.round(t.x / 100), t.r * t.r, (i) => {
      const p = proprio[i];
      if (p) {
        cases.set(p, (cases.get(p) || 0) + 1);
      }
    });
    let pire = 0;
    let m = 0;
    for (const [p, k] of cases) {
      if (k > m || (k === m && p < pire)) {
        m = k;
        pire = p;
      }
    }
    return pire;
  }
  function ravager(t) {
    for (const s of partie.batiments.filter((s) => sousTempete(s.c) && !(partie.minerais[s.c] > 1))) {
      if (tirer(100000) < REGLES.tempete.casse * t.f) {
        annoncer('ravage', { p: s.proprio, type: s.type, c: s.c });
        detruire(s);
      }
    }
  }
  function tempeter() {
    const t = partie.tempete;
    if (!t) {
      return;
    }
    avancerTempete(t);
    melanger(t);
    if (partie.tour % 5 === 0) {
      t.v = plusTouche(t);
    }
    if (partie.tour % 10 === 0) {
      ravager(t);
    }
  }
  exposer(jeu, { poussiere, traces, nettoyer, caseTerre, nouvelleTempete, sousTempete, tempeter });
}
