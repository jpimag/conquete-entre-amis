// Tout ce qui avance tour après tour : débarquements, trains, cargos et navires de guerre
import { REGLES, PORT, USINE, VILLE } from '../regles/index.js';
import { LARGEUR, NB_CASES, distance2, distance } from './carte.js';
import { exposer } from './exposer.js';

export function installerFlotte(jeu) {
  const {
    partie,
    terre,
    mer,
    proprio,
    pays,
    tirer,
    annoncer,
    prendre,
    gagner,
    allies,
    attaquer,
    chemin,
    chargerCargo,
    envoyerCargo,
    chargerTrain,
    envoyerTrain,
  } = jeu;

  const PV = 1000; // d'un navire neuf
  const VUE2 = 900; // portée d'un navire, au carré
  // case où se trouve un bateau qui suit son chemin
  const position = (b) => b.ch[Math.min(b.ch.length - 1, Math.max(0, b.k | 0))];

  function debarquements() {
    for (const b of partie.bateaux) {
      b.k += b.retour ? -0.75 : 0.75;
      if (b.retour && b.k <= 0) {
        pays[b.f].troupes += b.troupes;
        b.fin = 1;
      } else if (b.k >= b.ch.length - 1) {
        b.fin = 1;
        const to = proprio[b.dst];
        // la plage a été rasée, ou elle est à un ami : les troupes rentrent
        if (!terre[b.dst] || (to && allies(b.f, to))) {
          pays[b.f].troupes += b.troupes;
        } else {
          prendre(b.dst, b.f);
          attaquer(b.f, to, b.troupes, b.dst);
        }
      }
    }
    partie.bateaux = partie.bateaux.filter((b) => !b.fin);
  }

  function portsEtUsines() {
    for (const s of partie.batiments) {
      if (s.pret > partie.tour) {
        continue;
      }
      if (s.type === PORT) {
        if ((partie.tour + s.id * 7) % 10 === 0 && chargerCargo(s)) {
          envoyerCargo(s);
        }
      } else if (s.type === USINE && partie.tour >= (s.train || 0) && chargerTrain(s)) {
        envoyerTrain(s);
      }
    }
  }

  // Or d'un arrêt : moins chez soi que chez un allié, et de moins en moins après 9 gares
  function orDeGare(t, gare) {
    const R = REGLES.train;
    let or = R.autre;
    if (gare.proprio === t.proprio) {
      or = R.moi;
    } else if (pays[t.proprio].allies.has(gare.proprio)) {
      or = R.allie;
    }
    return Math.max(R.mini, or - 5000 * Math.max(0, t.n - 9));
  }
  function trains() {
    for (const t of partie.trains) {
      if (partie.tour < t.fin) {
        continue;
      }
      t.ok = 1;
      const gare = partie.batiments.find((s) => s.c === t.b && (s.type === VILLE || s.type === PORT));
      if (!gare || !pays[t.proprio].vivant) {
        continue;
      }
      const or = orDeGare(t, gare);
      t.n++;
      annoncer('train', { p: t.proprio, or: gagner(t.proprio, or), c: t.b });
      if (gare.proprio !== t.proprio) {
        annoncer('train', { p: gare.proprio, or: gagner(gare.proprio, or), c: t.b });
      }
      if (t.l.length) {
        // prochain arrêt
        t.ok = 0;
        t.a = t.b;
        t.b = t.l.shift();
        t.t0 = partie.tour;
        t.fin = partie.tour + Math.ceil(distance(t.a, t.b));
      }
    }
    partie.trains = partie.trains.filter((t) => !t.ok);
  }

  function cargos() {
    for (const b of partie.cargos) {
      b.k += 1;
      if (b.k >= b.ch.length - 1) {
        b.fin = 1;
        annoncer('commerce', {
          p: b.proprio,
          to: b.to,
          or: gagner(b.proprio, b.or),
          or2: gagner(b.to, b.or),
        });
      }
    }
  }

  // --- navires de guerre ---
  function deplacer(n) {
    if (n.ch) {
      n.k += 0.6;
      if (n.k >= n.ch.length - 1) {
        n.c = n.ch[n.ch.length - 1];
        n.ch = null;
      } else {
        n.c = n.ch[n.k | 0];
      }
    } else if ((partie.tour + n.id) % 25 === 0) {
      patrouiller(n);
    }
  }
  function patrouiller(n) {
    const c = n.ronde + tirer(31) - 15 + (tirer(31) - 15) * LARGEUR;
    if (c >= 0 && c < NB_CASES && mer[c] && Math.abs((c % LARGEUR) - (n.ronde % LARGEUR)) < 20) {
      const ch = chemin(c, (i) => i === n.c, 6000);
      if (ch) {
        n.ch = ch;
        n.k = 0;
      }
    }
  }
  function reparer(n) {
    const auPort = (s) => s.type === PORT && s.proprio === n.proprio && distance2(s.c, n.c) < VUE2;
    if ((partie.tour + n.id) % 50 === 0 && n.pv < PV && partie.batiments.some(auPort)) {
      n.pv = Math.min(PV, n.pv + 100);
    }
  }
  function capturer(n) {
    const b = partie.cargos.find(
      (b) =>
        !b.fin &&
        b.proprio !== n.proprio &&
        b.to !== n.proprio &&
        !allies(b.proprio, n.proprio) &&
        distance2(position(b), n.c) < 240,
    );
    if (b) {
      b.fin = 1;
      const or = gagner(n.proprio, b.or);
      const { relations } = pays[b.proprio];
      relations[n.proprio] = Math.max(-100, relations[n.proprio] - 4);
      annoncer('capture', { p: n.proprio, to: b.proprio, or, c: n.c });
    }
  }
  function tirerSur(n) {
    if (n.cd > partie.tour) {
      return;
    }
    const b = partie.bateaux.find(
      (b) => !b.fin && !allies(b.f, n.proprio) && distance2(position(b), n.c) < VUE2,
    );
    if (b) {
      b.fin = 1;
      n.cd = partie.tour + 20;
      annoncer('coule', { p: n.proprio, to: b.f, a: n.c, c: position(b), troupes: b.troupes });
      return;
    }
    const e = partie.navires.find(
      (e) => e.pv > 0 && !allies(e.proprio, n.proprio) && distance2(e.c, n.c) < VUE2,
    );
    if (e) {
      e.pv -= 200 + tirer(120);
      n.cd = partie.tour + 20;
      annoncer('tir', { a: n.c, c: e.c });
      if (e.pv <= 0) {
        annoncer('navire', { p: n.proprio, to: e.proprio });
      }
    }
  }
  function navires() {
    for (const n of partie.navires) {
      deplacer(n);
      reparer(n);
      if ((partie.tour + n.id) % 3 === 0) {
        capturer(n);
        tirerSur(n);
      }
    }
    partie.navires = partie.navires.filter((n) => n.pv > 0);
    partie.cargos = partie.cargos.filter((b) => !b.fin);
    partie.bateaux = partie.bateaux.filter((b) => !b.fin);
  }

  function naviguer() {
    debarquements();
    portsEtUsines();
    trains();
    cargos();
    navires();
  }
  exposer(jeu, { naviguer });
}
