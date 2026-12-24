// Alliances, demandes et trahisons
import { REGLES } from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, TRIBU } from './carte.js';
import { exposer } from './exposer.js';

export function installerAlliances(jeu) {
  const { niveau, equipe, partie, terre, proprio, pays, annoncer, nbPays } = jeu;

  function allies(a, b) {
    return (
      a === b ||
      pays[a].allies.has(b) ||
      (equipe && a && b && pays[a].sorte === HUMAIN && pays[b].sorte === HUMAIN)
    );
  }
  function estTraitre(p) {
    return p.traitre > partie.tour;
  }
  function touche(a, b) {
    for (const i of pays[a].bord) {
      const x = i % LARGEUR;
      if (
        (x && proprio[i - 1] === b && terre[i - 1]) ||
        (x < LARGEUR - 1 && proprio[i + 1] === b && terre[i + 1]) ||
        (i >= LARGEUR && proprio[i - LARGEUR] === b && terre[i - LARGEUR]) ||
        (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] === b && terre[i + LARGEUR])
      ) {
        return true;
      }
    }
    return false;
  }

  /* --- alliances --- */
  function allier(a, b, force) {
    const fin = partie.tour + REGLES.alliance;
    pays[a].allies.set(b, fin);
    pays[b].allies.set(a, fin);
    pays[a].demandes.delete(b);
    pays[b].demandes.delete(a);
    pays[a].renouvellements.delete(b);
    pays[b].renouvellements.delete(a);
    pays[a].relations[b] = Math.min(100, pays[a].relations[b] + 30);
    pays[b].relations[a] = Math.min(100, pays[b].relations[a] + 30);
    for (const x of partie.attaques) {
      if ((x.f === a && x.to === b) || (x.f === b && x.to === a)) {
        pays[x.f].troupes += x.troupes;
        x.fin = 1;
      }
    }
    annoncer('allies', { a, b, force });
  }
  function demander(a, b) {
    const p = pays[a];
    const q = pays[b];
    if (!q || a === b || !q.vivant || !p.vivant) {
      return;
    }
    if (p.allies.has(b)) {
      if (p.allies.get(b) - partie.tour > 600) {
        return;
      }
      p.renouvellements.add(b);
      if (
        q.renouvellements.has(a) ||
        ((q.sorte !== HUMAIN || q.absent) && q.relations[a] >= 0 && !estTraitre(p))
      ) {
        allier(a, b);
      } else {
        annoncer('renouv', { a, b });
      }
      return;
    }
    if (allies(a, b) || q.demandes.has(a) || (p.prochaineDemande.get(b) || 0) > partie.tour) {
      return;
    }
    if (p.demandes.has(b)) {
      return allier(a, b);
    }
    q.demandes.set(a, partie.tour + REGLES.demande);
    p.prochaineDemande.set(b, partie.tour + 300);
    annoncer('demande', { a, b });
  }
  function trahir(a, b) {
    const p = pays[a];
    const q = pays[b];
    if (!p.allies.has(b)) {
      return;
    }
    p.allies.delete(b);
    q.allies.delete(a);
    const juste = estTraitre(q);
    if (!juste) {
      p.trahisons++;
      p.traitre = partie.tour + REGLES.traitre * p.trahisons;
      q.relations[a] = -100;
      for (let i = 1; i < nbPays; i++) {
        if (i !== a && i !== b && pays[i].sorte !== HUMAIN) {
          pays[i].relations[a] = Math.max(-100, pays[i].relations[a] - 40);
        }
      }
    }
    annoncer('trahison', { a, b, juste, s: (p.trahisons * REGLES.traitre) / 10 });
  }
  function veut(q, a) {
    // un bot accepte-t-il l'alliance de a ?
    const p = pays[a];
    if (estTraitre(p) || q.relations[a] < 0) {
      return false;
    }
    if (q.sorte === TRIBU) {
      return p.troupes > q.troupes * 0.6;
    }
    if (q.allies.size >= 3 + (3 - niveau)) {
      return false;
    }
    return p.troupes > q.troupes * (0.35 + niveau * 0.15) || q.relations[a] > 40;
  }
  exposer(jeu, { allies, estTraitre, touche, allier, demander, trahir, veut });
}
