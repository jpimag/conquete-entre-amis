// Ce qu'une partie retient : l'état de la carte et celui de chaque pays
import { BATIMENTS, NIVEAU, REGLES, RESSOURCES } from '../regles/index.js';
import { HAUTEUR, HUMAIN, LARGEUR, NATION, NB_CASES, nbTerre, neuve } from './carte.js';

// Durée du choix du départ, en tours : très longue quand on joue seul, nulle quand il n'y a que des bots
function finDuChoix(nbJoueurs) {
  if (nbJoueurs > 1) {
    return REGLES.choixDepart;
  }
  return nbJoueurs ? 3000 : 1;
}

export function nouvelEtat({ niveau, equipe, joueurs }) {
  return {
    tour: 0, // 10 par seconde
    phase: 0, // 0 : choix du départ, 1 : la partie, 2 : finie
    finChoix: finDuChoix(joueurs.length),
    gagnant: 0,
    niveau,
    equipe,

    // la carte, une valeur par case
    proprio: new Uint8Array(NB_CASES), // numéro du pays, 0 = terre libre
    radio: new Uint8Array(NB_CASES), // 1 : irradiée par une bombe, 2 : poussière de la tempête
    melanges: new Uint8Array(NB_CASES), // 1 : remuée par la tempête, 2 : miette gardée pour de bon
    minerais: new Uint8Array(NB_CASES), // 1 : fer, 2 : diamant, 3 : netherite
    terre: neuve.terre.slice(), // copies : le laser rase la terre
    mer: neuve.mer.slice(),
    cote: neuve.cote.slice(),
    nbTerre: nbTerre,
    nbRadio: 0,
    nbMinerais: 0,
    vide: nbTerre, // terres encore libres

    // ce qui bouge ou se construit
    pays: [null], // le numéro 0 est réservé aux terres libres
    attaques: [],
    nettoyages: [],
    batiments: [],
    bateaux: [], // débarquements
    cargos: [],
    navires: [], // navires de guerre
    trains: [],
    missiles: [],
    lasers: [],
    coulees: [], // minerais en train de s'étaler
    mirvs: 0, // MIRV déjà lancés : chacun augmente le prix du suivant

    // la couronne
    roi: 0, // numéro du Roi
    debutRegne: 0,
    roiBas: 0, // depuis combien de contrôles le Roi est passé sous le seuil
    chutes: 0, // couronnes déjà perdues : chacune raccourcit le règne à tenir

    fige: 0, // mode testeur : les bots ne bougent plus

    // pour l'affichage, vidés par lui à chaque tour
    evenements: [],
    casesModifiees: [],
  };
}

function troupesDeDepart(sorte, niveau) {
  if (sorte === HUMAIN) {
    return REGLES.troupesDepart;
  }
  return sorte === NATION ? NIVEAU[niveau].depart : 10000;
}

export function nouveauPays(id, sorte, nom, niveau) {
  return {
    id,
    sorte, // HUMAIN, NATION ou TRIBU
    nom,
    vivant: true,
    absent: false, // joueur parti : un bot joue à sa place

    troupes: troupesDeDepart(sorte, niveau),
    or: 0,
    rev: 0, // or gagné par tour
    var: 0, // or gagné autrement depuis une seconde (commerce, trains)
    moy: 0, // sa moyenne par seconde

    // territoire
    cases: 0,
    maxCases: 0, // le plus grand qu'il ait été
    bord: [], // ses cases au contact d'autre chose
    cadre: [LARGEUR, HAUTEUR, 0, 0], // rectangle qui le contient : gauche, haut, droite, bas
    perdu: 0, // 1 : il a perdu des cases, vérifier s'il est encerclé

    // diplomatie
    allies: new Map(), // pays -> tour où l'alliance finit
    demandes: new Map(), // reçues : pays -> tour où elle expire
    prochaineDemande: new Map(), // pays -> tour où l'on peut lui redemander
    renouvellements: new Set(),
    relations: null, // ce qu'il pense de chacun, de -100 à 100
    traitre: 0, // tour où il cesse d'être traître
    trahisons: 0,

    // bâtiments, par type
    nbBatiments: BATIMENTS.map(() => 0),
    faits: BATIMENTS.map(() => 0), // déjà construits : fixe le prix du suivant

    // actions et ressources
    ressources: RESSOURCES.map(() => 0),
    action: 0, // tour de la prochaine action
    libre: 0, // actions gratuites et sans attente
    mine: 0, // niveau de la mine
    multi: 1, // multiplie la magie gagnée
    hate: 0, // secondes gagnées sur l'attente entre deux actions
    double: 0, // 1 : or doublé
    geante: 0, // 1 : a déjà déclenché sa tempête géante
    jeux: 0, // mini-jeux gagnés
    prochainJeu: 0, // tour où il pourra rejouer

    // magie et testeur
    poison: 0, // tour où le poison s'arrête
    dimFin: 0, // tour où il revient de la deuxième dimension
    dimPar: 0, // qui l'y a envoyé
    blinde: 0, // 1 : invincible

    // selon le cas s'y ajoutent : cle, ci et testeur (joueur), ni (numéro de la nation), depart (case choisie),
    // cap et gain (troupes : maximum et gain par tour), envie (ce qu'un bot veut construire)
  };
}
