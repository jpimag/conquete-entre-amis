// Création d'une partie
import { MAPGEO } from '../donnees/carte-europe.js';
import { NATIONS, REGLES, NIVEAU, RESSOURCES, BATIMENTS, TRIBU1, TRIBU2 } from '../regles/index.js';
import {
  LARGEUR,
  HAUTEUR,
  NB_CASES,
  fleuve,
  nbTerre,
  neuve,
  HUMAIN,
  NATION,
  TRIBU,
  distance2,
  couvre,
} from './carte.js';
import { Tas } from './tas.js';
import { installerTerritoire } from './territoire.js';
import { installerAlliances } from './alliances.js';
import { installerEconomie } from './economie.js';
import { installerCombat } from './combat.js';
import { installerMer } from './mer.js';
import { installerBatiments } from './batiments.js';
import { installerMissiles } from './missiles.js';
import { installerCouronne } from './couronne.js';
import { installerMinerais } from './minerais.js';
import { installerEncerclement } from './encerclement.js';
import { installerCommerce } from './commerce.js';
import { installerTempete } from './tempete.js';
import { installerEchange } from './echange.js';
import { installerFantome } from './fantome.js';
import { installerMagie } from './magie.js';
import { installerBots } from './bots.js';
import { installerTesteur } from './testeur.js';
import { installerOrdres } from './ordres.js';
import { installerTour } from './tour.js';
import { installerDimension } from './dimension.js';

