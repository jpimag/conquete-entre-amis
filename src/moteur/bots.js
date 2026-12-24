// Cerveau des bots : observer, noter, agir
import { REGLES, FORT, SILO, ATOME, HYDRO, SAM } from '../regles/index.js';
import { LARGEUR, HAUTEUR, HUMAIN, TRIBU, voisines, distance2, distance } from './carte.js';
import { borne } from '../commun/nombres.js';
import { exposer } from './exposer.js';

export function installerBots(jeu) {
  const {
    niveau,
    partie,
    terre,
    cote,
    proprio,
    pays,
    reglagesBots,
    alea,
    tirer,
    annoncer,
    nbPays,
    max,
    allies,
    estTraitre,
    attaquer,
    debarquer,
    cout,
    construire,
    allier,
    demander,
    trahir,
    veut,
    estRoi,
    contre,
    batirBot,
  } = jeu;

  // --- observer ---
  // Voisins de p : numéro -> { k: longueur de frontière vue }. 0 = terres libres
  function voisinage(p) {
    const vois = new Map();
    const pas = p.bord.length > 900 ? 3 : 1; // grand pays : une case sur trois suffit
    for (let k = tirer(pas); k < p.bord.length; k += pas) {
      voisines(p.bord[k], (n) => {
        if (terre[n] && proprio[n] !== p.id) {
          const e = vois.get(proprio[n]);
          if (e) {
            e.k++;
          } else {
            vois.set(proprio[n], { k: 1 });
          }
        }
      });
    }
    return vois;
  }

  function envoyer(p, to, troupes) {
    if (troupes >= 100) {
      attaquer(p.id, to, troupes);
    }
  }

  // Répond aux demandes d'alliance, après une seconde de réflexion
  function repondre(p) {
    for (const [a, fin] of p.demandes) {
      if (pays[a].vivant && partie.tour > fin - REGLES.demande + 12) {
        if (veut(p, a)) {
          allier(a, p.id);
        } else {
          p.demandes.delete(a);
          annoncer('refus', { a, b: p.id });
        }
      }
    }
  }

  // --- tribus : elles s'étendent, puis attaquent au hasard un voisin pas trop fort ---
  function penserTribu(p, vois, libre) {
    const m = max(p);
    const plein = p.troupes / m;
    if (libre && plein > 0.12) {
      envoyer(p, 0, p.troupes * 0.35);
      return;
    }
    if (plein <= 0.5 + (p.id % 7) * 0.02) {
      return;
    }
    const surplus = p.troupes - 0.32 * m;
    const cibles = [...vois.keys()].filter((x) => x && !allies(p.id, x) && pays[x].troupes < p.troupes * 1.3);
    const roi = contre(p) && [...vois.keys()].find(estRoi);
    if (roi) {
      envoyer(p, roi, surplus);
    } else if (cibles.length && !contre(p) && alea() < 0.35) {
      envoyer(p, cibles[tirer(cibles.length)], surplus);
    }
  }

  // --- nations ---
  function riposter(p, vois, subies, menace) {
    if (!subies.length) {
      return;
    }
    const pire = subies.reduce((a, b) => (b.troupes > a.troupes ? b : a));
    // contre le Roi, on ne se laisse pas distraire par les autres bots
    const distraction = contre(p) && !estRoi(pire.f) && pays[pire.f].sorte !== HUMAIN;
    if (vois.has(pire.f) && p.troupes > menace * 0.5 && !distraction && alea() < 0.6) {
      envoyer(p, pire.f, Math.min(p.troupes * 0.4, pire.troupes * 1.2));
    }
  }

  // Note d'une cible : plus elle est haute, plus l'attaque est tentante
  function noter(p, x, frontiere) {
    const q = pays[x];
    const rapport = p.troupes / (q.troupes + 2000);
    let note =
      Math.min(rapport, 6) * 20 +
      (q.sorte === TRIBU ? 35 : 0) +
      (estTraitre(q) ? 40 : 0) -
      p.relations[x] * 0.3 +
      Math.min(20, frontiere * 0.2) +
      (q.cases > partie.nbTerre * 0.25 ? 30 : 0) +
      (partie.attaques.some((a) => a.to === x) ? 12 : 0) +
      tirer(12);
    if (contre(p)) {
      return estRoi(x) ? 200 : -1;
    }
    if (rapport < 1.05 && q.sorte !== TRIBU) {
      note -= 70;
    }
    if (q.nbBatiments[FORT]) {
      note -= 12;
    }
    if (q.sorte === HUMAIN) {
      note -= [25, 10, 0, -8][niveau]; // selon la difficulté, ménage les joueurs ou s'acharne
    }
    return note;
  }
  function choisirCible(p, vois) {
    let mieux = 0;
    let cible = 0;
    for (const [x, e] of vois) {
      if (!x || allies(p.id, x)) {
        continue;
      }
      const note = noter(p, x, e.k);
      if (note > mieux) {
        mieux = note;
        cible = x;
      }
    }
    return mieux > 45 ? cible : 0;
  }
  // Trahit un allié devenu trois fois plus faible
  function poignarder(p, vois) {
    for (const x of p.allies.keys()) {
      if (vois.has(x) && pays[x].sorte !== TRIBU && p.troupes > pays[x].troupes * 3) {
        trahir(p.id, x);
        envoyer(p, x, p.troupes * 0.5);
        return;
      }
    }
  }
  function conquerir(p, vois) {
    const cible = choisirCible(p, vois);
    if (cible && pays[cible].sorte === TRIBU) {
      envoyer(p, cible, Math.min(p.troupes * 0.4, Math.max(p.troupes * 0.2, pays[cible].troupes * 2.2)));
    } else if (cible) {
      envoyer(p, cible, p.troupes * 0.45);
    } else if (niveau && !partie.roi && alea() < reglagesBots.trahison) {
      poignarder(p, vois);
    } else if (alea() < 0.35 && p.bord.length) {
      prendreLaMer(p);
    }
  }

  // Cherche une plage à prendre autour d'une de ses cases
  function prendreLaMer(p) {
    const depart = p.bord[tirer(p.bord.length)];
    if (partie.bateaux.some((b) => b.f === p.id)) {
      return;
    }
    let plage = -1;
    let mieux = 0;
    for (let k = 0; k < 40; k++) {
      const x = borne((depart % LARGEUR) + tirer(180) - 90, 0, LARGEUR - 1);
      const y = borne(((depart / LARGEUR) | 0) + tirer(180) - 90, 0, HAUTEUR - 1);
      const i = y * LARGEUR + x;
      const a = proprio[i];
      if (!cote[i] || a === p.id || (a && allies(p.id, a))) {
        continue;
      }
      const q = pays[a];
      const roi = contre(p) && a && estRoi(a);
      if (q && !roi && (contre(p) || p.troupes <= q.troupes * 1.3)) {
        continue;
      }
      let interet = 4;
      if (roi) {
        interet = 6;
      } else if (q) {
        interet = Math.min(3, p.troupes / (q.troupes + 1));
      }
      const note = (interet * 100) / (30 + distance(i, depart));
      if (note > mieux) {
        mieux = note;
        plage = i;
      }
    }
    if (plage >= 0) {
      debarquer(p.id, plage, 25);
    }
  }

  // Propose une alliance au voisin le plus fort, et prolonge celles qui finissent
  function negocier(p, vois) {
    if (alea() < 0.12) {
      let fort = 0;
      let troupes = p.troupes * 0.8;
      for (const x of vois.keys()) {
        if (
          x &&
          pays[x].sorte !== TRIBU &&
          !allies(p.id, x) &&
          p.relations[x] > -20 &&
          pays[x].troupes > troupes
        ) {
          troupes = pays[x].troupes;
          fort = x;
        }
      }
      if (fort && p.allies.size < 3) {
        demander(p.id, fort);
      }
    }
    for (const [x, fin] of p.allies) {
      if (
        fin - partie.tour < 250 &&
        p.relations[x] >= 0 &&
        !p.renouvellements.has(x) &&
        pays[x].troupes > p.troupes * 0.5
      ) {
        demander(p.id, x);
      }
    }
  }

  function choisirVictime(p, vois) {
    let victime = 0;
    let mieux = 0;
    for (let x = 1; x < nbPays; x++) {
      const q = pays[x];
      if (!q.vivant || x === p.id || q.sorte === TRIBU || allies(p.id, x) || (contre(p) && !estRoi(x))) {
        continue;
      }
      const note = q.cases * (p.relations[x] < -10 ? 2 : 1) * (vois.has(x) ? 1.5 : 0.6);
      if (note > mieux) {
        mieux = note;
        victime = x;
      }
    }
    return victime;
  }
  function bombarder(p, vois) {
    if (!p.nbBatiments[SILO] || alea() >= reglagesBots.bombes || p.or < cout(p, ATOME) * 1.2) {
      return;
    }
    const x = choisirVictime(p, vois);
    if (!x) {
      return;
    }
    const cibles = partie.batiments.filter((s) => s.proprio === x && s.type !== FORT);
    const c = cibles.length ? cibles[tirer(cibles.length)].c : pays[x].bord[tirer(pays[x].bord.length)];
    const defendu = partie.batiments.some(
      (s) => s.type === SAM && s.proprio === x && distance2(s.c, c) < REGLES.sam.rayon ** 2,
    );
    if (!defendu || alea() < 0.3) {
      construire(p, p.or > cout(p, HYDRO) * 1.1 ? HYDRO : ATOME, c);
    }
  }

  function penserNation(p, vois, libre) {
    const plein = p.troupes / max(p);
    if (libre && plein > 0.1) {
      envoyer(p, 0, p.troupes * (plein > 0.3 ? 0.3 : 0.2));
    }
    const subies = partie.attaques.filter((a) => a.to === p.id && !a.fin);
    const menace = subies.reduce((s, a) => s + a.troupes, 0);
    riposter(p, vois, subies, menace);
    const enCours = partie.attaques.filter((a) => a.f === p.id && a.to && !a.fin).length;
    if (plein > 0.42 && enCours < 2 && menace < p.troupes * 0.4) {
      conquerir(p, vois);
    }
    // plus rien à prendre à pied : cap sur la mer
    if (!vois.has(0) && alea() < 0.05 + (vois.size < 2 ? 0.3 : 0)) {
      prendreLaMer(p);
    }
    batirBot(p, vois);
    negocier(p, vois);
    bombarder(p, vois);
  }

  function penser(p) {
    const vois = voisinage(p);
    repondre(p);
    const libre = vois.has(0) && !partie.attaques.some((a) => a.f === p.id && !a.to && !a.src);
    if (p.sorte === TRIBU) {
      penserTribu(p, vois, libre);
    } else {
      penserNation(p, vois, libre);
    }
  }
  exposer(jeu, { penser });
}
