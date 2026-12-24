// Ressources de la mine et or gagné
import { REGLES } from './reglages.js';
import { AUTEL } from './batiments.js';

// numéros dans p.ressources, dans l'ordre de RESSOURCES
export const FER = 0;
export const DIAMANT = 1;
export const EMERAUDE = 2;
export const NETHERITE = 3;
export const MAGIE = 4;
export const RESSOURCES = ['fer', 'diamant', 'emeraude', 'netherite', 'magie'];
// Or réellement gagné : « Or ×2 » le double, l'autel maudit en retire la moitié
export const orNet = (p, n) => {
  if (p.double) {
    n *= 2;
  }
  return p.nbBatiments[AUTEL] ? Math.round((n * (100 - REGLES.autelOr)) / 100) : n;
};
export function miner(partie, p) {
  let t = partie.tirer(100);
  const f = REGLES.filons[p.mine].find((f) => (t -= f[3]) < 0);
  const [quoi, min, max] = f;
  const pas = quoi === 'or' ? 1000 : 1;
  let n = min + partie.tirer((max - min) / pas + 1) * pas;
  if (quoi === 'or') {
    p.or += n = orNet(p, n);
  } else {
    p.ressources[RESSOURCES.indexOf(quoi)] += n;
  }
  return [quoi, n];
}
