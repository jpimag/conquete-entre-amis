// Attaques sur terre
import { FORT, R } from '../regles/index.js';
import { W, N, genre, grandA, grandD, grandV, TRI, d2 } from './carte.js';
import { borne } from '../commun/nombres.js';
import { Tas } from './tas.js';

export function installerCombat(jeu) {
  const { S, terre, o, P, de, ev, ROC, prendre, allies, estTraitre } = jeu;

  /* --- attaques --- */

  function viser(a, i) {
    if (!terre[i] || o[i] !== a.to) {
      return;
    }
    let k = 0;
    const x = i % W;
    const f = a.f;
    if (x && o[i - 1] === f) {
      k++;
    }
    if (x < W - 1 && o[i + 1] === f) {
      k++;
    }
    if (i >= W && o[i - W] === f) {
      k++;
    }
    if (i < N - W && o[i + W] === f) {
      k++;
    }
    a.tas.push((de(8) + 10) * (1 - k * 0.25 + genre[i] * 0.25) + S.tour, i);
  }
  function autour(a, i) {
    const x = i % W;
    if (x) {
      viser(a, i - 1);
    }
    if (x < W - 1) {
      viser(a, i + 1);
    }
    if (i >= W) {
      viser(a, i - W);
    }
    if (i < N - W) {
      viser(a, i + W);
    }
  }
  function front(a) {
    a.tas = new Tas();
    for (const i of P[a.f].bord) {
      autour(a, i);
    }
  }
  function attaquer(f, to, tr, src) {
    const p = P[f];
    tr = Math.floor(tr);
    if (to && (allies(f, to) || !P[to].vivant)) {
      p.tr += src === undefined ? 0 : tr;
      return null;
    }
    if (src === undefined) {
      tr = Math.min(tr, p.tr);
      if (tr < 100) {
        return null;
      }
      p.tr -= tr;
    }
    if (to) {
      const e = P[to];
      e.rel[f] = Math.max(-100, e.rel[f] - 20);
      for (const x of S.att) {
        if (x.f === to && x.to === f && !x.fin) {
          const m = Math.min(x.tr, tr);
          x.tr -= m;
          tr -= m;
          if (x.tr < 1) {
            x.fin = 1;
          }
          if (tr < 1) {
            return null;
          }
        }
      }
      ev('attaque', { f, to, tr });
    }
    let a = src === undefined && S.att.find((x) => x.f === f && x.to === to && !x.src && !x.fin && !x.repli);
    if (a) {
      a.tr += tr;
      return a;
    }
    a = { id: jeu.ids++, f, to, tr, src: src !== undefined, c: src || 0 };
    if (a.src) {
      a.tas = new Tas();
      autour(a, src);
    } else {
      front(a);
    }
    S.att.push(a);
    return a;
  }
  function forts(d, i) {
    if (d.nb[FORT]) {
      for (const s of S.bat) {
        if (s.type === FORT && s.o === d.id && s.pret <= S.tour && d2(s.c, i) <= R.fort.rayon ** 2) {
          return true;
        }
      }
    }
    return false;
  }
  function avancer(a) {
    if (a.to && P[a.to].blinde) {
      P[a.f].tr += a.tr;
      a.fin = 1;
      return;
    }
    const p = P[a.f];
    const d = a.to ? P[a.to] : null;
    if (a.repli) {
      if (S.tour >= a.repli) {
        p.tr += Math.floor(a.tr * (d ? 0.75 : 1));
        a.fin = 1;
      }
      return;
    }
    // le pays fond peu à peu, sans jamais mourir
    if (S.songe && a.to === S.songe && d.n <= S.mini) {
      return;
    }
    if (d && (!d.vivant || allies(a.f, a.to))) {
      p.tr += a.tr;
      a.fin = 1;
      return;
    }
    const lar = a.tas.n + de(5);
    let budget = (d ? 1 : 2) * lar * R.vitesse;
    let neuf = false;
    const tri = p.sorte === TRI;
    while (budget > 0) {
      if (S.songe && a.to === S.songe && d.n <= S.mini) {
        return;
      }
      if (a.tr < 1) {
        a.fin = 1;
        return;
      }
      if (!a.tas.n) {
        if (neuf || (a.src && a.vieux)) {
          p.tr += a.tr;
          a.fin = 1;
          return;
        }
        neuf = true;
        a.vieux = 1;
        front(a);
        if (!a.tas.n) {
          p.tr += a.tr;
          a.fin = 1;
          return;
        }
      }
      const i = a.tas.pop();
      if (o[i] !== a.to || !terre[i]) {
        continue;
      }
      const x = i % W;
      if (!(
        (x && o[i - 1] === a.f) ||
        (x < W - 1 && o[i + 1] === a.f) ||
        (i >= W && o[i - W] === a.f) ||
        (i < N - W && o[i + W] === a.f)
      )) {
        continue;
      }
      let mal = R.pertes[genre[i]];
      let len = R.lenteur[genre[i]];
      let pa;
      let use;
      if (S.radio[i] === 1) {
        const x = 5 - (2 * S.nRadio) / Math.max(1, S.nTerre);
        mal *= x;
        len *= x;
      }
      if (d) {
        const ro = ROC[S.roc[i]];
        const fo = !(ro && ro.seul) && forts(d, i);
        mal *= (fo ? R.fort.pertes : 1) + (ro ? ro.pertes - 1 : 0);
        len *= (fo ? R.fort.lenteur : 1) + (ro ? ro.lenteur - 1 : 0);
        const tt = estTraitre(d);
        const ve = S.temp && S.temp.v === d.id ? (S.temp.f * R.tempete.malus) / 1e4 : 0;
        const bo = (d.jeux * R.jeu.gain) / 100;
        const r = d.tr / a.tr;
        pa =
          borne(r, 0.6, 2) *
          mal *
          (R.fixe * grandA[p.n] * grandD[d.n] + (R.densite * d.tr) / (d.n * R.echelle)) *
          R.resistance *
          R.echelle *
          (tt ? 0.5 : 1) *
          (1 - ve) *
          (1 + bo) *
          (d.sorte === TRI && !tri ? R.contreTribu : 1);
        use =
          ((borne(r, 0.82, 7.5) * borne(r / 20, 1, 50)) / 8.55) *
          len *
          (tt ? 0.8 : 1) *
          grandV[p.n] *
          grandD[d.n] *
          (1 - ve * 0.4) *
          (1 + bo * 0.4);
        d.tr = Math.max(0, d.tr - Math.floor(d.tr / d.n));
      } else {
        pa = (mal / (tri ? 10 : 5)) * R.echelle;
        use = borne((2000 * Math.max(10, len)) / a.tr, 5, 100);
      }
      a.tr -= Math.round(pa);
      budget -= use;
      prendre(i, a.f);
      autour(a, i);
      if (d && d.vivant && d.n < 25 && d.maxn > 40) {
        for (let y = d.bb[1]; y <= d.bb[3]; y++) {
          for (let xx = d.bb[0]; xx <= d.bb[2]; xx++) {
            if (o[y * W + xx] === d.id) {
              prendre(y * W + xx, a.f);
            }
          }
        }
      }
      if (d && !d.vivant) {
        p.tr += Math.max(0, a.tr);
        a.fin = 1;
        return;
      }
    }
  }
  Object.assign(jeu, { attaquer, avancer });
}
