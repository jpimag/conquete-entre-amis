// node tests/test-or.js graine : revenu moyen d'un joueur (joué par un bot, niveau Normal), hors butin de guerre et dépenses
import { M } from '../outils/moteur.js';

const S = M.creer({
  graine: +process.argv[2] || 1,
  niveau: 1,
  tribus: 100,
  joueurs: [{ nom: 'Moi', cle: 'a' }],
});
const p = S.pays[1];
const f = (n) => (n / 1000).toFixed(1) + 'K';
let com = 0;
let bu = 0;
let base = 0;
for (let t = 1; t <= 9000 && S.phase < 2 && p.vivant; t++) {
  S.pas(
    t === 1
      ? [[1, 1, 1, 0, Math.floor((71.6 - 44.5) * 13.5) * 1000 + Math.floor(25.6 * 13.5), 0, 0]]
      : t === 25
        ? [[t, 1, 2, 12, 1, 0, 0]]
        : [],
  );
  base += p.rev || 100;
  for (const e of S.evenements) {
    if (e.t === 'commerce') {
      if (e.p === 1) {
        com += e.or;
      }
      if (e.to === 1) {
        com += e.or2;
      }
    }
    if (e.t === 'capture' && e.p === 1) {
      com += e.or;
    }
    if (e.t === 'train' && e.p === 1) {
      com += e.or;
    }
    if (e.t === 'mort' && e.p === 1) {
      bu += e.or;
    }
  }
  S.evenements = [];
  S.casesModifiees.length = 0;
  if ([600, 1800, 3000, 4500, 6000, 9000].includes(t)) {
    console.log(
      `${t / 600} min : terres ${((p.cases / S.total()) * 100).toFixed(1)}% | fixe ${f((base / t) * 10)}/s commerce ${f((com / t) * 10)}/s butin ${f((bu / t) * 10)}/s (moyennes depuis le début) | bâtiments ${p.nbBatiments} | or ${f(p.or)}`,
    );
  }
}
console.log('fin', (S.tour / 600).toFixed(1), 'min, vivant', p.vivant, 'missiles', S.pays.length && S.mirvs);
