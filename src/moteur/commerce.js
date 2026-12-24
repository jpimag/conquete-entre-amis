// Cargos, trains et navires de guerre
import { REGLES, PORT, USINE, VILLE } from '../regles/index.js';
import { LARGEUR, NB_CASES, elan, foule, distance2, distance } from './carte.js';

export function installerCommerce(jeu) {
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
    estTraitre,
    attaquer,
    chemin,
    eau,
  } = jeu;

  /* --- commerce, trains, navires --- */
  const routes = new Map();
  function route(a, b) {
    const k = a < b ? a * NB_CASES + b : b * NB_CASES + a;
    let r = routes.get(k);
    if (r === undefined) {
      const A = eau(Math.min(a, b));
      const B = eau(Math.max(a, b));
      r = chemin(B, (i) => i === A);
      routes.set(k, r);
    }
    return r && (a < b ? r : [...r].reverse());
  }
  // deux pays font affaire s'ils ne se battent pas et si aucun n'est traître
  function negocie(a, b) {
    return (
      !estTraitre(pays[a]) &&
      !estTraitre(pays[b]) &&
      !partie.attaques.some((x) => (x.f === a && x.to === b) || (x.f === b && x.to === a))
    );
  }
  // or d'un trajet : on compte les cases du vrai jeu, deux fois plus petites que les nôtres et sans diagonale
  function fret(ch) {
    const C = REGLES.commerce;
    let d = 0;
    for (let k = 1; k < ch.length; k++) {
      const e = Math.abs(ch[k] - ch[k - 1]);
      d += e === 1 || e === LARGEUR ? 2 : 4;
    }
    return Math.round(C.plein / (1 + Math.exp(-0.03 * (d - C.portee))) + C.case * d);
  }
  // un cargo toutes les 12 s environ par niveau de port, 8 s pour le premier. Chaque essai raté augmente les chances du suivant
  function chargerCargo(s) {
    const b = elan(pays[s.proprio].nbBatiments[PORT]);
    const f = foule(partie.cargos.length, 165, 25, 400, 50);
    for (let k = 0; k < s.niv; k++) {
      if (tirer(Math.max(1, Math.floor(100 / (b * b) / ((s.rate || 0) + 1) / f))) === 0) {
        s.rate = 0;
        return true;
      }
      s.rate = (s.rate || 0) + 1;
    }
    return false;
  }
  function naviguer(s) {
    const loin = (t) =>
      Math.abs((t.c % LARGEUR) - (s.c % LARGEUR)) + Math.abs(((t.c / LARGEUR) | 0) - ((s.c / LARGEUR) | 0));
    const amis = new Map();
    const ok = (t) => {
      let v = amis.get(t.proprio);
      if (v === undefined) {
        v = negocie(s.proprio, t.proprio);
        amis.set(t.proprio, v);
      }
      return v;
    };
    const l = partie.batiments
      .filter((t) => t.type === PORT && t.proprio !== s.proprio && t.pret <= partie.tour && ok(t))
      .sort((a, b) => loin(a) - loin(b) || a.id - b.id);
    const pres = Math.min(l.length, Math.max(4, l.length / 3));
    const poids = l.map(
      (t, i) =>
        t.niv * (1 + (loin(t) >= 150 ? (i < pres ? 1 : 0) + (allies(s.proprio, t.proprio) ? 1 : 0) : 0)),
    );
    let r = tirer(poids.reduce((a, b) => a + b, 0) || 1);
    for (let i = 0; i < l.length; i++) {
      if (r < poids[i]) {
        const ch = route(s.c, l[i].c);
        if (ch && ch.length > 2) {
          partie.cargos.push({ id: jeu.ids++, proprio: s.proprio, to: l[i].proprio, ch, k: 0, or: fret(ch) });
        }
        return;
      }
      r -= poids[i];
    }
  }
  // un train toutes les 11 s pour la première usine, un peu moins vite pour chaque niveau de plus
  function chargerTrain(s) {
    const n = pays[s.proprio].nbBatiments[USINE];
    const t = Math.max(
      1,
      Math.floor(((n + 20) * 165) / 21 / (foule(partie.trains.length * 7, 560, 100, 900, 150) * elan(n))),
    );
    for (let k = 0; k < s.niv; k++) {
      if (tirer(t) === 0) {
        return true;
      }
    }
    return false;
  }
  // il va vers une ville ou un port au hasard, en s'arrêtant à toutes les gares sur le chemin
  const rails = new Map();
  function voie(a, b) {
    const k = a < b ? a * NB_CASES + b : b * NB_CASES + a;
    let r = rails.get(k);
    if (r === undefined) {
      r = plat(Math.min(a, b), Math.max(a, b));
      rails.set(k, r);
    }
    return r;
  }
  function partir(s) {
    const T = REGLES.train;
    const amis = new Map();
    const ok = (t) => {
      if (t.proprio === s.proprio) {
        return true;
      }
      let v = amis.get(t.proprio);
      if (v === undefined) {
        v = negocie(s.proprio, t.proprio);
        amis.set(t.proprio, v);
      }
      return v;
    };
    const l = partie.batiments.filter(
      (t) =>
        (t.type === VILLE || t.type === PORT) &&
        t.pret <= partie.tour &&
        distance2(t.c, s.c) <= T.trajet ** 2 &&
        ok(t),
    );
    const buts = l.map((t) => t.c);
    for (let e = 0; e < 6 && buts.length; e++) {
      const but = buts.splice(tirer(buts.length), 1)[0];
      const r = [];
      let c = s.c;
      while (c !== but) {
        let b = -1;
        let m = T.rails ** 2 + 1;
        const reste = distance2(c, but);
        for (const t of l) {
          const d = distance2(t.c, c);
          if (t.c !== c && d < m && distance2(t.c, but) < reste && voie(c, t.c)) {
            m = d;
            b = t.c;
          }
        }
        if (b < 0) {
          break;
        }
        r.push(b);
        c = b;
      }
      if (r.length) {
        s.train = partie.tour + 10;
        partie.trains.push({
          proprio: s.proprio,
          a: s.c,
          b: r[0],
          l: r.slice(1),
          n: 0,
          t0: partie.tour,
          fin: partie.tour + Math.ceil(distance(s.c, r[0])),
        });
        return;
      }
    }
  }
  function marine() {
    for (const b of partie.bateaux) {
      b.k += b.retour ? -0.75 : 0.75;
      if (b.retour && b.k <= 0) {
        pays[b.f].troupes += b.troupes;
        b.fin = 1;
        continue;
      }
      if (b.k >= b.ch.length - 1) {
        b.fin = 1;
        const to = proprio[b.dst];
        // la plage a été rasée
        if (!terre[b.dst]) {
          pays[b.f].troupes += b.troupes;
          continue;
        }
        if (allies(b.f, to) && to) {
          pays[b.f].troupes += b.troupes;
          continue;
        }
        prendre(b.dst, b.f);
        attaquer(b.f, to, b.troupes, b.dst);
      }
    }
    partie.bateaux = partie.bateaux.filter((b) => !b.fin);
    for (const s of partie.batiments) {
      if (s.pret > partie.tour) {
        continue;
      }
      if (s.type === PORT) {
        if ((partie.tour + s.id * 7) % 10 === 0 && chargerCargo(s)) {
          naviguer(s);
        }
      } else if (s.type === USINE && partie.tour >= (s.train || 0) && chargerTrain(s)) {
        partir(s);
      }
    }
    for (const t of partie.trains) {
      if (partie.tour < t.fin) {
        continue;
      }
      const g = partie.batiments.find((s) => s.c === t.b && (s.type === VILLE || s.type === PORT));
      t.ok = 1;
      if (!g || !pays[t.proprio].vivant) {
        continue;
      }
      const T = REGLES.train;
      const or = Math.max(
        T.mini,
        (g.proprio === t.proprio ? T.moi : pays[t.proprio].allies.has(g.proprio) ? T.allie : T.autre) -
          5000 * Math.max(0, t.n - 9),
      );
      t.n++;
      annoncer('train', { p: t.proprio, or: gagner(t.proprio, or), c: t.b });
      if (g.proprio !== t.proprio) {
        annoncer('train', { p: g.proprio, or: gagner(g.proprio, or), c: t.b });
      }
      if (t.l.length) {
        t.ok = 0;
        t.a = t.b;
        t.b = t.l.shift();
        t.t0 = partie.tour;
        t.fin = partie.tour + Math.ceil(distance(t.a, t.b));
      }
    }
    partie.trains = partie.trains.filter((t) => !t.ok);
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
    for (const n of partie.navires) {
      if (n.ch) {
        n.k += 0.6;
        if (n.k >= n.ch.length - 1) {
          n.c = n.ch[n.ch.length - 1];
          n.ch = null;
        } else {
          n.c = n.ch[n.k | 0];
        }
      } else if ((partie.tour + n.id) % 25 === 0) {
        const c = n.ronde + tirer(31) - 15 + (tirer(31) - 15) * LARGEUR;
        if (c >= 0 && c < NB_CASES && mer[c] && Math.abs((c % LARGEUR) - (n.ronde % LARGEUR)) < 20) {
          const ch = chemin(c, (i) => i === n.c, 6000);
          if (ch) {
            n.ch = ch;
            n.k = 0;
          }
        }
      }
      if (
        (partie.tour + n.id) % 50 === 0 &&
        n.pv < 1000 &&
        partie.batiments.some((s) => s.type === PORT && s.proprio === n.proprio && distance2(s.c, n.c) < 900)
      ) {
        n.pv = Math.min(1000, n.pv + 100);
      }
      if ((partie.tour + n.id) % 3) {
        continue;
      }
      const ou = (b) => b.ch[Math.min(b.ch.length - 1, Math.max(0, b.k | 0))];
      for (const b of partie.cargos) {
        if (
          !b.fin &&
          b.proprio !== n.proprio &&
          b.to !== n.proprio &&
          !allies(b.proprio, n.proprio) &&
          !b.pris &&
          distance2(ou(b), n.c) < 240
        ) {
          b.fin = 1;
          const g = gagner(n.proprio, b.or);
          pays[b.proprio].relations[n.proprio] = Math.max(-100, pays[b.proprio].relations[n.proprio] - 4);
          annoncer('capture', { p: n.proprio, to: b.proprio, or: g, c: n.c });
          break;
        }
      }
      if (n.cd > partie.tour) {
        continue;
      }
      const cb = partie.bateaux.find((b) => !b.fin && !allies(b.f, n.proprio) && distance2(ou(b), n.c) < 900);
      if (cb) {
        cb.fin = 1;
        n.cd = partie.tour + 20;
        annoncer('coule', { p: n.proprio, to: cb.f, a: n.c, c: ou(cb), troupes: cb.troupes });
        continue;
      }
      const e = partie.navires.find(
        (e) => e.pv > 0 && !allies(e.proprio, n.proprio) && distance2(e.c, n.c) < 900,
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
    partie.navires = partie.navires.filter((n) => n.pv > 0);
    partie.cargos = partie.cargos.filter((b) => !b.fin);
    partie.bateaux = partie.bateaux.filter((b) => !b.fin);
  }
  function plat(a, b) {
    const D = Math.ceil(distance(a, b) / 3);
    const ax = a % LARGEUR;
    const ay = (a / LARGEUR) | 0;
    const bx = b % LARGEUR;
    const by = (b / LARGEUR) | 0;
    for (let k = 1; k < D; k++) {
      if (!terre[Math.round(ay + ((by - ay) * k) / D) * LARGEUR + Math.round(ax + ((bx - ax) * k) / D)]) {
        return false;
      }
    }
    return true;
  }
  Object.assign(jeu, { routes, fret, rails, marine });
}
