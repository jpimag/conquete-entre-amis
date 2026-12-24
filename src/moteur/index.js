// ===== MOTEUR DU JEU =====
// Tous les joueurs calculent exactement la même partie à partir de la même graine et de la même
// liste d'ordres. Donc ici : jamais de Math.random, de date, ni de dépendance à l'affichage.
export { charger, W, H, N, terre, mer, relief, fleuve, cote, HUM, NAT, TRI } from './carte.js';
export { creer } from './partie.js';
