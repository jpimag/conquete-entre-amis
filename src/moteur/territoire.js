// Les cases : à qui elles sont, les frontières, la mort d'un pays
import { FORT, orNet } from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, voisines, couvre } from './carte.js';
import { exposer } from './exposer.js';

export function installerTerritoire(jeu) {
  const { partie, terre, proprio, pays, rangBord, batimentSur, annoncer } = jeu;

  // Donne au pays p un petit rond de terres autour de c
  function poser(p, c) {
    couvre(c, 6, (i) => {
      if (terre[i] && !proprio[i]) {
        prendre(i, p.id);
      }
    });
    p.depart = c;
  }

  /* --- cases et frontières --- */
  // Met à jour pays.bord pour cette case. rangBord donne sa place dans la liste, pour l'ôter sans chercher
  function bordure(i) {
    const p = proprio[i];
    let b = false;
    if (p) {
      const x = i % LARGEUR;
      b =
        (x > 0 && proprio[i - 1] !== p) ||
        (x < LARGEUR - 1 && proprio[i + 1] !== p) ||
        (i >= LARGEUR && proprio[i - LARGEUR] !== p) ||
        (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] !== p);
    }
    if (b) {
      if (rangBord[i] < 0) {
        const t = pays[p].bord;
        rangBord[i] = t.length;
        t.push(i);
      }
    } else if (rangBord[i] >= 0 && p) {
      oter(i, p);
    }
  }
  // l'ordre compte : il décide de la place des cases dans pays.bord, donc des tirages au hasard
  function revoirFrontiere(i) {
    const x = i % LARGEUR;
    bordure(i);
    if (x) {
      bordure(i - 1);
    }
    if (x < LARGEUR - 1) {
      bordure(i + 1);
    }
    if (i >= LARGEUR) {
      bordure(i - LARGEUR);
    }
    if (i < NB_CASES - LARGEUR) {
      bordure(i + LARGEUR);
    }
  }
  function oter(i, p) {
    const t = pays[p].bord;
    const k = rangBord[i];
    const z = t.pop();
    if (z !== i) {
      t[k] = z;
      rangBord[z] = k;
    }
    rangBord[i] = -1;
  }
  jeu.divin = false; // le panneau testeur passe outre l'invincibilité
  // la case i touche-t-elle le pays id ?
  function borde(i, id) {
    const x = i % LARGEUR;
    return (
      (x && proprio[i - 1] === id) ||
      (x < LARGEUR - 1 && proprio[i + 1] === id) ||
      (i >= LARGEUR && proprio[i - LARGEUR] === id) ||
      (i < NB_CASES - LARGEUR && proprio[i + LARGEUR] === id)
    );
  }
  // agrandit au besoin le rectangle qui contient le pays
  function agrandirCadre(q, i) {
    const x = i % LARGEUR;
    const y = (i / LARGEUR) | 0;
    const b = q.cadre;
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
  }
  // le bâtiment de la case change de main, sauf les forts qui s'écroulent
  function conquerirBatiment(s, p) {
    if (s.proprio) {
      pays[s.proprio].nbBatiments[s.type] -= s.niv;
      pays[s.proprio].faits[s.type] -= s.paye[s.proprio] || 0;
    }
    if (!p || s.type === FORT) {
      detruire(s, true);
    } else {
      s.proprio = p;
      pays[p].nbBatiments[s.type] += s.niv;
      pays[p].faits[s.type] += s.paye[p] || 0;
    }
  }
  // La case i passe au pays p (0 : elle devient libre). Toute conquête du jeu passe par ici
  function prendre(i, p) {
    const a = proprio[i];
    if (a === p || (a && pays[a].blinde && !jeu.divin)) {
      return;
    }
    if (a) {
      if (rangBord[i] >= 0) {
        oter(i, a);
      }
      pays[a].cases--;
      pays[a].perdu = 1;
    } else {
      partie.vide--;
    }
    proprio[i] = p;
    partie.melanges[i] = 0;
    partie.casesModifiees.push(i);
    if (partie.minerais[i]) {
      partie.minerais[i] = 0;
      partie.nbMinerais--;
    }
    if (p) {
      const q = pays[p];
      q.cases++;
      q.maxCases = Math.max(q.maxCases, q.cases);
      agrandirCadre(q, i);
      if (partie.radio[i]) {
        partie.radio[i] = 0;
        partie.nbRadio--;
      }
    } else {
      partie.vide++;
    }
    revoirFrontiere(i);
    const s = batimentSur.get(i);
    if (s) {
      conquerirBatiment(s, p);
    }
    if (a && !pays[a].cases) {
      mort(a, p);
    }
  }
  // compte : les compteurs du propriétaire sont déjà à jour
  function detruire(s, compte) {
    if (!compte) {
      pays[s.proprio].nbBatiments[s.type] -= s.niv;
      pays[s.proprio].faits[s.type] -= s.paye[s.proprio] || 0;
    }
    batimentSur.delete(s.c);
    partie.batiments.splice(partie.batiments.indexOf(s), 1);
  }
  function mort(a, p) {
    const q = pays[a];
    const butin = p && !q.testeur ? orNet(pays[p], Math.floor(q.or * (q.sorte === HUMAIN ? 0.5 : 1))) : 0;
    if (p) {
      pays[p].or += butin;
      annoncer('mort', { a, p, or: butin, c: jeu.cause });
    } else {
      annoncer('mort', { a, p: jeu.tueur, or: 0, c: jeu.cause });
    }
    clore(a);
  }
  // Le pays a disparaît : plus d'armée, plus d'alliances
  function clore(a) {
    const q = pays[a];
    q.vivant = false;
    q.or = 0;
    q.troupes = 0;
    for (const x of q.allies.keys()) {
      pays[x].allies.delete(a);
    }
    q.allies.clear();
    partie.attaques = partie.attaques.filter((x) => x.f !== a);
    partie.bateaux = partie.bateaux.filter((x) => x.f !== a);
    partie.navires = partie.navires.filter((x) => x.proprio !== a);
  }
  // Rend une case libre sans rien d'autre : un joueur change de départ avant le début
  function liberer(i) {
    const a = proprio[i];
    if (rangBord[i] >= 0) {
      oter(i, a);
    }
    pays[a].cases--;
    partie.vide++;
    proprio[i] = 0;
    partie.casesModifiees.push(i);
    voisines(i, bordure);
  }
  exposer(jeu, { poser, borde, prendre, detruire, clore, liberer });
}
