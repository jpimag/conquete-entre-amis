// Alliances, demandes et trahisons
import { R } from '../regles/index.js';
import { W, N, HUM, TRI } from './carte.js';

export function installerAlliances(jeu) {
  const { niveau, equipe, S, terre, o, P, ev, NP } = jeu;

  function allies(a, b) {
    return a === b || P[a].ally.has(b) || (equipe && a && b && P[a].sorte === HUM && P[b].sorte === HUM);
  }
  function estTraitre(p) {
    return p.traitre > S.tour;
  }
  function touche(a, b) {
    for (const i of P[a].bord) {
      const x = i % W;
      if (
        (x && o[i - 1] === b && terre[i - 1]) ||
        (x < W - 1 && o[i + 1] === b && terre[i + 1]) ||
        (i >= W && o[i - W] === b && terre[i - W]) ||
        (i < N - W && o[i + W] === b && terre[i + W])
      ) {
        return true;
      }
    }
    return false;
  }

  /* --- alliances --- */
  function allier(a, b, force) {
    const fin = S.tour + R.alliance;
    P[a].ally.set(b, fin);
    P[b].ally.set(a, fin);
    P[a].dem.delete(b);
    P[b].dem.delete(a);
    P[a].renouv.delete(b);
    P[b].renouv.delete(a);
    P[a].rel[b] = Math.min(100, P[a].rel[b] + 30);
    P[b].rel[a] = Math.min(100, P[b].rel[a] + 30);
    for (const x of S.att) {
      if ((x.f === a && x.to === b) || (x.f === b && x.to === a)) {
        P[x.f].tr += x.tr;
        x.fin = 1;
      }
    }
    ev('allies', { a, b, force });
  }
  function demander(a, b) {
    const p = P[a];
    const q = P[b];
    if (!q || a === b || !q.vivant || !p.vivant) {
      return;
    }
    if (p.ally.has(b)) {
      if (p.ally.get(b) - S.tour > 600) {
        return;
      }
      p.renouv.add(b);
      if (q.renouv.has(a) || ((q.sorte !== HUM || q.absent) && q.rel[a] >= 0 && !estTraitre(p))) {
        allier(a, b);
      } else {
        ev('renouv', { a, b });
      }
      return;
    }
    if (allies(a, b) || q.dem.has(a) || (p['r' + b] || 0) > S.tour) {
      return;
    }
    if (p.dem.has(b)) {
      return allier(a, b);
    }
    q.dem.set(a, S.tour + R.demande);
    p['r' + b] = S.tour + 300;
    ev('demande', { a, b });
  }
  function trahir(a, b) {
    const p = P[a];
    const q = P[b];
    if (!p.ally.has(b)) {
      return;
    }
    p.ally.delete(b);
    q.ally.delete(a);
    const juste = estTraitre(q);
    if (!juste) {
      p.trahisons++;
      p.traitre = S.tour + R.traitre * p.trahisons;
      q.rel[a] = -100;
      for (let i = 1; i < NP; i++) {
        if (i !== a && i !== b && P[i].sorte !== HUM) {
          P[i].rel[a] = Math.max(-100, P[i].rel[a] - 40);
        }
      }
    }
    ev('trahison', { a, b, juste, s: (p.trahisons * R.traitre) / 10 });
  }
  function veut(q, a) {
    // un bot accepte-t-il l'alliance de a ?
    const p = P[a];
    if (estTraitre(p) || q.rel[a] < 0) {
      return false;
    }
    if (q.sorte === TRI) {
      return p.tr > q.tr * 0.6;
    }
    if (q.ally.size >= 3 + (3 - niveau)) {
      return false;
    }
    return p.tr > q.tr * (0.35 + niveau * 0.15) || q.rel[a] > 40;
  }
  Object.assign(jeu, { allies, estTraitre, touche, allier, demander, trahir, veut });
}
