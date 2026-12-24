// ===== MULTIJOUEUR =====
// Principe : on n'envoie jamais la carte, seulement les ordres (« j'attaque ici »). L'hôte leur donne
// un numéro de tour, et chaque joueur rejoue exactement la même partie chez lui.
import { entierEntre } from '../commun/nombres.js';
import * as Moteur from '../moteur/index.js';
import { REGLES, ORDRE } from '../regles/index.js';
function garde(k, v, s) {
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
}
const K = garde('cq-k', undefined, 1) || Math.random().toString(36).slice(2, 10);
garde('cq-k', K, 1);
export const Net = {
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
  partie: null,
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
Net.gens = () => {
  const m = new Map();
  if (Net.net) {
    for (const p of Net.net.peers()) {
      const q = p.presence;
      if (q && q.g === Net.code && typeof q.k === 'string' && !m.has(q.k)) {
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
Net.parler = (t) => {
  t = t.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!t) {
    return;
  }
  const id = Math.max(Date.now(), (Net.msgs.at(-1) || [0])[0] + 1);
  Net.msgs = [...Net.msgs.slice(-2), [id, t]];
  if (Net.net) {
    dire({ m: Net.msgs });
  }
  Net.tchat(Net.nom, t);
};
function ecouter() {
  for (const g of Net.gens()) {
    if (g.k === K) {
      continue;
    }
    const l = g.m.filter((m) => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[1] === 'string');
    const v = lus.get(g.k);
    if (v !== undefined) {
      for (const [id, t] of l) {
        if (id > v) {
          Net.tchat(g.nom, t.slice(0, 100));
        }
      }
    }
    lus.set(g.k, Math.max(v || 0, ...l.map((m) => m[0])));
  }
}
function chef() {
  return Net.net
    ? Net.net
        .peers()
        .filter((p) => p.presence.g === Net.code && p.presence.s && Number.isInteger(p.presence.s.e))
        .sort((a, b) => b.presence.s.e - a.presence.s.e || (a.peer < b.peer ? -1 : 1))[0]
    : null;
}
function dire(o) {
  return Net.net && Net.net.presence(o).catch((e) => console.warn('salon', e && e.code, e && e.message));
}
function cfgT() {
  return [Net.cfg.niveau, Net.cfg.tribus, Net.cfg.nations, Net.cfg.equipe];
}
function cfgL(c) {
  return Array.isArray(c) &&
    entierEntre(c[0], 0, 3) &&
    entierEntre(c[1], 0, 150) &&
    entierEntre(c[2], 0, 39) &&
    entierEntre(c[3], 0, 1)
    ? { niveau: c[0], tribus: c[1], nations: c[2], equipe: c[3] }
    : null;
}
const publier = (Net.publier = () => {
  if (!Net.hote || !Net.net) {
    return;
  }
  if (!Net.partie || Net.mode === 'salon') {
    return dire({ s: { e: Net.epoque, c: cfgT() } });
  }
  const n = Net.log.length;
  const w0 = Math.max(0, n - 30);
  let a = w0;
  for (const g of Net.gens()) {
    if (g.k !== K && g.a < a) {
      a = g.a;
    }
  }
  dire({
    s: {
      e: Net.epoque,
      c: cfgT(),
      g: Net.graine,
      J: Net.J,
      t: Net.partie.tour,
      n,
      w: [w0, ...Net.log.slice(w0)],
      r: a < w0 ? [a, ...Net.log.slice(a, a + 50)] : 0,
      h: emp.der || 0,
    },
  });
});
Net.creerPartie = () => {
  Net.faux = null;
  Net.partie = Moteur.creer({
    graine: Net.graine,
    niveau: Net.cfg.niveau,
    tribus: Net.cfg.tribus,
    nations: Net.cfg.nations,
    equipe: !!Net.cfg.equipe,
    joueurs: Net.J.map(([cle, nom, testeur]) => ({ cle, nom, testeur })),
  });
  Net.lu = 0;
  emp = new Map();
  Net.siege = Net.J.findIndex((j) => j[0] === K) + 1;
  Net.neuf = true;
};
function refaire() {
  Net.creerPartie();
  refait++;
  console.warn('resynchronisation', refait);
}
function tour() {
  const t = Net.partie.tour + 1;
  const o = [];
  while (Net.lu < Net.log.length && Net.log[Net.lu][0] <= t) {
    if (Net.log[Net.lu][0] < t && !Net.hote) {
      refaire();
      return;
    }
    o.push(Net.log[Net.lu++]);
  }
  Net.partie.pas(o);
  if (Net.faux) {
    Net.faux.pas([
      ...o.filter((e) => e[1] !== Net.siege),
      ...Net.fauxOrdres.splice(0).map((e) => [Net.faux.tour + 1, Net.siege, 0, ...e]),
    ]);
    Net.songer(Net.faux.evenements);
    if (Net.faux) {
      Net.faux.evenements = [];
    }
  }
  if (Net.partie.tour % 100 === 0) {
    const h = Net.partie.empreinte();
    emp.set(Net.partie.tour, h);
    emp.der = [Net.partie.tour, h];
    if (emp.size > 40) {
      emp.delete(emp.keys().next().value);
    }
  }
}
Net.ordre = (t, x = 0, y = 0, z = 0) => {
  if (!Net.partie || !Net.siege) {
    return;
  }
  if (Net.faux) {
    Net.fauxOrdres.push([t, x, y, z]);
    if (t !== ORDRE.REPONDRE_ALLIANCE && t !== ORDRE.FINIR_MINI_JEU) {
      return;
    }
  }
  Net.seq = Math.max(Net.seq + 1, 1);
  const o = [Net.seq, t, x, y, z];
  Net.attente.push(o);
  if (Net.net && !Net.hote) {
    Net.attente = Net.attente.slice(-14);
    dire({ o: Net.attente });
  }
};
function ajouter(siege, o) {
  const d = dern[siege] || 0;
  if (!Array.isArray(o) || !o.every(Number.isInteger) || o.length !== 5 || o[0] <= d) {
    return;
  }
  dern[siege] = o[0];
  Net.log.push([Net.partie.tour + 1, siege, ...o]);
}
function arbitrer() {
  // l'hôte range les ordres reçus
  for (const o of Net.attente) {
    ajouter(Net.siege, o);
  }
  Net.attente = [];
  if (!Net.net) {
    return;
  }
  const g = Net.gens();
  Net.J.forEach(([k], i) => {
    if (k === K) {
      return;
    }
    const s = i + 1;
    const q = g.find((x) => x.k === k);
    const p = Net.partie.pays[s];
    if (!q) {
      absents[s] = absents[s] || Date.now();
      if (Date.now() - absents[s] > 10000 && !p.absent && !absents['e' + s]) {
        absents['e' + s] = 1;
        Net.log.push([Net.partie.tour + 1, s, 0, ORDRE.ABSENCE, 1, 0, 0]);
      }
      return;
    }
    absents[s] = 0;
    if (p.absent && absents['e' + s] !== 2) {
      absents['e' + s] = 2;
      Net.log.push([Net.partie.tour + 1, s, 0, ORDRE.ABSENCE, 0, 0, 0]);
    }
    if (!p.absent) {
      absents['e' + s] = 0;
    }
    for (const o of q.o) {
      ajouter(s, o);
    }
  });
}
Net.entrer = async (c) => {
  Net.code = c;
  Net.msgs = [];
  lus = new Map();
  entree = Date.now();
  perdu = 0;
  brut = null;
  refait = 0;
  const moi = ++essai;
  try {
    Net.net = await Net.room.join('cq-' + c.toLowerCase());
  } catch (e) {
    Net.net = Net.room;
  }
  if (moi !== essai) {
    return false;
  }
  await dire({
    g: c,
    k: K,
    n: Net.nom,
    z: Net.testeur ? 1 : null,
    j: entree,
    m: [],
    o: [],
    a: Net.log.length,
    t: 0,
    s: null,
  });
  try {
    history.replaceState(null, '', '#' + c);
  } catch {}
  return true;
};
Net.sortir = () => {
  essai++;
  Net.faux = null;
  if (Net.net) {
    dire({ g: null, k: null, n: null, z: null, o: null, m: null, s: null, j: null, a: null, t: null });
    if (Net.net !== Net.room && Net.net.leave) {
      Net.net.leave();
    }
  }
  Object.assign(Net, {
    testeur: false,
    net: null,
    hote: false,
    partie: null,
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
  Net.change();
};
Net.creer = async () => {
  Net.mode = 'attente';
  Net.change();
  if (
    !(await Net.entrer(
      Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[(Math.random() * 20) | 0]).join(''),
    ))
  ) {
    return;
  }
  Net.hote = true;
  Net.epoque = 1;
  Net.mode = 'salon';
  publier();
  Net.change();
};
Net.rejoindre = async (c) => {
  Net.mode = 'attente';
  Net.change();
  await Net.entrer(c);
};
Net.lancer = () => {
  const m = Net.net
    ? Net.gens()
        .filter((x) => x.k !== K)
        .slice(0, REGLES.maxHumains - 1)
    : [];
  Net.J = [[K, Net.nom, +Net.testeur], ...m.map((x) => [x.k, x.nom, +x.test])];
  Net.graine = (Math.random() * 2 ** 31) | 0;
  Net.log = [];
  Net.attente = [];
  Net.seq = Math.max(Net.seq, 0);
  dern = {};
  absents = {};
  for (const x of m) {
    dern[Net.J.findIndex((j) => j[0] === x.k) + 1] = Math.max(0, ...x.o.map((o) => +o[0] || 0));
  }
  Net.creerPartie();
  Net.mode = 'jeu';
  publier();
  Net.change();
};
// Mode testeur : or illimité et actions sans attente pour ce joueur, visible par tous dans le salon et le tchat
Net.tester = () => {
  if (Net.mode !== 'salon') {
    return;
  }
  Net.testeur = !Net.testeur;
  dire({ z: Net.testeur ? 1 : null });
  Net.change();
};
Net.salon = () => {
  Net.partie = Net.faux = null;
  Net.log = [];
  Net.lu = 0;
  Net.mode = 'salon';
  publier();
  Net.change();
};
// Ajoute au journal des ordres ceux que l'hôte publie : w = [numéro du premier, ordre, ordre, …]
function integrer(w) {
  if (!Array.isArray(w) || !entierEntre(w[0], 0, 1e6)) {
    return;
  }
  for (let k = 1; k < w.length; k++) {
    const i = w[0] + k - 1;
    const e = w[k];
    if (!Array.isArray(e) || e.length !== 7 || !e.every(Number.isInteger)) {
      return;
    }
    if (i === Net.log.length) {
      Net.log.push(e);
    } else if (i < Net.log.length && Net.log[i].join() !== e.join()) {
      // l'hôte a raison : on repart de cet ordre
      Net.log.length = i;
      Net.log.push(e);
      if (Net.lu > i) {
        refaire();
      }
    }
  }
}
// Oublie mes ordres que l'hôte a bien reçus
function acquitter() {
  const recu = Net.log.reduceRight((m, e) => m || (e[1] === Net.siege && e[2] ? e[2] : 0), 0);
  if (Net.attente.length && Net.attente[0][0] <= recu) {
    Net.attente = Net.attente.filter((o) => o[0] > recu);
    dire({ o: Net.attente });
  }
  if (Net.seq < recu) {
    Net.seq = recu;
  }
}
// L'hôte est au salon : j'y retourne
function suivreSalon() {
  if (Net.mode !== 'salon' || Net.partie) {
    Net.partie = null;
    Net.log = [];
    Net.mode = 'salon';
  }
  Net.change();
}
function rejoindrePartie(s) {
  const suite = Net.graine === s.g && Net.log.length;
  Net.graine = s.g;
  Net.J = s.J.map((j) => [String(j[0]).slice(0, 12), String(j[1]).slice(0, 14), j[2] ? 1 : 0]);
  if (!suite) {
    Net.log = [];
    Net.attente = [];
  }
  Net.creerPartie();
  Net.mode = 'jeu';
  Net.change();
}
const partieValide = (s) =>
  Array.isArray(s.J) &&
  s.J.length > 0 &&
  s.J.length <= REGLES.maxHumains &&
  entierEntre(s.t, 0, 1e7) &&
  entierEntre(s.n, 0, 1e6);

// Un joueur suit l'hôte. s : ce que l'hôte publie (voir publier). Tout est vérifié, un message peut être faux
function suivre(s) {
  if (s.e !== Net.epoque) {
    // nouvel hôte : je jette les ordres qu'il n'a pas
    Net.epoque = s.e;
    if (Net.log.length > s.n) {
      Net.log.length = Math.max(0, s.n | 0);
      if (Net.partie) {
        refaire();
      }
    }
  }
  Net.cfg = cfgL(s.c) || Net.cfg;
  if (!Number.isInteger(s.g)) {
    suivreSalon();
    return;
  }
  if (!partieValide(s)) {
    return;
  }
  if (!Net.partie || Net.graine !== s.g) {
    rejoindrePartie(s);
  }
  integrer(s.r);
  integrer(s.w);
  if (Net.log.length >= s.n) {
    Net.cible = s.t;
  }
  acquitter();
  // empreintes différentes au même tour : ma partie a dérapé, je la recalcule
  if (Array.isArray(s.h) && emp.has(s.h[0]) && emp.get(s.h[0]) !== s.h[1] && refait < 4) {
    refaire();
  }
}
function veiller() {
  if (!Net.net) {
    return;
  }
  ecouter();
  const b = chef();
  if (Net.hote) {
    if (
      b &&
      !b.sameTab &&
      (b.presence.s.e > Net.epoque ||
        (b.presence.s.e === Net.epoque && Net.net.peers().some((p) => p.sameTab && p.peer > b.peer)))
    ) {
      Net.hote = false;
      dire({ s: null });
      Net.cible = Net.partie ? Net.partie.tour : 0;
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
  if (!Net.net.connected()) {
    return;
  }
  perdu = perdu || Date.now();
  const w = Date.now() - perdu;
  if (Net.mode === 'attente' && !reprise) {
    if (w > 6000) {
      Net.sortir();
      Net.erreur('Aucun salon ouvert avec ce code. Vérifie-le auprès de ton ami.');
    }
    return;
  }
  // l'hôte est parti : celui qui est le plus avancé prend le relais
  const m = Net.gens()
    .filter((x) => !Net.partie || Net.J.some((j) => j[0] === x.k))
    .sort((a, b) => b.a - a.a || b.t - a.t || (a.k < b.k ? -1 : 1));
  if (w > 3500 && m[0] && m[0].k === K) {
    Net.hote = true;
    reprise = false;
    Net.epoque++;
    dern = {};
    Net.log.forEach((e) => {
      if (e[2]) {
        dern[e[1]] = Math.max(dern[e[1]] || 0, e[2]);
      }
    });
    absents = {};
    Net.mode = Net.partie ? 'jeu' : 'salon';
    publier();
    Net.change();
  }
}
let du = performance.now();
let dit = '';
let sauve = 0;
Net.battre = () => {
  veiller();
  const now = performance.now();
  const partie = Net.partie;
  if (!partie) {
    du = now;
    return;
  }
  const maitre = Net.hote || !Net.net;
  const dt = 100 / (Net.net ? 1 : Net.vitesse);
  let n = 0;
  const t0 = now;
  if (maitre) {
    if (Net.pause && !Net.net) {
      du = now;
      return;
    }
    if (Net.cible > partie.tour) {
      while (Net.partie.tour < Net.cible && performance.now() - t0 < 45) {
        tour();
      }
      Net.rattrape = Net.partie.tour < Net.cible;
      Net.partie.evenements.length = 0;
      du = performance.now();
      if (!Net.rattrape) {
        Net.cible = 0;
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
      Net.evts(Net.partie.evenements);
      Net.partie.evenements = [];
    }
    if (n) {
      publier();
    }
  } else {
    const loin = Net.cible - partie.tour;
    Net.rattrape = loin > 40;
    while (Net.partie.tour < Net.cible && performance.now() - t0 < 45) {
      tour();
      n++;
      if (!Net.rattrape) {
        Net.evts(Net.partie.evenements);
      }
      Net.partie.evenements = [];
    }
  }
  if (n) {
    Net.quand = performance.now();
  }
  if (Net.net) {
    const s = Net.log.length + '|' + ((Net.partie.tour / 20) | 0);
    if (s !== dit) {
      dit = s;
      dire({ a: Net.log.length, t: Net.partie.tour });
    }
  }
  if (Date.now() - sauve > 4000) {
    sauve = Date.now();
    Net.sauver();
  }
  if (Net.partie.phase === 2 && Net.mode === 'jeu') {
    Net.mode = 'fin';
    Net.change();
  }
};
Net.etat = () =>
  Net.partie && Net.mode === 'jeu'
    ? {
        v: REGLES.version,
        n: Net.nom,
        code: Net.code,
        e: Net.epoque,
        c: cfgT(),
        g: Net.graine,
        J: Net.J,
        log: Net.log,
        t: Net.partie.tour,
      }
    : null;
Net.sauver = () => {
  const e = Net.etat();
  garde('cq-partie', e ? JSON.stringify(e) : null, 1);
};
Net.lire = () => {
  try {
    const e = JSON.parse(garde('cq-partie', undefined, 1) || 'null');
    return e && e.v === REGLES.version && cfgL(e.c) && Array.isArray(e.log) && Array.isArray(e.J) ? e : null;
  } catch {
    return null;
  }
};
Net.reprendre = async (e) => {
  Net.nom = e.n;
  Net.cfg = cfgL(e.c);
  Net.graine = e.g;
  Net.J = e.J;
  Net.log = e.log;
  Net.epoque = e.e | 0;
  Net.seq = Math.max(0, ...e.log.filter((x) => x[2]).map((x) => x[2]));
  dern = {};
  e.log.forEach((x) => {
    if (x[2]) {
      dern[x[1]] = Math.max(dern[x[1]] || 0, x[2]);
    }
  });
  Net.creerPartie();
  Net.seq = Math.max(0, ...e.log.filter((x) => x[1] === Net.siege).map((x) => x[2]));
  Net.cible = e.t;
  Net.mode = 'jeu';
  if (e.code && Net.room) {
    reprise = true;
    await Net.entrer(e.code);
  } else if (e.code) {
    Net.code = '';
  }
  Net.change();
};
