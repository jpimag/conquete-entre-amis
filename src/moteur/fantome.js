// Un joueur mort revient dans un pays de bot
import { R } from '../regles/index.js';
import { HUM } from './carte.js';

export function installerFantome(jeu) {
  const { S, P, de, ev, clore, echanger } = jeu;

  // fantôme : un joueur mort revient dans un pays de bot tiré au hasard parmi ceux qui ont moins de terres que le plus petit des vrais joueurs, sinon dans le plus petit de tous
  function peutRevenir(p) {
    return (
      S.phase === 1 &&
      !!p &&
      p.sorte === HUM &&
      !p.vivant &&
      S.tour - S.debut < R.fantome.limite &&
      P.some((q) => q && q.vivant && q.sorte !== HUM)
    );
  }
  function revenir(p) {
    const a = p.id;
    const tous = P.filter((q) => q && q.vivant && q.sorte !== HUM).sort((x, y) => x.n - y.n || x.id - y.id);
    const bots = tous.some((q) => q.n >= R.fantome.mini) ? tous.filter((q) => q.n >= R.fantome.mini) : tous;
    const gens = P.filter((q) => q && q.sorte === HUM && q.vivant && !q.absent);
    const l = gens.length
      ? bots.filter((q) => q.n < Math.min(...gens.map((g) => g.n)))
      : bots.slice(0, Math.ceil(bots.length / 2));
    const q = l.length ? l[de(l.length)] : bots[0];
    const b = q.id; // plus aucun vrai joueur : dans la moitié la plus faible
    // les attaques en cours contre ce pays s'arrêtent
    for (const x of S.att) {
      if (!x.fin && x.to === b) {
        P[x.f].tr += x.tr;
        x.fin = 1;
      }
    }
    for (const x of S.bato) {
      if (x.f === b) {
        q.tr += x.tr;
      }
    }
    for (const n of S.nav) {
      if (n.o === b) {
        n.o = a;
      }
    }
    p.vivant = true;
    p.absent = false;
    echanger(a, b);
    p.tr = q.tr;
    p.or += q.or;
    p.action = 0;
    p.traitre = 0;
    p.poison = 0;
    p.libre = R.fantome.gratuites;
    p.dem.clear();
    p.renouv.clear();
    for (const k of P) {
      if (k && k.rel) {
        k.rel[a] = 0;
      }
    }
    clore(b);
    ev('fantome', { p: a, q: b });
  }
  Object.assign(jeu, { peutRevenir, revenir });
}
