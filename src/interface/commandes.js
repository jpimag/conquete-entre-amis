// Clics sur la carte
import { Net } from '../reseau/net.js';
import { REGLES, AUTEL, prixMagie, SORTS, ORDRE, EMERAUDE, MAGIE } from '../regles/index.js';
import { Testeur } from './panneaux/testeur.js';
import { etat } from './etat.js';
import { $ } from './dom.js';
import { LARGEUR, NB_CASES, caseA, ecranX, ecranY } from './carte/camera.js';
import { partie, moi, vueS } from './carte/terrain.js';
import { poser } from './panneaux/construction.js';
import { dire } from './panneaux/messages.js';
import { choisir, forcer, enduire } from './panneaux/ressources.js';
import { vise, troque, lance, viserSort, proposer, maudire, cibler } from './panneaux/magie.js';
import { fermer } from './panneaux/roue.js';
import { maj } from './gestes.js';

/* --- commandes --- */
export function pct() {
  return +$('pct').value;
}
export function peut() {
  return moi && partie.pays[moi].vivant && partie.phase === 1 && partie === vueS() && !Net.rattrape;
}
function frapper(i) {
  const to = partie.proprio[i];
  if (!partie.terre[i]) {
    return dire("C'est de l'eau : vise une terre");
  }
  if (to === moi) {
    return;
  }
  if (!to && partie.radio[i] && partie.traces(moi, i).length) {
    Net.ordre(ORDRE.NETTOYER, pct(), i);
    return dire('Ton armée nettoie toutes les traces');
  }
  if (to && partie.allies(moi, to)) {
    return dire(`${partie.pays[to].nom} est ton allié`);
  }
  if (partie.touche(moi, to) && (to || pres(i))) {
    return Net.ordre(ORDRE.ATTAQUER, to, pct(), i);
  }
  naviguer(i);
}
// terre libre reliée à moi ?
function pres(i) {
  const t = [i];
  const v = new Set(t);
  for (let k = 0; k < t.length && k < 9000; k++) {
    const n = t[k];
    const x = n % LARGEUR;
    for (const j of [x ? n - 1 : -1, x < LARGEUR - 1 ? n + 1 : -1, n - LARGEUR, n + LARGEUR]) {
      if (j >= 0 && j < NB_CASES && !v.has(j)) {
        if (partie.proprio[j] === moi) {
          return true;
        }
        if (partie.terre[j] && !partie.proprio[j]) {
          v.add(j);
          t.push(j);
        }
      }
    }
  }
  return t.length >= 9000;
}
export function naviguer(i) {
  const r = partie.trajet(moi, i);
  if (typeof r === 'string') {
    return dire(
      {
        max: `${REGLES.bateaux} débarquements au maximum`,
        loin: 'Pas de côte assez proche de ce point',
        mer: 'Aucun passage par la mer',
        allie: "C'est ton allié",
      }[r] || 'Impossible',
    );
  }
  Net.ordre(ORDRE.DEBARQUER, i, pct());
  dire('Débarquement en route');
}
Testeur.init({
  Net,
  partie: () => partie,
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
  etat.survol = partie.proprio[i];
  etat.tVu = performance.now();
  if (partie.phase === 1 && partie === vueS() && Testeur.clic(i)) {
    return;
  }
  if (partie.phase === 0) {
    if (!partie.terre[i]) {
      return dire('Choisis une terre');
    }
    if (partie.proprio[i] && partie.proprio[i] !== moi) {
      return dire('Cette place est prise');
    }
    return Net.ordre(ORDRE.DEPART, i);
  }
  if (!peut()) {
    return;
  }
  if (troque) {
    return proposer(partie.proprio[i]);
  }
  if (lance >= 0) {
    return viserSort(i);
  }
  if (vise >= 0) {
    return cibler(partie.proprio[i]);
  }
  if (etat.enduit >= 0) {
    return etat.enduit === EMERAUDE ? forcer(partie.proprio[i]) : enduire(i);
  }
  if (etat.pose >= 0) {
    const v = partie.placer(partie.pays[moi], etat.pose, i);
    if (v.non) {
      return dire(v.non);
    }
    if (etat.pose === AUTEL) {
      if (partie.pays[moi].ressources[MAGIE] < prixMagie(REGLES.autel)) {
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
    if (partie.pays[moi].or < partie.cout(partie.pays[moi], etat.pose)) {
      return dire("Pas assez d'or");
    }
    Net.ordre(ORDRE.CONSTRUIRE, etat.pose, i);
    if (!maj) {
      poser(-1);
    }
    return;
  }
  const n = partie.navires.find(
    (n) => n.proprio === moi && Math.hypot(ecranX(n.c) - x, ecranY(n.c) - y) < 18,
  );
  if (n) {
    etat.sel = etat.sel === n.id ? 0 : n.id;
    return dire(etat.sel ? 'Navire choisi : clique en mer pour le déplacer' : 'Navire désélectionné');
  }
  if (etat.sel && partie.mer[i]) {
    Net.ordre(ORDRE.DEPLACER_NAVIRE, etat.sel, i);
    etat.sel = 0;
    return dire('Navire en route');
  }
  frapper(i);
}
