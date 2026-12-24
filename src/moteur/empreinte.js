// Résumé de la partie en un nombre : s'il diffère chez deux joueurs, leurs parties ne sont plus les mêmes
import { HUMAIN } from './carte.js';

const melanger = (h, n) => Math.imul(h ^ n, 16777619);

export function empreinte(partie, etatHasard) {
  let h =
    etatHasard ^
    partie.tour ^
    (partie.nbMinerais << 8) ^
    (partie.nbRadio << 4) ^
    Math.imul(partie.roi * 7919 + partie.debutRegne + partie.chutes, 31) ^
    Math.imul(partie.nbTerre, 40503);
  if (partie.tempete) {
    h = melanger(h, partie.tempete.x) ^ partie.tempete.y;
  }
  for (const p of partie.pays) {
    if (!p) {
      continue;
    }
    h = melanger(h, p.cases);
    h = melanger(h, p.troupes | 0);
    h = melanger(h, p.or | 0);
    if (p.sorte === HUMAIN) {
      const suivi = [p.poison, p.mine, p.multi, p.hate, p.double, p.geante, p.jeux, p.libre];
      h = [...suivi, ...p.ressources].reduce(melanger, h);
    }
  }
  return (h >>> 0) % 1e9;
}
