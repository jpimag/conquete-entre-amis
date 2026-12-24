// Tout ce qui se règle pour équilibrer le jeu
// Les troupes sont comptées ×10 en interne (25 000 = 2,5K affichés). 10 tours = 1 seconde.

export const REGLES = {
  version: 39, // à augmenter quand on change les règles (les vieilles parties ne sont plus reprises)
  maxHumains: 4,
  victoire: 0.7,
  choixDepart: 300, // tours pour choisir son départ à plusieurs (30 s)
  troupesDepart: 25000,
  echelle: 4, // 1 case de notre carte = 4 cases d'une grande carte
  vitesse: 0.5, // vitesse de progression des attaques
  // L'or, comme dans OpenFront : 1K/s pour tout le monde (tribus 0,5K), et le reste vient du commerce, des trains et des conquêtes
  or: 100,
  // Un cargo rapporte la même somme aux deux ports. Les trajets courts ne rapportent presque rien : courbe centrée sur « portee » (distances du vrai jeu)
  commerce: { plein: 75000, portee: 300, case: 50 },
  // Un train paie à chaque ville ou port où il s'arrête. Après 10 arrêts, 5K de moins par arrêt. Distances en cases
  train: { moi: 10000, autre: 25000, allie: 35000, mini: 5000, rails: 55, trajet: 110 },
  alliance: 3000, // 5 minutes
  demande: 200, // une demande d'alliance expire après 20 s
  traitre: 150, // 15 s de pénalité, multipliées par le nombre de trahisons
  mine: [125000, 750000, 3000000], // prix pour passer la mine au niveau 2, 3, puis 4
  // Ce qu'on trouve en minant, un seul tirage par clic : [quoi, minimum, maximum, chances en %]. Chaque niveau fait 100 %.
  filons: [
    [
      ['or', 20000, 50000, 15],
      ['fer', 1, 3, 75],
      ['diamant', 1, 3, 10],
    ],
    [
      ['or', 50000, 110000, 25],
      ['fer', 1, 3, 55],
      ['diamant', 1, 3, 15],
      ['emeraude', 1, 1, 5],
    ],
    [
      ['or', 200000, 500000, 30],
      ['fer', 1, 3, 35],
      ['diamant', 1, 3, 20],
      ['emeraude', 1, 1, 10],
      ['netherite', 1, 1, 5],
    ],
    [
      ['or', 1000000, 1000000, 30],
      ['fer', 3, 3, 10],
      ['diamant', 3, 3, 30],
      ['emeraude', 1, 1, 15],
      ['netherite', 1, 1, 15],
    ],
  ],
  // Terrain renforcé. cases : ce que couvre 1 minerai. pertes et lenteur : pour l'attaquant (un poste de défense, c'est 5 et 3).
  // seul : le poste de défense n'y ajoute rien. bombe : 1 = résiste à la bombe A, 2 = à toutes. Le meilleur minerai remplace l'autre, une case prise perd son minerai.
  couche: {
    fer: { rang: 1, cases: 200, pertes: 1.6, lenteur: 1.3, bombe: 0 },
    diamant: { rang: 2, cases: 1350, pertes: 5.6, lenteur: 3.4, seul: true, bombe: 1 },
    netherite: { rang: 3, cases: 6000, pertes: 8.7, lenteur: 5, seul: true, bombe: 2 },
  },
  orTesteur: 1e9, // mode testeur (Alt+585 dans le salon) : réserve remplie à chaque tour
  attenteAction: 150, // 15 s entre deux actions, communes à toutes les cases (aucune attente en mode testeur)
  hate: [5, 15, 30, 60, 90], // prix exacts en magie pour attendre 14, 13, 12, 11 puis 10 s entre deux actions (1 s de moins à chaque achat)
  screamer: 0, // prix d'un screamer, en diamants (0 = gratuit)
  magie: [1, 5], // magie gagnée à chaque action Magie (minimum, maximum)
  magieCher: 1.5, // multiplie tous les prix en magie (arrondis au-dessus)
  gainMagie: [5, 10, 20, 30, 40, 50], // prix avant magieCher pour passer l'action Magie à ×2, ×3, ×4, ×5, ×6, ×7
  autel: 10, // prix de l'autel maudit avant magieCher
  malediction: 10000, // troupes tuées par 1 de magie (10 000 = 1K affichés)
  mauditMin: 10, // une malédiction ne descend jamais un pays sous 10 % de son maximum de troupes
  autelOr: 50, // % d'or gagné en moins, de toutes les sources, pour qui possède un autel maudit
  dimension: { prix: 100, duree: 60, attaquants: 3, renforts: 6, mini: 0.05 }, // deuxième dimension : prix exact en magie (sans magieCher), durée (6 s), bots qui attaquent au début et au plus, part du pays qu'ils laissent
  poison: { prix: 200, duree: 300 }, // empoisonner un pays : prix exact en magie, 30 s sans gagner de troupes
  laser: { prix: 20, largeur: 36, duree: 20 }, // rayon laser : prix en diamants, largeur de la bande en cases, 2 s pour descendre toute la carte
  orDouble: 10e6, // prix en or pour doubler tout son or, une seule fois
  echange: 70e6, // prix en or pour échanger son territoire avec un adversaire
  // Tempête : sa force va de 10 à 100 % en « monte » tours (2 min), puis reste au maximum. Les paires sont [à 0 %, à 100 %]
  tempete: {
    nettoyage: 4, // une trace coûte 4 fois moins de troupes qu'une case libre
    monte: 1200,
    vitesse: 80, // 0,8 case par tour
    rayon: [7, 25],
    melange: [1, 30], // en cases, puis échanges de cases par tour
    malus: 50, // % de défense en moins, à pleine force, pour le pays le plus couvert
    casse: 80, // chances sur 1000, chaque seconde et à pleine force, de casser un bâtiment qui est dessous
  },
  jeu: { gain: 20, attente: 60 }, // mini-jeu fini : +20 % de résistance, au plus un toutes les 6 s
  couronne: { duree: 1800, moins: 150, min: 600, repit: 3 }, // Roi à R.victoire des terres, gagne s'il tient 3 min ; perdue après 3 s sous le seuil. Chaque couronne perdue raccourcit le règne suivant de 15 s, jusqu'à 1 min
  fantome: { limite: 3000, gratuites: 10, mini: 100 }, // un joueur mort peut revenir pendant 5 min, avec 10 actions gratuites, dans un pays d'au moins 100 cases si possible
  geante: { prix: 20, taille: 5, duree: 30 }, // tempête géante : prix exact en magie, diamètre ×5, 3 s à pleine taille, une fois par joueur
  bateaux: 3, // débarquements simultanés
  ecart: 8, // distance minimale entre deux bâtiments
  fort: { rayon: 15, pertes: 5, lenteur: 3 },
  sam: { rayon: 35, recharge: 90 },
  silo: { recharge: 90 },
  // plaine, colline, montagne, fleuve : pertes de l'attaquant et lenteur
  // Combat : pertes par case = terrain × rapport de force (0,6 à 2) × (fixe + densité de troupes du défenseur) × resistance
  // resistance : le vrai jeu serait à 1, baissé à la demande. grand : les grands pays attaquent et se font attaquer plus facilement (moitié de l'effet à 300 000 cases du vrai jeu)
  grand: { milieu: 300000, pente: 2.5, attaque: 0.7, defense: 0.3, vitesse: 0.73 },
  resistance: 0.75,
  fixe: 0.463,
  densite: 0.0039,
  contreTribu: 0.7,
  pertes: [80, 100, 120, 100],
  lenteur: [16.5, 20, 25, 34],
};
// Facile, Normal, Difficile, Impossible
export const NIVEAU = [
  { nom: 'Facile', max: 0.5, pousse: 0.9, depart: 12500, reflexe: 45, bombes: 0, trahison: 0 },
  { nom: 'Normal', max: 0.75, pousse: 0.95, depart: 18750, reflexe: 30, bombes: 0.15, trahison: 0.02 },
  { nom: 'Difficile', max: 1, pousse: 1, depart: 25000, reflexe: 20, bombes: 0.4, trahison: 0.05 },
  { nom: 'Impossible', max: 1.25, pousse: 1.05, depart: 31250, reflexe: 12, bombes: 0.8, trahison: 0.08 },
];
