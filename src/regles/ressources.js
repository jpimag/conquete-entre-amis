// Ressources de la mine et or gagné
import { R } from './reglages.js';
import { AUTEL } from './batiments.js';

export const RESSOURCES = ['fer', 'diamant', 'emeraude', 'netherite', 'magie'];
// Or réellement gagné : « Or ×2 » le double, l'autel maudit en retire la moitié
export const orNet = (p, n) => {
  if (p.double) {
    n *= 2;
  }
  return p.nb[AUTEL] ? Math.round((n * (100 - R.autelOr)) / 100) : n;
};
export function miner(S, p) {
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
