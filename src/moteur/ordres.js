// Exécution des ordres envoyés par les joueurs
import { ACTIONS, attente, R, MONSTRES, SORTS, AUTEL } from '../regles/index.js';
import { W, N, HUM, couvre } from './carte.js';
import { borne, ent } from '../commun/nombres.js';

export function installerOrdres(jeu) {
  const {
    joueurs,
    S,
    terre,
    mer,
    o,
    P,
    de,
    ev,
    poser,
    NP,
    detruire,
    allies,
    touche,
    attaquer,
    chemin,
    debarquer,
    placer,
    batir,
    construire,
    allier,
    demander,
    trahir,
    couvrir,
    traces,
    echangeable,
    echanger,
    peutRevenir,
    revenir,
    empoisonnable,
    servir,
    envoyable,
    maudissable,
    quota,
    tester,
    prendre0,
  } = jeu;

  /* --- ordres des joueurs --- */

  function ordre(siege, t, x, y, z) {
    const p = P[siege];
    if (t === 22) {
      if (peutRevenir(p)) {
        revenir(p);
      }
      return;
    }
    if (t === 23) {
      if (p && p.testeur && !p.absent && S.phase === 1) {
        jeu.divin = true;
        try {
          tester(p, x, y, z);
        } finally {
          jeu.divin = false;
        }
      }
      return;
    }
    if (!p || (!p.vivant && S.phase)) {
      return;
    }
    if (t === 0) {
      if (S.phase === 0 && ent(x, 0, N - 1) && terre[x] && !o[x]) {
        couvre(p.depart ?? x, 9, (i) => {
          if (o[i] === p.id) {
            prendre0(i);
          }
        });
        poser(p, x);
        if (P.every((q) => !q || q.sorte !== HUM || q.absent || q.depart !== undefined)) {
          S.finChoix = Math.min(S.finChoix, S.tour + (joueurs.length > 1 ? 50 : 20));
        }
      }
      return;
    }
    if (t === 12) {
      p.absent = !!x;
      if (x && p.testeur) {
        p.or = 0;
      }
      ev('absent', { p: siege, x });
      return;
    }
    if (S.phase !== 1) {
      return;
    }
    const pct = (v) => borne(v, 1, 100);
    if (t === 1 && ent(x, 0, NP - 1) && ent(y, 1, 100)) {
      if (x !== siege && !allies(siege, x) && touche(siege, x)) {
        attaquer(siege, x, (p.tr * pct(y)) / 100);
      }
    } else if (t === 2 && ent(x, 0, N - 1) && ent(y, 1, 100) && terre[x]) {
      debarquer(siege, x, y);
    } else if (t === 3 && ent(x, 0, 9) && ent(y, 0, N - 1)) {
      construire(p, x, y);
    } else if (t === 4 && ent(x, 1, NP - 1)) {
      demander(siege, x);
    } else if (t === 5 && ent(x, 1, NP - 1) && p.dem.has(x)) {
      if (y && P[x].vivant) {
        allier(x, siege);
      } else {
        p.dem.delete(x);
        ev('refus', { a: x, b: siege });
      }
    } else if (t === 6 && ent(x, 1, NP - 1)) {
      trahir(siege, x);
    } else if (t === 7) {
      const a = S.att.find((a) => a.id === x && a.f === siege && !a.repli);
      if (a) {
        a.repli = S.tour + 20;
      }
      const b = S.bato.find((b) => b.id === x && b.f === siege);
      if (b) {
        b.retour = 1;
      }
    } else if (
      (t === 8 || t === 9) &&
      ent(x, 1, NP - 1) &&
      x !== siege &&
      allies(siege, x) &&
      ent(y, 1, 100) &&
      !(t === 8 && P[x].poison > S.tour)
    ) {
      const c = t === 8 ? 'tr' : 'or';
      const n = Math.floor(((t === 9 && p.testeur ? Math.min(p.or, 1e7) : p[c]) * y) / 100);
      p[c] -= n;
      P[x][c] += n;
      P[x].rel[siege] = Math.min(100, P[x].rel[siege] + 20);
      ev('don', { a: siege, b: x, n, k: t });
    } else if (t === 10 && ent(x, 0, ACTIONS.length - 1) && ACTIONS[x] && ACTIONS[x].prix) {
      if (ACTIONS[x].pays) {
        return;
      }
      const a = ACTIONS[x];
      const c = a.prix(p);
      const g = p.libre > 0 && !a.cher;
      if (c !== undefined && (g || (p.or >= c && S.tour >= p.action))) {
        if (g) {
          p.libre--;
        } else {
          p.or -= c;
          p.action = S.tour + (p.testeur ? 0 : attente(p));
        }
        a.effet(S, p);
        ev('action', { p: siege, x });
      }
    } else if (
      t === 10 &&
      ent(x, 0, ACTIONS.length - 1) &&
      !(ACTIONS[x] && ACTIONS[x].cible) &&
      (p.libre > 0 || S.tour >= p.action)
    ) {
      servir(p);
      const a = ACTIONS[x];
      const r = a && a.effet ? a.effet(S, p) : null;
      ev('action', { p: siege, x, r });
    } else if (t === 19 && echangeable(siege, x) && p.or >= R.echange && S.tour >= p.action) {
      p.or -= R.echange;
      p.action = S.tour + (p.testeur ? 0 : attente(p));
      echanger(siege, x);
      ev('echange', { p: siege, to: x });
    } else if (t === 21 && p.sorte === HUM && S.phase === 1 && S.tour >= p.jeuT) {
      p.jeux++;
      p.jeuT = S.tour + R.jeu.attente;
      ev('jeu', { p: siege });
    } else if (t === 20 && ent(x, 1, 100) && ent(y, 0, N - 1) && S.nets.every((e) => e.p !== siege)) {
      const l = traces(siege, y);
      const n = Math.floor((p.tr * x) / 100);
      if (l.length && n >= 100) {
        p.tr -= n;
        S.nets.push({ p: siege, tr: n, l, k: 0 });
      }
    } else if (t === 13 && (x === 0 || x === 1 || x === 3) && ent(y, 0, N - 1)) {
      couvrir(p, x, y);
    } else if (t === 14 && ent(x, 1, NP - 1) && p.res[2] > 0 && P[x].vivant && !allies(siege, x)) {
      p.res[2]--;
      allier(siege, x, 1);
    } else if (
      t === 15 &&
      ent(x, 1, NP - 1) &&
      P[x].sorte === HUM &&
      P[x].vivant &&
      !P[x].absent &&
      (x !== siege || p.testeur) &&
      (p.libre > 0 || (S.tour >= p.action && (p.testeur || p.res[1] >= R.screamer)))
    ) {
      if (!p.libre && !p.testeur) {
        p.res[1] -= R.screamer;
      }
      servir(p);
      ev('screamer', { a: siege, b: x, k: de(MONSTRES.length) });
    } else if (t === 16 && ent(x, 0, SORTS.length - 1)) {
      const a = SORTS[x];
      const c = a.prix(p);
      const k = a.res ?? 4;
      if (c !== undefined && p.res[k] >= c) {
        if (a.pays) {
          if (empoisonnable(siege, y)) {
            p.res[4] -= c;
            const q = P[y];
            q.poison = S.tour + R.poison.duree;
            if (q.sorte !== HUM) {
              q.rel[siege] = -100;
            }
            ev('poison', { p: siege, to: y });
          }
        } else if (a.laser) {
          if (ent(y, 0, W - 1)) {
            p.res[k] -= c;
            S.lasers.push({ p: siege, x: y, l: 0, t: 0 });
            ev('laser', { p: siege, x: y });
          }
        } else if (a.cible) {
          if (envoyable(siege, y)) {
            const q = P[y];
            p.res[4] -= c;
            q.dimFin = S.tour + R.dimension.duree;
            q.dimPar = siege;
            ev('dimension', { p: siege, to: y });
          }
        } else if (a.bat) {
          const r = ent(y, 0, N - 1) ? placer(p, a.bat, y) : { non: 1 };
          if (!r.non) {
            p.res[4] -= c;
            batir(p, a.bat, r);
          }
        } else {
          p.res[4] -= c;
          a.effet(S, p);
          ev('sort', { p: siege, x });
        }
      }
    } else if (t === 18) {
      const l = S.bat.filter((s) => s.type === AUTEL && s.o === siege);
      for (const s of l) {
        detruire(s);
      }
      if (l.length) {
        ev('casse', { p: siege, c: l[0].c });
      }
    } else if (t === 17 && ent(x, 1, NP - 1) && ent(y, 1, 1e6) && maudissable(siege, x)) {
      const q = P[x];
      const reste = quota(q);
      const n = Math.min(y, p.res[4], Math.ceil(reste / R.malediction));
      if (n > 0) {
        const k = Math.min(reste, n * R.malediction);
        p.res[4] -= n;
        q.tr -= k;
        q.rel[siege] = Math.max(-100, q.rel[siege] - 10);
        ev('maudit', { p: siege, to: x, n, tr: k });
      }
    } else if (t === 11 && ent(y, 0, N - 1) && mer[y]) {
      const n = S.nav.find((n) => n.id === x && n.o === siege);
      if (n) {
        const ch = chemin(y, (i) => i === n.c);
        if (ch) {
          n.ch = ch;
          n.k = 0;
          n.ronde = y;
        }
      }
    }
  }
  Object.assign(jeu, { ordre });
}
