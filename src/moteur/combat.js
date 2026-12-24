// Attaques sur terre
import { FORT, REGLES } from '../regles/index.js';
import { LARGEUR, NB_CASES, genre, grandA, grandD, grandV, TRIBU, distance2 } from './carte.js';
import { borne } from '../commun/nombres.js';
import { Tas } from './tas.js';
import { exposer } from './exposer.js';

export function installerCombat(jeu) {
  const { partie, terre, proprio, pays, tirer, annoncer, COUCHES, prendre, borde, allies, estTraitre } = jeu;

  /* --- attaques --- */

  function viser(a, i) {
    if (!terre[i] || proprio[i] !== a.to) {
      return;
    }
    let k = 0;
    const x = i % LARGEUR;
    const f = a.f;
    if (x && proprio[i - 1] === f) {
      k++;
    }
    if (x < LARGEUR - 1 && proprio[i + 1] === f) {
      k++;
    }
    if (i >= LARGEUR && proprio[i - LARGEUR] === f) {
      k++;
    }
    if (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] === f) {
      k++;
    }
    a.tas.push((tirer(8) + 10) * (1 - k * 0.25 + genre[i] * 0.25) + partie.tour, i);
  }
  function autour(a, i) {
    const x = i % LARGEUR;
    if (x) {
      viser(a, i - 1);
    }
    if (x < LARGEUR - 1) {
      viser(a, i + 1);
    }
    if (i >= LARGEUR) {
      viser(a, i - LARGEUR);
    }
    if (i < NB_CASES - LARGEUR) {
      viser(a, i + LARGEUR);
    }
  }
  function front(a) {
    a.tas = new Tas();
    for (const i of pays[a.f].bord) {
      autour(a, i);
    }
  }
  function attaquer(f, to, tr, src) {
    const p = pays[f];
    tr = Math.floor(tr);
    if (to && (allies(f, to) || !pays[to].vivant)) {
      p.troupes += src === undefined ? 0 : tr;
      return null;
    }
    if (src === undefined) {
      tr = Math.min(tr, p.troupes);
      if (tr < 100) {
        return null;
      }
      p.troupes -= tr;
    }
    if (to) {
      const e = pays[to];
      e.relations[f] = Math.max(-100, e.relations[f] - 20);
      for (const x of partie.attaques) {
        if (x.f === to && x.to === f && !x.fin) {
          const m = Math.min(x.troupes, tr);
          x.troupes -= m;
          tr -= m;
          if (x.troupes < 1) {
            x.fin = 1;
          }
          if (tr < 1) {
            return null;
          }
        }
      }
      annoncer('attaque', { f, to, troupes: tr });
    }
    let a =
      src === undefined &&
      partie.attaques.find((x) => x.f === f && x.to === to && !x.src && !x.fin && !x.repli);
    if (a) {
      a.troupes += tr;
      return a;
    }
    a = { id: jeu.ids++, f, to, troupes: tr, src: src !== undefined, c: src || 0 };
    if (a.src) {
      a.tas = new Tas();
      autour(a, src);
    } else {
      front(a);
    }
    partie.attaques.push(a);
    return a;
  }
  // la case i est-elle sous la protection d'un fort de d ?
  function forts(d, i) {
    if (d.nbBatiments[FORT]) {
      for (const s of partie.batiments) {
        if (
          s.type === FORT &&
          s.proprio === d.id &&
          s.pret <= partie.tour &&
          distance2(s.c, i) <= REGLES.fort.rayon ** 2
        ) {
          return true;
        }
      }
    }
    return false;
  }
  // L'attaque s'arrête : ses troupes rentrent
  function rentrer(a, troupes = a.troupes) {
    pays[a.f].troupes += troupes;
    a.fin = 1;
  }

  // Prix d'une case : `troupes` perdues et `temps` pris sur l'élan du tour. Un seul objet réutilisé : c'est
  // le calcul le plus fréquent du jeu
  const prix = { troupes: 0, temps: 0 };
  function estimer(a, p, d, i) {
    let pertes = REGLES.pertes[genre[i]];
    let lenteur = REGLES.lenteur[genre[i]];
    if (partie.radio[i] === 1) {
      const x = 5 - (2 * partie.nbRadio) / Math.max(1, partie.nbTerre);
      pertes *= x;
      lenteur *= x;
    }
    const estTribu = p.sorte === TRIBU;
    if (!d) {
      prix.troupes = (pertes / (estTribu ? 10 : 5)) * REGLES.echelle;
      prix.temps = borne((2000 * Math.max(10, lenteur)) / a.troupes, 5, 100);
      return;
    }
    // minerai et fort de défense
    const couche = COUCHES[partie.minerais[i]];
    const fort = !(couche && couche.seul) && forts(d, i);
    pertes *= (fort ? REGLES.fort.pertes : 1) + (couche ? couche.pertes - 1 : 0);
    lenteur *= (fort ? REGLES.fort.lenteur : 1) + (couche ? couche.lenteur - 1 : 0);
    // état du défenseur : traître, sous la tempête, mini-jeux gagnés
    const traitre = estTraitre(d);
    const t = partie.tempete;
    const vent = t && t.v === d.id ? (t.f * REGLES.tempete.malus) / 1e4 : 0;
    const boost = (d.jeux * REGLES.jeu.gain) / 100;
    const rapport = d.troupes / a.troupes;
    prix.troupes =
      borne(rapport, 0.6, 2) *
      pertes *
      (REGLES.fixe * grandA[p.cases] * grandD[d.cases] +
        (REGLES.densite * d.troupes) / (d.cases * REGLES.echelle)) *
      REGLES.resistance *
      REGLES.echelle *
      (traitre ? 0.5 : 1) *
      (1 - vent) *
      (1 + boost) *
      (d.sorte === TRIBU && !estTribu ? REGLES.contreTribu : 1);
    prix.temps =
      ((borne(rapport, 0.82, 7.5) * borne(rapport / 20, 1, 50)) / 8.55) *
      lenteur *
      (traitre ? 0.8 : 1) *
      grandV[p.cases] *
      grandD[d.cases] *
      (1 - vent * 0.4) *
      (1 + boost * 0.4);
  }

  // Un pays réduit à quelques cases s'effondre d'un coup
  function achever(d, vainqueur) {
    for (let y = d.cadre[1]; y <= d.cadre[3]; y++) {
      for (let x = d.cadre[0]; x <= d.cadre[2]; x++) {
        if (proprio[y * LARGEUR + x] === d.id) {
          prendre(y * LARGEUR + x, vainqueur);
        }
      }
    }
  }

  // Deuxième dimension : le pays de la victime fond peu à peu, sans jamais mourir
  const protege = (d) => partie.songe && d && d.id === partie.songe && d.cases <= partie.mini;

  // Vérifie qu'il reste des cases à prendre, quitte à refaire le tour de la frontière une fois par tour de jeu
  function chercherCases(a, dejaCherche) {
    if (a.tas.n) {
      return true;
    }
    if (dejaCherche || (a.src && a.vieux)) {
      return false;
    }
    a.vieux = 1;
    front(a);
    return a.tas.n > 0;
  }

  // Un tour d'une attaque : elle prend des cases tant qu'il lui reste de l'élan
  function avancer(a) {
    const p = pays[a.f];
    const d = a.to ? pays[a.to] : null;
    if (d && d.blinde) {
      rentrer(a);
      return;
    }
    if (a.repli) {
      // se replier devant un ennemi coûte un quart des troupes
      if (partie.tour >= a.repli) {
        rentrer(a, Math.floor(a.troupes * (d ? 0.75 : 1)));
      }
      return;
    }
    if (protege(d)) {
      return;
    }
    if (d && (!d.vivant || allies(a.f, a.to))) {
      rentrer(a);
      return;
    }
    let elan = (d ? 1 : 2) * (a.tas.n + tirer(5)) * REGLES.vitesse;
    let cherche = false;
    while (elan > 0) {
      if (protege(d)) {
        return;
      }
      if (a.troupes < 1) {
        a.fin = 1;
        return;
      }
      const vide = !a.tas.n;
      if (!chercherCases(a, cherche)) {
        rentrer(a);
        return;
      }
      cherche = cherche || vide;
      const i = a.tas.pop();
      if (proprio[i] !== a.to || !terre[i] || !borde(i, a.f)) {
        continue;
      }
      estimer(a, p, d, i);
      if (d) {
        d.troupes = Math.max(0, d.troupes - Math.floor(d.troupes / d.cases));
      }
      a.troupes -= Math.round(prix.troupes);
      elan -= prix.temps;
      prendre(i, a.f);
      autour(a, i);
      if (d && d.vivant && d.cases < 25 && d.maxCases > 40) {
        achever(d, a.f);
      }
      if (d && !d.vivant) {
        a.troupes = Math.max(0, a.troupes);
        rentrer(a);
        return;
      }
    }
  }
  exposer(jeu, { attaquer, avancer });
}
