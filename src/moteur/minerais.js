// Terrain renforcé par les minerais
import { R, RESSOURCES } from '../regles/index.js';
import { W, N } from './carte.js';

export function installerMinerais(jeu) {
  const { S, terre, o, vu, file } = jeu;

  /* --- terrain renforcé : le minerai s'étale depuis la case cliquée, comme une conquête --- */
  function autourDe(p, c, rang, k) {
    const r = [];
    if (o[c] !== p) {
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
      if (S.roc[i] < rang) {
        r.push(i);
        if (r.length >= k) {
          return r;
        }
      }
      const x = i % W;
      const g1 = x > 0;
      const d1 = x < W - 1;
      const h1 = i >= W;
      const b1 = i < N - W;
      const go = (n) => {
        if (vu[n] !== jeu.marque && o[n] === p && terre[n]) {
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
        go(i - W);
      }
      if (b1) {
        go(i + W);
      }
      if (rond) {
        if (g1 && h1) {
          go(i - W - 1);
        }
        if (d1 && h1) {
          go(i - W + 1);
        }
        if (g1 && b1) {
          go(i + W - 1);
        }
        if (d1 && b1) {
          go(i + W + 1);
        }
      }
    }
    return r;
  }
  function couvrable(p, quoi, c) {
    return autourDe(p, c, R.couche[RESSOURCES[quoi]].rang, 1).length > 0;
  }
  function couvrir(p, quoi, c) {
    const l = R.couche[RESSOURCES[quoi]];
    if (!l || !p.res[quoi] || !couvrable(p.id, quoi, c)) {
      return;
    }
    p.res[quoi]--;
    const e = S.coulees.find((e) => e.p === p.id && e.rang === l.rang && e.c === c);
    if (e) {
      e.reste += l.cases;
    } else {
      S.coulees.push({ p: p.id, rang: l.rang, c, reste: l.cases });
    }
  }
  function couler() {
    for (const e of S.coulees) {
      const k = Math.min(e.reste, Math.max(10, Math.ceil(e.reste / 6)));
      const l = autourDe(e.p, e.c, e.rang, k);
      for (const i of l) {
        if (!S.roc[i]) {
          S.nRoc++;
        }
        S.roc[i] = e.rang;
        S.sale.push(i);
      }
      e.reste = l.length < k ? 0 : e.reste - k;
    }
    S.coulees = S.coulees.filter((e) => e.reste > 0);
  }
  Object.assign(jeu, { couvrable, couvrir, couler });
}
