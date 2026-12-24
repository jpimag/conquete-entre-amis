// ===== MULTIJOUEUR =====
// Principe : on n'envoie jamais la carte, seulement les ordres (« j'attaque ici »). L'hôte leur donne
// un numéro de tour, et chaque joueur rejoue exactement la même partie chez lui.
const Net = (() => {
  const garde = (k, v, s) => {
    try {
      const b = s ? sessionStorage : localStorage;
      if (v === undefined) {
        return b.getItem(k);
      }
      if (v === null) {
        b.removeItem(k);
      } else {
        b.setItem(k, v);
      }
    } catch {
      return null;
    }
  };
  const K = garde('cq-k', undefined, 1) || Math.random().toString(36).slice(2, 10);
  garde('cq-k', K, 1);
  const N = {
    K,
    garde,
    room: null,
    net: null,
    code: '',
    hote: false,
    epoque: 0,
    cfg: { niveau: 1, tribus: 100, nations: 39, equipe: 0 },
    graine: 0,
    J: [],
    log: [],
    lu: 0,
    S: null,
    siege: 0,
    cible: 0,
    mode: 'accueil',
    vitesse: 1,
    pause: false,
    nom: 'Joueur',
    seq: 0,
    testeur: false,
    attente: [],
    rattrape: false,
    change: () => {},
    erreur: () => {},
    evts: () => {},
    songer: () => {},
    faux: null,
    fauxOrdres: [],
    tchat: () => {},
    msgs: [],
  };
  let essai = 0;
  let entree = 0;
  let perdu = 0;
  let brut = null;
  let dern = {};
  let absents = {};
  let emp = new Map();
  let refait = 0;
  let reprise = false;
  const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  N.gens = () => {
    const m = new Map();
    if (N.net) {
      for (const p of N.net.peers()) {
        const q = p.presence;
        if (q && q.g === N.code && typeof q.k === 'string' && !m.has(q.k)) {
          m.set(q.k.slice(0, 12), {
            k: q.k.slice(0, 12),
            nom: String(q.n || 'Joueur').slice(0, 14),
            test: !!q.z,
            o: Array.isArray(q.o) ? q.o : [],
            m: Array.isArray(q.m) ? q.m.slice(-3) : [],
            j: +q.j || 0,
            a: +q.a || 0,
            t: +q.t || 0,
          });
        }
      }
    }
    return [...m.values()].sort((a, b) => a.j - b.j || (a.k < b.k ? -1 : 1));
  };
  // Tchat : chacun garde ses 3 derniers messages dans sa fiche, les autres affichent ceux qu'ils n'ont pas encore vus
  let lus = new Map();
  N.parler = (t) => {
    t = t.replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!t) {
      return;
    }
    const id = Math.max(Date.now(), (N.msgs.at(-1) || [0])[0] + 1);
    N.msgs = [...N.msgs.slice(-2), [id, t]];
    if (N.net) {
      dire({ m: N.msgs });
    }
    N.tchat(N.nom, t);
  };
  const ecouter = () => {
    for (const g of N.gens()) {
      if (g.k === K) {
        continue;
      }
      const l = g.m.filter((m) => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[1] === 'string');
      const v = lus.get(g.k);
      if (v !== undefined) {
        for (const [id, t] of l) {
          if (id > v) {
            N.tchat(g.nom, t.slice(0, 100));
          }
        }
      }
      lus.set(g.k, Math.max(v || 0, ...l.map((m) => m[0])));
    }
  };
  const chef = () =>
    N.net
      ? N.net
          .peers()
          .filter((p) => p.presence.g === N.code && p.presence.s && Number.isInteger(p.presence.s.e))
          .sort((a, b) => b.presence.s.e - a.presence.s.e || (a.peer < b.peer ? -1 : 1))[0]
      : null;
  const dire = (o) =>
    N.net && N.net.presence(o).catch((e) => console.warn('salon', e && e.code, e && e.message));
  const cfgT = () => [N.cfg.niveau, N.cfg.tribus, N.cfg.nations, N.cfg.equipe];
  const cfgL = (c) =>
    Array.isArray(c) && ent(c[0], 0, 3) && ent(c[1], 0, 150) && ent(c[2], 0, 39) && ent(c[3], 0, 1)
      ? { niveau: c[0], tribus: c[1], nations: c[2], equipe: c[3] }
      : null;
  const publier = (N.publier = () => {
    if (!N.hote || !N.net) {
      return;
    }
    if (!N.S || N.mode === 'salon') {
      return dire({ s: { e: N.epoque, c: cfgT() } });
    }
    const n = N.log.length;
    const w0 = Math.max(0, n - 30);
    let a = w0;
    for (const g of N.gens()) {
      if (g.k !== K && g.a < a) {
        a = g.a;
      }
    }
    dire({
      s: {
        e: N.epoque,
        c: cfgT(),
        g: N.graine,
        J: N.J,
        t: N.S.tour,
        n,
        w: [w0, ...N.log.slice(w0)],
        r: a < w0 ? [a, ...N.log.slice(a, a + 50)] : 0,
        h: emp.der || 0,
      },
    });
  });
  N.partie = () => {
    N.faux = null;
    N.S = Moteur.creer({
      graine: N.graine,
      niveau: N.cfg.niveau,
      tribus: N.cfg.tribus,
      nations: N.cfg.nations,
      equipe: !!N.cfg.equipe,
      joueurs: N.J.map(([cle, nom, testeur]) => ({ cle, nom, testeur })),
    });
    N.lu = 0;
    emp = new Map();
    N.siege = N.J.findIndex((j) => j[0] === K) + 1;
    N.neuf = true;
  };
  const refaire = () => {
    N.partie();
    refait++;
    console.warn('resynchronisation', refait);
  };
  function tour() {
    const t = N.S.tour + 1;
    const o = [];
    while (N.lu < N.log.length && N.log[N.lu][0] <= t) {
      if (N.log[N.lu][0] < t && !N.hote) {
        refaire();
        return;
      }
      o.push(N.log[N.lu++]);
    }
    N.S.pas(o);
    if (N.faux) {
      N.faux.pas([
        ...o.filter((e) => e[1] !== N.siege),
        ...N.fauxOrdres.splice(0).map((e) => [N.faux.tour + 1, N.siege, 0, ...e]),
      ]);
      N.songer(N.faux.ev);
      if (N.faux) {
        N.faux.ev = [];
      }
    }
    if (N.S.tour % 100 === 0) {
      const h = N.S.empreinte();
      emp.set(N.S.tour, h);
      emp.der = [N.S.tour, h];
      if (emp.size > 40) {
        emp.delete(emp.keys().next().value);
      }
    }
  }
  N.ordre = (t, x = 0, y = 0, z = 0) => {
    if (!N.S || !N.siege) {
      return;
    }
    if (N.faux) {
      N.fauxOrdres.push([t, x, y, z]);
      if (t !== 5 && t !== 21) {
        return;
      }
    }
    N.seq = Math.max(N.seq + 1, 1);
    const o = [N.seq, t, x, y, z];
    N.attente.push(o);
    if (N.net && !N.hote) {
      N.attente = N.attente.slice(-14);
      dire({ o: N.attente });
    }
  };
  function ajouter(siege, o) {
    const d = dern[siege] || 0;
    if (!Array.isArray(o) || !o.every(Number.isInteger) || o.length !== 5 || o[0] <= d) {
      return;
    }
    dern[siege] = o[0];
    N.log.push([N.S.tour + 1, siege, ...o]);
  }
  function arbitrer() {
    // l'hôte range les ordres reçus
    for (const o of N.attente) {
      ajouter(N.siege, o);
    }
    N.attente = [];
    if (!N.net) {
      return;
    }
    const g = N.gens();
    N.J.forEach(([k], i) => {
      if (k === K) {
        return;
      }
      const s = i + 1;
      const q = g.find((x) => x.k === k);
      const p = N.S.P[s];
      if (!q) {
        absents[s] = absents[s] || Date.now();
        if (Date.now() - absents[s] > 10000 && !p.absent && !absents['e' + s]) {
          absents['e' + s] = 1;
          N.log.push([N.S.tour + 1, s, 0, 12, 1, 0, 0]);
        }
        return;
      }
      absents[s] = 0;
      if (p.absent && absents['e' + s] !== 2) {
        absents['e' + s] = 2;
        N.log.push([N.S.tour + 1, s, 0, 12, 0, 0, 0]);
      }
      if (!p.absent) {
        absents['e' + s] = 0;
      }
      for (const o of q.o) {
        ajouter(s, o);
      }
    });
  }
  N.entrer = async (c) => {
    N.code = c;
    N.msgs = [];
    lus = new Map();
    entree = Date.now();
    perdu = 0;
    brut = null;
    refait = 0;
    const moi = ++essai;
    try {
      N.net = await N.room.join('cq-' + c.toLowerCase());
    } catch (e) {
      N.net = N.room;
    }
    if (moi !== essai) {
      return false;
    }
    await dire({
      g: c,
      k: K,
      n: N.nom,
      z: N.testeur ? 1 : null,
      j: entree,
      m: [],
      o: [],
      a: N.log.length,
      t: 0,
      s: null,
    });
    try {
      history.replaceState(null, '', '#' + c);
    } catch {}
    return true;
  };
  N.sortir = () => {
    essai++;
    N.faux = null;
    if (N.net) {
      dire({ g: null, k: null, n: null, z: null, o: null, m: null, s: null, j: null, a: null, t: null });
      if (N.net !== N.room && N.net.leave) {
        N.net.leave();
      }
    }
    Object.assign(N, {
      testeur: false,
      net: null,
      hote: false,
      S: null,
      code: '',
      log: [],
      lu: 0,
      J: [],
      siege: 0,
      attente: [],
      mode: 'accueil',
      vitesse: 1,
      pause: false,
    });
    garde('cq-partie', null, 1);
    try {
      history.replaceState(null, '', location.pathname);
    } catch {}
    N.change();
  };
  N.creer = async () => {
    N.mode = 'attente';
    N.change();
    if (
      !(await N.entrer(
        Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[(Math.random() * 20) | 0]).join(''),
      ))
    ) {
      return;
    }
    N.hote = true;
    N.epoque = 1;
    N.mode = 'salon';
    publier();
    N.change();
  };
  N.rejoindre = async (c) => {
    N.mode = 'attente';
    N.change();
    await N.entrer(c);
  };
  N.lancer = () => {
    const m = N.net
      ? N.gens()
          .filter((x) => x.k !== K)
          .slice(0, R.maxHumains - 1)
      : [];
    N.J = [[K, N.nom, +N.testeur], ...m.map((x) => [x.k, x.nom, +x.test])];
    N.graine = (Math.random() * 2 ** 31) | 0;
    N.log = [];
    N.attente = [];
    N.seq = Math.max(N.seq, 0);
    dern = {};
    absents = {};
    for (const x of m) {
      dern[N.J.findIndex((j) => j[0] === x.k) + 1] = Math.max(0, ...x.o.map((o) => +o[0] || 0));
    }
    N.partie();
    N.mode = 'jeu';
    publier();
    N.change();
  };
  // Mode testeur : or illimité et actions sans attente pour ce joueur, visible par tous dans le salon et le tchat
  N.tester = () => {
    if (N.mode !== 'salon') {
      return;
    }
    N.testeur = !N.testeur;
    dire({ z: N.testeur ? 1 : null });
    N.change();
  };
  N.salon = () => {
    N.S = N.faux = null;
    N.log = [];
    N.lu = 0;
    N.mode = 'salon';
    publier();
    N.change();
  };
  function suivre(s) {
    // un joueur suit l'hôte
    if (s.e !== N.epoque) {
      N.epoque = s.e;
      if (N.log.length > s.n) {
        N.log.length = Math.max(0, s.n | 0);
        if (N.S) {
          refaire();
        }
      }
    }
    const c = cfgL(s.c);
    if (c) {
      N.cfg = c;
    }
    if (!Number.isInteger(s.g)) {
      if (N.mode !== 'salon' || N.S) {
        N.S = null;
        N.log = [];
        N.mode = 'salon';
      }
      N.change();
      return;
    }
    if (
      !Array.isArray(s.J) ||
      !s.J.length ||
      s.J.length > R.maxHumains ||
      !ent(s.t, 0, 1e7) ||
      !ent(s.n, 0, 1e6)
    ) {
      return;
    }
    if (!N.S || N.graine !== s.g) {
      const suite = N.graine === s.g && N.log.length;
      N.graine = s.g;
      N.J = s.J.map((j) => [String(j[0]).slice(0, 12), String(j[1]).slice(0, 14), j[2] ? 1 : 0]);
      if (!suite) {
        N.log = [];
        N.attente = [];
      }
      N.partie();
      N.mode = 'jeu';
      N.change();
    }
    for (const w of [s.r, s.w]) {
      if (!Array.isArray(w) || !ent(w[0], 0, 1e6)) {
        continue;
      }
      for (let k = 1; k < w.length; k++) {
        const i = w[0] + k - 1;
        const e = w[k];
        if (!Array.isArray(e) || e.length !== 7 || !e.every(Number.isInteger)) {
          break;
        }
        if (i < N.log.length) {
          if (N.log[i].join() !== e.join()) {
            N.log.length = i;
            N.log.push(e);
            if (N.lu > i) {
              refaire();
            }
          }
        } else if (i === N.log.length) {
          N.log.push(e);
        }
      }
    }
    if (N.log.length >= s.n) {
      N.cible = s.t;
    }
    const mx = N.log.reduceRight((m, e) => m || (e[1] === N.siege && e[2] ? e[2] : 0), 0);
    if (N.attente.length && N.attente[0][0] <= mx) {
      N.attente = N.attente.filter((o) => o[0] > mx);
      dire({ o: N.attente });
    }
    if (N.seq < mx) {
      N.seq = mx;
    }
    if (Array.isArray(s.h) && emp.has(s.h[0]) && emp.get(s.h[0]) !== s.h[1] && refait < 4) {
      refaire();
    }
  }
  function veiller() {
    if (!N.net) {
      return;
    }
    ecouter();
    const b = chef();
    if (N.hote) {
      if (
        b &&
        !b.sameTab &&
        (b.presence.s.e > N.epoque ||
          (b.presence.s.e === N.epoque && N.net.peers().some((p) => p.sameTab && p.peer > b.peer)))
      ) {
        N.hote = false;
        dire({ s: null });
        N.cible = N.S ? N.S.tour : 0;
      }
      return;
    }
    if (b) {
      perdu = 0;
      reprise = false;
      const s = b.presence.s;
      if (s !== brut) {
        brut = s;
        suivre(s);
      }
      return;
    }
    if (!N.net.connected()) {
      return;
    }
    perdu = perdu || Date.now();
    const w = Date.now() - perdu;
    if (N.mode === 'attente' && !reprise) {
      if (w > 6000) {
        N.sortir();
        N.erreur('Aucun salon ouvert avec ce code. Vérifie-le auprès de ton ami.');
      }
      return;
    }
    // l'hôte est parti : celui qui est le plus avancé prend le relais
    const m = N.gens()
      .filter((x) => !N.S || N.J.some((j) => j[0] === x.k))
      .sort((a, b) => b.a - a.a || b.t - a.t || (a.k < b.k ? -1 : 1));
    if (w > 3500 && m[0] && m[0].k === K) {
      N.hote = true;
      reprise = false;
      N.epoque++;
      dern = {};
      N.log.forEach((e) => {
        if (e[2]) {
          dern[e[1]] = Math.max(dern[e[1]] || 0, e[2]);
        }
      });
      absents = {};
      N.mode = N.S ? 'jeu' : 'salon';
      publier();
      N.change();
    }
  }
  let du = performance.now();
  let dit = '';
  let sauve = 0;
  const vuT = 0;
  N.battre = () => {
    veiller();
    const now = performance.now();
    const S = N.S;
    if (!S) {
      du = now;
      return;
    }
    const maitre = N.hote || !N.net;
    const dt = 100 / (N.net ? 1 : N.vitesse);
    let n = 0;
    const t0 = now;
    if (maitre) {
      if (N.pause && !N.net) {
        du = now;
        return;
      }
      if (N.cible > S.tour) {
        while (N.S.tour < N.cible && performance.now() - t0 < 45) {
          tour();
        }
        N.rattrape = N.S.tour < N.cible;
        N.S.ev.length = 0;
        du = performance.now();
        if (!N.rattrape) {
          N.cible = 0;
        }
        return;
      }
      if (now - du > 3000) {
        du = now - 3000;
      }
      while (now >= du && performance.now() - t0 < 60) {
        du += dt;
        arbitrer();
        tour();
        n++;
        N.evts(N.S.ev);
        N.S.ev = [];
      }
      if (n) {
        publier();
      }
    } else {
      const loin = N.cible - S.tour;
      N.rattrape = loin > 40;
      while (N.S.tour < N.cible && performance.now() - t0 < 45) {
        tour();
        n++;
        if (!N.rattrape) {
          N.evts(N.S.ev);
        }
        N.S.ev = [];
      }
    }
    if (n) {
      N.quand = performance.now();
    }
    if (N.net) {
      const s = N.log.length + '|' + ((N.S.tour / 20) | 0);
      if (s !== dit) {
        dit = s;
        dire({ a: N.log.length, t: N.S.tour });
      }
    }
    if (Date.now() - sauve > 4000) {
      sauve = Date.now();
      N.sauver();
    }
    if (N.S.phase === 2 && N.mode === 'jeu') {
      N.mode = 'fin';
      N.change();
    }
  };
  N.etat = () =>
    N.S && N.mode === 'jeu'
      ? {
          v: R.version,
          n: N.nom,
          code: N.code,
          e: N.epoque,
          c: cfgT(),
          g: N.graine,
          J: N.J,
          log: N.log,
          t: N.S.tour,
        }
      : null;
  N.sauver = () => {
    const e = N.etat();
    garde('cq-partie', e ? JSON.stringify(e) : null, 1);
  };
  N.lire = () => {
    try {
      const e = JSON.parse(garde('cq-partie', undefined, 1) || 'null');
      return e && e.v === R.version && cfgL(e.c) && Array.isArray(e.log) && Array.isArray(e.J) ? e : null;
    } catch {
      return null;
    }
  };
  N.reprendre = async (e) => {
    N.nom = e.n;
    N.cfg = cfgL(e.c);
    N.graine = e.g;
    N.J = e.J;
    N.log = e.log;
    N.epoque = e.e | 0;
    N.seq = Math.max(0, ...e.log.filter((x) => x[2]).map((x) => x[2]));
    dern = {};
    e.log.forEach((x) => {
      if (x[2]) {
        dern[x[1]] = Math.max(dern[x[1]] || 0, x[2]);
      }
    });
    N.partie();
    N.seq = Math.max(0, ...e.log.filter((x) => x[1] === N.siege).map((x) => x[2]));
    N.cible = e.t;
    N.mode = 'jeu';
    if (e.code && N.room) {
      reprise = true;
      await N.entrer(e.code);
    } else if (e.code) {
      N.code = '';
    }
    N.change();
  };
  return N;
})();
