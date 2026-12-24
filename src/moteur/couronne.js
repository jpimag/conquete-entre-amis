// La couronne du Roi
import { R } from '../regles/index.js';
import { HUM } from './carte.js';

export function installerCouronne(jeu) {
  const { equipe, S, P, ev, NP } = jeu;

  /* --- couronne : tenir assez de terres pendant R.couronne.duree. Tous les bots se retournent contre le Roi (ou contre l'équipe) --- */
  function estRoi(a) {
    return S.roi > 0 && (a === S.roi || (!!equipe && a > 0 && P[a].sorte === HUM && P[S.roi].sorte === HUM));
  }
  function contre(p) {
    return S.roi > 0 && !estRoi(p.id);
  } // ce bot fait partie de la coalition
  function regne() {
    return Math.max(R.couronne.min, R.couronne.duree - R.couronne.moins * S.chutes);
  }
  function sacrer(r) {
    S.roi = r;
    S.roiT = S.tour;
    S.roiBas = 0;
    for (const p of P) {
      if (p && p.vivant && p.sorte !== HUM && contre(p)) {
        for (const q of P) {
          if (q && q.vivant && estRoi(q.id)) {
            p.ally.delete(q.id);
            q.ally.delete(p.id);
            p.renouv.delete(q.id);
            q.renouv.delete(p.id);
            p.dem.delete(q.id);
            q.dem.delete(p.id);
            p.rel[q.id] = -100;
          }
        }
      }
    }
    // les bots cessent de se battre entre eux
    for (const x of S.att) {
      if (!x.fin && x.to && !estRoi(x.to) && !estRoi(x.f) && P[x.f].sorte !== HUM) {
        P[x.f].tr += x.tr;
        x.fin = 1;
      }
    }
    for (const x of S.bato) {
      if (x.to && !estRoi(x.to) && !estRoi(x.f) && P[x.f].sorte !== HUM) {
        x.retour = 1;
      }
    }
    ev('roi', { p: r });
  }
  function regner() {
    const tot = S.nTerre - S.nRadio;
    let b = 0;
    const v = [];
    for (let i = 1; i < NP; i++) {
      if (P[i].vivant) {
        v.push(i);
        if (!b || P[i].n > P[b].n) {
          b = i;
        }
      }
    }
    if (!v.length) {
      return;
    }
    const eq = equipe ? v.filter((i) => P[i].sorte === HUM) : [];
    const ne = eq.reduce((s, i) => s + P[i].n, 0);
    const chef = eq.length ? eq.reduce((a, c) => (P[c].n > P[a].n ? c : a)) : 0;
    const fin = (g) => {
      S.phase = 2;
      S.gagnant = g;
      ev('fin', {});
    };
    if (chef && eq.length === v.length) {
      return fin(chef);
    }
    if (v.length === 1) {
      return fin(b);
    }
    const r = chef && ne >= tot * R.victoire ? chef : P[b].n >= tot * R.victoire ? b : 0;
    if (r) {
      if (estRoi(r)) {
        S.roi = r;
      } else {
        sacrer(r);
      }
      S.roiBas = 0;
      if (S.tour - S.roiT >= regne()) {
        fin(r);
      }
    } else if (S.roi && ++S.roiBas >= R.couronne.repit) {
      const p = S.roi;
      S.roi = 0;
      S.chutes++;
      ev('chute', { p });
    }
  }
  Object.assign(jeu, { estRoi, contre, regne, regner });
}
