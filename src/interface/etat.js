// Ce que plusieurs modules de l'affichage lisent et modifient
export const etat = {
  demo: null, // la partie de démonstration derrière l'accueil
  pret: false, // la carte est chargée
  sig: '', // dernière liste de joueurs affichée dans le salon
  // en main : un seul à la fois
  pose: -1, // bâtiment à poser (numéro dans BAT)
  enduit: -1, // minerai à étaler (numéro dans RESSOURCES)
  sel: 0, // navire de guerre choisi
  souris: [-99, -99],
  survol: 0, // pays sous la souris
  tVu: 0, // heure du dernier pays montré
  // heures : 0 pour rafraîchir tout de suite
  tHud: 0,
  tDire: 0, // fin de l'annonce en cours
};
