// Un joueur mort revient dans un pays de bot
import { REGLES } from '../regles/index.js';
import { HUMAIN } from './carte.js';
import { exposer } from './exposer.js';

export function installerFantome(jeu) {
  const { partie, pays, tirer, annoncer, clore, echanger } = jeu;

  // fantôme : un joueur mort revient dans un pays de bot tiré au hasard parmi ceux qui ont moins de terres que le plus petit des vrais joueurs, sinon dans le plus petit de tous
  function peutRevenir(p) {
    return (
      partie.phase === 1 &&
      !!p &&
      p.sorte === HUMAIN &&
      !p.vivant &&
      partie.tour - partie.debut < REGLES.fantome.limite &&
      pays.some((q) => q && q.vivant && q.sorte !== HUMAIN)
    );
  }
  function revenir(p) {
    const a = p.id;
    const tous = pays
      .filter((q) => q && q.vivant && q.sorte !== HUMAIN)
      .sort((x, y) => x.cases - y.cases || x.id - y.id);
    const bots = tous.some((q) => q.cases >= REGLES.fantome.mini)
      ? tous.filter((q) => q.cases >= REGLES.fantome.mini)
      : tous;
    const gens = pays.filter((q) => q && q.sorte === HUMAIN && q.vivant && !q.absent);
    const l = gens.length
      ? bots.filter((q) => q.cases < Math.min(...gens.map((g) => g.cases)))
      : bots.slice(0, Math.ceil(bots.length / 2));
    const q = l.length ? l[tirer(l.length)] : bots[0];
    const b = q.id; // plus aucun vrai joueur : dans la moitié la plus faible
    // les attaques en cours contre ce pays s'arrêtent
    for (const x of partie.attaques) {
      if (!x.fin && x.to === b) {
        pays[x.f].troupes += x.troupes;
        x.fin = 1;
      }
    }
    for (const x of partie.bateaux) {
      if (x.f === b) {
        q.troupes += x.troupes;
      }
    }
    for (const n of partie.navires) {
      if (n.proprio === b) {
        n.proprio = a;
      }
    }
    p.vivant = true;
    p.absent = false;
    echanger(a, b);
    p.troupes = q.troupes;
    p.or += q.or;
    p.action = 0;
    p.traitre = 0;
    p.poison = 0;
    p.libre = REGLES.fantome.gratuites;
    p.demandes.clear();
    p.renouvellements.clear();
    for (const k of pays) {
      if (k && k.relations) {
        k.relations[a] = 0;
      }
    }
    clore(b);
    annoncer('fantome', { p: a, q: b });
  }
  exposer(jeu, { peutRevenir, revenir });
}
