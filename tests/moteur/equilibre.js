// node test-equilibre.js niveau graine : fait jouer les bots entre eux et vérifie que deux calculs donnent la même partie
import { M, MAPGEO } from '../outils/moteur.js';

const niveau = +process.argv[2] || 0;
const graine = +process.argv[3] || 1;
const fin = +process.argv[4] || 9000;
const mk = () => M.creer({ graine, niveau, tribus: 100, joueurs: [{ nom: 'Moi', cle: 'a' }] });
const S = mk();
const B = process.argv[5] ? mk() : null;
const f = (n) => (n >= 1e7 ? (n / 1e6).toFixed(0) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'K' : n);
const compte = {};
let pire = 0;
const t0 = performance.now();
const seuil = [600, 1500, 3000, 4500, 6000, 9000, 12000, 15000];
const paris = Math.floor((MAPGEO.lat0 - 44.5) * 13.5) * 1000 + Math.floor((1 + 24.6) * 13.5);
for (let t = 1; t <= fin && S.phase < 2; t++) {
  const od = t === 1 ? [[1, 1, 1, 0, paris]] : t === 22 ? [[1, 1, 2, 12, 1]] : [];
  const a = performance.now();
  S.pas(od);
  pire = Math.max(pire, performance.now() - a);
  if (B) {
    B.pas(od);
  }
  for (const e of S.evenements) {
    compte[e.t] = (compte[e.t] || 0) + 1;
  }
  S.evenements.length = 0;
  S.casesModifiees.length = 0;
  if (seuil.includes(t)) {
    const v = S.pays.filter((p) => p && p.vivant).sort((a, b) => b.cases - a.cases);
    const me = S.pays[1];
    console.log(
      `${(t / 600).toFixed(1)}min vivants ${v.length} (nations ${v.filter((p) => p.sorte === 1).length}) libre ${((S.vide / S.total()) * 100).toFixed(0)}% | ` +
        v
          .slice(0, 5)
          .map(
            (p) =>
              `${p.nom} ${((p.cases / S.total()) * 100).toFixed(1)}% ${f((p.troupes / 10) | 0)}/${f((p.cap / 10) | 0)} or ${f(p.or)} [${p.nbBatiments}]`,
          )
          .join(' ; ') +
        ` | Moi ${((me.cases / S.total()) * 100).toFixed(1)}% ${f((me.troupes / 10) | 0)}`,
    );
  }
}
console.log(
  'niveau',
  niveau,
  'fin',
  (S.tour / 600).toFixed(1),
  'min phase',
  S.phase,
  S.gagnant && S.pays[S.gagnant].nom,
  '| ms/tour',
  ((performance.now() - t0) / S.tour / (B ? 2 : 1)).toFixed(2),
  'pire',
  pire.toFixed(0),
  B ? '| identique ' + (S.empreinte() === B.empreinte()) : '',
);
console.log(JSON.stringify(compte));
