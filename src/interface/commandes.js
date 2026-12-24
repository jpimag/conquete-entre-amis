// Clics sur la carte
import { Net } from '../reseau/net.js';
import { R, AUTEL, prixMagie, SORTS } from '../regles/index.js';
import { Testeur } from './panneau-testeur.js';
import { etat } from './etat.js';
import { $ } from './dom.js';
import { W, NC, caseA, ex, ey } from './camera.js';
import { S, moi, vueS } from './terrain.js';
import { poser } from './construction.js';
import { dire } from './messages.js';
import { choisir, forcer, enduire } from './ressources.js';
import { vise, troque, lance, viserSort, proposer, maudire, cibler } from './magie.js';
import { fermer } from './roue.js';
import { maj } from './gestes.js';

/* --- commandes --- */
export function pct() {
  return +$('pct').value;
}
export function peut() {
  return moi && S.P[moi].vivant && S.phase === 1 && S === vueS() && !Net.rattrape;
}
function frapper(i) {
  const to = S.o[i];
  if (!S.terre[i]) {
    return dire("C'est de l'eau : vise une terre");
  }
  if (to === moi) {
    return;
  }
  if (!to && S.radio[i] && S.traces(moi, i).length) {
    Net.ordre(20, pct(), i);
    return dire('Ton armée nettoie toutes les traces');
  }
  if (to && S.allies(moi, to)) {
    return dire(`${S.P[to].nom} est ton allié`);
  }
  if (S.touche(moi, to) && (to || pres(i))) {
    return Net.ordre(1, to, pct(), i);
  }
  naviguer(i);
}
// terre libre reliée à moi ?
function pres(i) {
  const t = [i];
  const v = new Set(t);
  for (let k = 0; k < t.length && k < 9000; k++) {
    const n = t[k];
    const x = n % W;
    for (const j of [x ? n - 1 : -1, x < W - 1 ? n + 1 : -1, n - W, n + W]) {
      if (j >= 0 && j < NC && !v.has(j)) {
        if (S.o[j] === moi) {
          return true;
        }
        if (S.terre[j] && !S.o[j]) {
          v.add(j);
          t.push(j);
        }
      }
    }
  }
  return t.length >= 9000;
}
export function naviguer(i) {
  const r = S.trajet(moi, i);
  if (typeof r === 'string') {
    return dire(
      {
        max: `${R.bateaux} débarquements au maximum`,
        loin: 'Pas de côte assez proche de ce point',
        mer: 'Aucun passage par la mer',
        allie: "C'est ton allié",
      }[r] || 'Impossible',
    );
  }
  Net.ordre(2, i, pct());
  dire('Débarquement en route');
}
Testeur.init({
  Net,
  S: () => S,
  moi: () => moi,
  dire,
  garde: Net.garde,
  libre() {
    poser(-1);
    if (etat.enduit >= 0) {
      choisir(-1);
    }
    maudire(false);
    etat.sel = 0;
  },
});
export function clic(x, y) {
  fermer();
  const i = caseA(x, y);
  if (i < 0 || !moi || Net.rattrape) {
    return;
  }
  etat.survol = S.o[i];
  etat.tVu = performance.now();
  if (S.phase === 1 && S === vueS() && Testeur.clic(i)) {
    return;
  }
  if (S.phase === 0) {
    if (!S.terre[i]) {
      return dire('Choisis une terre');
    }
    if (S.o[i] && S.o[i] !== moi) {
      return dire('Cette place est prise');
    }
    return Net.ordre(0, i);
  }
  if (!peut()) {
    return;
  }
  if (troque) {
    return proposer(S.o[i]);
  }
  if (lance >= 0) {
    return viserSort(i);
  }
  if (vise >= 0) {
    return cibler(S.o[i]);
  }
  if (etat.enduit >= 0) {
    return etat.enduit === 2 ? forcer(S.o[i]) : enduire(i);
  }
  if (etat.pose >= 0) {
    const v = S.placer(S.P[moi], etat.pose, i);
    if (v.non) {
      return dire(v.non);
    }
    if (etat.pose === AUTEL) {
      if (S.P[moi].res[4] < prixMagie(R.autel)) {
        return dire('Pas assez de magie');
      }
      Net.ordre(
        16,
        SORTS.findIndex((s) => s.bat === AUTEL),
        i,
      );
      dire('Autel maudit en construction : prêt dans 5 s', 3000);
      return poser(-1);
    }
    if (S.P[moi].or < S.cout(S.P[moi], etat.pose)) {
      return dire("Pas assez d'or");
    }
    Net.ordre(3, etat.pose, i);
    if (!maj) {
      poser(-1);
    }
    return;
  }
  const n = S.nav.find((n) => n.o === moi && Math.hypot(ex(n.c) - x, ey(n.c) - y) < 18);
  if (n) {
    etat.sel = etat.sel === n.id ? 0 : n.id;
    return dire(etat.sel ? 'Navire choisi : clique en mer pour le déplacer' : 'Navire désélectionné');
  }
  if (etat.sel && S.mer[i]) {
    Net.ordre(11, etat.sel, i);
    etat.sel = 0;
    return dire('Navire en route');
  }
  frapper(i);
}
