// Troupes, or et prix
import { VILLE, orNet, REGLES, USINE, PORT, NAVIRE, MIRV, BATIMENTS } from '../regles/index.js';
import { capTroupes, NATION, TRIBU } from './carte.js';
import { exposer } from './exposer.js';

export function installerEconomie(jeu) {
  const { partie, pays, reglagesBots } = jeu;

  function max(p) {
    return (
      Math.round(
        capTroupes[p.cases] * (p.sorte === TRIBU ? 1 / 3 : p.sorte === NATION ? reglagesBots.max : 1),
      ) +
      villes(p) * 250000
    );
  }
  function villes(p) {
    let n = 0;
    if (p.nbBatiments[VILLE]) {
      for (const s of partie.batiments) {
        if (s.proprio === p.id && s.type === VILLE && s.pret <= partie.tour) {
          n += s.niv;
        }
      }
    }
    return n;
  }
  function pousse(p, m) {
    return Math.round(
      (10 + Math.round(Math.pow(p.troupes, 0.73) * 0.25)) *
        (1 - p.troupes / m) *
        (p.sorte === TRIBU ? 0.5 : p.sorte === NATION ? reglagesBots.pousse : 1),
    );
  }
  // renvoie l'or vraiment reçu
  function gagner(a, n) {
    const p = pays[a];
    n = orNet(p, n);
    if (p.vivant) {
      p.or += n;
      p.var += n;
    }
    return n;
  }
  function revenu(p) {
    return p.sorte === TRIBU ? REGLES.or / 2 : REGLES.or;
  }

  /* --- bâtiments --- */
  function nbPour(p, t) {
    return t === USINE || t === PORT
      ? p.faits[USINE] + p.faits[PORT]
      : t < 6
        ? p.faits[t]
        : t === NAVIRE
          ? partie.navires.filter((n) => n.proprio === p.id).length
          : t === MIRV
            ? partie.mirvs
            : 0;
  }
  function cout(p, t) {
    return BATIMENTS[t].cout(nbPour(p, t));
  }
  exposer(jeu, { max, pousse, gagner, revenu, cout });
}
