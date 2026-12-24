// Vérifie qu'un bâtiment capturé compte dans ce qu'on possède, mais pas dans le prix du suivant
import { M } from '../outils/moteur.js';

const S = M.creer({ graine: 14, niveau: 2, tribus: 100, joueurs: [] });
let faux = 0;
let pris = 0;
let ex = '';
for (let t = 1; t <= 6000 && S.phase < 2; t++) {
  S.pas([]);
  S.evenements = [];
  S.casesModifiees.length = 0;
  if (t % 50) {
    continue;
  }
  for (const p of S.pays) {
    if (!p || !p.vivant) {
      continue;
    }
    for (let k = 0; k < 6; k++) {
      const l = S.batiments.filter((b) => b.proprio === p.id && b.type === k);
      const n = l.reduce((a, b) => a + b.niv, 0);
      const f = l.reduce((a, b) => a + (b.paye[p.id] || 0), 0);
      if (n !== p.nbBatiments[k] || f !== p.faits[k]) {
        faux++;
      }
      if (k === 0 && n > f) {
        pris++;
        if (f < 3) {
          ex = `${p.nom} possède ${n} villes dont ${f} construites : la prochaine coûte ${S.cout(p, 0) / 1000}K`;
        }
      }
    }
  }
}
console.log('comptes faux', faux, '| cas de villes capturées', pris, '|', ex);
