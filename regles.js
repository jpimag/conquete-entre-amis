// ===== RÈGLES : tout ce qui se règle pour équilibrer le jeu =====
// Les troupes sont comptées ×10 en interne (25 000 = 2,5K affichés). 10 tours = 1 seconde.
const R = {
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
  // chances sur 1000, chaque seconde et à pleine force, de casser un bâtiment qui est dessous
  tempete: {
    nettoyage: 4, // une trace coûte 4 fois moins de troupes qu'une case libre
    monte: 1200,
    vitesse: 80, // 0,8 case par tour
    rayon: [7, 25],
    melange: [1, 30], // en cases, puis échanges de cases par tour
    malus: 50, // % de défense en moins, à pleine force, pour le pays le plus couvert
    casse: 80,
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
const NIVEAU = [
  { nom: 'Facile', max: 0.5, pousse: 0.9, depart: 12500, reflexe: 45, bombes: 0, trahison: 0 },
  { nom: 'Normal', max: 0.75, pousse: 0.95, depart: 18750, reflexe: 30, bombes: 0.15, trahison: 0.02 },
  { nom: 'Difficile', max: 1, pousse: 1, depart: 25000, reflexe: 20, bombes: 0.4, trahison: 0.05 },
  { nom: 'Impossible', max: 1.25, pousse: 1.05, depart: 31250, reflexe: 12, bombes: 0.8, trahison: 0.08 },
];
// Le prix double à chaque exemplaire construit, avec un plafond de 1M. Les bâtiments capturés ne comptent pas.
const echelleVille = (n) => Math.min(1e6, 125000 * 2 ** Math.min(n, 3));
// s'achète en magie, voir SORTS
const BAT = [
  {
    id: 'ville',
    nom: 'Ville',
    info: "+25K troupes au maximum. Les trains s'y arrêtent et te paient",
    cout: echelleVille,
    temps: 20,
  },
  {
    id: 'usine',
    nom: 'Usine',
    info: "Envoie des trains : 10K d'or à chaque ville ou port, 25K chez un autre pays, 35K chez un allié",
    cout: echelleVille,
    temps: 20,
  },
  {
    id: 'port',
    nom: 'Port',
    info: "Commerce par mer : plus l'autre port est loin, plus ça rapporte. À poser sur la côte",
    cout: echelleVille,
    temps: 50,
  },
  {
    id: 'fort',
    nom: 'Fort',
    info: 'Les attaquants proches perdent 5 fois plus de troupes',
    cout: (n) => Math.min(250000, 50000 * (n + 1)),
    temps: 50,
  },
  { id: 'silo', nom: 'Silo', info: 'Nécessaire pour lancer des missiles', cout: () => 1e6, temps: 100 },
  {
    id: 'sam',
    nom: 'Antimissile',
    info: 'Abat les missiles qui visent la zone',
    cout: (n) => Math.min(3e6, 1.5e6 * (n + 1)),
    temps: 300,
  },
  {
    id: 'navire',
    nom: 'Navire de guerre',
    info: 'Coule les débarquements et capture le commerce. Il faut un port',
    cout: (n) => Math.min(1e6, 250000 * (n + 1)),
  },
  { id: 'atome', nom: 'Bombe A', info: 'Petit rayon', cout: () => 750000, rayon: [6, 15] },
  { id: 'hydro', nom: 'Bombe H', info: 'Très grand rayon', cout: () => 5e6, rayon: [40, 50] },
  {
    id: 'mirv',
    nom: 'MIRV',
    info: "Des dizaines d'ogives sur tout un pays",
    cout: (n) => 25e6 + n * 15e6,
    rayon: [6, 9],
  },
  {
    id: 'autel',
    nom: 'Autel maudit',
    info: `Ta magie tue les troupes d'un pays, mais tu gagnes ${R.autelOr} % d'or en moins`,
    cout: () => 0,
    temps: 50,
  },
];
const VILLE = 0;
const USINE = 1;
const PORT = 2;
const FORT = 3;
const SILO = 4;
const SAM = 5;
const NAVIRE = 6;
const ATOME = 7;
const HYDRO = 8;
const MIRV = 9;
const AUTEL = 10;
// nom, longitude, latitude, couleur, drapeau (v/h = bandes, n = croix nordique, x = spécial)
const NATIONS = [
  ['Islande', -19, 64.9, '#6d8fd6', 'n:#02529c,#fff,#dc1e35'],
  ['Norvège', 9, 61.2, '#d9e06a', 'n:#ba0c2f,#fff,#00205b'],
  ['Suède', 15, 60.8, '#e07a73', 'n:#006aa7,#fecc00,#fecc00'],
  ['Finlande', 26, 62.5, '#a9c9e8', 'n:#fff,#003580,#003580'],
  ['Danemark', 9.2, 56, '#d98cb0', 'n:#c8102e,#fff,#fff'],
  ['Irlande', -8, 53.2, '#7fc79a', 'v:#169b62,#fff,#ff883e'],
  ['Écosse', -4, 56.8, '#6fa3c9', 'x:saltire'],
  ['Angleterre', -1.2, 52.3, '#e48a92', 'x:croix'],
  ['Pays-Bas', 5.8, 52.4, '#c9b96f', 'h:#ae1c28,#fff,#21468b'],
  ['Belgique', 4.4, 50.6, '#a08bb8', 'v:#000,#fdda24,#ef3340'],
  ['France', 2.4, 47, '#d1a063', 'v:#002654,#fff,#ce1126'],
  ['Espagne', -3.7, 40.2, '#e3b34f', 'h:#aa151b,#f1bf00,#f1bf00,#aa151b'],
  ['Portugal', -8.2, 39.8, '#8fbf7a', 'v:#046a38,#046a38,#da291c,#da291c,#da291c'],
  ['Allemagne', 10.2, 51.4, '#9fd0dd', 'h:#000,#dd0000,#ffce00'],
  ['Suisse', 8.2, 46.9, '#f0b8b0', 'x:suisse'],
  ['Italie', 12.3, 43, '#86c08a', 'v:#009246,#fff,#ce2b37'],
  ['Autriche', 14.3, 47.6, '#b79fc4', 'h:#ed2939,#fff,#ed2939'],
  ['Tchéquie', 15.3, 49.8, '#edcb63', 'h:#fff,#d7141a'],
  ['Pologne', 19.3, 52.2, '#a6d3a8', 'h:#fff,#dc143c'],
  ['Hongrie', 19.4, 47.1, '#e9a0c4', 'h:#cd2a3e,#fff,#436f4d'],
  ['Croatie', 16.6, 45.5, '#ee93b4', 'h:#ff0000,#fff,#171796'],
  ['Serbie', 21, 44, '#c48f8f', 'h:#c6363c,#0c4076,#fff'],
  ['Roumanie', 25, 45.9, '#ded27c', 'v:#002b7f,#fcd116,#ce1126'],
  ['Bulgarie', 25.2, 42.7, '#93c3a5', 'h:#fff,#00966e,#d62612'],
  ['Grèce', 22, 39.6, '#8fb7e0', 'h:#0d5eaf,#fff,#0d5eaf,#fff,#0d5eaf'],
  ['Ukraine', 31.3, 49.2, '#8bb3d9', 'h:#0057b7,#ffd700'],
  ['Biélorussie', 27.8, 53.4, '#8dbb70', 'h:#ce1720,#ce1720,#007c30'],
  ['Lituanie', 23.8, 55.3, '#cfc26a', 'h:#fdb913,#006a44,#c1272d'],
  ['Lettonie', 25.5, 57, '#b57f86', 'h:#9e3039,#9e3039,#fff,#9e3039,#9e3039'],
  ['Estonie', 25.8, 58.8, '#7fb2cf', 'h:#0072ce,#000,#fff'],
  ['Russie', 39, 56.2, '#c7a7cf', 'h:#fff,#0039a6,#d52b1e'],
  ['Turquie', 33, 39.2, '#e27f6d', 'x:turquie'],
  ['Géorgie', 43.3, 42.1, '#a7a0dd', 'x:croix'],
  ['Maroc', -6.3, 32.6, '#d08a6b', 'h:#c1272d'],
  ['Algérie', 3.2, 35.2, '#9ccf9a', 'v:#006233,#fff'],
  ['Tunisie', 9.4, 35.4, '#e39a86', 'h:#e70013'],
  ['Libye', 14.5, 31.4, '#b8b07a', 'h:#e70013,#000,#000,#239e46'],
  ['Égypte', 30.6, 30.4, '#d9c27d', 'h:#ce1126,#fff,#000'],
  ['Syrie', 38, 34.9, '#a8bf8c', 'h:#007a3d,#fff,#000'],
];
const TRIBU1 = [
  'Baronnie',
  'Duché',
  'Comté',
  'Clan',
  'Royaume',
  'Ligue',
  'Maison',
  'Pacte',
  'Province',
  'Horde',
  'Marche',
  'Ordre',
];
const TRIBU2 = [
  'Vikings',
  'Lombards',
  'Saxons',
  'Romanov',
  'Habsbourg',
  'Bretons',
  'Francs',
  'Goths',
  'Vandales',
  'Celtes',
  'Normands',
  'Burgondes',
  'Alamans',
  'Huns',
  'Slaves',
  'Magyars',
  'Bulgares',
  'Berbères',
  'Maures',
  'Thraces',
  'Daces',
  'Illyriens',
  'Scythes',
  'Khazars',
  'Varègues',
  'Angles',
  'Pictes',
  'Gaulois',
  'Ibères',
  'Étrusques',
  'Ottomans',
  'Tatars',
  'Cosaques',
  'Teutons',
  'Frisons',
  'Bavarois',
  'Souabes',
  'Gascons',
  'Catalans',
  'Lapons',
];
// Panneau Actions : null = case vide. Pour en remplir une : {nom:'…',info:'…',icone:'ville',effet:(S,p)=>{…}}
// Avec « prix », l'action s'achète. Toutes les actions partagent la même attente (attenteAction).
// Avec « cible », on choisit d'abord un vrai joueur (ordre 15 du moteur).
// L'effet est calculé par tous les joueurs : pas de Math.random dedans, utiliser S.de(n) (nombre de 0 à n-1).
// Outils du panneau testeur (ordre 23)
const OUTIL = {
  TERRES: 1,
  TROUPES: 2,
  OR: 3,
  MINERAIS: 4,
  MAGIE: 5,
  MINE: 6,
  BOOST: 7,
  INVINCIBLE: 8,
  CHANTIERS: 9,
  ALLIER: 10,
  ATTAQUER: 11,
  ECHANGER: 12,
  TUER: 13,
  PEINDRE: 14,
  BOMBE: 15,
  TEMPETE: 16,
  FORCE: 17,
  IMMOBILE: 18,
  GEANTE: 19,
  CHRONO: 20,
  REGNE: 21,
  GELER: 22,
  NETTOYER: 23,
};
const RESSOURCES = ['fer', 'diamant', 'emeraude', 'netherite', 'magie'];
// Or réellement gagné : « Or ×2 » le double, l'autel maudit en retire la moitié
const orNet = (p, n) => {
  if (p.double) {
    n *= 2;
  }
  return p.nb[AUTEL] ? Math.round((n * (100 - R.autelOr)) / 100) : n;
};
function miner(S, p) {
  let t = S.de(100);
  const f = R.filons[p.mine].find((f) => (t -= f[3]) < 0);
  const [quoi, min, max] = f;
  const pas = quoi === 'or' ? 1000 : 1;
  let n = min + S.de((max - min) / pas + 1) * pas;
  if (quoi === 'or') {
    p.or += n = orNet(p, n);
  } else {
    p.res[RESSOURCES.indexOf(quoi)] += n;
  }
  return [quoi, n];
}
const attente = (p) => R.attenteAction - 10 * p.hate; // en tours (10 par seconde)
const ACTIONS = [
  { nom: 'Miner', icone: 'pioche', info: 'Miner', effet: miner },
  {
    nom: 'Améliorer la mine',
    info: 'Améliorer la mine',
    prix: (p) => R.mine[p.mine],
    niveau: (p) => p.mine,
    effet: (S, p) => {
      p.mine++;
    },
  },
  {
    nom: 'Screamer',
    icone: 'cri',
    info: "Un animatronique surgit sur l'écran d'un vrai joueur",
    cible: true,
  },
  {
    nom: 'Magie',
    icone: 'magie',
    info: 'Produit de la magie',
    detail: (p) => `+${R.magie[0] * p.multi} à ${R.magie[1] * p.multi}`,
    effet: (S, p) => {
      const n = (R.magie[0] + S.de(R.magie[1] - R.magie[0] + 1)) * p.multi;
      p.res[4] += n;
      return ['magie', n];
    },
  },
  {
    nom: 'Or ×2',
    icone: 'pieces',
    info: "Double tout l'or que tu gagnes, mine comprise, pour toute la partie",
    cher: true,
    prix: (p) => (p.double ? undefined : R.orDouble),
    fini: 'Acheté',
    effet: (S, p) => {
      p.double = 1;
    },
  },
  // « cher » : jamais compris dans les actions gratuites d'un fantôme. Avec « pays », on choisit un adversaire sur la carte
  {
    nom: 'Changer de pays',
    info: "Échange ton territoire contre celui d'un adversaire, avec ses bâtiments et ses minerais. Chacun garde ses troupes et son or",
    pays: true,
    prix: () => R.echange,
  },
];
// Tirés au sort à chaque screamer. Il faut screamer/<nom en minuscules>.webp et .mp3 (cris prêts pour freddy, bonnie et chica)
const MONSTRES = ['Foxy'];
// Étage magie, sous les bâtiments : s'achète avec de la magie (ordre 16), sans attente. 10 cases au maximum.
// prix renvoie undefined quand il n'y a plus rien à acheter ; texte et info sont affichés dans la case.
const prixMagie = (n) => (n === undefined ? undefined : Math.ceil(n * R.magieCher));
const SORTS = [
  {
    nom: 'Gain de magie',
    icone: 'magie',
    prix: (p) => prixMagie(R.gainMagie[p.multi - 1]),
    texte: (p) => '×' + Math.min(p.multi + 1, R.gainMagie.length + 1),
    info: (p) => `Multiplie la magie gagnée avec l'action Magie. Actuellement ×${p.multi}`,
    effet: (S, p) => {
      p.multi++;
    },
    fait: (p) => `Magie ×${p.multi} : l'action en rapporte ${R.magie[0] * p.multi} à ${R.magie[1] * p.multi}`,
  },
  // Avec « bat », on pose un bâtiment sur la carte (un seul par joueur), puis la case sert à l'utiliser
  {
    nom: 'Autel maudit',
    icone: 'autel',
    bat: AUTEL,
    prix: (p) => (p.nb[AUTEL] ? undefined : prixMagie(R.autel)),
    texte: () => '',
    info: (p) =>
      p.nb[AUTEL]
        ? `Choisis un pays : 1 de magie tue ${R.malediction / 1e4}K de ses troupes, sans descendre sous ${R.mauditMin} % de son maximum`
        : BAT[AUTEL].info,
  },
  // Avec « cible », on choisit un vrai joueur
  {
    nom: 'Deuxième dimension',
    icone: 'portail',
    cible: 'Qui envoyer dans la deuxième dimension ?',
    prix: () => R.dimension.prix,
    texte: () => '',
    info: () =>
      `Pendant ${R.dimension.duree / 10} s, un joueur croit que ses voisins l'envahissent et qu'il est perdu. Tout est faux`,
  },
  {
    nom: 'Hâte',
    icone: 'sablier',
    prix: (p) => R.hate[p.hate],
    texte: (p) => R.attenteAction / 10 - Math.min(p.hate + 1, R.hate.length) + ' s',
    info: (p) => `Réduit l'attente entre deux actions. Actuellement ${attente(p) / 10} s`,
    effet: (S, p) => {
      p.hate++;
      p.action = Math.max(S.tour, p.action - 10);
    },
    fait: (p) => `Hâte : plus que ${attente(p) / 10} s d'attente entre deux actions`,
  },
  {
    nom: 'Tempête géante',
    icone: 'tempete',
    prix: (p) => (p.geante ? undefined : R.geante.prix),
    texte: () => '×' + R.geante.taille,
    fini: 'Fait',
    info: (p) =>
      p.geante
        ? 'Déjà utilisée : une seule fois par partie'
        : `La tempête devient ${R.geante.taille} fois plus large pendant ${R.geante.duree / 10} s. Une seule fois par partie`,
    effet: (S, p) => {
      p.geante = 1;
      S.temp.gros = S.tour + R.geante.duree + 5;
    },
    fait: () => 'La tempête devient géante !',
  },
  // Avec « pays », on clique sur un pays. Avec « laser », on clique à l'endroit où passe le rayon. « res » : payé avec cette ressource au lieu de la magie
  {
    nom: 'Empoisonner',
    icone: 'poison',
    pays: true,
    prix: () => R.poison.prix,
    texte: () => R.poison.duree / 10 + ' s',
    info: () => `Un pays ne gagne plus aucune troupe pendant ${R.poison.duree / 10} s`,
  },
  {
    nom: 'Rayon laser',
    icone: 'laser',
    laser: true,
    res: 1,
    prix: () => R.laser.prix,
    texte: () => '',
    info: () =>
      `Un rayon rase toute la carte de haut en bas. Tout ce qu'il touche devient de l'eau pour toujours, tes terres aussi`,
  },
];
const COULEURS = ['#f07a2e', '#3f7bea', '#d8344a', '#19a77c', '#9156e0', '#e2b100'];
if (typeof module !== 'undefined') {
  module.exports = {
    R,
    NIVEAU,
    BAT,
    NATIONS,
    TRIBU1,
    TRIBU2,
    VILLE,
    USINE,
    PORT,
    FORT,
    SILO,
    SAM,
    NAVIRE,
    ATOME,
    HYDRO,
    MIRV,
    AUTEL,
    orNet,
    attente,
    ACTIONS,
    OUTIL,
    RESSOURCES,
    MONSTRES,
    SORTS,
  };
}
