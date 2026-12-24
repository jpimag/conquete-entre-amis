// Troupes, or et prix
import { VILLE, orNet, R, USINE, PORT, NAVIRE, MIRV, BAT } from '../regles/index.js';
import { capT, NAT, TRI } from './carte.js';

export function installerEconomie(jeu) {
  const { S, P, L } = jeu;

  function max(p) {
    return (
      Math.round(capT[p.n] * (p.sorte === TRI ? 1 / 3 : p.sorte === NAT ? L.max : 1)) + villes(p) * 250000
    );
  }
  function villes(p) {
    let n = 0;
    if (p.nb[VILLE]) {
      for (const s of S.bat) {
        if (s.o === p.id && s.type === VILLE && s.pret <= S.tour) {
          n += s.niv;
        }
      }
    }
    return n;
  }
  function pousse(p, m) {
    return Math.round(
      (10 + Math.round(Math.pow(p.tr, 0.73) * 0.25)) *
        (1 - p.tr / m) *
        (p.sorte === TRI ? 0.5 : p.sorte === NAT ? L.pousse : 1),
    );
  }
  // renvoie l'or vraiment reçu
  function gagner(a, n) {
    const p = P[a];
    n = orNet(p, n);
    if (p.vivant) {
      p.or += n;
      p.var += n;
    }
    return n;
  }
  function revenu(p) {
    return p.sorte === TRI ? R.or / 2 : R.or;
  }

  /* --- bâtiments --- */
  function nbPour(p, t) {
    return t === USINE || t === PORT
      ? p.faits[USINE] + p.faits[PORT]
      : t < 6
        ? p.faits[t]
        : t === NAVIRE
          ? S.nav.filter((n) => n.o === p.id).length
          : t === MIRV
            ? S.mirvs
            : 0;
  }
  function cout(p, t) {
    return BAT[t].cout(nbPour(p, t));
  }
  Object.assign(jeu, { max, pousse, gagner, revenu, cout });
}
