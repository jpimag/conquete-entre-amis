// Déroulement d'un tour de jeu
import { orNet, REGLES } from '../regles/index.js';
import { NB_CASES, fleuve, HUMAIN, TRIBU } from './carte.js';

export function installerTour(jeu) {
  const {
    joueurs,
    partie,
    terre,
    proprio,
    pays,
    reglagesBots,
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
    naviguer,
    nettoyer,
    nouvelleTempete,
    tempeter,
    raser,
    ordre,
  } = jeu;

  // Les joueurs qui n'ont pas choisi de départ sont placés au hasard, la tempête se lève et la partie commence
  function commencer() {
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
    partie.tempete = nouvelleTempete();
    annoncer('debut', {});
  }
  // Troupes et or gagnés pendant ce tour
  function enrichir(p) {
    p.cap = max(p);
    p.gain = pousse(p, p.cap);
    if (p.poison > partie.tour && p.gain > 0) {
      p.gain = 0;
    }
    p.troupes = Math.max(0, p.troupes + p.gain);
    p.rev = orNet(p, revenu(p));
    p.or += p.rev;
    if (p.testeur && !p.absent) {
      p.or = REGLES.orTesteur;
    }
    if ((partie.tour + p.id) % 10 === 0) {
      p.moy += (p.var - p.moy) / 25;
      p.var = 0;
    }
  }
  function combattre() {
    for (const a of partie.attaques) {
      if (!a.fin) {
        avancer(a);
      }
    }
    partie.attaques = partie.attaques.filter((a) => !a.fin && pays[a.f].vivant);
  }
  function finirDimensions() {
    for (let i = 1; i <= joueurs.length; i++) {
      if (pays[i].dimFin === partie.tour) {
        annoncer('retour', { p: pays[i].dimPar, to: i });
      }
    }
  }
  function atterrir() {
    for (const m of partie.missiles) {
      if (partie.tour >= m.fin) {
        explose(m);
        m.ok = 1;
      }
    }
    partie.missiles = partie.missiles.filter((m) => !m.ok);
  }
  // Avec le temps, rancunes et amitiés s'effacent
  function apaiser(p) {
    for (let k = 1; k < nbPays; k++) {
      const r = p.relations[k];
      if (r > 0) {
        p.relations[k] -= 1;
      } else if (r) {
        p.relations[k] += r < -60 ? 1 : 2;
      }
    }
  }
  function expirer(p) {
    const T = partie.tour;
    for (const [a, fin] of p.demandes) {
      if (T > fin) {
        p.demandes.delete(a);
      }
    }
    for (const [a, fin] of p.allies) {
      if (T > fin) {
        for (const [x, y] of [
          [p, pays[a]],
          [pays[a], p],
        ]) {
          x.allies.delete(y.id);
          x.renouvellements.delete(y.id);
        }
        annoncer('fini', { a: p.id, b: a });
      } else if (p.id < a && fin - T <= 300 && fin - T > 295) {
        annoncer('bientot', { a: p.id, b: a });
      }
    }
  }
  // Ce qu'un pays fait de temps en temps. Le décalage par numéro évite que tous le fassent au même tour
  function vivre(p) {
    const T = partie.tour + p.id;
    const estBot = p.sorte !== HUMAIN || p.absent;
    const reflexe = p.sorte === TRIBU ? 20 : reglagesBots.reflexe;
    if (estBot && !partie.fige && (partie.tour + p.id * 7) % reflexe === 0) {
      penser(p);
    }
    if (T % 20 === 0 && p.vivant && p.bord.length && (p.perdu || p.cases < 3000)) {
      p.perdu = 0;
      encercles(p);
    }
    if (T % 100 === 0) {
      apaiser(p);
    }
    if (T % 5 === 0) {
      expirer(p);
    }
  }
  function chacun(f) {
    for (let i = 1; i < nbPays; i++) {
      if (pays[i].vivant) {
        f(pays[i]);
      }
    }
  }

  // Un tour de jeu. L'ordre des étapes fait partie des règles : le changer donne une autre partie
  partie.pas = (ordres) => {
    partie.tour++;
    for (const [, siege, , type, x, y, z] of ordres) {
      ordre(siege, type, x, y, z);
    }
    if (partie.phase === 0 && partie.tour >= partie.finChoix) {
      commencer();
      return;
    }
    if (partie.phase !== 1) {
      return;
    }
    chacun(enrichir);
    if (partie.songe) {
      jeu.hanter();
    }
    tempeter();
    if (partie.nettoyages.length) {
      nettoyer();
    }
    combattre();
    finirDimensions();
    naviguer();
    if (partie.coulees.length) {
      couler();
    }
    if (partie.lasers.length) {
      raser();
    }
    atterrir();
    chacun(vivre);
    if (partie.tour % 10 === 0) {
      regner();
    }
  };
}
