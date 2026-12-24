// Territoires encerclés : ils tombent sans combat
import { LARGEUR, NB_CASES, voisines } from './carte.js';
import { exposer } from './exposer.js';

export function installerEncerclement(jeu) {
  const { partie, terre, mer, proprio, pays, batimentSur, prendre, allies } = jeu;

  const auBord = (i) => {
    const x = i % LARGEUR;
    return !x || x === LARGEUR - 1 || i < LARGEUR || i >= NB_CASES - LARGEUR;
  };

  // vue[i] === tampon : case déjà parcourue pendant cet appel
  const vue = new Int32Array(NB_CASES);
  let tampon = 0;
  // Le morceau de p qui contient la case b : ses cases, et le pays qui l'encercle à lui seul (0 si aucun)
  function morceau(p, b) {
    const cases = [b];
    vue[b] = tampon;
    let ennemi = 0;
    let ferme = true;
    for (let k = 0; k < cases.length; k++) {
      const i = cases[k];
      ferme = ferme && !auBord(i);
      voisines(i, (n) => {
        if (proprio[n] === p.id) {
          if (vue[n] !== tampon) {
            vue[n] = tampon;
            cases.push(n);
          }
        } else if (terre[n]) {
          ennemi = ennemi || proprio[n];
          // terre libre, ou deuxième voisin : pas encerclé
          ferme = ferme && proprio[n] > 0 && proprio[n] === ennemi;
        } else if (mer[n]) {
          ferme = false;
        }
      });
    }
    return { cases, ennemi: ferme ? ennemi : 0 };
  }

  // Un morceau arraché par la tempête retombe en poussière dès qu'elle est passée, sans jamais prendre plus de
  // la moitié du pays. Renvoie true si c'est réglé
  function retomber(p, cases) {
    const { melanges, minerais } = partie;
    const remuees = cases.filter((i) => melanges[i]).length;
    if (remuees * 2 < cases.length) {
      return false;
    }
    if (jeu.sousTempete(cases[0])) {
      p.perdu = 1;
      return true;
    }
    if (cases.some((i) => melanges[i] === 2)) {
      return true;
    }
    if (cases.some((i) => batimentSur.has(i) || minerais[i] > 1)) {
      return false;
    }
    const poussiere = p.cases - cases.length > p.maxCases / 2;
    for (const i of cases) {
      if (poussiere) {
        jeu.poussiere(i);
      } else {
        melanges[i] = 2; // miette gardée pour de bon
      }
    }
    return true;
  }

  function encercles(p) {
    if (p.blinde) {
      return;
    }
    tampon++;
    const morceaux = [];
    for (const b of [...p.bord]) {
      if (vue[b] !== tampon) {
        morceaux.push(morceau(p, b));
      }
    }
    const principal = morceaux.reduce((a, b) => (b.cases.length > a.cases.length ? b : a));
    for (const m of morceaux) {
      if (m !== principal && retomber(p, m.cases)) {
        continue;
      }
      const e = pays[m.ennemi];
      // le morceau principal ne tombe que devant un pays bien plus grand et plus fort
      const ecrase = m !== principal || (e && e.cases > 3 * p.cases && e.troupes > p.troupes);
      if (e && ecrase && !allies(p.id, e.id)) {
        jeu.cause = 'siege';
        for (const i of m.cases) {
          prendre(i, e.id);
        }
        jeu.cause = '';
      }
    }
  }
  exposer(jeu, { encercles });
}
