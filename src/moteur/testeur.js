// Outils du mode testeur
import { OUTIL, REGLES, ATOME, MIRV, MAGIE } from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, voisines, couvre } from './carte.js';
import { borne, entierEntre } from '../commun/nombres.js';
import { exposer } from './exposer.js';

export function installerTesteur(jeu) {
  const {
    partie,
    terre,
    proprio,
    pays,
    annoncer,
    nbPays,
    prendre,
    max,
    allies,
    touche,
    attaquer,
    vu,
    file,
    allier,
    echanger,
  } = jeu;

  /* --- panneau testeur : ORDRE.TESTER, ignoré pour un joueur qui n'est pas testeur --- */
  // donne à q cette part des terres : il grandit depuis ses frontières (les autres vrais joueurs en dernier), ou ne garde que le tour de son centre
  function etendre(q, pct) {
    const but = borne(
      Math.round(((partie.nbTerre - partie.nbRadio) * pct) / 100),
      1,
      Math.max(1, partie.nbTerre - 1),
    );
    jeu.marque++;
    let a = 0;
    let z = 0;
    const voir = (n) => {
      if (vu[n] !== jeu.marque && terre[n]) {
        vu[n] = jeu.marque;
        file[z++] = n;
      }
    };
    if (q.cases < but) {
      const ami = (i) => proprio[i] !== q.id && proprio[i] && pays[proprio[i]].sorte === HUMAIN;
      for (const i of [...q.bord]) {
        voir(i);
      }
      while (a < z && q.cases < but) {
        const i = file[a++];
        if (ami(i)) {
          continue;
        }
        prendre(i, q.id);
        voisines(i, voir);
      }
      for (const tous of [0, 1]) {
        for (let i = 0; i < NB_CASES && q.cases < but; i++) {
          if (terre[i] && (tous || !ami(i))) {
            prendre(i, q.id);
          }
        }
      }
      return;
    }
    const X = (q.cadre[0] + q.cadre[2]) / 2;
    const Y = (q.cadre[1] + q.cadre[3]) / 2;
    let c = -1;
    let m = 1e9;
    for (let i = 0; i < NB_CASES; i++) {
      if (proprio[i] === q.id) {
        const d = ((i % LARGEUR) - X) ** 2 + (((i / LARGEUR) | 0) - Y) ** 2;
        if (d < m) {
          m = d;
          c = i;
        }
      }
    }
    voir(c);
    while (a < z && z < but) {
      voisines(file[a++], (n) => {
        if (proprio[n] === q.id && z < but) {
          voir(n);
        }
      });
    }
    for (let i = 0; i < NB_CASES; i++) {
      if (proprio[i] === q.id && vu[i] !== jeu.marque) {
        prendre(i, 0);
      }
    }
  }
  // Chaque outil : (p, y, z, q) avec p = le testeur, y et z = les valeurs reçues, q = le pays numéro y s'il est vivant.
  // Il renvoie false quand la demande n'a pas de sens : rien ne se passe, chez tout le monde pareil
  const OUTILS_PAYS = {
    [OUTIL.TERRES]: (p, y, z, q) => entierEntre(z, 1, 99) && etendre(q, z),
    [OUTIL.TROUPES](p, y, z, q) {
      q.troupes = z ? max(q) : 1;
    },
    [OUTIL.OR](p, y, z, q) {
      if (!entierEntre(z, 0, 1000)) {
        return false;
      }
      q.or = z ? q.or + z * 1e6 : 0;
    },
    [OUTIL.MINERAIS](p, y, z, q) {
      if (!entierEntre(z, 0, 1000)) {
        return false;
      }
      q.ressources = q.ressources.map((n, i) => (i === MAGIE ? n : z ? n + z : 0));
    },
    [OUTIL.MAGIE](p, y, z, q) {
      if (!entierEntre(z, 0, 1000)) {
        return false;
      }
      q.ressources[MAGIE] = z ? q.ressources[MAGIE] + z : 0;
    },
    [OUTIL.MINE](p, y, z, q) {
      if (!entierEntre(z, 0, REGLES.mine.length)) {
        return false;
      }
      q.mine = z;
    },
    [OUTIL.BOOST](p, y, z, q) {
      if (!entierEntre(z, 0, 100)) {
        return false;
      }
      q.jeux = z ? q.jeux + z : 0;
    },
    [OUTIL.INVINCIBLE](p, y, z, q) {
      q.blinde = q.blinde ? 0 : 1;
    },
    [OUTIL.CHANTIERS](p, y) {
      for (const s of partie.batiments) {
        if (s.proprio === y) {
          s.pret = Math.min(s.pret, partie.tour);
          s.cd = 0;
        }
      }
    },
    [OUTIL.ALLIER](p, y) {
      if (!p.vivant || allies(p.id, y)) {
        return false;
      }
      allier(p.id, y, 1);
    },
    [OUTIL.ATTAQUER](p, y, z, q) {
      if (!p.vivant || y === p.id || !touche(y, p.id)) {
        return false;
      }
      p.allies.delete(y);
      q.allies.delete(p.id);
      if (q.relations) {
        q.relations[p.id] = -100;
      }
      attaquer(y, p.id, q.troupes * 0.6);
    },
    [OUTIL.ECHANGER](p, y) {
      if (!p.vivant || y === p.id) {
        return false;
      }
      echanger(p.id, y);
    },
    [OUTIL.TUER](p, y, z, q) {
      q.blinde = 0;
      for (let i = 0; i < NB_CASES; i++) {
        if (proprio[i] === y) {
          prendre(i, 0);
        }
      }
    },
  };

  const OUTILS_CASE = {
    // z = pays * 100 + rayon du pinceau
    [OUTIL.PEINDRE](p, y, z) {
      const a = (z / 100) | 0;
      const g = pays[a];
      if (!entierEntre(z, 0, nbPays * 100) || (a && !g)) {
        return false;
      }
      let n = 0;
      couvre(y, (z % 100) ** 2, (i) => {
        if (terre[i] && proprio[i] !== a) {
          prendre(i, a);
          n++;
        }
      });
      if (g && !g.vivant && n) {
        g.vivant = true;
        g.troupes = Math.max(g.troupes, 1e5);
        g.action = 0;
      }
    },
    [OUTIL.BOMBE](p, y, z) {
      if (!terre[y] || !entierEntre(z, ATOME, MIRV) || (z === MIRV && !proprio[y])) {
        return false;
      }
      partie.missiles.push({
        id: jeu.ids++,
        proprio: p.id,
        type: z,
        depart: y,
        c: y,
        t0: partie.tour,
        fin: partie.tour + 4,
        to: proprio[y],
      });
    },
    [OUTIL.TEMPETE](p, y) {
      if (!partie.tempete) {
        return false;
      }
      const x = (y % LARGEUR) * 100;
      Object.assign(partie.tempete, { x, y: ((y / LARGEUR) | 0) * 100, vx: 0, vy: 0, but: y });
    },
  };

  const OUTILS_PARTIE = {
    [OUTIL.FORCE](p, y, z) {
      if (!partie.tempete || !entierEntre(z, 0, 100)) {
        return false;
      }
      partie.tempete.fixe = z;
    },
    [OUTIL.IMMOBILE]() {
      if (!partie.tempete) {
        return false;
      }
      partie.tempete.fige = partie.tempete.fige ? 0 : 1;
    },
    [OUTIL.GEANTE]() {
      if (!partie.tempete) {
        return false;
      }
      partie.tempete.gros = partie.tour + REGLES.geante.duree + 5;
    },
    [OUTIL.CHRONO](p, y, z) {
      if (!entierEntre(z, 0, 3600)) {
        return false;
      }
      partie.debut = z ? partie.debut - z * 10 : partie.tour;
    },
    [OUTIL.REGNE](p, y, z) {
      if (!partie.roi || !entierEntre(z, 0, 3600)) {
        return false;
      }
      partie.debutRegne -= z * 10;
    },
    [OUTIL.GELER]() {
      partie.fige = partie.fige ? 0 : 1;
    },
    [OUTIL.NETTOYER]() {
      for (let i = 0; i < NB_CASES; i++) {
        if (partie.radio[i]) {
          partie.radio[i] = 0;
          partie.casesModifiees.push(i);
        }
      }
      partie.nbRadio = 0;
    },
  };

  // x = numéro de l'outil. Les valeurs viennent du réseau : tout est vérifié avant de servir
  function tester(p, x, y, z) {
    let ok = false;
    if (Object.hasOwn(OUTILS_PAYS, x)) {
      const q = entierEntre(y, 1, nbPays - 1) ? pays[y] : null;
      ok = !!q && q.vivant && OUTILS_PAYS[x](p, y, z, q) !== false;
    } else if (Object.hasOwn(OUTILS_CASE, x)) {
      ok = entierEntre(y, 0, NB_CASES - 1) && OUTILS_CASE[x](p, y, z) !== false;
    } else if (Object.hasOwn(OUTILS_PARTIE, x)) {
      ok = OUTILS_PARTIE[x](p, y, z) !== false;
    }
    if (ok) {
      annoncer('test', { p: p.id, x, y, z });
    }
  }
  exposer(jeu, { tester });
}
