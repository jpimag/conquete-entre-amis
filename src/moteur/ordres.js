// Exécution des ordres envoyés par les joueurs
import { ACTIONS, attente, REGLES, MONSTRES, SORTS, AUTEL } from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, couvre } from './carte.js';
import { borne, entierEntre } from '../commun/nombres.js';

export function installerOrdres(jeu) {
  const {
    joueurs,
    partie,
    terre,
    mer,
    proprio,
    pays,
    tirer,
    annoncer,
    poser,
    nbPays,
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
    const p = pays[siege];
    if (t === 22) {
      if (peutRevenir(p)) {
        revenir(p);
      }
      return;
    }
    if (t === 23) {
      if (p && p.testeur && !p.absent && partie.phase === 1) {
        jeu.divin = true;
        try {
          tester(p, x, y, z);
        } finally {
          jeu.divin = false;
        }
      }
      return;
    }
    if (!p || (!p.vivant && partie.phase)) {
      return;
    }
    if (t === 0) {
      if (partie.phase === 0 && entierEntre(x, 0, NB_CASES - 1) && terre[x] && !proprio[x]) {
        couvre(p.depart ?? x, 9, (i) => {
          if (proprio[i] === p.id) {
            prendre0(i);
          }
        });
        poser(p, x);
        if (pays.every((q) => !q || q.sorte !== HUMAIN || q.absent || q.depart !== undefined)) {
          partie.finChoix = Math.min(partie.finChoix, partie.tour + (joueurs.length > 1 ? 50 : 20));
        }
      }
      return;
    }
    if (t === 12) {
      p.absent = !!x;
      if (x && p.testeur) {
        p.or = 0;
      }
      annoncer('absent', { p: siege, x });
      return;
    }
    if (partie.phase !== 1) {
      return;
    }
    const pct = (v) => borne(v, 1, 100);
    if (t === 1 && entierEntre(x, 0, nbPays - 1) && entierEntre(y, 1, 100)) {
      if (x !== siege && !allies(siege, x) && touche(siege, x)) {
        attaquer(siege, x, (p.troupes * pct(y)) / 100);
      }
    } else if (t === 2 && entierEntre(x, 0, NB_CASES - 1) && entierEntre(y, 1, 100) && terre[x]) {
      debarquer(siege, x, y);
    } else if (t === 3 && entierEntre(x, 0, 9) && entierEntre(y, 0, NB_CASES - 1)) {
      construire(p, x, y);
    } else if (t === 4 && entierEntre(x, 1, nbPays - 1)) {
      demander(siege, x);
    } else if (t === 5 && entierEntre(x, 1, nbPays - 1) && p.demandes.has(x)) {
      if (y && pays[x].vivant) {
        allier(x, siege);
      } else {
        p.demandes.delete(x);
        annoncer('refus', { a: x, b: siege });
      }
    } else if (t === 6 && entierEntre(x, 1, nbPays - 1)) {
      trahir(siege, x);
    } else if (t === 7) {
      const a = partie.attaques.find((a) => a.id === x && a.f === siege && !a.repli);
      if (a) {
        a.repli = partie.tour + 20;
      }
      const b = partie.bateaux.find((b) => b.id === x && b.f === siege);
      if (b) {
        b.retour = 1;
      }
    } else if (
      (t === 8 || t === 9) &&
      entierEntre(x, 1, nbPays - 1) &&
      x !== siege &&
      allies(siege, x) &&
      entierEntre(y, 1, 100) &&
      !(t === 8 && pays[x].poison > partie.tour)
    ) {
      const c = t === 8 ? 'troupes' : 'or';
      const n = Math.floor(((t === 9 && p.testeur ? Math.min(p.or, 1e7) : p[c]) * y) / 100);
      p[c] -= n;
      pays[x][c] += n;
      pays[x].relations[siege] = Math.min(100, pays[x].relations[siege] + 20);
      annoncer('don', { a: siege, b: x, n, k: t });
    } else if (t === 10 && entierEntre(x, 0, ACTIONS.length - 1) && ACTIONS[x] && ACTIONS[x].prix) {
      if (ACTIONS[x].pays) {
        return;
      }
      const a = ACTIONS[x];
      const c = a.prix(p);
      const g = p.libre > 0 && !a.cher;
      if (c !== undefined && (g || (p.or >= c && partie.tour >= p.action))) {
        if (g) {
          p.libre--;
        } else {
          p.or -= c;
          p.action = partie.tour + (p.testeur ? 0 : attente(p));
        }
        a.effet(partie, p);
        annoncer('action', { p: siege, x });
      }
    } else if (
      t === 10 &&
      entierEntre(x, 0, ACTIONS.length - 1) &&
      !(ACTIONS[x] && ACTIONS[x].cible) &&
      (p.libre > 0 || partie.tour >= p.action)
    ) {
      servir(p);
      const a = ACTIONS[x];
      const r = a && a.effet ? a.effet(partie, p) : null;
      annoncer('action', { p: siege, x, r });
    } else if (t === 19 && echangeable(siege, x) && p.or >= REGLES.echange && partie.tour >= p.action) {
      p.or -= REGLES.echange;
      p.action = partie.tour + (p.testeur ? 0 : attente(p));
      echanger(siege, x);
      annoncer('echange', { p: siege, to: x });
    } else if (t === 21 && p.sorte === HUMAIN && partie.phase === 1 && partie.tour >= p.prochainJeu) {
      p.jeux++;
      p.prochainJeu = partie.tour + REGLES.jeu.attente;
      annoncer('jeu', { p: siege });
    } else if (
      t === 20 &&
      entierEntre(x, 1, 100) &&
      entierEntre(y, 0, NB_CASES - 1) &&
      partie.nettoyages.every((e) => e.p !== siege)
    ) {
      const l = traces(siege, y);
      const n = Math.floor((p.troupes * x) / 100);
      if (l.length && n >= 100) {
        p.troupes -= n;
        partie.nettoyages.push({ p: siege, troupes: n, l, k: 0 });
      }
    } else if (t === 13 && (x === 0 || x === 1 || x === 3) && entierEntre(y, 0, NB_CASES - 1)) {
      couvrir(p, x, y);
    } else if (
      t === 14 &&
      entierEntre(x, 1, nbPays - 1) &&
      p.ressources[2] > 0 &&
      pays[x].vivant &&
      !allies(siege, x)
    ) {
      p.ressources[2]--;
      allier(siege, x, 1);
    } else if (
      t === 15 &&
      entierEntre(x, 1, nbPays - 1) &&
      pays[x].sorte === HUMAIN &&
      pays[x].vivant &&
      !pays[x].absent &&
      (x !== siege || p.testeur) &&
      (p.libre > 0 || (partie.tour >= p.action && (p.testeur || p.ressources[1] >= REGLES.screamer)))
    ) {
      if (!p.libre && !p.testeur) {
        p.ressources[1] -= REGLES.screamer;
      }
      servir(p);
      annoncer('screamer', { a: siege, b: x, k: tirer(MONSTRES.length) });
    } else if (t === 16 && entierEntre(x, 0, SORTS.length - 1)) {
      const a = SORTS[x];
      const c = a.prix(p);
      const k = a.res ?? 4;
      if (c !== undefined && p.ressources[k] >= c) {
        if (a.pays) {
          if (empoisonnable(siege, y)) {
            p.ressources[4] -= c;
            const q = pays[y];
            q.poison = partie.tour + REGLES.poison.duree;
            if (q.sorte !== HUMAIN) {
              q.relations[siege] = -100;
            }
            annoncer('poison', { p: siege, to: y });
          }
        } else if (a.laser) {
          if (entierEntre(y, 0, LARGEUR - 1)) {
            p.ressources[k] -= c;
            partie.lasers.push({ p: siege, x: y, l: 0, t: 0 });
            annoncer('laser', { p: siege, x: y });
          }
        } else if (a.cible) {
          if (envoyable(siege, y)) {
            const q = pays[y];
            p.ressources[4] -= c;
            q.dimFin = partie.tour + REGLES.dimension.duree;
            q.dimPar = siege;
            annoncer('dimension', { p: siege, to: y });
          }
        } else if (a.bat) {
          const r = entierEntre(y, 0, NB_CASES - 1) ? placer(p, a.bat, y) : { non: 1 };
          if (!r.non) {
            p.ressources[4] -= c;
            batir(p, a.bat, r);
          }
        } else {
          p.ressources[4] -= c;
          a.effet(partie, p);
          annoncer('sort', { p: siege, x });
        }
      }
    } else if (t === 18) {
      const l = partie.batiments.filter((s) => s.type === AUTEL && s.proprio === siege);
      for (const s of l) {
        detruire(s);
      }
      if (l.length) {
        annoncer('casse', { p: siege, c: l[0].c });
      }
    } else if (t === 17 && entierEntre(x, 1, nbPays - 1) && entierEntre(y, 1, 1e6) && maudissable(siege, x)) {
      const q = pays[x];
      const reste = quota(q);
      const n = Math.min(y, p.ressources[4], Math.ceil(reste / REGLES.malediction));
      if (n > 0) {
        const k = Math.min(reste, n * REGLES.malediction);
        p.ressources[4] -= n;
        q.troupes -= k;
        q.relations[siege] = Math.max(-100, q.relations[siege] - 10);
        annoncer('maudit', { p: siege, to: x, n, troupes: k });
      }
    } else if (t === 11 && entierEntre(y, 0, NB_CASES - 1) && mer[y]) {
      const n = partie.navires.find((n) => n.id === x && n.proprio === siege);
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
