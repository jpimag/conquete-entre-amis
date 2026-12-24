// Les ordres qu'un joueur peut envoyer. Un ordre voyage sous la forme [tour, siège, numéro d'envoi, ORDRE, x, y, z].
// Ces numéros sont le langage commun entre joueurs : on peut en ajouter, jamais les changer sans augmenter REGLES.version.
export const ORDRE = {
  DEPART: 0, // x : case où commencer
  ATTAQUER: 1, // x : pays (0 = terre libre), y : % des troupes
  DEBARQUER: 2, // x : case, y : % des troupes
  CONSTRUIRE: 3, // x : numéro dans BATIMENTS, y : case
  DEMANDER_ALLIANCE: 4, // x : pays. Entre alliés : prolonger
  REPONDRE_ALLIANCE: 5, // x : pays, y : 1 oui, 0 non
  TRAHIR: 6, // x : pays
  RAPPELER: 7, // x : attaque ou débarquement à rappeler
  DONNER_TROUPES: 8, // x : pays, y : %
  DONNER_OR: 9, // x : pays, y : %
  AGIR: 10, // x : numéro dans ACTIONS
  DEPLACER_NAVIRE: 11, // x : navire, y : case d'eau
  ABSENCE: 12, // x : 1 parti, 0 revenu. Envoyé par l'hôte
  COUVRIR: 13, // x : numéro dans RESSOURCES, y : case
  FORCER_ALLIANCE: 14, // x : pays
  EFFRAYER: 15, // x : joueur (screamer)
  JETER_SORT: 16, // x : numéro dans SORTS, y : cible ou case, selon le sort
  MAUDIRE: 17, // x : pays, y : magie dépensée
  CASSER_AUTEL: 18,
  CHANGER_DE_PAYS: 19, // x : pays
  NETTOYER: 20, // x : % des troupes, y : case d'une trace
  FINIR_MINI_JEU: 21,
  REVENIR: 22, // un joueur mort revient en fantôme
  TESTER: 23, // x : numéro dans OUTIL, y et z : selon l'outil
};
