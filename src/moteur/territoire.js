// Les cases : à qui elles sont, les frontières, la mort d'un pays
import { FORT, orNet } from '../regles/index.js';
import { W, N, HUM, v4, couvre } from './carte.js';

export function installerTerritoire(jeu) {
  const { S, terre, o, P, pos, batA, ev } = jeu;

  function poser(p, c) {
    couvre(c, 6, (i) => {
      if (terre[i] && !o[i]) {
        prendre(i, p.id);
      }
    });
    p.depart = c;
  }

  /* --- cases et frontières --- */
  function bordure(i) {
    const p = o[i];
    let b = false;
    if (p) {
      const x = i % W;
      b =
        (x > 0 && o[i - 1] !== p) ||
        (x < W - 1 && o[i + 1] !== p) ||
        (i >= W && o[i - W] !== p) ||
        (i < N - W && o[i + W] !== p);
    }
    if (b) {
      if (pos[i] < 0) {
        const t = P[p].bord;
        pos[i] = t.length;
        t.push(i);
      }
    } else if (pos[i] >= 0 && p) {
      oter(i, p);
    }
  }
  function oter(i, p) {
    const t = P[p].bord;
    const k = pos[i];
    const z = t.pop();
    if (z !== i) {
      t[k] = z;
      pos[z] = k;
    }
    pos[i] = -1;
  }
  jeu.divin = false; // le panneau testeur passe outre l'invincibilité
  function prendre(i, p) {
    const a = o[i];
    if (a === p || (a && P[a].blinde && !jeu.divin)) {
      return;
    }
    if (a) {
      if (pos[i] >= 0) {
        oter(i, a);
      }
      P[a].n--;
      P[a].perdu = 1;
    } else {
      S.vide--;
    }
    o[i] = p;
    S.mele[i] = 0;
    S.sale.push(i);
    if (S.roc[i]) {
      S.roc[i] = 0;
      S.nRoc--;
    }
    if (p) {
      const q = P[p];
      q.n++;
      if (q.n > q.maxn) {
        q.maxn = q.n;
      }
      const x = i % W;
      const y = (i / W) | 0;
      const b = q.bb;
      if (x < b[0]) {
        b[0] = x;
      }
      if (y < b[1]) {
        b[1] = y;
      }
      if (x > b[2]) {
        b[2] = x;
      }
      if (y > b[3]) {
        b[3] = y;
      }
      if (S.radio[i]) {
        S.radio[i] = 0;
        S.nRadio--;
      }
    } else {
      S.vide++;
    }
    bordure(i);
    const x = i % W;
    if (x) {
      bordure(i - 1);
    }
    if (x < W - 1) {
      bordure(i + 1);
    }
    if (i >= W) {
      bordure(i - W);
    }
    if (i < N - W) {
      bordure(i + W);
    }
    const s = batA.get(i);
    if (s) {
      if (s.o) {
        P[s.o].nb[s.type] -= s.niv;
        P[s.o].faits[s.type] -= s.paye[s.o] || 0;
      }
      if (!p || s.type === FORT) {
        detruire(s, true);
      } else {
        s.o = p;
        P[p].nb[s.type] += s.niv;
        P[p].faits[s.type] += s.paye[p] || 0;
      }
    }
    if (a && !P[a].n) {
      mort(a, p);
    }
  }
  function detruire(s, compte) {
    if (!compte) {
      P[s.o].nb[s.type] -= s.niv;
      P[s.o].faits[s.type] -= s.paye[s.o] || 0;
    }
    batA.delete(s.c);
    S.bat.splice(S.bat.indexOf(s), 1);
  }
  function mort(a, p) {
    const q = P[a];
    const butin = p && !q.testeur ? orNet(P[p], Math.floor(q.or * (q.sorte === HUM ? 0.5 : 1))) : 0;
    if (p) {
      P[p].or += butin;
      ev('mort', { a, p, or: butin, c: jeu.cause });
    } else {
      ev('mort', { a, p: jeu.tueur, or: 0, c: jeu.cause });
    }
    clore(a);
  }
  function clore(a) {
    const q = P[a];
    q.vivant = false;
    q.or = 0;
    q.tr = 0;
    for (const x of q.ally.keys()) {
      P[x].ally.delete(a);
    }
    q.ally.clear();
    S.att = S.att.filter((x) => x.f !== a);
    S.bato = S.bato.filter((x) => x.f !== a);
    S.nav = S.nav.filter((x) => x.o !== a);
  }
  function prendre0(i) {
    const a = o[i];
    if (pos[i] >= 0) {
      oter(i, a);
    }
    P[a].n--;
    S.vide++;
    o[i] = 0;
    S.sale.push(i);
    v4(i, bordure);
  }
  Object.assign(jeu, { poser, prendre, detruire, clore, prendre0 });
}
