// Sorts : poison, rayon laser, autel maudit
import { REGLES, attente, AUTEL } from '../regles/index.js';
import { LARGEUR, HAUTEUR, HUMAIN, voisines } from './carte.js';
import { entierEntre } from '../commun/nombres.js';
import { exposer } from './exposer.js';

export function installerMagie(jeu) {
  const {
    partie,
    terre,
    mer,
    cote,
    proprio,
    pays,
    batimentSur,
    annoncer,
    nbPays,
    prendre,
    detruire,
    max,
    allies,
    routes,
    rails,
  } = jeu;

  // poison : un pays vivant, ni soi ni un allié, qui n'est pas déjà empoisonné
  function empoisonnable(p, x) {
    return entierEntre(x, 1, nbPays - 1) && pays[x].vivant && !allies(p, x) && pays[x].poison <= partie.tour;
  }
  // laser : une bande descend du haut en bas de la carte. Tout y devient de l'eau pour toujours, terres du tireur comprises
  // la mer a changé : les routes des cargos aussi
  function raser() {
    for (const z of partie.lasers) {
      const y1 = Math.min(HAUTEUR, Math.ceil((HAUTEUR * ++z.t) / REGLES.laser.duree));
      const g = REGLES.laser.largeur >> 1;
      const a = Math.max(0, z.x - g);
      const b = Math.min(LARGEUR - 1, z.x + g);
      jeu.cause = 'laser';
      jeu.tueur = z.p;
      const vus = new Set();
      for (; z.l < y1; z.l++) {
        for (let i = z.l * LARGEUR + a; i <= z.l * LARGEUR + b; i++) {
          const q = proprio[i];
          if (q && pays[q].blinde) {
            continue;
          }
          if (q) {
            if (pays[q].sorte !== HUMAIN && !allies(z.p, q)) {
              vus.add(q);
            }
            prendre(i, 0);
          }
          if (batimentSur.has(i)) {
            detruire(batimentSur.get(i));
          }
          if (partie.radio[i]) {
            partie.radio[i] = 0;
            partie.nbRadio--;
          }
          if (partie.minerais[i]) {
            partie.minerais[i] = 0;
            partie.nbMinerais--;
          }
          partie.melanges[i] = 0;
          if (terre[i]) {
            terre[i] = 0;
            partie.nbTerre--;
            partie.vide--;
          }
          mer[i] = 1;
          cote[i] = 0;
          partie.casesModifiees.push(i);
          voisines(i, (n) => {
            if (terre[n]) {
              cote[n] = 1;
            }
          });
        }
      }
      jeu.cause = '';
      jeu.tueur = 0;
      for (const q of vus) {
        if (pays[q].vivant) {
          pays[q].relations[z.p] = -100;
        }
      }
      if (z.l >= HAUTEUR) {
        z.fin = 1;
        annoncer('rase', { p: z.p, x: z.x });
      }
    }
    partie.lasers = partie.lasers.filter((z) => !z.fin);
    routes.clear();
    rails.clear();
  }
  // une action : gratuite et sans attente tant qu'il en reste au fantôme
  function servir(p) {
    if (p.libre > 0) {
      p.libre--;
    } else {
      p.action = partie.tour + (p.testeur ? 0 : attente(p));
    }
  }
  // deuxième dimension : un autre vrai joueur, présent, qui n'y est pas déjà
  function envoyable(p, x) {
    return (
      entierEntre(x, 1, nbPays - 1) &&
      pays[x].sorte === HUMAIN &&
      pays[x].vivant &&
      !pays[x].absent &&
      pays[x].dimFin <= partie.tour &&
      (x !== p || pays[p].testeur)
    );
  }
  // autel maudit terminé, et cible qui n'est ni soi-même ni un allié
  function autel(p) {
    return partie.batiments.find((s) => s.type === AUTEL && s.proprio === p && s.pret <= partie.tour);
  }
  function maudissable(p, x) {
    return !!autel(p) && x !== p && !!pays[x] && pays[x].vivant && !allies(p, x);
  }
  // troupes qu'on peut encore tuer dans ce pays : jamais sous R.mauditMin % de son maximum
  function quota(q) {
    return Math.max(0, q.troupes - Math.ceil((max(q) * REGLES.mauditMin) / 100));
  }
  exposer(jeu, { empoisonnable, raser, servir, envoyable, autel, maudissable, quota });
}
