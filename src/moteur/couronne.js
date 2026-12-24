// La couronne du Roi
import { REGLES } from '../regles/index.js';
import { HUMAIN } from './carte.js';
import { exposer } from './exposer.js';

export function installerCouronne(jeu) {
  const { equipe, partie, pays, annoncer, nbPays } = jeu;

  /* --- couronne : tenir assez de terres pendant R.couronne.duree. Tous les bots se retournent contre le Roi (ou contre l'équipe) --- */
  function estRoi(a) {
    return (
      partie.roi > 0 &&
      (a === partie.roi ||
        (!!equipe && a > 0 && pays[a].sorte === HUMAIN && pays[partie.roi].sorte === HUMAIN))
    );
  }
  function contre(p) {
    return partie.roi > 0 && !estRoi(p.id);
  } // ce bot fait partie de la coalition
  function regne() {
    return Math.max(REGLES.couronne.min, REGLES.couronne.duree - REGLES.couronne.moins * partie.chutes);
  }
  function sacrer(r) {
    partie.roi = r;
    partie.debutRegne = partie.tour;
    partie.roiBas = 0;
    for (const p of pays) {
      if (p && p.vivant && p.sorte !== HUMAIN && contre(p)) {
        for (const q of pays) {
          if (q && q.vivant && estRoi(q.id)) {
            p.allies.delete(q.id);
            q.allies.delete(p.id);
            p.renouvellements.delete(q.id);
            q.renouvellements.delete(p.id);
            p.demandes.delete(q.id);
            q.demandes.delete(p.id);
            p.relations[q.id] = -100;
          }
        }
      }
    }
    // les bots cessent de se battre entre eux
    for (const x of partie.attaques) {
      if (!x.fin && x.to && !estRoi(x.to) && !estRoi(x.f) && pays[x.f].sorte !== HUMAIN) {
        pays[x.f].troupes += x.troupes;
        x.fin = 1;
      }
    }
    for (const x of partie.bateaux) {
      if (x.to && !estRoi(x.to) && !estRoi(x.f) && pays[x.f].sorte !== HUMAIN) {
        x.retour = 1;
      }
    }
    annoncer('roi', { p: r });
  }
  function regner() {
    const tot = partie.nbTerre - partie.nbRadio;
    let b = 0;
    const v = [];
    for (let i = 1; i < nbPays; i++) {
      if (pays[i].vivant) {
        v.push(i);
        if (!b || pays[i].cases > pays[b].cases) {
          b = i;
        }
      }
    }
    if (!v.length) {
      return;
    }
    const eq = equipe ? v.filter((i) => pays[i].sorte === HUMAIN) : [];
    const ne = eq.reduce((s, i) => s + pays[i].cases, 0);
    const chef = eq.length ? eq.reduce((a, c) => (pays[c].cases > pays[a].cases ? c : a)) : 0;
    const fin = (g) => {
      partie.phase = 2;
      partie.gagnant = g;
      annoncer('fin', {});
    };
    if (chef && eq.length === v.length) {
      return fin(chef);
    }
    if (v.length === 1) {
      return fin(b);
    }
    const r = chef && ne >= tot * REGLES.victoire ? chef : pays[b].cases >= tot * REGLES.victoire ? b : 0;
    if (r) {
      if (estRoi(r)) {
        partie.roi = r;
      } else {
        sacrer(r);
      }
      partie.roiBas = 0;
      if (partie.tour - partie.debutRegne >= regne()) {
        fin(r);
      }
    } else if (partie.roi && ++partie.roiBas >= REGLES.couronne.repit) {
      const p = partie.roi;
      partie.roi = 0;
      partie.chutes++;
      annoncer('chute', { p });
    }
  }
  exposer(jeu, { estRoi, contre, regne, regner });
}