export function creer(cfg, photo) {
  const jeu = {};
  const { graine, niveau = 1, tribus = 100, nations = NATIONS.length, equipe = false, joueurs } = cfg;
  const partie = photo
    ? photo.partie
    : {
        tour: 0,
        phase: 0,
        gagnant: 0,
        niveau,
        equipe,
        proprio: new Uint8Array(NB_CASES),
        radio: new Uint8Array(NB_CASES),
        melanges: new Uint8Array(NB_CASES),
        nettoyages: [],
        pays: [null],
        attaques: [],
        batiments: [],
        bateaux: [],
        cargos: [],
        navires: [],
        missiles: [],
        trains: [],
        coulees: [],
        minerais: new Uint8Array(NB_CASES),
        nbMinerais: 0,
        evenements: [],
        casesModifiees: [],
        mirvs: 0,
        roi: 0,
        debutRegne: 0,
        roiBas: 0,
        chutes: 0,
        fige: 0,
        finChoix: joueurs.length > 1 ? REGLES.choixDepart : joueurs.length ? 3000 : 1,
        vide: nbTerre,
        nbRadio: 0,
        nbTerre: nbTerre,
        lasers: [],
        terre: neuve.terre.slice(),
        mer: neuve.mer.slice(),
        cote: neuve.cote.slice(),
      };
  const { terre, mer, cote } = partie;
  let g = photo ? photo.g : graine | 0;
  jeu.ids = photo ? photo.ids : 1;
  const proprio = partie.proprio;
  const pays = partie.pays;
  const reglagesBots = NIVEAU[niveau];
  function alea() {
    g = (g + 0x6d2b79f5) | 0;
    let t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function tirer(n) {
    return Math.floor(alea() * n);
  }
  const rangBord = photo ? photo.rangBord : new Int32Array(NB_CASES).fill(-1);
  const batimentSur = photo ? photo.batimentSur : new Map();
  function annoncer(t, d) {
    return partie.evenements.push({ t, ...d });
  }

  const COUCHES = [null, REGLES.couche.fer, REGLES.couche.diamant, REGLES.couche.netherite];
  jeu.cause = '';
  jeu.tueur = 0; // comment meurt un pays : siège, bombe ou combat (pour le tchat)
  /* --- joueurs --- */
  function ajouter(sorte, nom, x) {
    const p = {
      id: pays.length,
      sorte,
      nom,
      troupes: sorte === HUMAIN ? REGLES.troupesDepart : sorte === NATION ? reglagesBots.depart : 10000,
      or: 0,
      cases: 0,
      bord: [],
      allies: new Map(),
      demandes: new Map(),
      prochaineDemande: new Map(),
      renouvellements: new Set(),
      traitre: 0,
      trahisons: 0,
      vivant: true,
      absent: false,
      relations: null,
      action: 0,
      mine: 0,
      multi: 1,
      hate: 0,
      double: 0,
      geante: 0,
      jeux: 0,
      prochainJeu: 0,
      libre: 0,
      blinde: 0,
      poison: 0,
      ressources: RESSOURCES.map(() => 0),
      nbBatiments: BATIMENTS.map(() => 0),
      faits: BATIMENTS.map(() => 0),
      rev: 0,
      var: 0,
      moy: 0,
      cadre: [LARGEUR, HAUTEUR, 0, 0],
      perdu: 0,
      maxCases: 0,
      dimFin: 0,
      dimPar: 0,
      ...x,
    };
    pays.push(p);
    return p;
  }
  if (!photo) {
    joueurs.forEach((j, k) => ajouter(HUMAIN, j.nom, { cle: j.cle, ci: k, testeur: !!j.testeur }));
  }
  if (!photo) {
    const places = [];
    for (let k = 0; k < Math.min(nations, NATIONS.length); k++) {
      const n = NATIONS[k];
      let c =
        Math.floor((MAPGEO.lat0 - n[2]) * MAPGEO.ppd) * LARGEUR +
        Math.floor((n[1] - MAPGEO.lon0) * MAPGEO.ppd);
      if (!terre[c]) {
        let b = 1e9;
        let m = c;
        couvre(c, 400, (i, d) => {
          if (terre[i] && d < b) {
            b = d;
            m = i;
          }
        });
        c = m;
      }
      places.push(c);
      partie._n = partie._n || [];
      partie._n.push([ajouter(NATION, n[0], { ni: k }), c]);
    }
    const noms = new Set();
    let essais = 0;
    const ecart2 = (nbTerre / (tribus + nations + 1)) * 0.55;
    partie._t = [];
    while (partie._t.length < tribus && essais++ < 20000) {
      const c = tirer(NB_CASES);
      if (!terre[c] || fleuve[c]) {
        continue;
      }
      if (places.some((q) => distance2(q, c) < ecart2)) {
        continue;
      }
      let nom;
      do {
        nom = TRIBU1[tirer(TRIBU1.length)] + ' des ' + TRIBU2[tirer(TRIBU2.length)];
      } while (noms.has(nom));
      noms.add(nom);
      places.push(c);
      partie._t.push([ajouter(TRIBU, nom, {}), c]);
    }
  }
  const nbPays = pays.length;
  if (!photo) {
    for (let i = 1; i < nbPays; i++) {
      pays[i].relations = new Int16Array(nbPays);
    }
  }
  Object.assign(jeu, {
    niveau,
    equipe,
    joueurs,
    partie,
    terre,
    mer,
    cote,
    proprio,
    pays,
    L: reglagesBots,
    alea,
    tirer,
    rangBord,
    batimentSur,
    annoncer,
    COUCHES,
    nbPays,
  });
  installerTerritoire(jeu);
  installerAlliances(jeu);
  installerEconomie(jeu);
  installerCombat(jeu);
  installerMer(jeu);
  installerBatiments(jeu);
  installerMissiles(jeu);
  installerCouronne(jeu);
  installerMinerais(jeu);
  installerEncerclement(jeu);
  installerCommerce(jeu);
  installerTempete(jeu);
  installerEchange(jeu);
  installerFantome(jeu);
  installerMagie(jeu);
  installerBots(jeu);
  installerTesteur(jeu);
  installerOrdres(jeu);
  installerTour(jeu);
  installerDimension(jeu);

  for (const [p, c] of [...(partie._n || []), ...(partie._t || [])]) {
    jeu.poser(p, c);
  }
  delete partie._n;
  delete partie._t;
  partie.tirer = tirer;
  /* --- deuxième dimension : une copie de la partie, vue par la seule victime. La vraie partie n'en sait rien --- */
  partie.copie = () => {
    const d = {};
    for (const k in partie) {
      if (typeof partie[k] !== 'function' && k !== 'source') {
        d[k] = partie[k];
      }
    }
    d.evenements = [];
    const c = structuredClone({ partie: d, g, ids: jeu.ids, rangBord, batimentSur });
    for (const a of c.partie.attaques) {
      if (a.tas) {
        a.tas = Object.assign(new Tas(), a.tas);
      }
    }
    const F = creer(cfg, c);
    F.source = partie;
    return F;
  };
  partie.empreinte = () => {
    let h =
      g ^
      partie.tour ^
      (partie.nbMinerais << 8) ^
      (partie.nbRadio << 4) ^
      Math.imul(partie.roi * 7919 + partie.debutRegne + partie.chutes, 31) ^
      Math.imul(partie.nbTerre, 40503);
    if (partie.tempete) {
      h = Math.imul(h ^ partie.tempete.x, 16777619) ^ partie.tempete.y;
    }
    for (let i = 1; i < nbPays; i++) {
      const p = pays[i];
      h = Math.imul(h ^ p.cases, 16777619);
      h = Math.imul(h ^ (p.troupes | 0), 16777619);
      h = Math.imul(h ^ (p.or | 0), 16777619);
      if (p.sorte === HUMAIN) {
        for (const k of [
          p.poison,
          p.mine,
          p.multi,
          p.hate,
          p.double,
          p.geante,
          p.jeux,
          p.libre,
          ...p.ressources,
        ]) {
          h = Math.imul(h ^ k, 16777619);
        }
      }
    }
    return (h >>> 0) % 1e9;
  };
  return Object.assign(partie, {
    max: jeu.max,
    cout: jeu.cout,
    placer: jeu.placer,
    allies: jeu.allies,
    touche: jeu.touche,
    estTraitre: jeu.estTraitre,
    veut: jeu.veut,
    rive: jeu.rive,
    trajet: jeu.trajet,
    autel: jeu.autel,
    maudissable: jeu.maudissable,
    envoyable: jeu.envoyable,
    empoisonnable: jeu.empoisonnable,
    echangeable: jeu.echangeable,
    peutRevenir: jeu.peutRevenir,
    estRoi: jeu.estRoi,
    regne: jeu.regne,
    traces: jeu.traces,
    quota: jeu.quota,
    essaiAttaque: jeu.attaquer,
    avance: jeu.avancer,
    mienne: (id) => pays[id],
    couvrable: jeu.couvrable,
    fret: jeu.fret,
    portee: jeu.portee,
    total: () => Math.max(1, partie.nbTerre - partie.nbRadio),
  });
}
