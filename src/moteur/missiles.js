// Missiles : trajectoires, antimissiles, explosions
import { BATIMENTS, SAM, MIRV, REGLES, ATOME, HYDRO } from '../regles/index.js';
import { LARGEUR, distance2, couvre } from './carte.js';
import { exposer } from './exposer.js';

export function installerMissiles(jeu) {
  const {
    equipe,
    partie,
    terre,
    proprio,
    pays,
    alea,
    tirer,
    batimentSur,
    annoncer,
    COUCHES,
    prendre,
    detruire,
    max,
    allies,
    trahir,
  } = jeu;

  /* --- missiles --- */
  function souffle(c, r1, r2, par_, compte, force) {
    // force : 1 = bombe A, 2 = bombe H et MIRV
    const tient = (i) =>
      (partie.minerais[i] && COUCHES[partie.minerais[i]].bombe >= force) ||
      (proprio[i] && pays[proprio[i]].blinde);
    jeu.cause = 'bombe';
    jeu.tueur = par_;
    couvre(c, r2 * r2, (i, d) => {
      if (!terre[i] || (d > r1 * r1 && alea() < 0.5) || tient(i)) {
        return;
      }
      const a = proprio[i];
      if (a) {
        compte.set(a, (compte.get(a) || 0) + 1);
      }
      if (!partie.radio[i]) {
        partie.radio[i] = 1;
        partie.nbRadio++;
        partie.casesModifiees.push(i);
      }
      if (a) {
        prendre(i, 0);
      }
    });
    for (const s of partie.batiments.filter((s) => distance2(s.c, c) <= r2 * r2 && !tient(s.c))) {
      prendre(s.c, 0);
      if (batimentSur.has(s.c)) {
        detruire(s);
      }
    }
    jeu.cause = '';
    jeu.tueur = 0;
    partie.navires = partie.navires.filter((n) => distance2(n.c, c) > r2 * r2);
    partie.bateaux = partie.bateaux.filter(
      (b) => distance2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2,
    );
    partie.cargos = partie.cargos.filter(
      (b) => distance2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2,
    );
  }
  // 35 cases au niveau 1, de plus en plus loin, jamais plus de 75
  function portee(s) {
    return 75 - 240 / (s.niv + 5);
  }
  // Bombe A ou H. Un antimissile prêt à portée l'arrête
  function exploserBombe(m, compte) {
    const [r1, r2] = BATIMENTS[m.type].rayon;
    const garde = partie.batiments.find(
      (s) =>
        s.type === SAM &&
        s.pret <= partie.tour &&
        s.cd <= partie.tour &&
        !allies(s.proprio, m.proprio) &&
        distance2(s.c, m.c) <= portee(s) ** 2,
    );
    if (garde) {
      garde.cd = partie.tour + Math.ceil(REGLES.sam.recharge / garde.niv);
      annoncer('abattu', { p: m.proprio, to: garde.proprio, c: m.c });
      return;
    }
    souffle(m.c, r1, r2, m.proprio, compte, m.type === ATOME ? 1 : 2);
    annoncer('boum', { c: m.c, r: r2, p: m.proprio });
  }
  // MIRV : 90 ogives au hasard sur le pays visé. Chaque antimissile en arrête 12 par niveau
  function exploserMirv(m, compte) {
    const q = pays[m.to];
    if (!q || !q.vivant) {
      return;
    }
    const [r1, r2] = BATIMENTS[m.type].rayon;
    const [gauche, haut, droite, bas] = q.cadre;
    const sams = partie.batiments.filter(
      (s) => s.type === SAM && s.proprio === m.to && s.pret <= partie.tour,
    );
    const arretees = new Map();
    let ogives = 0;
    for (let essais = 0; ogives < 90 && essais < 4000 && q.vivant; essais++) {
      const c = (haut + tirer(bas - haut + 1)) * LARGEUR + gauche + tirer(droite - gauche + 1);
      if (proprio[c] !== m.to) {
        continue;
      }
      ogives++;
      const s = sams.find((s) => distance2(s.c, c) <= portee(s) ** 2 && (arretees.get(s) || 0) < 12 * s.niv);
      if (s) {
        arretees.set(s, (arretees.get(s) || 0) + 1);
        continue;
      }
      souffle(c, r1, r2, m.proprio, compte, 2);
      annoncer('boum', { c, r: r2, p: m.proprio });
    }
  }

  // Chaque case touchée tue 5 fois sa part de troupes ; une ogive de MIRV en tue bien plus, tant qu'il en
  // reste plus de 3 % du maximum. n : cases touchées sur les `avant` que le pays avait
  function survivants(type, troupes, q, n, avant) {
    if (type !== MIRV) {
      const x = Math.max(0, 1 - n / avant);
      return Math.floor(troupes * x * x * x * x * x);
    }
    const M = max(q);
    for (let i = n * REGLES.echelle; i > 0 && troupes > 0.03 * M; i--) {
      troupes -= 500 * (1 - Math.exp((-2 * (troupes - 0.03 * M)) / M));
    }
    return Math.floor(troupes);
  }

  function explose(m) {
    const avant = pays.map((p) => (p ? p.cases : 0));
    const compte = new Map(); // pays -> cases touchées
    if (m.type === MIRV) {
      exploserMirv(m, compte);
    } else {
      exploserBombe(m, compte);
    }
    for (const [a, n] of compte) {
      const q = pays[a];
      const reste = (troupes) => survivants(m.type, troupes, q, n, avant[a]);
      if (q.vivant) {
        q.troupes = reste(q.troupes);
      }
      for (const e of [...partie.attaques, ...partie.bateaux]) {
        if (e.f === a) {
          e.troupes = reste(e.troupes);
        }
      }
      if (a !== m.proprio) {
        q.relations[m.proprio] = -100;
        if (allies(a, m.proprio) && !equipe && n > (m.type === HYDRO ? 250 : 37)) {
          trahir(m.proprio, a);
        }
      }
    }
  }
  exposer(jeu, { portee, explose });
}
