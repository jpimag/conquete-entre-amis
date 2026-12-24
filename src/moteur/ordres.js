// Exécution des ordres envoyés par les joueurs
import {
  ACTIONS,
  attente,
  AUTEL,
  DIAMANT,
  EMERAUDE,
  FER,
  MAGIE,
  MONSTRES,
  NETHERITE,
  ORDRE,
  REGLES,
  SORTS,
} from '../regles/index.js';
import { LARGEUR, NB_CASES, HUMAIN, couvre } from './carte.js';
import { entierEntre } from '../commun/nombres.js';
import { exposer } from './exposer.js';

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

  const estPays = (x) => entierEntre(x, 1, nbPays - 1);
  const estCase = (x) => entierEntre(x, 0, NB_CASES - 1);
  const estPourcent = (x) => entierEntre(x, 1, 100);
  const reposer = (p) => partie.tour + (p.testeur ? 0 : attente(p)); // fin de l'attente entre deux actions

  function choisirDepart(p, x) {
    if (partie.phase !== 0 || !estCase(x) || !terre[x] || proprio[x]) {
      return;
    }
    // il peut changer d'avis : on efface son premier choix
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

  function noterAbsence(p, x) {
    p.absent = !!x;
    if (x && p.testeur) {
      p.or = 0;
    }
    annoncer('absent', { p: p.id, x });
  }

  function utiliserOutil(p, x, y, z) {
    if (p && p.testeur && !p.absent && partie.phase === 1) {
      jeu.divin = true;
      try {
        tester(p, x, y, z);
      } finally {
        jeu.divin = false;
      }
    }
  }

  function repondreAlliance(p, x, oui) {
    if (!estPays(x) || !p.demandes.has(x)) {
      return;
    }
    if (oui && pays[x].vivant) {
      allier(x, p.id);
    } else {
      p.demandes.delete(x);
      annoncer('refus', { a: x, b: p.id });
    }
  }

  function rappeler(p, x) {
    const a = partie.attaques.find((a) => a.id === x && a.f === p.id && !a.repli);
    if (a) {
      a.repli = partie.tour + 20;
    }
    const b = partie.bateaux.find((b) => b.id === x && b.f === p.id);
    if (b) {
      b.retour = 1;
    }
  }

  // quoi : 'troupes' ou 'or'
  function donner(p, x, y, quoi) {
    const q = pays[x];
    if (!estPays(x) || x === p.id || !allies(p.id, x) || !estPourcent(y)) {
      return;
    }
    const enTroupes = quoi === 'troupes';
    if (enTroupes && q.poison > partie.tour) {
      return;
    }
    const reserve = !enTroupes && p.testeur ? Math.min(p.or, 1e7) : p[quoi];
    const n = Math.floor((reserve * y) / 100);
    p[quoi] -= n;
    q[quoi] += n;
    q.relations[p.id] = Math.min(100, q.relations[p.id] + 20);
    annoncer('don', { a: p.id, b: x, n, k: enTroupes ? ORDRE.DONNER_TROUPES : ORDRE.DONNER_OR });
  }

  function agir(p, x) {
    if (!entierEntre(x, 0, ACTIONS.length - 1)) {
      return;
    }
    const action = ACTIONS[x];
    if (action && action.prix) {
      acheter(p, x, action);
    } else if (!(action && action.cible) && (p.libre > 0 || partie.tour >= p.action)) {
      servir(p);
      const r = action && action.effet ? action.effet(partie, p) : null;
      annoncer('action', { p: p.id, x, r });
    }
  }

  function acheter(p, x, action) {
    // « Changer de pays » a son propre ordre
    if (action.pays) {
      return;
    }
    const prix = action.prix(p);
    const gratuit = p.libre > 0 && !action.cher;
    if (prix === undefined || (!gratuit && (p.or < prix || partie.tour < p.action))) {
      return;
    }
    if (gratuit) {
      p.libre--;
    } else {
      p.or -= prix;
      p.action = reposer(p);
    }
    action.effet(partie, p);
    annoncer('action', { p: p.id, x });
  }

  function changerDePays(p, x) {
    if (echangeable(p.id, x) && p.or >= REGLES.echange && partie.tour >= p.action) {
      p.or -= REGLES.echange;
      p.action = reposer(p);
      echanger(p.id, x);
      annoncer('echange', { p: p.id, to: x });
    }
  }

  function finirMiniJeu(p) {
    if (p.sorte === HUMAIN && partie.tour >= p.prochainJeu) {
      p.jeux++;
      p.prochainJeu = partie.tour + REGLES.jeu.attente;
      annoncer('jeu', { p: p.id });
    }
  }

  function nettoyer(p, x, y) {
    if (!estPourcent(x) || !estCase(y) || partie.nettoyages.some((e) => e.p === p.id)) {
      return;
    }
    const l = traces(p.id, y);
    const n = Math.floor((p.troupes * x) / 100);
    if (l.length && n >= 100) {
      p.troupes -= n;
      partie.nettoyages.push({ p: p.id, troupes: n, l, k: 0 });
    }
  }

  function effrayer(p, x) {
    const q = pays[x];
    if (!estPays(x) || q.sorte !== HUMAIN || !q.vivant || q.absent || (x === p.id && !p.testeur)) {
      return;
    }
    const gratuit = p.libre > 0 || p.testeur;
    if (!(p.libre > 0) && (partie.tour < p.action || (!gratuit && p.ressources[DIAMANT] < REGLES.screamer))) {
      return;
    }
    if (!gratuit) {
      p.ressources[DIAMANT] -= REGLES.screamer;
    }
    servir(p);
    annoncer('screamer', { a: p.id, b: x, k: tirer(MONSTRES.length) });
  }

  function jeterSort(p, x, y) {
    if (!entierEntre(x, 0, SORTS.length - 1)) {
      return;
    }
    const sort = SORTS[x];
    const prix = sort.prix(p);
    const monnaie = sort.res ?? MAGIE;
    if (prix === undefined || p.ressources[monnaie] < prix) {
      return;
    }
    const payer = () => (p.ressources[monnaie] -= prix);
    if (sort.pays) {
      if (empoisonnable(p.id, y)) {
        payer();
        const q = pays[y];
        q.poison = partie.tour + REGLES.poison.duree;
        if (q.sorte !== HUMAIN) {
          q.relations[p.id] = -100;
        }
        annoncer('poison', { p: p.id, to: y });
      }
    } else if (sort.laser) {
      if (entierEntre(y, 0, LARGEUR - 1)) {
        payer();
        partie.lasers.push({ p: p.id, x: y, l: 0, t: 0 });
        annoncer('laser', { p: p.id, x: y });
      }
    } else if (sort.cible) {
      if (envoyable(p.id, y)) {
        payer();
        pays[y].dimFin = partie.tour + REGLES.dimension.duree;
        pays[y].dimPar = p.id;
        annoncer('dimension', { p: p.id, to: y });
      }
    } else if (sort.bat) {
      const place = estCase(y) ? placer(p, sort.bat, y) : { non: 1 };
      if (!place.non) {
        payer();
        batir(p, sort.bat, place);
      }
    } else {
      payer();
      sort.effet(partie, p);
      annoncer('sort', { p: p.id, x });
    }
  }

  function maudire(p, x, y) {
    if (!estPays(x) || !entierEntre(y, 1, 1e6) || !maudissable(p.id, x)) {
      return;
    }
    const q = pays[x];
    const reste = quota(q);
    const n = Math.min(y, p.ressources[MAGIE], Math.ceil(reste / REGLES.malediction));
    if (n > 0) {
      const k = Math.min(reste, n * REGLES.malediction);
      p.ressources[MAGIE] -= n;
      q.troupes -= k;
      q.relations[p.id] = Math.max(-100, q.relations[p.id] - 10);
      annoncer('maudit', { p: p.id, to: x, n, troupes: k });
    }
  }

  function casserAutel(p) {
    const l = partie.batiments.filter((s) => s.type === AUTEL && s.proprio === p.id);
    for (const s of l) {
      detruire(s);
    }
    if (l.length) {
      annoncer('casse', { p: p.id, c: l[0].c });
    }
  }

  function deplacerNavire(p, x, y) {
    if (!estCase(y) || !mer[y]) {
      return;
    }
    const n = partie.navires.find((n) => n.id === x && n.proprio === p.id);
    const ch = n && chemin(y, (i) => i === n.c);
    if (ch) {
      n.ch = ch;
      n.k = 0;
      n.ronde = y;
    }
  }

  // Ce que fait chaque ordre une fois la partie lancée. Tout est vérifié ici : un ordre vient d'un autre ordinateur
  const EXECUTER = {
    [ORDRE.ATTAQUER](p, x, y) {
      const possible = entierEntre(x, 0, nbPays - 1) && estPourcent(y) && x !== p.id;
      if (possible && !allies(p.id, x) && touche(p.id, x)) {
        attaquer(p.id, x, (p.troupes * y) / 100);
      }
    },
    [ORDRE.DEBARQUER](p, x, y) {
      if (estCase(x) && estPourcent(y) && terre[x]) {
        debarquer(p.id, x, y);
      }
    },
    [ORDRE.CONSTRUIRE](p, x, y) {
      if (entierEntre(x, 0, 9) && estCase(y)) {
        construire(p, x, y);
      }
    },
    [ORDRE.DEMANDER_ALLIANCE](p, x) {
      if (estPays(x)) {
        demander(p.id, x);
      }
    },
    [ORDRE.REPONDRE_ALLIANCE]: repondreAlliance,
    [ORDRE.TRAHIR](p, x) {
      if (estPays(x)) {
        trahir(p.id, x);
      }
    },
    [ORDRE.RAPPELER]: rappeler,
    [ORDRE.DONNER_TROUPES]: (p, x, y) => donner(p, x, y, 'troupes'),
    [ORDRE.DONNER_OR]: (p, x, y) => donner(p, x, y, 'or'),
    [ORDRE.AGIR]: agir,
    [ORDRE.DEPLACER_NAVIRE]: deplacerNavire,
    [ORDRE.COUVRIR](p, x, y) {
      if ([FER, DIAMANT, NETHERITE].includes(x) && estCase(y)) {
        couvrir(p, x, y);
      }
    },
    [ORDRE.FORCER_ALLIANCE](p, x) {
      if (estPays(x) && p.ressources[EMERAUDE] > 0 && pays[x].vivant && !allies(p.id, x)) {
        p.ressources[EMERAUDE]--;
        allier(p.id, x, 1);
      }
    },
    [ORDRE.EFFRAYER]: effrayer,
    [ORDRE.JETER_SORT]: jeterSort,
    [ORDRE.MAUDIRE]: maudire,
    [ORDRE.CASSER_AUTEL]: casserAutel,
    [ORDRE.CHANGER_DE_PAYS]: changerDePays,
    [ORDRE.NETTOYER]: nettoyer,
    [ORDRE.FINIR_MINI_JEU]: finirMiniJeu,
  };

  function ordre(siege, t, x, y, z) {
    const p = pays[siege];
    // ces deux-là valent aussi pour un joueur mort
    if (t === ORDRE.REVENIR) {
      if (peutRevenir(p)) {
        revenir(p);
      }
      return;
    }
    if (t === ORDRE.TESTER) {
      return utiliserOutil(p, x, y, z);
    }
    if (!p || (!p.vivant && partie.phase)) {
      return;
    }
    if (t === ORDRE.DEPART) {
      return choisirDepart(p, x);
    }
    if (t === ORDRE.ABSENCE) {
      return noterAbsence(p, x);
    }
    if (partie.phase === 1 && Object.hasOwn(EXECUTER, t)) {
      EXECUTER[t](p, x, y);
    }
  }
  exposer(jeu, { ordre });
}
