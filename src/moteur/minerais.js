// Terrain renforcé par les minerais
import { REGLES, RESSOURCES } from '../regles/index.js';
import { LARGEUR, NB_CASES } from './carte.js';
import { exposer } from './exposer.js';

export function installerMinerais(jeu) {
  const { partie, terre, proprio, vu, file } = jeu;

  /* --- terrain renforcé : le minerai s'étale depuis la case cliquée, comme une conquête --- */
  function autourDe(p, c, rang, k) {
    const r = [];
    if (proprio[c] !== p) {
      return r;
    }
    jeu.marque++;
    let q = 0;
    let z = 0;
    let fin = 1;
    let rond = false;
    file[z++] = c;
    vu[c] = jeu.marque;
    while (q < z) {
      if (q === fin) {
        fin = z;
        rond = !rond;
      }
      const i = file[q++];
      if (partie.minerais[i] < rang) {
        r.push(i);
        if (r.length >= k) {
          return r;
        }
      }
      const x = i % LARGEUR;
      const g1 = x > 0;
      const d1 = x < LARGEUR - 1;
      const h1 = i >= LARGEUR;
      const b1 = i < NB_CASES - LARGEUR;
      const go = (n) => {
        if (vu[n] !== jeu.marque && proprio[n] === p && terre[n]) {
          vu[n] = jeu.marque;
          file[z++] = n;
        }
      };
      if (g1) {
        go(i - 1);
      }
      if (d1) {
        go(i + 1);
      }
      if (h1) {
        go(i - LARGEUR);
      }
      if (b1) {
        go(i + LARGEUR);
      }
      if (rond) {
        if (g1 && h1) {
          go(i - LARGEUR - 1);
        }
        if (d1 && h1) {
          go(i - LARGEUR + 1);
        }
        if (g1 && b1) {
          go(i + LARGEUR - 1);
        }
        if (d1 && b1) {
          go(i + LARGEUR + 1);
        }
      }
    }
    return r;
  }
  function couvrable(p, quoi, c) {
    return autourDe(p, c, REGLES.couche[RESSOURCES[quoi]].rang, 1).length > 0;
  }
  function couvrir(p, quoi, c) {
    const l = REGLES.couche[RESSOURCES[quoi]];
    if (!l || !p.ressources[quoi] || !couvrable(p.id, quoi, c)) {
      return;
    }
    p.ressources[quoi]--;
    const e = partie.coulees.find((e) => e.p === p.id && e.rang === l.rang && e.c === c);
    if (e) {
      e.reste += l.cases;
    } else {
      partie.coulees.push({ p: p.id, rang: l.rang, c, reste: l.cases });
    }
  }
  function couler() {
    for (const e of partie.coulees) {
      const k = Math.min(e.reste, Math.max(10, Math.ceil(e.reste / 6)));
      const l = autourDe(e.p, e.c, e.rang, k);
      for (const i of l) {
        if (!partie.minerais[i]) {
          partie.nbMinerais++;
        }
        partie.minerais[i] = e.rang;
        partie.casesModifiees.push(i);
      }
      e.reste = l.length < k ? 0 : e.reste - k;
    }
    partie.coulees = partie.coulees.filter((e) => e.reste > 0);
  }
  exposer(jeu, { couvrable, couvrir, couler });
}
