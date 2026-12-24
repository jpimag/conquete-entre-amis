// Changer de pays : deux adversaires échangent leurs terres
import { NB_CASES } from './carte.js';
import { entierEntre } from '../commun/nombres.js';
import { exposer } from './exposer.js';

export function installerEchange(jeu) {
  const { partie, proprio, pays, nbPays, allies } = jeu;

  // changement de pays : deux adversaires échangent leurs terres, avec bâtiments et minerais. Troupes, or et améliorations restent à chacun
  function echangeable(p, x) {
    return entierEntre(x, 1, nbPays - 1) && pays[x].vivant && pays[p].vivant && !allies(p, x);
  }
  function echanger(a, b) {
    const p = pays[a];
    const q = pays[b];
    const autre = (x) => (x === a ? b : x === b ? a : x);
    for (let i = 0; i < NB_CASES; i++) {
      if (proprio[i] === a) {
        proprio[i] = b;
      } else if (proprio[i] === b) {
        proprio[i] = a;
      }
    }
    for (const k of ['cases', 'bord', 'cadre', 'nbBatiments']) {
      const v = p[k];
      p[k] = q[k];
      q[k] = v;
    }
    for (const s of partie.batiments) {
      if (s.proprio === a || s.proprio === b) {
        const y = autre(s.proprio);
        pays[s.proprio].faits[s.type] -= s.paye[s.proprio] || 0;
        pays[y].faits[s.type] += s.paye[y] || 0;
        s.proprio = y;
      }
    }
    // les deux rappellent leurs troupes, les autres attaquants visent toujours les mêmes terres
    for (const x of partie.attaques) {
      if (x.fin) {
        continue;
      }
      if (x.f === a || x.f === b) {
        pays[x.f].troupes += x.troupes;
        x.fin = 1;
      } else {
        x.to = autre(x.to);
      }
    }
    for (const e of partie.nettoyages) {
      if (e.p === a || e.p === b) {
        pays[e.p].troupes += e.troupes;
        e.fin = 1;
      }
    }
    partie.nettoyages = partie.nettoyages.filter((e) => !e.fin);
    for (const e of partie.coulees) {
      e.p = autre(e.p);
    }
    for (const m of partie.missiles) {
      m.to = autre(m.to);
    }
    for (const x of [p, q]) {
      x.maxCases = x.cases;
      x.perdu = 1;
    }
    q.relations[a] = -100;
    partie.refait = true;
  }
  exposer(jeu, { echangeable, echanger });
}
