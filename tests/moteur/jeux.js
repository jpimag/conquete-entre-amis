// Mini-jeux : +0,2 de résistance par jeu fini, délai minimal, vraie différence au combat, même résultat chez tout le monde
import { M, verif } from '../outils/moteur.js';

const HU = 332 * 1000 + 378;
const creer = () => {
  const S = M.creer({ graine: 5, niveau: 1, tribus: 100, joueurs: [{ nom: 'A', cle: 'a' }] });
  S.seq = 1;
  S.go = (n = 1) => {
    for (let i = 0; i < n; i++) {
      S.evenements = [];
      S.pas([]);
    }
  };
  S.ordre = (...o) => {
    S.evenements = [];
    S.pas([[S.tour + 1, 1, ++S.seq, ...o, 0, 0, 0].slice(0, 7)]);
    return S.evenements;
  };
  S.ordre(0, HU);
  while (S.phase !== 1) {
    S.go();
  }
  return S;
};
{
  const S = creer();
  const p = S.pays[1];
  verif('×1,0 au début', p.jeux === 0);
  const ev = S.ordre(21);
  verif('un jeu fini : +1, annoncé', p.jeux === 1 && ev.some((e) => e.t === 'jeu' && e.p === 1));
  S.ordre(21);
  verif('pas deux dans les 6 s', p.jeux === 1);
  S.go(60);
  S.ordre(21);
  verif('le suivant compte', p.jeux === 2);
  const S2 = creer();
  S2.ordre(21);
  S2.ordre(21);
  S2.go(60);
  S2.ordre(21);
  verif('identique chez tout le monde', S.empreinte() === S2.empreinte());
  const e = S.empreinte();
  p.jeux++;
  verif("compté dans l'empreinte", S.empreinte() !== e);
  p.jeux--;
}
// même attaque, même défenseur : ce que coûte chaque case à l'attaquant
{
  const prises = (k) => {
    const S = creer();
    S.go(600);
    const V = S.pays.filter((p) => p && p.vivant && p.sorte === 1);
    let A;
    let d;
    for (const a of V) {
      for (const b of V) {
        if (!d && a !== b && b.cases > 600 && S.touche(a.id, b.id)) {
          A = a;
          d = b.id;
        }
      }
    }
    const D = S.pays[d];
    const n0 = D.cases;
    S.tempete.v = 0;
    D.jeux = k;
    S.attaques.length = 0;
    A.allies.delete(d);
    D.allies.delete(A.id);
    A.troupes = 2e6;
    D.troupes = 2e5;
    S.essaiAttaque(A.id, d, 1.5e5);
    const a = S.attaques.at(-1);
    let t = 0;
    while (a && !a.fin && t++ < 400) {
      D.troupes = 2e5;
      S.avance(a);
    }
    return n0 - D.cases;
  };
  const x = [0, 1, 5, 10].map(prises);
  verif(
    'plus on joue, moins on perd de terres',
    x.every((v, i) => !i || v < x[i - 1]) && x[3] > 0,
    '×1,0 ×1,2 ×2,0 ×3,0 : ' + x.join(', ') + ' cases perdues',
  );
}
