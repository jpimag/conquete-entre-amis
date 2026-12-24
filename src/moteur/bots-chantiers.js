// Ce que les bots construisent, et où
import { FORT, NAVIRE, PORT, SAM, SILO, USINE, VILLE } from '../regles/index.js';
import { LARGEUR, NB_CASES, distance2, voisines } from './carte.js';
import { exposer } from './exposer.js';

export function installerChantiersBots(jeu) {
  const {
    niveau,
    partie,
    mer,
    cote,
    proprio,
    pays,
    reglagesBots,
    alea,
    tirer,
    allies,
    eau,
    cout,
    placer,
    construire,
  } = jeu;

  // Envies d'un bot : [bâtiment, poids]
  function envies(p, vois) {
    const nb = p.nbBatiments;
    const villes = nb[VILLE];
    const l = [[VILLE, 3]];
    if (p.bord.some((i) => cote[i]) && nb[PORT] <= villes) {
      l.push([PORT, nb[PORT] ? 1.2 : 4]);
    }
    if (nb[USINE] < villes / 2) {
      l.push([USINE, 1.2]);
    }
    if (nb[FORT] < 1 + villes / 3 && vois.size) {
      l.push([FORT, 1.6]);
    }
    if (villes >= 2 && !nb[SILO] && reglagesBots.bombes) {
      l.push([SILO, 1]);
    }
    if (villes >= 2 && nb[SAM] < 1 + villes / 4) {
      l.push([SAM, 1]);
    }
    if (nb[PORT] && partie.navires.filter((n) => n.proprio === p.id).length < 1 + niveau) {
      l.push([NAVIRE, 0.7]);
    }
    return l;
  }
  function tirerEnvie(l) {
    let r = alea() * l.reduce((somme, [, poids]) => somme + poids, 0);
    for (const [type, poids] of l) {
      r -= poids;
      if (r <= 0) {
        return type;
      }
    }
    return VILLE;
  }

  function lancerNavire(p) {
    const port = partie.batiments.find((s) => s.proprio === p.id && s.type === PORT && s.pret <= partie.tour);
    if (!port) {
      return;
    }
    const large = eau(port.c);
    for (let k = 0; k < 12; k++) {
      const c = large + tirer(41) - 20 + (tirer(41) - 20) * LARGEUR;
      if (c >= 0 && c < NB_CASES && mer[c]) {
        construire(p, NAVIRE, c);
        return;
      }
    }
  }

  function caseAuHasard(p, type) {
    if (type === PORT || type === FORT) {
      return p.bord[tirer(p.bord.length)];
    }
    const [gauche, haut, droite, bas] = p.cadre;
    return (haut + tirer(bas - haut + 1)) * LARGEUR + gauche + tirer(droite - gauche + 1);
  }
  // Un fort va face au voisin le plus menaçant, le reste loin des frontières
  function noterPlace(p, type, c) {
    let note = alea() * 10;
    if (type === FORT) {
      let danger = 0;
      voisines(c, (n) => {
        if (proprio[n] && proprio[n] !== p.id && !allies(p.id, proprio[n])) {
          danger = pays[proprio[n]].troupes;
        }
      });
      note += danger / 2000;
    } else if (type !== PORT) {
      let m = 1e9;
      for (let k = 0; k < p.bord.length; k += 17) {
        m = Math.min(m, distance2(p.bord[k], c));
      }
      note += Math.min(40, Math.sqrt(m));
    }
    return note;
  }
  function choisirPlace(p, type) {
    let place = -1;
    let mieux = -1e9;
    for (let k = 0; k < 30; k++) {
      const c = caseAuHasard(p, type);
      if ((type === PORT && !cote[c]) || proprio[c] !== p.id || placer(p, type, c).non) {
        continue;
      }
      const note = noterPlace(p, type, c);
      if (note > mieux) {
        mieux = note;
        place = c;
      }
    }
    return place;
  }

  function batirBot(p, vois) {
    // il garde son envie jusqu'à pouvoir la payer.
    if (p.envie === undefined) {
      p.envie = tirerEnvie(envies(p, vois));
    }
    const type = p.envie;
    if (p.or < cout(p, type)) {
      return;
    }
    p.envie = undefined;
    if (type === NAVIRE) {
      lancerNavire(p);
      return;
    }
    const c = choisirPlace(p, type);
    if (c >= 0) {
      construire(p, type, c);
      return;
    }
    // plus de place : il améliore ce qu'il a
    const s = partie.batiments.find(
      (s) => s.proprio === p.id && s.type === type && type !== FORT && s.pret <= partie.tour,
    );
    if (s) {
      construire(p, type, s.c);
    }
  }
  exposer(jeu, { batirBot });
}
