// Création d'une partie
import { MAPGEO } from '../donnees/carte-europe.js';
import { NATIONS, R, NIVEAU, RESSOURCES, BAT, TRIBU1, TRIBU2 } from '../regles/index.js';
import { W, H, N, fleuve, nbTerre, neuve, HUM, NAT, TRI, d2, couvre } from './carte.js';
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
  const S = photo
    ? photo.S
    : {
        tour: 0,
        phase: 0,
        gagnant: 0,
        niveau,
        equipe,
        o: new Uint8Array(N),
        radio: new Uint8Array(N),
        mele: new Uint8Array(N),
        nets: [],
        P: [null],
        att: [],
        bat: [],
        bato: [],
        com: [],
        nav: [],
        mis: [],
        trains: [],
        coulees: [],
        roc: new Uint8Array(N),
        nRoc: 0,
        ev: [],
        sale: [],
        mirvs: 0,
        roi: 0,
        roiT: 0,
        roiBas: 0,
        chutes: 0,
        fige: 0,
        finChoix: joueurs.length > 1 ? R.choixDepart : joueurs.length ? 3000 : 1,
        vide: nbTerre,
        nRadio: 0,
        nTerre: nbTerre,
        lasers: [],
        terre: neuve.terre.slice(),
        mer: neuve.mer.slice(),
        cote: neuve.cote.slice(),
      };
  const { terre, mer, cote } = S;
  let g = photo ? photo.g : graine | 0;
  jeu.ids = photo ? photo.ids : 1;
  const o = S.o;
  const P = S.P;
  const L = NIVEAU[niveau];
  function alea() {
    g = (g + 0x6d2b79f5) | 0;
    let t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function de(n) {
    return Math.floor(alea() * n);
  }
  const pos = photo ? photo.pos : new Int32Array(N).fill(-1);
  const batA = photo ? photo.batA : new Map();
  function ev(t, d) {
    return S.ev.push({ t, ...d });
  }

  const ROC = [null, R.couche.fer, R.couche.diamant, R.couche.netherite];
  jeu.cause = '';
  jeu.tueur = 0; // comment meurt un pays : siège, bombe ou combat (pour le tchat)
  /* --- joueurs --- */
  function ajouter(sorte, nom, x) {
    const p = {
      id: P.length,
      sorte,
      nom,
      tr: sorte === HUM ? R.troupesDepart : sorte === NAT ? L.depart : 10000,
      or: 0,
      n: 0,
      bord: [],
      ally: new Map(),
      dem: new Map(),
      renouv: new Set(),
      traitre: 0,
      trahisons: 0,
      vivant: true,
      absent: false,
      rel: null,
      action: 0,
      mine: 0,
      multi: 1,
      hate: 0,
      double: 0,
      geante: 0,
      jeux: 0,
      jeuT: 0,
      libre: 0,
      blinde: 0,
      poison: 0,
      res: RESSOURCES.map(() => 0),
      nb: BAT.map(() => 0),
      faits: BAT.map(() => 0),
      rev: 0,
      var: 0,
      moy: 0,
      bb: [W, H, 0, 0],
      perdu: 0,
      maxn: 0,
      dimFin: 0,
      dimPar: 0,
      ...x,
    };
    P.push(p);
    return p;
  }
  if (!photo) {
    joueurs.forEach((j, k) => ajouter(HUM, j.nom, { cle: j.cle, ci: k, testeur: !!j.testeur }));
  }
  if (!photo) {
    const places = [];
    for (let k = 0; k < Math.min(nations, NATIONS.length); k++) {
      const n = NATIONS[k];
      let c =
        Math.floor((MAPGEO.lat0 - n[2]) * MAPGEO.ppd) * W + Math.floor((n[1] - MAPGEO.lon0) * MAPGEO.ppd);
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
      S._n = S._n || [];
      S._n.push([ajouter(NAT, n[0], { ni: k }), c]);
    }
    const noms = new Set();
    let essais = 0;
    const ecart2 = (nbTerre / (tribus + nations + 1)) * 0.55;
    S._t = [];
    while (S._t.length < tribus && essais++ < 20000) {
      const c = de(N);
      if (!terre[c] || fleuve[c]) {
        continue;
      }
      if (places.some((q) => d2(q, c) < ecart2)) {
        continue;
      }
      let nom;
      do {
        nom = TRIBU1[de(TRIBU1.length)] + ' des ' + TRIBU2[de(TRIBU2.length)];
      } while (noms.has(nom));
      noms.add(nom);
      places.push(c);
      S._t.push([ajouter(TRI, nom, {}), c]);
    }
  }
  const NP = P.length;
  if (!photo) {
    for (let i = 1; i < NP; i++) {
      P[i].rel = new Int16Array(NP);
    }
  }
  Object.assign(jeu, {
    niveau,
    equipe,
    joueurs,
    S,
    terre,
    mer,
    cote,
    o,
    P,
    L,
    alea,
    de,
    pos,
    batA,
    ev,
    ROC,
    NP,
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

  for (const [p, c] of [...(S._n || []), ...(S._t || [])]) {
    jeu.poser(p, c);
  }
  delete S._n;
  delete S._t;
  S.de = de;
  /* --- deuxième dimension : une copie de la partie, vue par la seule victime. La vraie partie n'en sait rien --- */
  S.copie = () => {
    const d = {};
    for (const k in S) {
      if (typeof S[k] !== 'function' && k !== 'source') {
        d[k] = S[k];
      }
    }
    d.ev = [];
    const c = structuredClone({ S: d, g, ids: jeu.ids, pos, batA });
    for (const a of c.S.att) {
      if (a.tas) {
        a.tas = Object.assign(new Tas(), a.tas);
      }
    }
    const F = creer(cfg, c);
    F.source = S;
    return F;
  };
  S.empreinte = () => {
    let h =
      g ^
      S.tour ^
      (S.nRoc << 8) ^
      (S.nRadio << 4) ^
      Math.imul(S.roi * 7919 + S.roiT + S.chutes, 31) ^
      Math.imul(S.nTerre, 40503);
    if (S.temp) {
      h = Math.imul(h ^ S.temp.x, 16777619) ^ S.temp.y;
    }
    for (let i = 1; i < NP; i++) {
      const p = P[i];
      h = Math.imul(h ^ p.n, 16777619);
      h = Math.imul(h ^ (p.tr | 0), 16777619);
      h = Math.imul(h ^ (p.or | 0), 16777619);
      if (p.sorte === HUM) {
        for (const k of [p.poison, p.mine, p.multi, p.hate, p.double, p.geante, p.jeux, p.libre, ...p.res]) {
          h = Math.imul(h ^ k, 16777619);
        }
      }
    }
    return (h >>> 0) % 1e9;
  };
  return Object.assign(S, {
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
    mienne: (id) => P[id],
    couvrable: jeu.couvrable,
    fret: jeu.fret,
    portee: jeu.portee,
    total: () => Math.max(1, S.nTerre - S.nRadio),
  });
}
