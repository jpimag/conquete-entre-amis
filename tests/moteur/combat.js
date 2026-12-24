// Que donne une attaque envoyée contre un voisin de taille égale ? (moyenne sur plusieurs débuts de partie, sans riposte)
import { M } from '../outils/moteur.js';

const cas = [
  [0.2, 1, 1],
  [0.4, 1, 1],
  [0.4, 1, 0.5],
  [0.4, 1, 0.25],
  [0.8, 1, 1],
  [0.4, 1, 2],
];
for (const sorte of [+process.argv[2] || 1]) {
  for (const [part, mien, sien] of cas) {
    let n = 0;
    let pris = 0;
    let perD = 0;
    let dur = 0;
    let dn = 0;
    for (let g = 1; g <= 4; g++) {
      const S = M.creer({ graine: g, niveau: 1, tribus: 100, joueurs: [{ nom: 'Moi', cle: 'a' }] });
      const p = S.pays[1];
      S.pas([
        [1, 1, 1, 0, Math.floor((71.6 - 44.5 - g * 0.4) * 13.5) * 1000 + Math.floor(25.6 * 13.5), 0, 0],
      ]);
      for (let t = 2; t < 900 && p.vivant; t++) {
        S.pas(t === 25 ? [[t, 1, 2, 12, 1, 0, 0]] : []);
        S.evenements = [];
      }
      if (!p.vivant) {
        continue;
      }
      const v = S.pays.filter(
        (q) =>
          q &&
          q.vivant &&
          q.sorte === sorte &&
          q.cases > 150 &&
          !S.allies(1, q.id) &&
          S.touche(1, q.id) &&
          !q.nbBatiments[3],
      )[0];
      if (!v) {
        continue;
      }
      for (const q of S.pays) {
        if (q) {
          q.penser = 0;
          q.absent = false;
        }
      }
      S.gel = true;
      S.attaques.length = 0;
      const T = v.cases * 90;
      v.troupes = T * sien;
      p.troupes = T * mien;
      const n0 = v.cases;
      const t0 = v.troupes;
      const env = p.troupes * part;
      dn += n0;
      const a = S.essaiAttaque(1, v.id, env);
      let k = 0;
      while (S.attaques.includes(a) && !a.fin && k < 600) {
        S.avance(a);
        k++;
      }
      n++;
      pris += (n0 - v.cases) / n0;
      perD += (t0 - v.troupes) / t0;
      dur += k;
    }
    if (n) {
      console.log(
        sorte === 1 ? 'pays ' : 'tribu',
        `j'envoie ${part * 100}% | troupes moi/lui ${mien}/${sien} | pris ${((pris / n) * 100).toFixed(0)}% du pays, il perd ${((perD / n) * 100).toFixed(0)}% de ses troupes, en ${(dur / n / 10).toFixed(0)} s (${n} essais, ${(dn / n) | 0} cases)`,
      );
    }
  }
}
