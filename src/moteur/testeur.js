// Outils du mode testeur
import { OUTIL, REGLES, ATOME, MIRV, MAGIE } from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, voisines, couvre } from './carte.js';
import { borne, entierEntre } from '../commun/nombres.js';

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

  /* --- panneau testeur : ordre 23, ignoré pour un joueur qui n'est pas testeur --- */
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
  function tester(p, x, y, z) {
    const T = OUTIL;
    const q = entierEntre(y, 1, nbPays - 1) ? pays[y] : null;
    const vif = q && q.vivant;
    const la = entierEntre(y, 0, NB_CASES - 1);
    const t = partie.tempete;
    if (x === T.TERRES && vif && entierEntre(z, 1, 99)) {
      etendre(q, z);
    } else if (x === T.TROUPES && vif) {
      q.troupes = z ? max(q) : 1;
    } else if (x === T.OR && vif && entierEntre(z, 0, 1000)) {
      q.or = z ? q.or + z * 1e6 : 0;
    } else if (x === T.MINERAIS && vif && entierEntre(z, 0, 1000)) {
      q.ressources = q.ressources.map((n, i) => (i === 4 ? n : z ? n + z : 0));
    } else if (x === T.MAGIE && vif && entierEntre(z, 0, 1000)) {
      q.ressources[MAGIE] = z ? q.ressources[MAGIE] + z : 0;
    } else if (x === T.MINE && vif && entierEntre(z, 0, REGLES.mine.length)) {
      q.mine = z;
    } else if (x === T.BOOST && vif && entierEntre(z, 0, 100)) {
      q.jeux = z ? q.jeux + z : 0;
    } else if (x === T.INVINCIBLE && vif) {
      q.blinde = q.blinde ? 0 : 1;
    } else if (x === T.CHANTIERS && vif) {
      for (const s of partie.batiments) {
        if (s.proprio === y) {
          s.pret = Math.min(s.pret, partie.tour);
          s.cd = 0;
        }
      }
    } else if (x === T.ALLIER && vif && p.vivant && !allies(p.id, y)) {
      allier(p.id, y, 1);
    } else if (x === T.ATTAQUER && vif && p.vivant && y !== p.id && touche(y, p.id)) {
      if (p.allies.has(y)) {
        p.allies.delete(y);
        q.allies.delete(p.id);
      }
      if (q.relations) {
        q.relations[p.id] = -100;
      }
      attaquer(y, p.id, q.troupes * 0.6);
    } else if (x === T.ECHANGER && vif && p.vivant && y !== p.id) {
      echanger(p.id, y);
    } else if (x === T.TUER && vif) {
      q.blinde = 0;
      for (let i = 0; i < NB_CASES; i++) {
        if (proprio[i] === y) {
          prendre(i, 0);
        }
      }
    } else if (x === T.PEINDRE && la && entierEntre(z, 0, nbPays * 100)) {
      const a = (z / 100) | 0;
      const r = z % 100;
      const g = pays[a];
      if (a && !g) {
        return;
      }
      let n = 0;
      couvre(y, r * r, (i) => {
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
    } else if (x === T.BOMBE && la && terre[y] && entierEntre(z, ATOME, MIRV) && (z !== MIRV || proprio[y])) {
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
    } else if (x === T.TEMPETE && la && t) {
      Object.assign(t, { x: (y % LARGEUR) * 100, y: ((y / LARGEUR) | 0) * 100, vx: 0, vy: 0, but: y });
    } else if (x === T.FORCE && t && entierEntre(z, 0, 100)) {
      t.fixe = z;
    } else if (x === T.IMMOBILE && t) {
      t.fige = t.fige ? 0 : 1;
    } else if (x === T.GEANTE && t) {
      t.gros = partie.tour + REGLES.geante.duree + 5;
    } else if (x === T.CHRONO && entierEntre(z, 0, 3600)) {
      partie.debut = z ? partie.debut - z * 10 : partie.tour;
    } else if (x === T.REGNE && partie.roi && entierEntre(z, 0, 3600)) {
      partie.debutRegne -= z * 10;
    } else if (x === T.GELER) {
      partie.fige = partie.fige ? 0 : 1;
    } else if (x === T.NETTOYER) {
      for (let i = 0; i < NB_CASES; i++) {
        if (partie.radio[i]) {
          partie.radio[i] = 0;
          partie.casesModifiees.push(i);
        }
      }
      partie.nbRadio = 0;
    } else {
      return;
    }
    annoncer('test', { p: p.id, x, y, z });
  }
  Object.assign(jeu, { tester });
}
