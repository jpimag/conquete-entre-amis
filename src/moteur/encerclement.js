// Territoires encerclés : ils tombent sans combat
import { W, N, v4 } from './carte.js';

export function installerEncerclement(jeu) {
  const { S, terre, mer, o, P, batA, prendre, allies } = jeu;

  /* --- territoires encerclés --- */
  const vue = new Int32Array(N);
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
        const x = i % W;
        if (!x || x === W - 1 || i < W || i >= N - W) {
          ok = false;
        }
        v4(i, (n) => {
          if (o[n] === p.id) {
            if (vue[n] !== tampon) {
              vue[n] = tampon;
              l.push(n);
            }
          } else if (terre[n]) {
            if (!o[n]) {
              ok = false;
            } else if (ennemi < 0) {
              ennemi = o[n];
            } else if (ennemi !== o[n]) {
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
          if (S.mele[i]) {
            m++;
          }
          if (S.mele[i] === 2 || batA.has(i) || S.roc[i] > 1) {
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
            const reste = p.n - x.l.length > p.maxn / 2;
            for (const i of x.l) {
              if (reste) {
                jeu.poussiere(i);
              } else {
                S.mele[i] = 2;
              }
            }
            continue;
          }
          if (x.l.some((i) => S.mele[i] === 2)) {
            continue;
          }
        }
      }
      if (x.e > 0 && !allies(p.id, x.e) && (x !== g1 || (P[x.e].n > 3 * p.n && P[x.e].tr > p.tr))) {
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
