// Attaques sur terre
import { FORT, REGLES } from '../regles/index.js';
import { LARGEUR, NB_CASES, genre, grandA, grandD, grandV, TRIBU, distance2 } from './carte.js';
import { borne } from '../commun/nombres.js';
import { Tas } from './tas.js';

export function installerCombat(jeu) {
  const { partie, terre, proprio, pays, tirer, annoncer, COUCHES, prendre, allies, estTraitre } = jeu;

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
  function avancer(a) {
    if (a.to && pays[a.to].blinde) {
      pays[a.f].troupes += a.troupes;
      a.fin = 1;
      return;
    }
    const p = pays[a.f];
    const d = a.to ? pays[a.to] : null;
    if (a.repli) {
      if (partie.tour >= a.repli) {
        p.troupes += Math.floor(a.troupes * (d ? 0.75 : 1));
        a.fin = 1;
      }
      return;
    }
    // le pays fond peu à peu, sans jamais mourir
    if (partie.songe && a.to === partie.songe && d.cases <= partie.mini) {
      return;
    }
    if (d && (!d.vivant || allies(a.f, a.to))) {
      p.troupes += a.troupes;
      a.fin = 1;
      return;
    }
    const lar = a.tas.n + tirer(5);
    let budget = (d ? 1 : 2) * lar * REGLES.vitesse;
    let neuf = false;
    const tri = p.sorte === TRIBU;
    while (budget > 0) {
      if (partie.songe && a.to === partie.songe && d.cases <= partie.mini) {
        return;
      }
      if (a.troupes < 1) {
        a.fin = 1;
        return;
      }
      if (!a.tas.n) {
        if (neuf || (a.src && a.vieux)) {
          p.troupes += a.troupes;
          a.fin = 1;
          return;
        }
        neuf = true;
        a.vieux = 1;
        front(a);
        if (!a.tas.n) {
          p.troupes += a.troupes;
          a.fin = 1;
          return;
        }
      }
      const i = a.tas.pop();
      if (proprio[i] !== a.to || !terre[i]) {
        continue;
      }
      const x = i % LARGEUR;
      if (!(
        (x && proprio[i - 1] === a.f) ||
        (x < LARGEUR - 1 && proprio[i + 1] === a.f) ||
        (i >= LARGEUR && proprio[i - LARGEUR] === a.f) ||
        (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] === a.f)
      )) {
        continue;
      }
      let mal = REGLES.pertes[genre[i]];
      let len = REGLES.lenteur[genre[i]];
      let pa;
      let use;
      if (partie.radio[i] === 1) {
        const x = 5 - (2 * partie.nbRadio) / Math.max(1, partie.nbTerre);
        mal *= x;
        len *= x;
      }
      if (d) {
        const ro = COUCHES[partie.minerais[i]];
        const fo = !(ro && ro.seul) && forts(d, i);
        mal *= (fo ? REGLES.fort.pertes : 1) + (ro ? ro.pertes - 1 : 0);
        len *= (fo ? REGLES.fort.lenteur : 1) + (ro ? ro.lenteur - 1 : 0);
        const tt = estTraitre(d);
        const ve =
          partie.tempete && partie.tempete.v === d.id ? (partie.tempete.f * REGLES.tempete.malus) / 1e4 : 0;
        const bo = (d.jeux * REGLES.jeu.gain) / 100;
        const r = d.troupes / a.troupes;
        pa =
          borne(r, 0.6, 2) *
          mal *
          (REGLES.fixe * grandA[p.cases] * grandD[d.cases] +
            (REGLES.densite * d.troupes) / (d.cases * REGLES.echelle)) *
          REGLES.resistance *
          REGLES.echelle *
          (tt ? 0.5 : 1) *
          (1 - ve) *
          (1 + bo) *
          (d.sorte === TRIBU && !tri ? REGLES.contreTribu : 1);
        use =
          ((borne(r, 0.82, 7.5) * borne(r / 20, 1, 50)) / 8.55) *
          len *
          (tt ? 0.8 : 1) *
          grandV[p.cases] *
          grandD[d.cases] *
          (1 - ve * 0.4) *
          (1 + bo * 0.4);
        d.troupes = Math.max(0, d.troupes - Math.floor(d.troupes / d.cases));
      } else {
        pa = (mal / (tri ? 10 : 5)) * REGLES.echelle;
        use = borne((2000 * Math.max(10, len)) / a.troupes, 5, 100);
      }
      a.troupes -= Math.round(pa);
      budget -= use;
      prendre(i, a.f);
      autour(a, i);
      if (d && d.vivant && d.cases < 25 && d.maxCases > 40) {
        for (let y = d.cadre[1]; y <= d.cadre[3]; y++) {
          for (let xx = d.cadre[0]; xx <= d.cadre[2]; xx++) {
            if (proprio[y * LARGEUR + xx] === d.id) {
              prendre(y * LARGEUR + xx, a.f);
            }
          }
        }
      }
      if (d && !d.vivant) {
        p.troupes += Math.max(0, a.troupes);
        a.fin = 1;
        return;
      }
    }
  }
  Object.assign(jeu, { attaquer, avancer });
}
