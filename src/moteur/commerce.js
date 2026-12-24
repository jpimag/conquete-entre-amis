// Cargos, trains et navires de guerre
import { R, PORT, USINE, VILLE } from '../regles/index.js';
import { W, N, elan, foule, d2, dist } from './carte.js';

export function installerCommerce(jeu) {
  const { S, terre, mer, o, P, de, ev, prendre, gagner, allies, estTraitre, attaquer, chemin, eau } = jeu;

  /* --- commerce, trains, navires --- */
  const routes = new Map();
  function route(a, b) {
    const k = a < b ? a * N + b : b * N + a;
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
      !estTraitre(P[a]) &&
      !estTraitre(P[b]) &&
      !S.att.some((x) => (x.f === a && x.to === b) || (x.f === b && x.to === a))
    );
  }
  // or d'un trajet : on compte les cases du vrai jeu, deux fois plus petites que les nôtres et sans diagonale
  function fret(ch) {
    const C = R.commerce;
    let d = 0;
    for (let k = 1; k < ch.length; k++) {
      const e = Math.abs(ch[k] - ch[k - 1]);
      d += e === 1 || e === W ? 2 : 4;
    }
    return Math.round(C.plein / (1 + Math.exp(-0.03 * (d - C.portee))) + C.case * d);
  }
  // un cargo toutes les 12 s environ par niveau de port, 8 s pour le premier. Chaque essai raté augmente les chances du suivant
  function chargerCargo(s) {
    const b = elan(P[s.o].nb[PORT]);
    const f = foule(S.com.length, 165, 25, 400, 50);
    for (let k = 0; k < s.niv; k++) {
      if (de(Math.max(1, Math.floor(100 / (b * b) / ((s.rate || 0) + 1) / f))) === 0) {
        s.rate = 0;
        return true;
      }
      s.rate = (s.rate || 0) + 1;
    }
    return false;
  }
  function naviguer(s) {
    const loin = (t) => Math.abs((t.c % W) - (s.c % W)) + Math.abs(((t.c / W) | 0) - ((s.c / W) | 0));
    const amis = new Map();
    const ok = (t) => {
      let v = amis.get(t.o);
      if (v === undefined) {
        v = negocie(s.o, t.o);
        amis.set(t.o, v);
      }
      return v;
    };
    const l = S.bat
      .filter((t) => t.type === PORT && t.o !== s.o && t.pret <= S.tour && ok(t))
      .sort((a, b) => loin(a) - loin(b) || a.id - b.id);
    const pres = Math.min(l.length, Math.max(4, l.length / 3));
    const poids = l.map(
      (t, i) => t.niv * (1 + (loin(t) >= 150 ? (i < pres ? 1 : 0) + (allies(s.o, t.o) ? 1 : 0) : 0)),
    );
    let r = de(poids.reduce((a, b) => a + b, 0) || 1);
    for (let i = 0; i < l.length; i++) {
      if (r < poids[i]) {
        const ch = route(s.c, l[i].c);
        if (ch && ch.length > 2) {
          S.com.push({ id: jeu.ids++, o: s.o, to: l[i].o, ch, k: 0, or: fret(ch) });
        }
        return;
      }
      r -= poids[i];
    }
  }
  // un train toutes les 11 s pour la première usine, un peu moins vite pour chaque niveau de plus
  function chargerTrain(s) {
    const n = P[s.o].nb[USINE];
    const t = Math.max(
      1,
      Math.floor(((n + 20) * 165) / 21 / (foule(S.trains.length * 7, 560, 100, 900, 150) * elan(n))),
    );
    for (let k = 0; k < s.niv; k++) {
      if (de(t) === 0) {
        return true;
      }
    }
    return false;
  }
  // il va vers une ville ou un port au hasard, en s'arrêtant à toutes les gares sur le chemin
  const rails = new Map();
  function voie(a, b) {
    const k = a < b ? a * N + b : b * N + a;
    let r = rails.get(k);
    if (r === undefined) {
      r = plat(Math.min(a, b), Math.max(a, b));
      rails.set(k, r);
    }
    return r;
  }
  function partir(s) {
    const T = R.train;
    const amis = new Map();
    const ok = (t) => {
      if (t.o === s.o) {
        return true;
      }
      let v = amis.get(t.o);
      if (v === undefined) {
        v = negocie(s.o, t.o);
        amis.set(t.o, v);
      }
      return v;
    };
    const l = S.bat.filter(
      (t) =>
        (t.type === VILLE || t.type === PORT) && t.pret <= S.tour && d2(t.c, s.c) <= T.trajet ** 2 && ok(t),
    );
    const buts = l.map((t) => t.c);
    for (let e = 0; e < 6 && buts.length; e++) {
      const but = buts.splice(de(buts.length), 1)[0];
      const r = [];
      let c = s.c;
      while (c !== but) {
        let b = -1;
        let m = T.rails ** 2 + 1;
        const reste = d2(c, but);
        for (const t of l) {
          const d = d2(t.c, c);
          if (t.c !== c && d < m && d2(t.c, but) < reste && voie(c, t.c)) {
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
        s.train = S.tour + 10;
        S.trains.push({
          o: s.o,
          a: s.c,
          b: r[0],
          l: r.slice(1),
          n: 0,
          t0: S.tour,
          fin: S.tour + Math.ceil(dist(s.c, r[0])),
        });
        return;
      }
    }
  }
  function marine() {
    for (const b of S.bato) {
      b.k += b.retour ? -0.75 : 0.75;
      if (b.retour && b.k <= 0) {
        P[b.f].tr += b.tr;
        b.fin = 1;
        continue;
      }
      if (b.k >= b.ch.length - 1) {
        b.fin = 1;
        const to = o[b.dst];
        // la plage a été rasée
        if (!terre[b.dst]) {
          P[b.f].tr += b.tr;
          continue;
        }
        if (allies(b.f, to) && to) {
          P[b.f].tr += b.tr;
          continue;
        }
        prendre(b.dst, b.f);
        attaquer(b.f, to, b.tr, b.dst);
      }
    }
    S.bato = S.bato.filter((b) => !b.fin);
    for (const s of S.bat) {
      if (s.pret > S.tour) {
        continue;
      }
      if (s.type === PORT) {
        if ((S.tour + s.id * 7) % 10 === 0 && chargerCargo(s)) {
          naviguer(s);
        }
      } else if (s.type === USINE && S.tour >= (s.train || 0) && chargerTrain(s)) {
        partir(s);
      }
    }
    for (const t of S.trains) {
      if (S.tour < t.fin) {
        continue;
      }
      const g = S.bat.find((s) => s.c === t.b && (s.type === VILLE || s.type === PORT));
      t.ok = 1;
      if (!g || !P[t.o].vivant) {
        continue;
      }
      const T = R.train;
      const or = Math.max(
        T.mini,
        (g.o === t.o ? T.moi : P[t.o].ally.has(g.o) ? T.allie : T.autre) - 5000 * Math.max(0, t.n - 9),
      );
      t.n++;
      ev('train', { p: t.o, or: gagner(t.o, or), c: t.b });
      if (g.o !== t.o) {
        ev('train', { p: g.o, or: gagner(g.o, or), c: t.b });
      }
      if (t.l.length) {
        t.ok = 0;
        t.a = t.b;
        t.b = t.l.shift();
        t.t0 = S.tour;
        t.fin = S.tour + Math.ceil(dist(t.a, t.b));
      }
    }
    S.trains = S.trains.filter((t) => !t.ok);
    for (const b of S.com) {
      b.k += 1;
      if (b.k >= b.ch.length - 1) {
        b.fin = 1;
        ev('commerce', { p: b.o, to: b.to, or: gagner(b.o, b.or), or2: gagner(b.to, b.or) });
      }
    }
    for (const n of S.nav) {
      if (n.ch) {
        n.k += 0.6;
        if (n.k >= n.ch.length - 1) {
          n.c = n.ch[n.ch.length - 1];
          n.ch = null;
        } else {
          n.c = n.ch[n.k | 0];
        }
      } else if ((S.tour + n.id) % 25 === 0) {
        const c = n.ronde + de(31) - 15 + (de(31) - 15) * W;
        if (c >= 0 && c < N && mer[c] && Math.abs((c % W) - (n.ronde % W)) < 20) {
          const ch = chemin(c, (i) => i === n.c, 6000);
          if (ch) {
            n.ch = ch;
            n.k = 0;
          }
        }
      }
      if (
        (S.tour + n.id) % 50 === 0 &&
        n.pv < 1000 &&
        S.bat.some((s) => s.type === PORT && s.o === n.o && d2(s.c, n.c) < 900)
      ) {
        n.pv = Math.min(1000, n.pv + 100);
      }
      if ((S.tour + n.id) % 3) {
        continue;
      }
      const ou = (b) => b.ch[Math.min(b.ch.length - 1, Math.max(0, b.k | 0))];
      for (const b of S.com) {
        if (!b.fin && b.o !== n.o && b.to !== n.o && !allies(b.o, n.o) && !b.pris && d2(ou(b), n.c) < 240) {
          b.fin = 1;
          const g = gagner(n.o, b.or);
          P[b.o].rel[n.o] = Math.max(-100, P[b.o].rel[n.o] - 4);
          ev('capture', { p: n.o, to: b.o, or: g, c: n.c });
          break;
        }
      }
      if (n.cd > S.tour) {
        continue;
      }
      const cb = S.bato.find((b) => !b.fin && !allies(b.f, n.o) && d2(ou(b), n.c) < 900);
      if (cb) {
        cb.fin = 1;
        n.cd = S.tour + 20;
        ev('coule', { p: n.o, to: cb.f, a: n.c, c: ou(cb), tr: cb.tr });
        continue;
      }
      const e = S.nav.find((e) => e.pv > 0 && !allies(e.o, n.o) && d2(e.c, n.c) < 900);
      if (e) {
        e.pv -= 200 + de(120);
        n.cd = S.tour + 20;
        ev('tir', { a: n.c, c: e.c });
        if (e.pv <= 0) {
          ev('navire', { p: n.o, to: e.o });
        }
      }
    }
    S.nav = S.nav.filter((n) => n.pv > 0);
    S.com = S.com.filter((b) => !b.fin);
    S.bato = S.bato.filter((b) => !b.fin);
  }
  function plat(a, b) {
    const D = Math.ceil(dist(a, b) / 3);
    const ax = a % W;
    const ay = (a / W) | 0;
    const bx = b % W;
    const by = (b / W) | 0;
    for (let k = 1; k < D; k++) {
      if (!terre[Math.round(ay + ((by - ay) * k) / D) * W + Math.round(ax + ((bx - ax) * k) / D)]) {
        return false;
      }
    }
    return true;
  }
  Object.assign(jeu, { routes, fret, rails, marine });
}
