// Changer de pays : deux adversaires échangent leurs terres
import { N } from './carte.js';
import { ent } from '../commun/nombres.js';

export function installerEchange(jeu) {
  const { S, o, P, NP, allies } = jeu;

  // changement de pays : deux adversaires échangent leurs terres, avec bâtiments et minerais. Troupes, or et améliorations restent à chacun
  function echangeable(p, x) {
    return ent(x, 1, NP - 1) && P[x].vivant && P[p].vivant && !allies(p, x);
  }
  function echanger(a, b) {
    const p = P[a];
    const q = P[b];
    const autre = (x) => (x === a ? b : x === b ? a : x);
    for (let i = 0; i < N; i++) {
      if (o[i] === a) {
        o[i] = b;
      } else if (o[i] === b) {
        o[i] = a;
      }
    }
    for (const k of ['n', 'bord', 'bb', 'nb']) {
      const v = p[k];
      p[k] = q[k];
      q[k] = v;
    }
    for (const s of S.bat) {
      if (s.o === a || s.o === b) {
        const y = autre(s.o);
        P[s.o].faits[s.type] -= s.paye[s.o] || 0;
        P[y].faits[s.type] += s.paye[y] || 0;
        s.o = y;
      }
    }
    // les deux rappellent leurs troupes, les autres attaquants visent toujours les mêmes terres
    for (const x of S.att) {
      if (x.fin) {
        continue;
      }
      if (x.f === a || x.f === b) {
        P[x.f].tr += x.tr;
        x.fin = 1;
      } else {
        x.to = autre(x.to);
      }
    }
    for (const e of S.nets) {
      if (e.p === a || e.p === b) {
        P[e.p].tr += e.tr;
        e.fin = 1;
      }
    }
    S.nets = S.nets.filter((e) => !e.fin);
    for (const e of S.coulees) {
      e.p = autre(e.p);
    }
    for (const m of S.mis) {
      m.to = autre(m.to);
    }
    for (const x of [p, q]) {
      x.maxn = x.n;
      x.perdu = 1;
    }
    q.rel[a] = -100;
    S.refait = true;
  }
  Object.assign(jeu, { echangeable, echanger });
}
