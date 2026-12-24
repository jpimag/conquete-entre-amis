// Création d'une partie
import { NATIONS, REGLES, NIVEAU } from '../regles/index.js';
import { NB_CASES } from './carte.js';
import { empreinte } from './empreinte.js';
import { nouvelEtat } from './etat-initial.js';
import { creerHasard } from './hasard.js';
import { peupler } from './peuplement.js';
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
import { installerFlotte } from './flotte.js';
import { installerTempete } from './tempete.js';
import { installerEchange } from './echange.js';
import { installerFantome } from './fantome.js';
import { installerMagie } from './magie.js';
import { installerChantiersBots } from './bots-chantiers.js';
import { installerBots } from './bots.js';
import { installerTesteur } from './testeur.js';
import { installerOrdres } from './ordres.js';
import { installerTour } from './tour.js';
import { installerDimension } from './dimension.js';

// Le contexte `jeu` relie les modules du moteur : chaque installerX(jeu) y prend ce dont il a besoin et y ajoute
// ses propres fonctions. L'ordre compte : un module ne peut extraire que ce que les précédents ont ajouté. Pour
// appeler un module installé plus tard, on écrit jeu.fonction() au moment de l'appel.
function creerContexte(cfg, partie, hasard, photo) {
  return {
    niveau: partie.niveau,
    equipe: partie.equipe,
    joueurs: cfg.joueurs,
    partie,
    terre: partie.terre,
    mer: partie.mer,
    cote: partie.cote,
    proprio: partie.proprio,
    pays: partie.pays,
    nbPays: partie.pays.length,
    reglagesBots: NIVEAU[partie.niveau],
    alea: hasard.alea,
    tirer: hasard.tirer,
    annoncer: (t, d) => partie.evenements.push({ t, ...d }),
    COUCHES: [null, REGLES.couche.fer, REGLES.couche.diamant, REGLES.couche.netherite],
    rangBord: photo ? photo.rangBord : new Int32Array(NB_CASES).fill(-1), // place de chaque case dans pays.bord
    batimentSur: photo ? photo.batimentSur : new Map(), // case -> bâtiment
    ids: photo ? photo.ids : 1, // prochain numéro à donner
    // comment meurt un pays (siège, bombe ou combat) et par qui, pour le tchat
    cause: '',
    tueur: 0,
  };
}

function installer(jeu) {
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
  installerFlotte(jeu);
  installerTempete(jeu);
  installerEchange(jeu);
  installerFantome(jeu);
  installerMagie(jeu);
  installerChantiersBots(jeu);
  installerBots(jeu);
  installerTesteur(jeu);
  installerOrdres(jeu);
  installerTour(jeu);
  installerDimension(jeu);
}

// Copie complète et indépendante de la partie : c'est la deuxième dimension, que seule la victime voit
function copier(cfg, partie, jeu, hasard) {
  const donnees = {};
  for (const k in partie) {
    if (typeof partie[k] !== 'function' && k !== 'source') {
      donnees[k] = partie[k];
    }
  }
  donnees.evenements = [];
  const photo = structuredClone({
    partie: donnees,
    hasard: hasard.etat(),
    ids: jeu.ids,
    rangBord: jeu.rangBord,
    batimentSur: jeu.batimentSur,
  });
  // structuredClone garde les données mais perd la classe
  for (const a of photo.partie.attaques) {
    if (a.tas) {
      a.tas = Object.assign(new Tas(), a.tas);
    }
  }
  const copie = creer(cfg, photo);
  copie.source = partie;
  return copie;
}

// photo : état d'une partie en cours, pour en faire une copie (voir copier)
export function creer(cfg, photo) {
  const { graine, niveau = 1, tribus = 100, nations = NATIONS.length, equipe = false, joueurs } = cfg;
  const partie = photo ? photo.partie : nouvelEtat({ niveau, equipe, joueurs });
  const hasard = creerHasard(photo ? photo.hasard : graine);
  const departs = photo ? [] : peupler(partie, { joueurs, nations, tribus }, hasard.tirer);
  const jeu = creerContexte(cfg, partie, hasard, photo);
  installer(jeu);
  for (const [p, c] of departs) {
    jeu.poser(p, c);
  }

  // ce que l'affichage, le réseau et les tests peuvent appeler
  return Object.assign(partie, {
    tirer: hasard.tirer,
    copie: () => copier(cfg, partie, jeu, hasard),
    empreinte: () => empreinte(partie, hasard.etat()),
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
    mienne: (id) => partie.pays[id],
    couvrable: jeu.couvrable,
    fret: jeu.fret,
    portee: jeu.portee,
    total: () => Math.max(1, partie.nbTerre - partie.nbRadio),
  });
}
