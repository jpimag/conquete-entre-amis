// Territoires encerclés : ils tombent sans combat
import { LARGEUR, NB_CASES, voisines } from './carte.js';

export function installerEncerclement(jeu) {
  const { partie, terre, mer, proprio, pays, batimentSur, prendre, allies } = jeu;

  /* --- territoires encerclés --- */
  const vue = new Int32Array(NB_CASES);
  let tampon = 0;
  function encercles(p) {
    if (p.blinde) {
      return;
    }
    const gr = [];
    tampon++;
    for (const b of [...p.bord]) {
      if (vue[b] === tampon) {
        continue;
      }
      const l = [b];
      vue[b] = tampon;
      let ennemi = -1;
      let ok = true;
      for (let k = 0; k < l.length; k++) {
        const i = l[k];
        const x = i % LARGEUR;
        if (!x || x === LARGEUR - 1 || i < LARGEUR || i >= NB_CASES - LARGEUR) {
          ok = false;
        }
        voisines(i, (n) => {
          if (proprio[n] === p.id) {
            if (vue[n] !== tampon) {
              vue[n] = tampon;
              l.push(n);
            }
          } else if (terre[n]) {
            if (!proprio[n]) {
              ok = false;
            } else if (ennemi < 0) {
              ennemi = proprio[n];
            } else if (ennemi !== proprio[n]) {
              ok = false;
            }
          } else if (mer[n]) {
            ok = false;
          }
        });
      }
      gr.push({ l, e: ok ? ennemi : -1 });
    }
    let g1 = gr[0];
    for (const x of gr) {
      if (x.l.length > g1.l.length) {
        g1 = x;
      }
    }
    // les morceaux arrachés par la tempête retombent en poussière dès qu'elle est passée, sans jamais prendre plus de la moitié du pays
    for (const x of gr) {
      if (x !== g1) {
        let m = 0;
        let garde = false;
        for (const i of x.l) {
          if (partie.melanges[i]) {
            m++;
          }
          if (partie.melanges[i] === 2 || batimentSur.has(i) || partie.minerais[i] > 1) {
            garde = true;
          }
        }
        if (m * 2 >= x.l.length) {
          if (jeu.sousTempete(x.l[0])) {
            p.perdu = 1;
            continue;
          }
          // 2 : miette gardée pour de bon
          if (!garde) {
            const reste = p.cases - x.l.length > p.maxCases / 2;
            for (const i of x.l) {
              if (reste) {
                jeu.poussiere(i);
              } else {
                partie.melanges[i] = 2;
              }
            }
            continue;
          }
          if (x.l.some((i) => partie.melanges[i] === 2)) {
            continue;
          }
        }
      }
      if (
        x.e > 0 &&
        !allies(p.id, x.e) &&
        (x !== g1 || (pays[x.e].cases > 3 * p.cases && pays[x.e].troupes > p.troupes))
      ) {
        jeu.cause = 'siege';
        for (const i of x.l) {
          prendre(i, x.e);
        }
        jeu.cause = '';
      }
    }
  }
  Object.assign(jeu, { encercles });
}
