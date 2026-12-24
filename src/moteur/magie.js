// Sorts : poison, rayon laser, autel maudit
import { R, attente, AUTEL } from '../regles/index.js';
import { W, H, HUM, v4 } from './carte.js';
import { ent } from '../commun/nombres.js';

export function installerMagie(jeu) {
  const { S, terre, mer, cote, o, P, batA, ev, NP, prendre, detruire, max, allies, routes, rails } = jeu;

  // poison : un pays vivant, ni soi ni un allié, qui n'est pas déjà empoisonné
  function empoisonnable(p, x) {
    return ent(x, 1, NP - 1) && P[x].vivant && !allies(p, x) && P[x].poison <= S.tour;
  }
  // laser : une bande descend du haut en bas de la carte. Tout y devient de l'eau pour toujours, terres du tireur comprises
  // la mer a changé : les routes des cargos aussi
  function raser() {
    for (const z of S.lasers) {
      const y1 = Math.min(H, Math.ceil((H * ++z.t) / R.laser.duree));
      const g = R.laser.largeur >> 1;
      const a = Math.max(0, z.x - g);
      const b = Math.min(W - 1, z.x + g);
      jeu.cause = 'laser';
      jeu.tueur = z.p;
      const vus = new Set();
      for (; z.l < y1; z.l++) {
        for (let i = z.l * W + a; i <= z.l * W + b; i++) {
          const q = o[i];
          if (q && P[q].blinde) {
            continue;
          }
          if (q) {
            if (P[q].sorte !== HUM && !allies(z.p, q)) {
              vus.add(q);
            }
            prendre(i, 0);
          }
          if (batA.has(i)) {
            detruire(batA.get(i));
          }
          if (S.radio[i]) {
            S.radio[i] = 0;
            S.nRadio--;
          }
          if (S.roc[i]) {
            S.roc[i] = 0;
            S.nRoc--;
          }
          S.mele[i] = 0;
          if (terre[i]) {
            terre[i] = 0;
            S.nTerre--;
            S.vide--;
          }
          mer[i] = 1;
          cote[i] = 0;
          S.sale.push(i);
          v4(i, (n) => {
            if (terre[n]) {
              cote[n] = 1;
            }
          });
        }
      }
      jeu.cause = '';
      jeu.tueur = 0;
      for (const q of vus) {
        if (P[q].vivant) {
          P[q].rel[z.p] = -100;
        }
      }
      if (z.l >= H) {
        z.fin = 1;
        ev('rase', { p: z.p, x: z.x });
      }
    }
    S.lasers = S.lasers.filter((z) => !z.fin);
    routes.clear();
    rails.clear();
  }
  // une action : gratuite et sans attente tant qu'il en reste au fantôme
  function servir(p) {
    if (p.libre > 0) {
      p.libre--;
    } else {
      p.action = S.tour + (p.testeur ? 0 : attente(p));
    }
  }
  // deuxième dimension : un autre vrai joueur, présent, qui n'y est pas déjà
  function envoyable(p, x) {
    return (
      ent(x, 1, NP - 1) &&
      P[x].sorte === HUM &&
      P[x].vivant &&
      !P[x].absent &&
      P[x].dimFin <= S.tour &&
      (x !== p || P[p].testeur)
    );
  }
  // autel maudit terminé, et cible qui n'est ni soi-même ni un allié
  function autel(p) {
    return S.bat.find((s) => s.type === AUTEL && s.o === p && s.pret <= S.tour);
  }
  function maudissable(p, x) {
    return !!autel(p) && x !== p && !!P[x] && P[x].vivant && !allies(p, x);
  }
  // troupes qu'on peut encore tuer dans ce pays : jamais sous R.mauditMin % de son maximum
  function quota(q) {
    return Math.max(0, q.tr - Math.ceil((max(q) * R.mauditMin) / 100));
  }
  Object.assign(jeu, { empoisonnable, raser, servir, envoyable, autel, maudissable, quota });
}
