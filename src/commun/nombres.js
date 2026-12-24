// Petites fonctions sur les nombres, partagées par le moteur, le réseau et l'affichage

// v ramené entre a et b
export function borne(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// v est-il un nombre entier entre a et b ? Les ordres reçus des autres joueurs passent tous par là
export function entierEntre(v, a, b) {
  return Number.isInteger(v) && v >= a && v <= b;
}
