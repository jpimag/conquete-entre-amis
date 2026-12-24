// Déroulement d'un tour de jeu
import { orNet, REGLES } from '../regles/index.js';
import { LARGEUR, NB_CASES, fleuve, HUMAIN, TRIBU } from './carte.js';

export function installerTour(jeu) {
  const {
    joueurs,
    partie,
    terre,
    proprio,
    pays,
    L: reglagesBots,
    tirer,
    annoncer,
    poser,
    nbPays,
    max,
    pousse,
    revenu,
    avancer,
    explose,
    regner,
    couler,
    penser,
    encercles,
    marine,
    nettoyer,
    caseTerre,
    tempeter,
    raser,
    ordre,
  } = jeu;

  /* --- un tour de jeu --- */
  partie.pas = (ordres) => {
    partie.tour++;
    for (const e of ordres) {
      ordre(e[1], e[3], e[4], e[5], e[6]);
    }
    if (partie.phase === 2) {
      return;
    }
    if (partie.phase === 0) {
      if (partie.tour < partie.finChoix) {
        return;
      }
      for (const p of pays) {
        if (p && p.sorte === HUMAIN && p.depart === undefined) {
          let c;
          do {
            c = tirer(NB_CASES);
          } while (!terre[c] || fleuve[c] || proprio[c]);
          poser(p, c);
        }
      }
      partie.phase = 1;
      partie.debut = partie.tour;
      {
        const c = caseTerre();
        partie.tempete = {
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
      annoncer('debut', {});
      return;
    }
    const T = partie.tour;
    for (let i = 1; i < nbPays; i++) {
      const p = pays[i];
      if (!p.vivant) {
        continue;
      }
      const m = max(p);
      p.gain = pousse(p, m);
      if (p.poison > T && p.gain > 0) {
        p.gain = 0;
      }
      p.cap = m;
      p.troupes = Math.max(0, p.troupes + p.gain);
      p.rev = orNet(p, revenu(p));
      p.or += p.rev;
      if (p.testeur && !p.absent) {
        p.or = REGLES.orTesteur;
      }
      if ((T + i) % 10 === 0) {
        p.moy += (p.var - p.moy) / 25;
        p.var = 0;
      }
    }
    if (partie.songe) {
      jeu.hanter();
    }
    tempeter();
    if (partie.nettoyages.length) {
      nettoyer();
    }
    for (const a of partie.attaques) {
      if (!a.fin) {
        avancer(a);
      }
    }
    partie.attaques = partie.attaques.filter((a) => !a.fin && pays[a.f].vivant);
    for (let i = 1; i <= joueurs.length; i++) {
      if (pays[i].dimFin === T) {
        annoncer('retour', { p: pays[i].dimPar, to: i });
      }
    }
    marine();
    if (partie.coulees.length) {
      couler();
    }
    if (partie.lasers.length) {
      raser();
    }
    for (const m of partie.missiles) {
      if (T >= m.fin) {
        explose(m);
        m.ok = 1;
      }
    }
    partie.missiles = partie.missiles.filter((m) => !m.ok);
    for (let i = 1; i < nbPays; i++) {
      const p = pays[i];
      if (!p.vivant) {
        continue;
      }
      if (p.sorte !== HUMAIN || p.absent) {
        if (!partie.fige && (T + i * 7) % (p.sorte === TRIBU ? 20 : reglagesBots.reflexe) === 0) {
          penser(p);
        }
      }
      if ((T + i) % 20 === 0 && p.vivant && p.bord.length && (p.perdu || p.cases < 3000)) {
        p.perdu = 0;
        encercles(p);
      }
      if ((T + i) % 100 === 0) {
        for (let k = 1; k < nbPays; k++) {
          if (p.relations[k]) {
            p.relations[k] += p.relations[k] > 0 ? -1 : p.relations[k] < -60 ? 1 : 2;
          }
        }
      }
      if ((T + i) % 5 === 0) {
        for (const [a, f] of p.demandes) {
          if (T > f) {
            p.demandes.delete(a);
          }
        }
        for (const [a, f] of p.allies) {
          if (T > f) {
            p.allies.delete(a);
            pays[a].allies.delete(i);
            p.renouvellements.delete(a);
            pays[a].renouvellements.delete(i);
            annoncer('fini', { a: i, b: a });
          } else if (i < a && f - T <= 300 && f - T > 295) {
            annoncer('bientot', { a: i, b: a });
          }
        }
      }
    }
    if (T % 10 === 0) {
      regner();
    }
  };
}
