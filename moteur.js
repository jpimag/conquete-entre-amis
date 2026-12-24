// ===== MOTEUR DU JEU =====
// Tous les joueurs calculent exactement la même partie à partir de la même graine et de la même
// liste d'ordres. Donc ici : jamais de Math.random, de date, ni de dépendance à l'affichage.
if (typeof require !== 'undefined' && typeof R === 'undefined') {
  Object.assign(globalThis, require('./regles.js'));
}
const Moteur = (() => {
  let W;
  let H;
  let N;
  let terre;
  let mer;
  let genre;
  let fleuve;
  let relief;
  let cote;
  let nbTerre;
  let capT;
  let neuve;
  let grandA;
  let grandD;
  let grandV; // neuve : la carte d'origine, chaque partie en a sa copie car le laser change la terre en eau
  const HUM = 0;
  const NAT = 1;
  const TRI = 2;
  function charger(octets, w, h) {
    W = w;
    H = h;
    N = w * h;
    terre = new Uint8Array(N);
    mer = new Uint8Array(N);
    genre = new Uint8Array(N);
    fleuve = new Uint8Array(N);
    relief = new Uint8Array(N);
    cote = new Uint8Array(N);
    nbTerre = 0;
    for (let i = 0; i < N; i++) {
      const b = octets[i];
      if (b === 0) {
        mer[i] = 1;
      } else if (b !== 255) {
        terre[i] = 1;
        nbTerre++;
        fleuve[i] = b & 64 ? 1 : 0;
        relief[i] = (b & 63) - 1;
        genre[i] = fleuve[i] ? 3 : relief[i] < 10 ? 0 : relief[i] < 20 ? 1 : 2;
      }
    }
    for (let i = 0; i < N; i++) {
      if (terre[i]) {
        v4(i, (n) => {
          if (mer[n]) {
            cote[i] = 1;
          }
        });
      }
    }
    neuve = { terre, mer, cote };
    capT = new Float64Array(nbTerre + 2);
    for (let n = 0; n < capT.length; n++) {
      capT[n] = Math.round(2 * (Math.pow(n * R.echelle, 0.6) * 1000 + 50000));
    }
    // avantage des grands pays, arrondi pour donner le même résultat dans tous les navigateurs
    const G = R.grand;
    const table = (prof) =>
      Float64Array.from(capT, (_, n) =>
        n
          ? Math.round(
              1e5 * (1 - prof / (1 + Math.exp(-G.pente * (Math.log(n * R.echelle) - Math.log(G.milieu))))),
            ) / 1e5
          : 1,
      );
    grandA = table(G.attaque);
    grandD = table(G.defense);
    grandV = table(G.vitesse);
  }
  // rythme des cargos et des trains (chiffres d'OpenFront) : un coup de pouce aux premiers, un frein quand il y en a trop sur la carte
  const elan = (niv) => (niv > 0 ? 1 + (0.5 * borne((6 - niv) / 5, 0, 1)) / niv : 1);
  const foule = (n, m1, p1, m2, p2) => {
    const g = (m, p) => 1 - 1 / (1 + Math.exp((-Math.LN2 / p) * (n - m)));
    return Math.round(1e5 * Math.max(g(m1, p1), 0.25 * g(m2, p2))) / 1e5;
  };
  const v4 = (i, f) => {
    const x = i % W;
    if (x) {
      f(i - 1);
    }
    if (x < W - 1) {
      f(i + 1);
    }
    if (i >= W) {
      f(i - W);
    }
    if (i < N - W) {
      f(i + W);
    }
  };
  const d2 = (a, b) => {
    const x = (a % W) - (b % W);
    const y = ((a / W) | 0) - ((b / W) | 0);
    return x * x + y * y;
  };
  const dist = (a, b) => Math.sqrt(d2(a, b));
  const borne = (v, a, b) => (v < a ? a : v > b ? b : v);

  // photo : état d'une partie en cours, pour en faire une copie indépendante (voir S.copie)
  function creer(cfg, photo) {
    const { graine, niveau = 1, tribus = 100, nations = NATIONS.length, equipe = false, joueurs } = cfg;
    const S = photo
      ? photo.S
      : {
          tour: 0,
          phase: 0,
          gagnant: 0,
          niveau,
          equipe,
          o: new Uint8Array(N),
          radio: new Uint8Array(N),
          mele: new Uint8Array(N),
          nets: [],
          P: [null],
          att: [],
          bat: [],
          bato: [],
          com: [],
          nav: [],
          mis: [],
          trains: [],
          coulees: [],
          roc: new Uint8Array(N),
          nRoc: 0,
          ev: [],
          sale: [],
          mirvs: 0,
          roi: 0,
          roiT: 0,
          roiBas: 0,
          chutes: 0,
          fige: 0,
          finChoix: joueurs.length > 1 ? R.choixDepart : joueurs.length ? 3000 : 1,
          vide: nbTerre,
          nRadio: 0,
          nTerre: nbTerre,
          lasers: [],
          terre: neuve.terre.slice(),
          mer: neuve.mer.slice(),
          cote: neuve.cote.slice(),
        };
    const { terre, mer, cote } = S;
    let g = photo ? photo.g : graine | 0;
    let ids = photo ? photo.ids : 1;
    const o = S.o;
    const P = S.P;
    const L = NIVEAU[niveau];
    const alea = () => {
      g = (g + 0x6d2b79f5) | 0;
      let t = Math.imul(g ^ (g >>> 15), 1 | g);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const de = (n) => Math.floor(alea() * n);
    const pos = photo ? photo.pos : new Int32Array(N).fill(-1);
    const batA = photo ? photo.batA : new Map();
    const ev = (t, d) => S.ev.push({ t, ...d });

    const ROC = [null, R.couche.fer, R.couche.diamant, R.couche.netherite];
    let cause = '';
    let tueur = 0; // comment meurt un pays : siège, bombe ou combat (pour le tchat)
    /* --- joueurs --- */
    const ajouter = (sorte, nom, x) => {
      const p = {
        id: P.length,
        sorte,
        nom,
        tr: sorte === HUM ? R.troupesDepart : sorte === NAT ? L.depart : 10000,
        or: 0,
        n: 0,
        bord: [],
        ally: new Map(),
        dem: new Map(),
        renouv: new Set(),
        traitre: 0,
        trahisons: 0,
        vivant: true,
        absent: false,
        rel: null,
        action: 0,
        mine: 0,
        multi: 1,
        hate: 0,
        double: 0,
        geante: 0,
        jeux: 0,
        jeuT: 0,
        libre: 0,
        blinde: 0,
        poison: 0,
        res: RESSOURCES.map(() => 0),
        nb: BAT.map(() => 0),
        faits: BAT.map(() => 0),
        rev: 0,
        var: 0,
        moy: 0,
        bb: [W, H, 0, 0],
        perdu: 0,
        maxn: 0,
        dimFin: 0,
        dimPar: 0,
        ...x,
      };
      P.push(p);
      return p;
    };
    if (!photo) {
      joueurs.forEach((j, k) => ajouter(HUM, j.nom, { cle: j.cle, ci: k, testeur: !!j.testeur }));
    }
    const couvre = (p, c, r2, f) => {
      const r = Math.ceil(Math.sqrt(r2));
      const x = c % W;
      const y = (c / W) | 0;
      for (let b = Math.max(0, y - r); b <= Math.min(H - 1, y + r); b++) {
        for (let a = Math.max(0, x - r); a <= Math.min(W - 1, x + r); a++) {
          const d = (a - x) ** 2 + (b - y) ** 2;
          if (d <= r2) {
            f(b * W + a, d);
          }
        }
      }
    };
    const poser = (p, c) => {
      couvre(p, c, 6, (i) => {
        if (terre[i] && !o[i]) {
          prendre(i, p.id);
        }
      });
      p.depart = c;
    };
    if (!photo) {
      const places = [];
      for (let k = 0; k < Math.min(nations, NATIONS.length); k++) {
        const n = NATIONS[k];
        let c =
          Math.floor((MAPGEO.lat0 - n[2]) * MAPGEO.ppd) * W + Math.floor((n[1] - MAPGEO.lon0) * MAPGEO.ppd);
        if (!terre[c]) {
          let b = 1e9;
          let m = c;
          couvre(null, c, 400, (i, d) => {
            if (terre[i] && d < b) {
              b = d;
              m = i;
            }
          });
          c = m;
        }
        places.push(c);
        S._n = S._n || [];
        S._n.push([ajouter(NAT, n[0], { ni: k }), c]);
      }
      const noms = new Set();
      let essais = 0;
      const ecart2 = (nbTerre / (tribus + nations + 1)) * 0.55;
      S._t = [];
      while (S._t.length < tribus && essais++ < 20000) {
        const c = de(N);
        if (!terre[c] || fleuve[c]) {
          continue;
        }
        if (places.some((q) => d2(q, c) < ecart2)) {
          continue;
        }
        let nom;
        do {
          nom = TRIBU1[de(TRIBU1.length)] + ' des ' + TRIBU2[de(TRIBU2.length)];
        } while (noms.has(nom));
        noms.add(nom);
        places.push(c);
        S._t.push([ajouter(TRI, nom, {}), c]);
      }
    }
    const NP = P.length;
    if (!photo) {
      for (let i = 1; i < NP; i++) {
        P[i].rel = new Int16Array(NP);
      }
    }

    /* --- cases et frontières --- */
    function bordure(i) {
      const p = o[i];
      let b = false;
      if (p) {
        const x = i % W;
        b =
          (x > 0 && o[i - 1] !== p) ||
          (x < W - 1 && o[i + 1] !== p) ||
          (i >= W && o[i - W] !== p) ||
          (i < N - W && o[i + W] !== p);
      }
      if (b) {
        if (pos[i] < 0) {
          const t = P[p].bord;
          pos[i] = t.length;
          t.push(i);
        }
      } else if (pos[i] >= 0 && p) {
        oter(i, p);
      }
    }
    function oter(i, p) {
      const t = P[p].bord;
      const k = pos[i];
      const z = t.pop();
      if (z !== i) {
        t[k] = z;
        pos[z] = k;
      }
      pos[i] = -1;
    }
    let divin = false; // le panneau testeur passe outre l'invincibilité
    function prendre(i, p) {
      const a = o[i];
      if (a === p || (a && P[a].blinde && !divin)) {
        return;
      }
      if (a) {
        if (pos[i] >= 0) {
          oter(i, a);
        }
        P[a].n--;
        P[a].perdu = 1;
      } else {
        S.vide--;
      }
      o[i] = p;
      S.mele[i] = 0;
      S.sale.push(i);
      if (S.roc[i]) {
        S.roc[i] = 0;
        S.nRoc--;
      }
      if (p) {
        const q = P[p];
        q.n++;
        if (q.n > q.maxn) {
          q.maxn = q.n;
        }
        const x = i % W;
        const y = (i / W) | 0;
        const b = q.bb;
        if (x < b[0]) {
          b[0] = x;
        }
        if (y < b[1]) {
          b[1] = y;
        }
        if (x > b[2]) {
          b[2] = x;
        }
        if (y > b[3]) {
          b[3] = y;
        }
        if (S.radio[i]) {
          S.radio[i] = 0;
          S.nRadio--;
        }
      } else {
        S.vide++;
      }
      bordure(i);
      const x = i % W;
      if (x) {
        bordure(i - 1);
      }
      if (x < W - 1) {
        bordure(i + 1);
      }
      if (i >= W) {
        bordure(i - W);
      }
      if (i < N - W) {
        bordure(i + W);
      }
      const s = batA.get(i);
      if (s) {
        if (s.o) {
          P[s.o].nb[s.type] -= s.niv;
          P[s.o].faits[s.type] -= s.paye[s.o] || 0;
        }
        if (!p || s.type === FORT) {
          detruire(s, true);
        } else {
          s.o = p;
          P[p].nb[s.type] += s.niv;
          P[p].faits[s.type] += s.paye[p] || 0;
        }
      }
      if (a && !P[a].n) {
        mort(a, p);
      }
    }
    function detruire(s, compte) {
      if (!compte) {
        P[s.o].nb[s.type] -= s.niv;
        P[s.o].faits[s.type] -= s.paye[s.o] || 0;
      }
      batA.delete(s.c);
      S.bat.splice(S.bat.indexOf(s), 1);
    }
    function mort(a, p) {
      const q = P[a];
      const butin = p && !q.testeur ? orNet(P[p], Math.floor(q.or * (q.sorte === HUM ? 0.5 : 1))) : 0;
      if (p) {
        P[p].or += butin;
        ev('mort', { a, p, or: butin, c: cause });
      } else {
        ev('mort', { a, p: tueur, or: 0, c: cause });
      }
      clore(a);
    }
    function clore(a) {
      const q = P[a];
      q.vivant = false;
      q.or = 0;
      q.tr = 0;
      for (const x of q.ally.keys()) {
        P[x].ally.delete(a);
      }
      q.ally.clear();
      S.att = S.att.filter((x) => x.f !== a);
      S.bato = S.bato.filter((x) => x.f !== a);
      S.nav = S.nav.filter((x) => x.o !== a);
    }
    const max = (p) =>
      Math.round(capT[p.n] * (p.sorte === TRI ? 1 / 3 : p.sorte === NAT ? L.max : 1)) + villes(p) * 250000;
    const villes = (p) => {
      let n = 0;
      if (p.nb[VILLE]) {
        for (const s of S.bat) {
          if (s.o === p.id && s.type === VILLE && s.pret <= S.tour) {
            n += s.niv;
          }
        }
      }
      return n;
    };
    const pousse = (p, m) =>
      Math.round(
        (10 + Math.round(Math.pow(p.tr, 0.73) * 0.25)) *
          (1 - p.tr / m) *
          (p.sorte === TRI ? 0.5 : p.sorte === NAT ? L.pousse : 1),
      );
    // renvoie l'or vraiment reçu
    const gagner = (a, n) => {
      const p = P[a];
      n = orNet(p, n);
      if (p.vivant) {
        p.or += n;
        p.var += n;
      }
      return n;
    };
    const revenu = (p) => (p.sorte === TRI ? R.or / 2 : R.or);
    const allies = (a, b) =>
      a === b || P[a].ally.has(b) || (equipe && a && b && P[a].sorte === HUM && P[b].sorte === HUM);
    const estTraitre = (p) => p.traitre > S.tour;
    function touche(a, b) {
      for (const i of P[a].bord) {
        const x = i % W;
        if (
          (x && o[i - 1] === b && terre[i - 1]) ||
          (x < W - 1 && o[i + 1] === b && terre[i + 1]) ||
          (i >= W && o[i - W] === b && terre[i - W]) ||
          (i < N - W && o[i + W] === b && terre[i + W])
        ) {
          return true;
        }
      }
      return false;
    }

    /* --- attaques --- */
    class Tas {
      constructor() {
        this.p = [];
        this.v = [];
      }
      get n() {
        return this.p.length;
      }
      push(p, v) {
        const A = this.p;
        const B = this.v;
        let i = A.length;
        A.push(p);
        B.push(v);
        while (i) {
          const j = (i - 1) >> 1;
          if (A[j] <= p) {
            break;
          }
          A[i] = A[j];
          B[i] = B[j];
          i = j;
        }
        A[i] = p;
        B[i] = v;
      }
      pop() {
        const A = this.p;
        const B = this.v;
        const r = B[0];
        const p = A.pop();
        const v = B.pop();
        const n = A.length;
        if (n) {
          let i = 0;
          for (;;) {
            let j = 2 * i + 1;
            if (j >= n) {
              break;
            }
            if (j + 1 < n && A[j + 1] < A[j]) {
              j++;
            }
            if (A[j] >= p) {
              break;
            }
            A[i] = A[j];
            B[i] = B[j];
            i = j;
          }
          A[i] = p;
          B[i] = v;
        }
        return r;
      }
    }
    function viser(a, i) {
      if (!terre[i] || o[i] !== a.to) {
        return;
      }
      let k = 0;
      const x = i % W;
      const f = a.f;
      if (x && o[i - 1] === f) {
        k++;
      }
      if (x < W - 1 && o[i + 1] === f) {
        k++;
      }
      if (i >= W && o[i - W] === f) {
        k++;
      }
      if (i < N - W && o[i + W] === f) {
        k++;
      }
      a.tas.push((de(8) + 10) * (1 - k * 0.25 + genre[i] * 0.25) + S.tour, i);
    }
    const autour = (a, i) => {
      const x = i % W;
      if (x) {
        viser(a, i - 1);
      }
      if (x < W - 1) {
        viser(a, i + 1);
      }
      if (i >= W) {
        viser(a, i - W);
      }
      if (i < N - W) {
        viser(a, i + W);
      }
    };
    const front = (a) => {
      a.tas = new Tas();
      for (const i of P[a.f].bord) {
        autour(a, i);
      }
    };
    function attaquer(f, to, tr, src) {
      const p = P[f];
      tr = Math.floor(tr);
      if (to && (allies(f, to) || !P[to].vivant)) {
        p.tr += src === undefined ? 0 : tr;
        return null;
      }
      if (src === undefined) {
        tr = Math.min(tr, p.tr);
        if (tr < 100) {
          return null;
        }
        p.tr -= tr;
      }
      if (to) {
        const e = P[to];
        e.rel[f] = Math.max(-100, e.rel[f] - 20);
        for (const x of S.att) {
          if (x.f === to && x.to === f && !x.fin) {
            const m = Math.min(x.tr, tr);
            x.tr -= m;
            tr -= m;
            if (x.tr < 1) {
              x.fin = 1;
            }
            if (tr < 1) {
              return null;
            }
          }
        }
        ev('attaque', { f, to, tr });
      }
      let a =
        src === undefined && S.att.find((x) => x.f === f && x.to === to && !x.src && !x.fin && !x.repli);
      if (a) {
        a.tr += tr;
        return a;
      }
      a = { id: ids++, f, to, tr, src: src !== undefined, c: src || 0 };
      if (a.src) {
        a.tas = new Tas();
        autour(a, src);
      } else {
        front(a);
      }
      S.att.push(a);
      return a;
    }
    const forts = (d, i) => {
      if (d.nb[FORT]) {
        for (const s of S.bat) {
          if (s.type === FORT && s.o === d.id && s.pret <= S.tour && d2(s.c, i) <= R.fort.rayon ** 2) {
            return true;
          }
        }
      }
      return false;
    };
    function avancer(a) {
      if (a.to && P[a.to].blinde) {
        P[a.f].tr += a.tr;
        a.fin = 1;
        return;
      }
      const p = P[a.f];
      const d = a.to ? P[a.to] : null;
      if (a.repli) {
        if (S.tour >= a.repli) {
          p.tr += Math.floor(a.tr * (d ? 0.75 : 1));
          a.fin = 1;
        }
        return;
      }
      // le pays fond peu à peu, sans jamais mourir
      if (S.songe && a.to === S.songe && d.n <= S.mini) {
        return;
      }
      if (d && (!d.vivant || allies(a.f, a.to))) {
        p.tr += a.tr;
        a.fin = 1;
        return;
      }
      const lar = a.tas.n + de(5);
      let budget = (d ? 1 : 2) * lar * R.vitesse;
      let neuf = false;
      const tri = p.sorte === TRI;
      while (budget > 0) {
        if (S.songe && a.to === S.songe && d.n <= S.mini) {
          return;
        }
        if (a.tr < 1) {
          a.fin = 1;
          return;
        }
        if (!a.tas.n) {
          if (neuf || (a.src && a.vieux)) {
            p.tr += a.tr;
            a.fin = 1;
            return;
          }
          neuf = true;
          a.vieux = 1;
          front(a);
          if (!a.tas.n) {
            p.tr += a.tr;
            a.fin = 1;
            return;
          }
        }
        const i = a.tas.pop();
        if (o[i] !== a.to || !terre[i]) {
          continue;
        }
        const x = i % W;
        if (!(
          (x && o[i - 1] === a.f) ||
          (x < W - 1 && o[i + 1] === a.f) ||
          (i >= W && o[i - W] === a.f) ||
          (i < N - W && o[i + W] === a.f)
        )) {
          continue;
        }
        let mal = R.pertes[genre[i]];
        let len = R.lenteur[genre[i]];
        let pa;
        let use;
        if (S.radio[i] === 1) {
          const x = 5 - (2 * S.nRadio) / Math.max(1, S.nTerre);
          mal *= x;
          len *= x;
        }
        if (d) {
          const ro = ROC[S.roc[i]];
          const fo = !(ro && ro.seul) && forts(d, i);
          mal *= (fo ? R.fort.pertes : 1) + (ro ? ro.pertes - 1 : 0);
          len *= (fo ? R.fort.lenteur : 1) + (ro ? ro.lenteur - 1 : 0);
          const tt = estTraitre(d);
          const ve = S.temp && S.temp.v === d.id ? (S.temp.f * R.tempete.malus) / 1e4 : 0;
          const bo = (d.jeux * R.jeu.gain) / 100;
          const r = d.tr / a.tr;
          pa =
            borne(r, 0.6, 2) *
            mal *
            (R.fixe * grandA[p.n] * grandD[d.n] + (R.densite * d.tr) / (d.n * R.echelle)) *
            R.resistance *
            R.echelle *
            (tt ? 0.5 : 1) *
            (1 - ve) *
            (1 + bo) *
            (d.sorte === TRI && !tri ? R.contreTribu : 1);
          use =
            ((borne(r, 0.82, 7.5) * borne(r / 20, 1, 50)) / 8.55) *
            len *
            (tt ? 0.8 : 1) *
            grandV[p.n] *
            grandD[d.n] *
            (1 - ve * 0.4) *
            (1 + bo * 0.4);
          d.tr = Math.max(0, d.tr - Math.floor(d.tr / d.n));
        } else {
          pa = (mal / (tri ? 10 : 5)) * R.echelle;
          use = borne((2000 * Math.max(10, len)) / a.tr, 5, 100);
        }
        a.tr -= Math.round(pa);
        budget -= use;
        prendre(i, a.f);
        autour(a, i);
        if (d && d.vivant && d.n < 25 && d.maxn > 40) {
          for (let y = d.bb[1]; y <= d.bb[3]; y++) {
            for (let xx = d.bb[0]; xx <= d.bb[2]; xx++) {
              if (o[y * W + xx] === d.id) {
                prendre(y * W + xx, a.f);
              }
            }
          }
        }
        if (d && !d.vivant) {
          p.tr += Math.max(0, a.tr);
          a.fin = 1;
          return;
        }
      }
    }

    /* --- chemins sur la mer --- */
    const vu = new Int32Array(N);
    const par = new Int32Array(N);
    const file = new Int32Array(N);
    let marque = 0;
    function chemin(dep, but, lim = N) {
      marque++;
      let q = 0;
      let z = 0;
      file[z++] = dep;
      vu[dep] = marque;
      par[dep] = -1;
      while (q < z && q < lim) {
        const i = file[q++];
        if (but(i)) {
          const r = [];
          for (let k = i; k >= 0; k = par[k]) {
            r.push(k);
          }
          return r;
        }
        const x = i % W;
        const g1 = x > 0;
        const d1 = x < W - 1;
        const h1 = i >= W;
        const b1 = i < N - W;
        const go = (n) => {
          if (mer[n] && vu[n] !== marque) {
            vu[n] = marque;
            par[n] = i;
            file[z++] = n;
          }
        };
        if (g1) {
          go(i - 1);
        }
        if (d1) {
          go(i + 1);
        }
        if (h1) {
          go(i - W);
        }
        if (b1) {
          go(i + W);
        }
        if (g1 && h1 && (mer[i - 1] || mer[i - W])) {
          go(i - W - 1);
        }
        if (d1 && h1 && (mer[i + 1] || mer[i - W])) {
          go(i - W + 1);
        }
        if (g1 && b1 && (mer[i - 1] || mer[i + W])) {
          go(i + W - 1);
        }
        if (d1 && b1 && (mer[i + 1] || mer[i + W])) {
          go(i + W + 1);
        }
      }
      return null;
    }
    const eau = (i) => {
      let r = -1;
      v4(i, (n) => {
        if (mer[n] && r < 0) {
          r = n;
        }
      });
      return r;
    };
    const rive = (c, r, ok) => {
      let b = 1e9;
      let m = -1;
      couvre(null, c, r * r, (i, d) => {
        if (cote[i] && d < b && ok(i)) {
          b = d;
          m = i;
        }
      });
      return m;
    };
    function trajet(f, c) {
      const p = P[f];
      if (S.bato.filter((b) => b.f === f).length >= R.bateaux) {
        return 'max';
      }
      const to = o[c];
      if (to === f || (allies(f, to) && to)) {
        return 'allie';
      }
      const dst = rive(c, 40, (i) => o[i] === to);
      if (dst < 0) {
        return 'loin';
      }
      const dep = eau(dst);
      const ch = chemin(dep, (i) => {
        const x = i % W;
        return (
          (x && o[i - 1] === f && cote[i - 1]) ||
          (x < W - 1 && o[i + 1] === f && cote[i + 1]) ||
          (i >= W && o[i - W] === f && cote[i - W]) ||
          (i < N - W && o[i + W] === f && cote[i + W])
        );
      });
      return ch ? { to, ch, dst } : 'mer';
    }
    function debarquer(f, c, pct) {
      const p = P[f];
      const v = trajet(f, c);
      if (typeof v === 'string') {
        return v;
      }
      const { to, ch, dst } = v;
      const tr = Math.floor((p.tr * pct) / 100);
      if (tr < 100) {
        return 'troupes';
      }
      p.tr -= tr;
      S.bato.push({ id: ids++, f, to, tr, ch, k: 0, dst });
      if (to) {
        ev('bateau', { f, to, tr });
      }
      return '';
    }

    /* --- bâtiments --- */
    const nbPour = (p, t) =>
      t === USINE || t === PORT
        ? p.faits[USINE] + p.faits[PORT]
        : t < 6
          ? p.faits[t]
          : t === NAVIRE
            ? S.nav.filter((n) => n.o === p.id).length
            : t === MIRV
              ? S.mirvs
              : 0;
    const cout = (p, t) => BAT[t].cout(nbPour(p, t));
    function placer(p, t, c) {
      // renvoie {c,s?} ou {non:raison}
      if (!terre[c] && t !== NAVIRE && t < ATOME) {
        return { non: 'Il faut une terre' };
      }
      if (t === AUTEL && p.nb[t]) {
        return { non: 'Tu as déjà un autel maudit' };
      }
      if (t < 6 || t === AUTEL) {
        const s = S.bat.find((s) => s.o === p.id && s.type === t && t !== FORT && d2(s.c, c) <= 16);
        if (s) {
          return s.pret > S.tour ? { non: 'Encore en chantier' } : { c: s.c, s };
        }
        if (o[c] !== p.id) {
          return { non: 'Construis sur ton territoire' };
        }
        if (t === PORT) {
          c = rive(c, 10, (i) => o[i] === p.id);
          if (c < 0) {
            return { non: 'Un port se pose sur la côte' };
          }
        }
        if (S.bat.some((s) => d2(s.c, c) < R.ecart ** 2)) {
          return { non: "Trop près d'un autre bâtiment" };
        }
        return { c };
      }
      if (t === NAVIRE) {
        if (!mer[c]) {
          return { non: 'Vise la mer' };
        }
        if (!S.bat.some((s) => s.o === p.id && s.type === PORT && s.pret <= S.tour)) {
          return { non: 'Il te faut un port' };
        }
        return { c };
      }
      if (!terre[c]) {
        return { non: 'Vise une terre' };
      }
      const to = o[c];
      if (to && allies(p.id, to)) {
        return { non: to === p.id ? "C'est chez toi" : "C'est ton allié" };
      }
      if (t === MIRV && !to) {
        return { non: 'Vise un joueur' };
      }
      const si = silo(p, c);
      return si ? { c, si } : { non: p.nb[SILO] ? 'Silo en recharge' : 'Il te faut un silo' };
    }
    const silo = (p, c) => {
      let b = null;
      let m = 1e9;
      for (const s of S.bat) {
        if (s.type === SILO && s.o === p.id && s.pret <= S.tour && (s.cd || 0) <= S.tour) {
          const d = d2(s.c, c);
          if (d < m) {
            m = d;
            b = s;
          }
        }
      }
      return b;
    };
    function batir(p, t, r) {
      if (r.s) {
        r.s.niv++;
        p.nb[t]++;
        p.faits[t]++;
        r.s.paye[p.id] = (r.s.paye[p.id] || 0) + 1;
        ev('bati', { p: p.id, type: t, c: r.c });
      } else {
        const s = {
          id: ids++,
          type: t,
          c: r.c,
          o: p.id,
          niv: 1,
          pret: S.tour + BAT[t].temps,
          cd: 0,
          paye: { [p.id]: 1 },
        };
        S.bat.push(s);
        batA.set(r.c, s);
        p.nb[t]++;
        p.faits[t]++;
        ev('bati', { p: p.id, type: t, c: r.c });
      }
    }
    function construire(p, t, c) {
      const prix = cout(p, t);
      if (p.or < prix) {
        return false;
      }
      const r = placer(p, t, c);
      if (r.non) {
        return false;
      }
      p.or -= prix;
      if (t < 6) {
        batir(p, t, r);
      } else if (t === NAVIRE) {
        let b = null;
        let m = 1e9;
        for (const s of S.bat) {
          if (s.o === p.id && s.type === PORT && s.pret <= S.tour && d2(s.c, c) < m) {
            m = d2(s.c, c);
            b = s;
          }
        }
        const e = eau(b.c);
        const ch = chemin(c, (i) => i === e);
        if (!ch) {
          p.or += prix;
          return false;
        }
        S.nav.push({ id: ids++, o: p.id, c: e, ch, k: 0, pv: 1000, ronde: c, cd: 0 });
      } else {
        const s = r.si;
        const D = dist(s.c, c);
        s.cd = S.tour + Math.ceil(R.silo.recharge / s.niv);
        if (t === MIRV) {
          S.mirvs++;
        }
        S.mis.push({
          id: ids++,
          o: p.id,
          type: t,
          de: s.c,
          c,
          t0: S.tour,
          fin: S.tour + Math.round(30 + D * 0.22),
          to: o[c],
        });
        ev('missile', { p: p.id, to: o[c], type: t });
      }
      return true;
    }

    /* --- missiles --- */
    function souffle(c, r1, r2, par_, compte, force) {
      // force : 1 = bombe A, 2 = bombe H et MIRV
      const tient = (i) => (S.roc[i] && ROC[S.roc[i]].bombe >= force) || (o[i] && P[o[i]].blinde);
      cause = 'bombe';
      tueur = par_;
      couvre(null, c, r2 * r2, (i, d) => {
        if (!terre[i] || (d > r1 * r1 && alea() < 0.5) || tient(i)) {
          return;
        }
        const a = o[i];
        if (a) {
          compte.set(a, (compte.get(a) || 0) + 1);
        }
        if (!S.radio[i]) {
          S.radio[i] = 1;
          S.nRadio++;
          S.sale.push(i);
        }
        if (a) {
          prendre(i, 0);
        }
      });
      for (const s of S.bat.filter((s) => d2(s.c, c) <= r2 * r2 && !tient(s.c))) {
        prendre(s.c, 0);
        if (batA.has(s.c)) {
          detruire(s);
        }
      }
      cause = '';
      tueur = 0;
      S.nav = S.nav.filter((n) => d2(n.c, c) > r2 * r2);
      S.bato = S.bato.filter((b) => d2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2);
      S.com = S.com.filter((b) => d2(b.ch[Math.min(b.ch.length - 1, b.k | 0)], c) > r2 * r2);
    }
    // 35 cases au niveau 1, de plus en plus loin, jamais plus de 75
    const portee = (s) => 75 - 240 / (s.niv + 5);
    function explose(m) {
      const avant = P.map((p) => (p ? p.n : 0));
      const compte = new Map();
      const [r1, r2] = BAT[m.type].rayon;
      const garde = (c) =>
        S.bat.find(
          (s) =>
            s.type === SAM &&
            s.pret <= S.tour &&
            s.cd <= S.tour &&
            !allies(s.o, m.o) &&
            d2(s.c, c) <= portee(s) ** 2,
        );
      if (m.type !== MIRV) {
        const s = garde(m.c);
        if (s) {
          s.cd = S.tour + Math.ceil(R.sam.recharge / s.niv);
          ev('abattu', { p: m.o, to: s.o, c: m.c });
          return;
        }
        souffle(m.c, r1, r2, m.o, compte, m.type === ATOME ? 1 : 2);
        ev('boum', { c: m.c, r: r2, p: m.o });
      } else {
        const q = P[m.to];
        if (!q || !q.vivant) {
          return;
        }
        const [a, b, c, d] = q.bb;
        let k = 0;
        let e = 0;
        const sams = S.bat.filter((s) => s.type === SAM && s.o === m.to && s.pret <= S.tour);
        while (k < 90 && e++ < 4000 && q.vivant) {
          const i = (b + de(d - b + 1)) * W + a + de(c - a + 1);
          if (o[i] !== m.to) {
            continue;
          }
          k++;
          const s = sams.find((s) => d2(s.c, i) <= portee(s) ** 2 && (s.mirv || 0) < 12 * s.niv);
          if (s) {
            s.mirv = (s.mirv || 0) + 1;
            continue;
          }
          souffle(i, r1, r2, m.o, compte, 2);
          ev('boum', { c: i, r: r2, p: m.o });
        }
        sams.forEach((s) => (s.mirv = 0));
      }
      // chaque case touchée tue 5 fois sa part de troupes ; une ogive de MIRV en tue bien plus, tant qu'il en reste plus de 3 % du maximum
      for (const [a, n] of compte) {
        const q = P[a];
        const M = max(q);
        const x = Math.max(0, 1 - n / avant[a]);
        const reste = (tr) => {
          if (m.type !== MIRV) {
            return Math.floor(tr * x * x * x * x * x);
          }
          for (let i = n * R.echelle; i > 0 && tr > 0.03 * M; i--) {
            tr -= 500 * (1 - Math.exp((-2 * (tr - 0.03 * M)) / M));
          }
          return Math.floor(tr);
        };
        if (q.vivant) {
          q.tr = reste(q.tr);
        }
        for (const l of [S.att, S.bato]) {
          for (const e of l) {
            if (e.f === a) {
              e.tr = reste(e.tr);
            }
          }
        }
        if (a !== m.o) {
          q.rel[m.o] = -100;
          if (allies(a, m.o) && !equipe && n > (m.type === HYDRO ? 250 : 37)) {
            trahir(m.o, a);
          }
        }
      }
    }

    /* --- alliances --- */
    function allier(a, b, force) {
      const fin = S.tour + R.alliance;
      P[a].ally.set(b, fin);
      P[b].ally.set(a, fin);
      P[a].dem.delete(b);
      P[b].dem.delete(a);
      P[a].renouv.delete(b);
      P[b].renouv.delete(a);
      P[a].rel[b] = Math.min(100, P[a].rel[b] + 30);
      P[b].rel[a] = Math.min(100, P[b].rel[a] + 30);
      for (const x of S.att) {
        if ((x.f === a && x.to === b) || (x.f === b && x.to === a)) {
          P[x.f].tr += x.tr;
          x.fin = 1;
        }
      }
      ev('allies', { a, b, force });
    }
    function demander(a, b) {
      const p = P[a];
      const q = P[b];
      if (!q || a === b || !q.vivant || !p.vivant) {
        return;
      }
      if (p.ally.has(b)) {
        if (p.ally.get(b) - S.tour > 600) {
          return;
        }
        p.renouv.add(b);
        if (q.renouv.has(a) || ((q.sorte !== HUM || q.absent) && q.rel[a] >= 0 && !estTraitre(p))) {
          allier(a, b);
        } else {
          ev('renouv', { a, b });
        }
        return;
      }
      if (allies(a, b) || q.dem.has(a) || (p['r' + b] || 0) > S.tour) {
        return;
      }
      if (p.dem.has(b)) {
        return allier(a, b);
      }
      q.dem.set(a, S.tour + R.demande);
      p['r' + b] = S.tour + 300;
      ev('demande', { a, b });
    }
    function trahir(a, b) {
      const p = P[a];
      const q = P[b];
      if (!p.ally.has(b)) {
        return;
      }
      p.ally.delete(b);
      q.ally.delete(a);
      const juste = estTraitre(q);
      if (!juste) {
        p.trahisons++;
        p.traitre = S.tour + R.traitre * p.trahisons;
        q.rel[a] = -100;
        for (let i = 1; i < NP; i++) {
          if (i !== a && i !== b && P[i].sorte !== HUM) {
            P[i].rel[a] = Math.max(-100, P[i].rel[a] - 40);
          }
        }
      }
      ev('trahison', { a, b, juste, s: (p.trahisons * R.traitre) / 10 });
    }
    function veut(q, a) {
      // un bot accepte-t-il l'alliance de a ?
      const p = P[a];
      if (estTraitre(p) || q.rel[a] < 0) {
        return false;
      }
      if (q.sorte === TRI) {
        return p.tr > q.tr * 0.6;
      }
      if (q.ally.size >= 3 + (3 - niveau)) {
        return false;
      }
      return p.tr > q.tr * (0.35 + niveau * 0.15) || q.rel[a] > 40;
    }

    /* --- couronne : tenir assez de terres pendant R.couronne.duree. Tous les bots se retournent contre le Roi (ou contre l'équipe) --- */
    const estRoi = (a) =>
      S.roi > 0 && (a === S.roi || (!!equipe && a > 0 && P[a].sorte === HUM && P[S.roi].sorte === HUM));
    const contre = (p) => S.roi > 0 && !estRoi(p.id); // ce bot fait partie de la coalition
    const regne = () => Math.max(R.couronne.min, R.couronne.duree - R.couronne.moins * S.chutes);
    function sacrer(r) {
      S.roi = r;
      S.roiT = S.tour;
      S.roiBas = 0;
      for (const p of P) {
        if (p && p.vivant && p.sorte !== HUM && contre(p)) {
          for (const q of P) {
            if (q && q.vivant && estRoi(q.id)) {
              p.ally.delete(q.id);
              q.ally.delete(p.id);
              p.renouv.delete(q.id);
              q.renouv.delete(p.id);
              p.dem.delete(q.id);
              q.dem.delete(p.id);
              p.rel[q.id] = -100;
            }
          }
        }
      }
      // les bots cessent de se battre entre eux
      for (const x of S.att) {
        if (!x.fin && x.to && !estRoi(x.to) && !estRoi(x.f) && P[x.f].sorte !== HUM) {
          P[x.f].tr += x.tr;
          x.fin = 1;
        }
      }
      for (const x of S.bato) {
        if (x.to && !estRoi(x.to) && !estRoi(x.f) && P[x.f].sorte !== HUM) {
          x.retour = 1;
        }
      }
      ev('roi', { p: r });
    }
    function regner() {
      const tot = S.nTerre - S.nRadio;
      let b = 0;
      const v = [];
      for (let i = 1; i < NP; i++) {
        if (P[i].vivant) {
          v.push(i);
          if (!b || P[i].n > P[b].n) {
            b = i;
          }
        }
      }
      if (!v.length) {
        return;
      }
      const eq = equipe ? v.filter((i) => P[i].sorte === HUM) : [];
      const ne = eq.reduce((s, i) => s + P[i].n, 0);
      const chef = eq.length ? eq.reduce((a, c) => (P[c].n > P[a].n ? c : a)) : 0;
      const fin = (g) => {
        S.phase = 2;
        S.gagnant = g;
        ev('fin', {});
      };
      if (chef && eq.length === v.length) {
        return fin(chef);
      }
      if (v.length === 1) {
        return fin(b);
      }
      const r = chef && ne >= tot * R.victoire ? chef : P[b].n >= tot * R.victoire ? b : 0;
      if (r) {
        if (estRoi(r)) {
          S.roi = r;
        } else {
          sacrer(r);
        }
        S.roiBas = 0;
        if (S.tour - S.roiT >= regne()) {
          fin(r);
        }
      } else if (S.roi && ++S.roiBas >= R.couronne.repit) {
        const p = S.roi;
        S.roi = 0;
        S.chutes++;
        ev('chute', { p });
      }
    }

    /* --- terrain renforcé : le minerai s'étale depuis la case cliquée, comme une conquête --- */
    function autourDe(p, c, rang, k) {
      const r = [];
      if (o[c] !== p) {
        return r;
      }
      marque++;
      let q = 0;
      let z = 0;
      let fin = 1;
      let rond = false;
      file[z++] = c;
      vu[c] = marque;
      while (q < z) {
        if (q === fin) {
          fin = z;
          rond = !rond;
        }
        const i = file[q++];
        if (S.roc[i] < rang) {
          r.push(i);
          if (r.length >= k) {
            return r;
          }
        }
        const x = i % W;
        const g1 = x > 0;
        const d1 = x < W - 1;
        const h1 = i >= W;
        const b1 = i < N - W;
        const go = (n) => {
          if (vu[n] !== marque && o[n] === p && terre[n]) {
            vu[n] = marque;
            file[z++] = n;
          }
        };
        if (g1) {
          go(i - 1);
        }
        if (d1) {
          go(i + 1);
        }
        if (h1) {
          go(i - W);
        }
        if (b1) {
          go(i + W);
        }
        if (rond) {
          if (g1 && h1) {
            go(i - W - 1);
          }
          if (d1 && h1) {
            go(i - W + 1);
          }
          if (g1 && b1) {
            go(i + W - 1);
          }
          if (d1 && b1) {
            go(i + W + 1);
          }
        }
      }
      return r;
    }
    const couvrable = (p, quoi, c) => autourDe(p, c, R.couche[RESSOURCES[quoi]].rang, 1).length > 0;
    function couvrir(p, quoi, c) {
      const l = R.couche[RESSOURCES[quoi]];
      if (!l || !p.res[quoi] || !couvrable(p.id, quoi, c)) {
        return;
      }
      p.res[quoi]--;
      const e = S.coulees.find((e) => e.p === p.id && e.rang === l.rang && e.c === c);
      if (e) {
        e.reste += l.cases;
      } else {
        S.coulees.push({ p: p.id, rang: l.rang, c, reste: l.cases });
      }
    }
    function couler() {
      for (const e of S.coulees) {
        const k = Math.min(e.reste, Math.max(10, Math.ceil(e.reste / 6)));
        const l = autourDe(e.p, e.c, e.rang, k);
        for (const i of l) {
          if (!S.roc[i]) {
            S.nRoc++;
          }
          S.roc[i] = e.rang;
          S.sale.push(i);
        }
        e.reste = l.length < k ? 0 : e.reste - k;
      }
      S.coulees = S.coulees.filter((e) => e.reste > 0);
    }

    /* --- cerveau des bots : observer, noter, agir --- */
    const part = (p, to, tr) => tr >= 100 && attaquer(p.id, to, tr);
    function penser(p) {
      const m = max(p);
      const plein = p.tr / m;
      const tri = p.sorte === TRI;
      const vois = new Map();
      const pas = p.bord.length > 900 ? 3 : 1;
      for (let k = de(pas); k < p.bord.length; k += pas) {
        const i = p.bord[k];
        v4(i, (n) => {
          if (terre[n] && o[n] !== p.id) {
            const e = vois.get(o[n]);
            if (e) {
              e.k++;
            } else {
              vois.set(o[n], { k: 1, c: n });
            }
          }
        });
      }
      for (const [a] of p.dem) {
        if (P[a].vivant && S.tour > p.dem.get(a) - R.demande + 12) {
          if (veut(p, a)) {
            allier(a, p.id);
          } else {
            p.dem.delete(a);
            ev('refus', { a, b: p.id });
          }
        }
      }
      const libre = vois.has(0) && !S.att.some((a) => a.f === p.id && !a.to && !a.src);
      if (tri) {
        const seuil = 0.5 + (p.id % 7) * 0.02;
        const res = 0.32;
        if (libre && plein > 0.12) {
          return part(p, 0, p.tr * 0.35);
        }
        if (plein > seuil) {
          const c = [...vois.keys()].filter((x) => x && !allies(p.id, x) && P[x].tr < p.tr * 1.3);
          const r = contre(p) && [...vois.keys()].find(estRoi);
          if (r) {
            part(p, r, p.tr - res * m);
          } else if (c.length && !contre(p) && alea() < 0.35) {
            part(p, c[de(c.length)], p.tr - res * m);
          }
        }
        return;
      }
      // une nation
      if (libre && plein > 0.1) {
        part(p, 0, p.tr * (plein > 0.3 ? 0.3 : 0.2));
      }
      const subi = S.att.filter((a) => a.to === p.id && !a.fin);
      const menace = subi.reduce((s, a) => s + a.tr, 0);
      if (subi.length) {
        const g1 = subi.reduce((a, b) => (b.tr > a.tr ? b : a));
        if (
          vois.has(g1.f) &&
          p.tr > menace * 0.5 &&
          !(contre(p) && !estRoi(g1.f) && P[g1.f].sorte !== HUM) &&
          alea() < 0.6
        ) {
          part(p, g1.f, Math.min(p.tr * 0.4, g1.tr * 1.2));
        }
      }
      const actives = S.att.filter((a) => a.f === p.id && a.to && !a.fin).length;
      if (plein > 0.42 && actives < 2 && menace < p.tr * 0.4) {
        let best = 0;
        let go = 0;
        for (const [x, e] of vois) {
          if (!x || allies(p.id, x)) {
            continue;
          }
          const q = P[x];
          const r = p.tr / (q.tr + 2000);
          let s =
            Math.min(r, 6) * 20 +
            (q.sorte === TRI ? 35 : 0) +
            (estTraitre(q) ? 40 : 0) -
            p.rel[x] * 0.3 +
            Math.min(20, e.k * 0.2) +
            (q.n > S.nTerre * 0.25 ? 30 : 0) +
            (S.att.some((a) => a.to === x) ? 12 : 0) +
            de(12);
          if (r < 1.05 && q.sorte !== TRI) {
            s -= 70;
          }
          if (q.nb[FORT]) {
            s -= 12;
          }
          if (q.sorte === HUM) {
            s -= [25, 10, 0, -8][niveau];
          }
          if (contre(p)) {
            s = estRoi(x) ? 200 : -1;
          }
          if (s > best) {
            best = s;
            go = x;
          }
        }
        if (best > 45) {
          if (P[go].sorte !== TRI && part(p, go, p.tr * 0.45)) {
          } else if (P[go].sorte === TRI) {
            part(p, go, Math.min(p.tr * 0.4, Math.max(p.tr * 0.2, P[go].tr * 2.2)));
          }
        } else if (niveau && !S.roi && alea() < L.trahison) {
          for (const x of p.ally.keys()) {
            if (vois.has(x) && P[x].sorte !== TRI && p.tr > P[x].tr * 3) {
              trahir(p.id, x);
              part(p, x, p.tr * 0.5);
              break;
            }
          }
        } else if (alea() < 0.35 && p.bord.length) {
          mer_(p);
        }
      }
      if (!vois.has(0) && alea() < 0.05 + (vois.size < 2 ? 0.3 : 0)) {
        mer_(p);
      }
      bati(p, vois);
      if (alea() < 0.12) {
        let b = 0;
        let t = 0;
        for (const x of vois.keys()) {
          if (
            x &&
            P[x].sorte !== TRI &&
            !allies(p.id, x) &&
            P[x].tr > p.tr * 0.8 &&
            p.rel[x] > -20 &&
            P[x].tr > t
          ) {
            t = P[x].tr;
            b = x;
          }
        }
        if (b && p.ally.size < 3) {
          demander(p.id, b);
        }
      }
      for (const [x, f] of p.ally) {
        if (f - S.tour < 250 && p.rel[x] >= 0 && !p.renouv.has(x) && P[x].tr > p.tr * 0.5) {
          demander(p.id, x);
        }
      }
      if (p.nb[SILO] && alea() < L.bombes && p.or >= cout(p, ATOME) * 1.2) {
        let b = 0;
        let t = 0;
        for (let x = 1; x < NP; x++) {
          const q = P[x];
          if (q.vivant && x !== p.id && q.sorte !== TRI && !allies(p.id, x)) {
            const s =
              q.n * (p.rel[x] < -10 ? 2 : 1) * (vois.has(x) ? 1.5 : 0.6) * (contre(p) && !estRoi(x) ? 0 : 1);
            if (s > t) {
              t = s;
              b = x;
            }
          }
        }
        if (b) {
          const cib = S.bat.filter((s) => s.o === b && s.type !== FORT);
          const c = cib.length ? cib[de(cib.length)].c : P[b].bord[de(P[b].bord.length)];
          const gros = p.or > cout(p, HYDRO) * 1.1;
          if (
            !S.bat.some((s) => s.type === SAM && s.o === b && d2(s.c, c) < R.sam.rayon ** 2) ||
            alea() < 0.3
          ) {
            construire(p, gros ? HYDRO : ATOME, c);
          }
        }
      }
    }
    function mer_(p) {
      const c0 = p.bord[de(p.bord.length)];
      if (S.bato.some((b) => b.f === p.id)) {
        return;
      }
      let bc = -1;
      let bs = 0;
      for (let k = 0; k < 40; k++) {
        const x = borne((c0 % W) + de(180) - 90, 0, W - 1);
        const y = borne(((c0 / W) | 0) + de(180) - 90, 0, H - 1);
        const i = y * W + x;
        if (!cote[i] || o[i] === p.id || (allies(p.id, o[i]) && o[i])) {
          continue;
        }
        const q = P[o[i]];
        const roi = contre(p) && o[i] && estRoi(o[i]);
        const s = ((roi ? 6 : q ? Math.min(3, p.tr / (q.tr + 1)) : 4) * 100) / (30 + dist(i, c0));
        if (q && contre(p) && !roi) {
          continue;
        }
        if ((!q || roi || p.tr > q.tr * 1.3) && s > bs) {
          bs = s;
          bc = i;
        }
      }
      if (bc >= 0) {
        debarquer(p.id, bc, 25);
      }
    }
    function bati(p, vois) {
      const env = [];
      const nb = p.nb;
      const v = nb[VILLE];
      env.push([VILLE, 3]);
      if (p.bord.some((i) => cote[i]) && nb[PORT] <= v) {
        env.push([PORT, nb[PORT] ? 1.2 : 4]);
      }
      if (nb[USINE] < v / 2) {
        env.push([USINE, 1.2]);
      }
      if (nb[FORT] < 1 + v / 3 && vois.size) {
        env.push([FORT, 1.6]);
      }
      if (v >= 2 && !nb[SILO] && L.bombes) {
        env.push([SILO, 1]);
      }
      if (v >= 2 && nb[SAM] < 1 + v / 4) {
        env.push([SAM, 1]);
      }
      if (nb[PORT] && S.nav.filter((n) => n.o === p.id).length < 1 + niveau) {
        env.push([NAVIRE, 0.7]);
      }
      if (p.envie === undefined) {
        let t = 0;
        for (const e of env) {
          t += e[1];
        }
        let r = alea() * t;
        for (const e of env) {
          r -= e[1];
          if (r <= 0) {
            p.envie = e[0];
            break;
          }
        }
        if (p.envie === undefined) {
          p.envie = VILLE;
        }
      }
      const t = p.envie;
      if (p.or < cout(p, t)) {
        return;
      }
      p.envie = undefined;
      if (t === NAVIRE) {
        const s = S.bat.find((s) => s.o === p.id && s.type === PORT && s.pret <= S.tour);
        if (s) {
          const e = eau(s.c);
          for (let k = 0; k < 12; k++) {
            const c = e + de(41) - 20 + (de(41) - 20) * W;
            if (c >= 0 && c < N && mer[c]) {
              construire(p, t, c);
              return;
            }
          }
        }
        return;
      }
      let bc = -1;
      let bs = -1e9;
      for (let k = 0; k < 30; k++) {
        let c;
        if (t === PORT || t === FORT) {
          c = p.bord[de(p.bord.length)];
          if (t === PORT && !cote[c]) {
            continue;
          }
        } else {
          c = (p.bb[1] + de(p.bb[3] - p.bb[1] + 1)) * W + p.bb[0] + de(p.bb[2] - p.bb[0] + 1);
        }
        if (o[c] !== p.id || placer(p, t, c).non) {
          continue;
        }
        let s = alea() * 10;
        if (t === FORT) {
          let e = 0;
          v4(c, (n) => {
            if (o[n] && o[n] !== p.id && !allies(p.id, o[n])) {
              e = P[o[n]].tr;
            }
          });
          s += e / 2000;
        } else if (t !== PORT) {
          let m = 1e9;
          for (let z = 0; z < p.bord.length; z += 17) {
            m = Math.min(m, d2(p.bord[z], c));
          }
          s += Math.min(40, Math.sqrt(m));
        }
        if (s > bs) {
          bs = s;
          bc = c;
        }
      }
      if (bc >= 0) {
        construire(p, t, bc);
      } else {
        const s = S.bat.find((s) => s.o === p.id && s.type === t && t !== FORT && s.pret <= S.tour);
        if (s) {
          construire(p, t, s.c);
        }
      }
    }

    /* --- territoires encerclés --- */
    const vue = new Int32Array(N);
    let tampon = 0;
    function encercles(p) {
      if (p.blinde) {
        return;
      }
      const gr = [];
      tampon++;
      for (const b of [...p.bord]) {
        if (vue[b] === tampon) {
          continue;
        }
        const l = [b];
        vue[b] = tampon;
        let ennemi = -1;
        let ok = true;
        for (let k = 0; k < l.length; k++) {
          const i = l[k];
          const x = i % W;
          if (!x || x === W - 1 || i < W || i >= N - W) {
            ok = false;
          }
          v4(i, (n) => {
            if (o[n] === p.id) {
              if (vue[n] !== tampon) {
                vue[n] = tampon;
                l.push(n);
              }
            } else if (terre[n]) {
              if (!o[n]) {
                ok = false;
              } else if (ennemi < 0) {
                ennemi = o[n];
              } else if (ennemi !== o[n]) {
                ok = false;
              }
            } else if (mer[n]) {
              ok = false;
            }
          });
        }
        gr.push({ l, e: ok ? ennemi : -1 });
      }
      let g1 = gr[0];
      for (const x of gr) {
        if (x.l.length > g1.l.length) {
          g1 = x;
        }
      }
      // les morceaux arrachés par la tempête retombent en poussière dès qu'elle est passée, sans jamais prendre plus de la moitié du pays
      for (const x of gr) {
        if (x !== g1) {
          let m = 0;
          let garde = false;
          for (const i of x.l) {
            if (S.mele[i]) {
              m++;
            }
            if (S.mele[i] === 2 || batA.has(i) || S.roc[i] > 1) {
              garde = true;
            }
          }
          if (m * 2 >= x.l.length) {
            if (sousTempete(x.l[0])) {
              p.perdu = 1;
              continue;
            }
            // 2 : miette gardée pour de bon
            if (!garde) {
              const reste = p.n - x.l.length > p.maxn / 2;
              for (const i of x.l) {
                if (reste) {
                  poussiere(i);
                } else {
                  S.mele[i] = 2;
                }
              }
              continue;
            }
            if (x.l.some((i) => S.mele[i] === 2)) {
              continue;
            }
          }
        }
        if (x.e > 0 && !allies(p.id, x.e) && (x !== g1 || (P[x.e].n > 3 * p.n && P[x.e].tr > p.tr))) {
          cause = 'siege';
          for (const i of x.l) {
            prendre(i, x.e);
          }
          cause = '';
        }
      }
    }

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
    const negocie = (a, b) =>
      !estTraitre(P[a]) &&
      !estTraitre(P[b]) &&
      !S.att.some((x) => (x.f === a && x.to === b) || (x.f === b && x.to === a));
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
            S.com.push({ id: ids++, o: s.o, to: l[i].o, ch, k: 0, or: fret(ch) });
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
    const voie = (a, b) => {
      const k = a < b ? a * N + b : b * N + a;
      let r = rails.get(k);
      if (r === undefined) {
        r = plat(Math.min(a, b), Math.max(a, b));
        rails.set(k, r);
      }
      return r;
    };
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

    /* --- tempête : elle va d'un point de terre à un autre, mélange les pays et casse des bâtiments --- */
    // traces de la tempête : comme après une bombe, la case est libre et marquée (2 = poussière, 1 = bombe)
    const ternir = (i) => {
      if (!S.radio[i]) {
        S.nRadio++;
      }
      S.radio[i] = 2;
      S.sale.push(i);
    };
    const poussiere = (i) => {
      prendre(i, 0);
      ternir(i);
    };
    // Nettoyage : un clic sur une trace envoie l'armée sur toutes celles que le pays peut atteindre, en enjambant au plus 2 cases libres
    function traces(p, c) {
      const r = [];
      const mis = new Set();
      const avant = new Map();
      marque++;
      let q = 0;
      const l = [...P[p].bord].map((i) => [i, 0]);
      while (q < l.length) {
        const [i, g] = l[q++];
        v4(i, (n) => {
          if (!terre[n] || o[n]) {
            return;
          }
          const e = S.radio[n] ? 0 : g + 1;
          if (e > 2 || (vu[n] === marque && par[n] <= e)) {
            return;
          }
          vu[n] = marque;
          par[n] = e;
          if (!mis.has(n)) {
            avant.set(n, i);
            if (!e) {
              const ch = [];
              for (let k = n; k !== undefined && !mis.has(k) && !o[k]; k = avant.get(k)) {
                ch.push(k);
              }
              for (const k of ch.reverse()) {
                mis.add(k);
                r.push(k);
              }
            }
          }
          l.push([n, e]);
        });
      }
      return c === undefined || mis.has(c) ? r : [];
    }
    function nettoyer() {
      for (const e of S.nets) {
        const p = P[e.p];
        let k = Math.max(12, Math.ceil(e.l.length / 15));
        if (!p.vivant) {
          e.fin = 1;
          continue;
        }
        while (k-- > 0 && e.k < e.l.length) {
          const i = e.l[e.k++];
          if (o[i]) {
            continue;
          }
          const x = i % W;
          if (!(
            (x && o[i - 1] === p.id) ||
            (x < W - 1 && o[i + 1] === p.id) ||
            (i >= W && o[i - W] === p.id) ||
            (i < N - W && o[i + W] === p.id)
          )) {
            continue;
          }
          const pa = Math.round(
            ((R.pertes[genre[i]] * (S.radio[i] === 1 ? 3 : S.radio[i] === 2 ? 1 / R.tempete.nettoyage : 1)) /
              5) *
              R.echelle,
          );
          if (e.tr < pa) {
            ev('epuise', { p: p.id });
            e.k = e.l.length;
            break;
          }
          e.tr -= pa;
          prendre(i, p.id);
        }
        if (e.k >= e.l.length) {
          p.tr += e.tr;
          e.fin = 1;
        }
      }
      S.nets = S.nets.filter((e) => !e.fin);
    }
    const caseTerre = () => {
      let c;
      if (!S.nTerre) {
        return 0;
      }
      do {
        c = de(N);
      } while (!terre[c]);
      return c;
    };
    const sousTempete = (i) => {
      const t = S.temp;
      return !!t && ((i % W) - t.x / 100) ** 2 + (((i / W) | 0) - t.y / 100) ** 2 <= (t.r + 2) ** 2;
    };
    function tempeter() {
      const t = S.temp;
      const c = R.tempete;
      if (!t) {
        return;
      }
      t.f = t.fixe || borne(10 + Math.floor(((S.tour - S.debut) * 90) / c.monte), 10, 100);
      t.g = S.tour < t.gros ? Math.min(R.geante.taille, t.g + 0.8) : Math.max(1, t.g - 0.8);
      t.r = (c.rayon[0] + ((c.rayon[1] - c.rayon[0]) * t.f) / 100) * t.g;
      const dx = (t.but % W) * 100 - t.x;
      const dy = ((t.but / W) | 0) * 100 - t.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 800) {
        t.but = caseTerre();
      } else {
        t.vx += Math.round(((dx / d) * c.vitesse - t.vx) / 15);
        t.vy += Math.round(((dy / d) * c.vitesse - t.vy) / 15);
      }
      if (!t.fige) {
        t.x = borne(t.x + t.vx, 0, (W - 1) * 100);
      }
      if (!t.fige) {
        t.y = borne(t.y + t.vy, 0, (H - 1) * 100);
      }
      const r = Math.ceil(t.r);
      const cx = Math.round(t.x / 100);
      const cy = Math.round(t.y / 100);
      // une case au hasard sous la tempête : ni bâtiment, ni diamant, ni netherite, ni très petit pays
      const tire = (X, Y, e) => {
        const x = X + de(2 * e + 1) - e;
        const y = Y + de(2 * e + 1) - e;
        if ((x - cx) ** 2 + (y - cy) ** 2 > t.r * t.r || x < 0 || y < 0 || x >= W || y >= H) {
          return -1;
        }
        const i = y * W + x;
        return !terre[i] || batA.has(i) || S.roc[i] > 1 || (o[i] && P[o[i]].n < 30) ? -1 : i;
      };
      for (
        let k = Math.round(c.melange[0] + ((c.melange[1] - c.melange[0]) * t.f) / 100) * t.g * t.g;
        k > 0;
        k--
      ) {
        const i = tire(cx, cy, r);
        if (i < 0) {
          continue;
        }
        const j = tire(i % W, (i / W) | 0, Math.min(r, 20));
        if (j < 0 || o[i] === o[j] || (P[o[i]] && P[o[i]].blinde) || (P[o[j]] && P[o[j]].blinde)) {
          continue;
        }
        const a = o[i];
        const b = o[j];
        prendre(i, b);
        prendre(j, a);
        for (const n of [i, j]) {
          S.mele[n] = 1;
          v4(n, (m) => {
            if (terre[m]) {
              S.mele[m] = 1;
            }
          });
          if (!o[n]) {
            ternir(n);
          }
        }
      }
      if (S.tour % 5 === 0) {
        const n = new Map();
        couvre(null, cy * W + cx, t.r * t.r, (i) => {
          const p = o[i];
          if (p) {
            n.set(p, (n.get(p) || 0) + 1);
          }
        });
        let v = 0;
        let m = 0;
        for (const [p, k] of n) {
          if (k > m || (k === m && p < v)) {
            m = k;
            v = p;
          }
        }
        t.v = v;
      }
      if (S.tour % 10 === 0) {
        for (const s of S.bat.filter((s) => sousTempete(s.c) && !(S.roc[s.c] > 1))) {
          if (de(100000) < c.casse * t.f) {
            ev('ravage', { p: s.o, type: s.type, c: s.c });
            detruire(s);
          }
        }
      }
    }
    // changement de pays : deux adversaires échangent leurs terres, avec bâtiments et minerais. Troupes, or et améliorations restent à chacun
    const echangeable = (p, x) => ent(x, 1, NP - 1) && P[x].vivant && P[p].vivant && !allies(p, x);
    function echanger(a, b) {
      const p = P[a];
      const q = P[b];
      const autre = (x) => (x === a ? b : x === b ? a : x);
      for (let i = 0; i < N; i++) {
        if (o[i] === a) {
          o[i] = b;
        } else if (o[i] === b) {
          o[i] = a;
        }
      }
      for (const k of ['n', 'bord', 'bb', 'nb']) {
        const v = p[k];
        p[k] = q[k];
        q[k] = v;
      }
      for (const s of S.bat) {
        if (s.o === a || s.o === b) {
          const y = autre(s.o);
          P[s.o].faits[s.type] -= s.paye[s.o] || 0;
          P[y].faits[s.type] += s.paye[y] || 0;
          s.o = y;
        }
      }
      // les deux rappellent leurs troupes, les autres attaquants visent toujours les mêmes terres
      for (const x of S.att) {
        if (x.fin) {
          continue;
        }
        if (x.f === a || x.f === b) {
          P[x.f].tr += x.tr;
          x.fin = 1;
        } else {
          x.to = autre(x.to);
        }
      }
      for (const e of S.nets) {
        if (e.p === a || e.p === b) {
          P[e.p].tr += e.tr;
          e.fin = 1;
        }
      }
      S.nets = S.nets.filter((e) => !e.fin);
      for (const e of S.coulees) {
        e.p = autre(e.p);
      }
      for (const m of S.mis) {
        m.to = autre(m.to);
      }
      for (const x of [p, q]) {
        x.maxn = x.n;
        x.perdu = 1;
      }
      q.rel[a] = -100;
      S.refait = true;
    }
    // fantôme : un joueur mort revient dans un pays de bot tiré au hasard parmi ceux qui ont moins de terres que le plus petit des vrais joueurs, sinon dans le plus petit de tous
    const peutRevenir = (p) =>
      S.phase === 1 &&
      !!p &&
      p.sorte === HUM &&
      !p.vivant &&
      S.tour - S.debut < R.fantome.limite &&
      P.some((q) => q && q.vivant && q.sorte !== HUM);
    function revenir(p) {
      const a = p.id;
      const tous = P.filter((q) => q && q.vivant && q.sorte !== HUM).sort((x, y) => x.n - y.n || x.id - y.id);
      const bots = tous.some((q) => q.n >= R.fantome.mini) ? tous.filter((q) => q.n >= R.fantome.mini) : tous;
      const gens = P.filter((q) => q && q.sorte === HUM && q.vivant && !q.absent);
      const l = gens.length
        ? bots.filter((q) => q.n < Math.min(...gens.map((g) => g.n)))
        : bots.slice(0, Math.ceil(bots.length / 2));
      const q = l.length ? l[de(l.length)] : bots[0];
      const b = q.id; // plus aucun vrai joueur : dans la moitié la plus faible
      // les attaques en cours contre ce pays s'arrêtent
      for (const x of S.att) {
        if (!x.fin && x.to === b) {
          P[x.f].tr += x.tr;
          x.fin = 1;
        }
      }
      for (const x of S.bato) {
        if (x.f === b) {
          q.tr += x.tr;
        }
      }
      for (const n of S.nav) {
        if (n.o === b) {
          n.o = a;
        }
      }
      p.vivant = true;
      p.absent = false;
      echanger(a, b);
      p.tr = q.tr;
      p.or += q.or;
      p.action = 0;
      p.traitre = 0;
      p.poison = 0;
      p.libre = R.fantome.gratuites;
      p.dem.clear();
      p.renouv.clear();
      for (const k of P) {
        if (k && k.rel) {
          k.rel[a] = 0;
        }
      }
      clore(b);
      ev('fantome', { p: a, q: b });
    }
    // poison : un pays vivant, ni soi ni un allié, qui n'est pas déjà empoisonné
    const empoisonnable = (p, x) =>
      ent(x, 1, NP - 1) && P[x].vivant && !allies(p, x) && P[x].poison <= S.tour;
    // laser : une bande descend du haut en bas de la carte. Tout y devient de l'eau pour toujours, terres du tireur comprises
    // la mer a changé : les routes des cargos aussi
    function raser() {
      for (const z of S.lasers) {
        const y1 = Math.min(H, Math.ceil((H * ++z.t) / R.laser.duree));
        const g = R.laser.largeur >> 1;
        const a = Math.max(0, z.x - g);
        const b = Math.min(W - 1, z.x + g);
        cause = 'laser';
        tueur = z.p;
        const vus = new Set();
        for (; z.l < y1; z.l++) {
          for (let i = z.l * W + a; i <= z.l * W + b; i++) {
            const q = o[i];
            if (q && P[q].blinde) {
              continue;
            }
            if (q) {
              if (P[q].sorte !== HUM && !allies(z.p, q)) {
                vus.add(q);
              }
              prendre(i, 0);
            }
            if (batA.has(i)) {
              detruire(batA.get(i));
            }
            if (S.radio[i]) {
              S.radio[i] = 0;
              S.nRadio--;
            }
            if (S.roc[i]) {
              S.roc[i] = 0;
              S.nRoc--;
            }
            S.mele[i] = 0;
            if (terre[i]) {
              terre[i] = 0;
              S.nTerre--;
              S.vide--;
            }
            mer[i] = 1;
            cote[i] = 0;
            S.sale.push(i);
            v4(i, (n) => {
              if (terre[n]) {
                cote[n] = 1;
              }
            });
          }
        }
        cause = '';
        tueur = 0;
        for (const q of vus) {
          if (P[q].vivant) {
            P[q].rel[z.p] = -100;
          }
        }
        if (z.l >= H) {
          z.fin = 1;
          ev('rase', { p: z.p, x: z.x });
        }
      }
      S.lasers = S.lasers.filter((z) => !z.fin);
      routes.clear();
      rails.clear();
    }
    // une action : gratuite et sans attente tant qu'il en reste au fantôme
    const servir = (p) => {
      if (p.libre > 0) {
        p.libre--;
      } else {
        p.action = S.tour + (p.testeur ? 0 : attente(p));
      }
    };
    // deuxième dimension : un autre vrai joueur, présent, qui n'y est pas déjà
    const envoyable = (p, x) =>
      ent(x, 1, NP - 1) &&
      P[x].sorte === HUM &&
      P[x].vivant &&
      !P[x].absent &&
      P[x].dimFin <= S.tour &&
      (x !== p || P[p].testeur);
    // autel maudit terminé, et cible qui n'est ni soi-même ni un allié
    const autel = (p) => S.bat.find((s) => s.type === AUTEL && s.o === p && s.pret <= S.tour);
    const maudissable = (p, x) => !!autel(p) && x !== p && !!P[x] && P[x].vivant && !allies(p, x);
    // troupes qu'on peut encore tuer dans ce pays : jamais sous R.mauditMin % de son maximum
    const quota = (q) => Math.max(0, q.tr - Math.ceil((max(q) * R.mauditMin) / 100));
    /* --- panneau testeur : ordre 23, ignoré pour un joueur qui n'est pas testeur --- */
    // donne à q cette part des terres : il grandit depuis ses frontières (les autres vrais joueurs en dernier), ou ne garde que le tour de son centre
    function etendre(q, pct) {
      const but = borne(Math.round(((S.nTerre - S.nRadio) * pct) / 100), 1, Math.max(1, S.nTerre - 1));
      marque++;
      let a = 0;
      let z = 0;
      const voir = (n) => {
        if (vu[n] !== marque && terre[n]) {
          vu[n] = marque;
          file[z++] = n;
        }
      };
      if (q.n < but) {
        const ami = (i) => o[i] !== q.id && o[i] && P[o[i]].sorte === HUM;
        for (const i of [...q.bord]) {
          voir(i);
        }
        while (a < z && q.n < but) {
          const i = file[a++];
          if (ami(i)) {
            continue;
          }
          prendre(i, q.id);
          v4(i, voir);
        }
        for (const tous of [0, 1]) {
          for (let i = 0; i < N && q.n < but; i++) {
            if (terre[i] && (tous || !ami(i))) {
              prendre(i, q.id);
            }
          }
        }
        return;
      }
      const X = (q.bb[0] + q.bb[2]) / 2;
      const Y = (q.bb[1] + q.bb[3]) / 2;
      let c = -1;
      let m = 1e9;
      for (let i = 0; i < N; i++) {
        if (o[i] === q.id) {
          const d = ((i % W) - X) ** 2 + (((i / W) | 0) - Y) ** 2;
          if (d < m) {
            m = d;
            c = i;
          }
        }
      }
      voir(c);
      while (a < z && z < but) {
        v4(file[a++], (n) => {
          if (o[n] === q.id && z < but) {
            voir(n);
          }
        });
      }
      for (let i = 0; i < N; i++) {
        if (o[i] === q.id && vu[i] !== marque) {
          prendre(i, 0);
        }
      }
    }
    function tester(p, x, y, z) {
      const T = OUTIL;
      const q = ent(y, 1, NP - 1) ? P[y] : null;
      const vif = q && q.vivant;
      const la = ent(y, 0, N - 1);
      const t = S.temp;
      if (x === T.TERRES && vif && ent(z, 1, 99)) {
        etendre(q, z);
      } else if (x === T.TROUPES && vif) {
        q.tr = z ? max(q) : 1;
      } else if (x === T.OR && vif && ent(z, 0, 1000)) {
        q.or = z ? q.or + z * 1e6 : 0;
      } else if (x === T.MINERAIS && vif && ent(z, 0, 1000)) {
        q.res = q.res.map((n, i) => (i === 4 ? n : z ? n + z : 0));
      } else if (x === T.MAGIE && vif && ent(z, 0, 1000)) {
        q.res[4] = z ? q.res[4] + z : 0;
      } else if (x === T.MINE && vif && ent(z, 0, R.mine.length)) {
        q.mine = z;
      } else if (x === T.BOOST && vif && ent(z, 0, 100)) {
        q.jeux = z ? q.jeux + z : 0;
      } else if (x === T.INVINCIBLE && vif) {
        q.blinde = q.blinde ? 0 : 1;
      } else if (x === T.CHANTIERS && vif) {
        for (const s of S.bat) {
          if (s.o === y) {
            s.pret = Math.min(s.pret, S.tour);
            s.cd = 0;
          }
        }
      } else if (x === T.ALLIER && vif && p.vivant && !allies(p.id, y)) {
        allier(p.id, y, 1);
      } else if (x === T.ATTAQUER && vif && p.vivant && y !== p.id && touche(y, p.id)) {
        if (p.ally.has(y)) {
          p.ally.delete(y);
          q.ally.delete(p.id);
        }
        if (q.rel) {
          q.rel[p.id] = -100;
        }
        attaquer(y, p.id, q.tr * 0.6);
      } else if (x === T.ECHANGER && vif && p.vivant && y !== p.id) {
        echanger(p.id, y);
      } else if (x === T.TUER && vif) {
        q.blinde = 0;
        for (let i = 0; i < N; i++) {
          if (o[i] === y) {
            prendre(i, 0);
          }
        }
      } else if (x === T.PEINDRE && la && ent(z, 0, NP * 100)) {
        const a = (z / 100) | 0;
        const r = z % 100;
        const g = P[a];
        if (a && !g) {
          return;
        }
        let n = 0;
        couvre(null, y, r * r, (i) => {
          if (terre[i] && o[i] !== a) {
            prendre(i, a);
            n++;
          }
        });
        if (g && !g.vivant && n) {
          g.vivant = true;
          g.tr = Math.max(g.tr, 1e5);
          g.action = 0;
        }
      } else if (x === T.BOMBE && la && terre[y] && ent(z, ATOME, MIRV) && (z !== MIRV || o[y])) {
        S.mis.push({ id: ids++, o: p.id, type: z, de: y, c: y, t0: S.tour, fin: S.tour + 4, to: o[y] });
      } else if (x === T.TEMPETE && la && t) {
        Object.assign(t, { x: (y % W) * 100, y: ((y / W) | 0) * 100, vx: 0, vy: 0, but: y });
      } else if (x === T.FORCE && t && ent(z, 0, 100)) {
        t.fixe = z;
      } else if (x === T.IMMOBILE && t) {
        t.fige = t.fige ? 0 : 1;
      } else if (x === T.GEANTE && t) {
        t.gros = S.tour + R.geante.duree + 5;
      } else if (x === T.CHRONO && ent(z, 0, 3600)) {
        S.debut = z ? S.debut - z * 10 : S.tour;
      } else if (x === T.REGNE && S.roi && ent(z, 0, 3600)) {
        S.roiT -= z * 10;
      } else if (x === T.GELER) {
        S.fige = S.fige ? 0 : 1;
      } else if (x === T.NETTOYER) {
        for (let i = 0; i < N; i++) {
          if (S.radio[i]) {
            S.radio[i] = 0;
            S.sale.push(i);
          }
        }
        S.nRadio = 0;
      } else {
        return;
      }
      ev('test', { p: p.id, x, y, z });
    }
    /* --- ordres des joueurs --- */
    const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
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
          divin = true;
          try {
            tester(p, x, y, z);
          } finally {
            divin = false;
          }
        }
        return;
      }
      if (!p || (!p.vivant && S.phase)) {
        return;
      }
      if (t === 0) {
        if (S.phase === 0 && ent(x, 0, N - 1) && terre[x] && !o[x]) {
          couvre(null, p.depart ?? x, 9, (i) => {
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
    const prendre0 = (i) => {
      const a = o[i];
      if (pos[i] >= 0) {
        oter(i, a);
      }
      P[a].n--;
      S.vide++;
      o[i] = 0;
      S.sale.push(i);
      v4(i, bordure);
    };

    for (const [p, c] of [...(S._n || []), ...(S._t || [])]) {
      poser(p, c);
    }
    delete S._n;
    delete S._t;
    /* --- un tour de jeu --- */
    S.pas = (ordres) => {
      S.tour++;
      for (const e of ordres) {
        ordre(e[1], e[3], e[4], e[5], e[6]);
      }
      if (S.phase === 2) {
        return;
      }
      if (S.phase === 0) {
        if (S.tour < S.finChoix) {
          return;
        }
        for (const p of P) {
          if (p && p.sorte === HUM && p.depart === undefined) {
            let c;
            do {
              c = de(N);
            } while (!terre[c] || fleuve[c] || o[c]);
            poser(p, c);
          }
        }
        S.phase = 1;
        S.debut = S.tour;
        {
          const c = caseTerre();
          S.temp = {
            x: (c % W) * 100,
            y: ((c / W) | 0) * 100,
            vx: 0,
            vy: 0,
            but: caseTerre(),
            f: 0,
            r: 0,
            v: 0,
            g: 1,
            gros: 0,
          };
        }
        for (const p of P) {
          if (p) {
            p.bb = p.bb;
          }
        }
        ev('debut', {});
        return;
      }
      const T = S.tour;
      for (let i = 1; i < NP; i++) {
        const p = P[i];
        if (!p.vivant) {
          continue;
        }
        const m = max(p);
        p.gain = pousse(p, m);
        if (p.poison > T && p.gain > 0) {
          p.gain = 0;
        }
        p.cap = m;
        p.tr = Math.max(0, p.tr + p.gain);
        p.rev = orNet(p, revenu(p));
        p.or += p.rev;
        if (p.testeur && !p.absent) {
          p.or = R.orTesteur;
        }
        if ((T + i) % 10 === 0) {
          p.moy += (p.var - p.moy) / 25;
          p.var = 0;
        }
      }
      if (S.songe) {
        hanter();
      }
      tempeter();
      if (S.nets.length) {
        nettoyer();
      }
      for (const a of S.att) {
        if (!a.fin) {
          avancer(a);
        }
      }
      S.att = S.att.filter((a) => !a.fin && P[a.f].vivant);
      for (let i = 1; i <= joueurs.length; i++) {
        if (P[i].dimFin === T) {
          ev('retour', { p: P[i].dimPar, to: i });
        }
      }
      marine();
      if (S.coulees.length) {
        couler();
      }
      if (S.lasers.length) {
        raser();
      }
      for (const m of S.mis) {
        if (T >= m.fin) {
          explose(m);
          m.ok = 1;
        }
      }
      S.mis = S.mis.filter((m) => !m.ok);
      for (let i = 1; i < NP; i++) {
        const p = P[i];
        if (!p.vivant) {
          continue;
        }
        if (p.sorte !== HUM || p.absent) {
          if (!S.fige && (T + i * 7) % (p.sorte === TRI ? 20 : L.reflexe) === 0) {
            penser(p);
          }
        }
        if ((T + i) % 20 === 0 && p.vivant && p.bord.length && (p.perdu || p.n < 3000)) {
          p.perdu = 0;
          encercles(p);
        }
        if ((T + i) % 100 === 0) {
          for (let k = 1; k < NP; k++) {
            if (p.rel[k]) {
              p.rel[k] += p.rel[k] > 0 ? -1 : p.rel[k] < -60 ? 1 : 2;
            }
          }
        }
        if ((T + i) % 5 === 0) {
          for (const [a, f] of p.dem) {
            if (T > f) {
              p.dem.delete(a);
            }
          }
          for (const [a, f] of p.ally) {
            if (T > f) {
              p.ally.delete(a);
              P[a].ally.delete(i);
              p.renouv.delete(a);
              P[a].renouv.delete(i);
              ev('fini', { a: i, b: a });
            } else if (i < a && f - T <= 300 && f - T > 295) {
              ev('bientot', { a: i, b: a });
            }
          }
        }
      }
      if (T % 10 === 0) {
        regner();
      }
    };
    S.de = de;
    /* --- deuxième dimension : une copie de la partie, vue par la seule victime. La vraie partie n'en sait rien --- */
    S.copie = () => {
      const d = {};
      for (const k in S) {
        if (typeof S[k] !== 'function' && k !== 'source') {
          d[k] = S[k];
        }
      }
      d.ev = [];
      const c = structuredClone({ S: d, g, ids, pos, batA });
      for (const a of c.S.att) {
        if (a.tas) {
          a.tas = Object.assign(new Tas(), a.tas);
        }
      }
      const F = creer(cfg, c);
      F.source = S;
      return F;
    };
    const bots = (v) => P.filter((p) => p && p.vivant && p.sorte !== HUM && p.id !== v);
    const force = (p, q) => Math.max(p.tr * 0.7, Math.min(q.tr * 0.5, max(p)));
    // côtes de bots les plus proches par la mer : [bot, chemin jusqu'à v, case de débarquement]
    function approches(v, nb) {
      marque++;
      let q = 0;
      let z = 0;
      const r = [];
      const deja = new Set();
      for (const i of P[v].bord) {
        if (cote[i]) {
          v4(i, (n) => {
            if (mer[n] && vu[n] !== marque) {
              vu[n] = marque;
              par[n] = -1;
              file[z++] = n;
            }
          });
        }
      }
      while (q < z && q < 250000 && r.length < nb) {
        const i = file[q++];
        v4(i, (n) => {
          if (mer[n]) {
            if (vu[n] !== marque) {
              vu[n] = marque;
              par[n] = i;
              file[z++] = n;
            }
            return;
          }
          const b = o[n];
          if (!b || b === v || deja.has(b) || P[b].sorte === HUM || r.length >= nb) {
            return;
          }
          deja.add(b);
          const ch = [];
          for (let k = i; k >= 0; k = par[k]) {
            ch.push(k);
          }
          let dst = -1;
          v4(ch[ch.length - 1], (m) => {
            if (o[m] === v) {
              dst = m;
            }
          });
          if (dst >= 0) {
            r.push([b, ch, dst]);
          }
        });
      }
      return r;
    }
    // à n'appeler que sur une copie : quelques bots, juste assez pour que v se croie perdu. Des voisins si possible, les plus forts d'abord et ses alliés en dernier
    // renfort discret si l'attaque est déjà lancée
    const hante = (p, t) => {
      const v = S.songe;
      const q = P[v];
      if (allies(p.id, v)) {
        trahir(p.id, v);
      }
      p.traitre = 0;
      p.rel[v] = -100;
      p.dem.delete(v);
      q.dem.delete(p.id);
      const a = S.att.find((a) => a.f === p.id && a.to === v && !a.fin && !a.src);
      if (a) {
        a.tr += t;
      } else {
        p.tr += t;
        attaquer(p.id, v, t);
      }
    };
    const voisins = (v) =>
      bots(v)
        .filter((p) => !S.hantent.includes(p.id) && touche(p.id, v))
        .sort((a, b) => allies(a.id, v) - allies(b.id, v) || b.tr - a.tr || a.id - b.id);
    S.cauchemar = (v) => {
      const q = P[v];
      const n = R.dimension.attaquants;
      S.songe = v;
      S.songeN = q.n;
      S.songeT = S.tour;
      S.mini = 30;
      S.hantent = [];
      for (const p of voisins(v).slice(0, n)) {
        S.hantent.push(p.id);
        hante(p, force(p, q));
      }
      if (S.hantent.length < n) {
        for (const [f, ch, dst] of approches(v, n)) {
          if (S.hantent.length >= n) {
            break;
          }
          if (S.hantent.includes(f)) {
            continue;
          }
          S.hantent.push(f);
          const t = Math.floor(force(P[f], q));
          S.bato.push({ id: ids++, f, to: v, tr: t, ch, k: Math.max(0, ch.length - 10 - de(12)), dst });
          ev('bateau', { f, to: v, tr: t });
        }
      }
      // pays isolé : les plus proches surgissent sur sa frontière
      if (S.hantent.length < n && q.bord.length) {
        const c = q.bord[0];
        for (const p of bots(v)
          .filter((p) => p.bord.length && !S.hantent.includes(p.id))
          .sort((a, b) => d2(a.bord[0], c) - d2(b.bord[0], c) || a.id - b.id)
          .slice(0, n - S.hantent.length)) {
          if (q.n <= S.mini) {
            break;
          }
          S.hantent.push(p.id);
          const i = q.bord[de(q.bord.length)];
          prendre(i, p.id);
          attaquer(p.id, v, Math.floor(force(p, q)), i);
        }
      }
    };
    // le pays doit fondre à un rythme donné : en retard, les mêmes insistent, puis un seul voisin de plus s'y met
    function hanter() {
      const v = S.songe;
      const q = P[v];
      const t = S.tour - S.songeT;
      const k = Math.min(1, t / R.dimension.duree);
      S.mini = Math.max(30, S.songeN * (1 - (1 - R.dimension.mini) * Math.pow(k, 0.8)));
      if (!q.vivant || S.tour % 5) {
        return;
      }
      const retard = q.n > S.mini * 1.15 + 20;
      if (retard && t >= 10 && t % 10 < 5 && S.hantent.length < R.dimension.renforts) {
        const p = voisins(v)[0];
        if (p) {
          S.hantent.push(p.id);
          hante(p, force(p, q));
          return;
        }
      }
      for (const i of S.hantent) {
        const p = P[i];
        if (p.vivant && touche(i, v) && (retard || !S.att.some((a) => a.f === i && a.to === v && !a.fin))) {
          hante(p, force(p, q));
        }
      }
    }
    S.empreinte = () => {
      let h =
        g ^
        S.tour ^
        (S.nRoc << 8) ^
        (S.nRadio << 4) ^
        Math.imul(S.roi * 7919 + S.roiT + S.chutes, 31) ^
        Math.imul(S.nTerre, 40503);
      if (S.temp) {
        h = Math.imul(h ^ S.temp.x, 16777619) ^ S.temp.y;
      }
      for (let i = 1; i < NP; i++) {
        const p = P[i];
        h = Math.imul(h ^ p.n, 16777619);
        h = Math.imul(h ^ (p.tr | 0), 16777619);
        h = Math.imul(h ^ (p.or | 0), 16777619);
        if (p.sorte === HUM) {
          for (const k of [
            p.poison,
            p.mine,
            p.multi,
            p.hate,
            p.double,
            p.geante,
            p.jeux,
            p.libre,
            ...p.res,
          ]) {
            h = Math.imul(h ^ k, 16777619);
          }
        }
      }
      return (h >>> 0) % 1e9;
    };
    return Object.assign(S, {
      max,
      cout,
      placer,
      allies,
      touche,
      estTraitre,
      veut,
      rive,
      trajet,
      autel,
      maudissable,
      envoyable,
      empoisonnable,
      echangeable,
      peutRevenir,
      estRoi,
      regne,
      traces,
      quota,
      essaiAttaque: attaquer,
      avance: avancer,
      mienne: (id) => P[id],
      couvrable,
      fret,
      portee,
      total: () => Math.max(1, S.nTerre - S.nRadio),
    });
  }
  return {
    charger,
    creer,
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get N() {
      return N;
    },
    get terre() {
      return terre;
    },
    get mer() {
      return mer;
    },
    get relief() {
      return relief;
    },
    get fleuve() {
      return fleuve;
    },
    get cote() {
      return cote;
    },
    HUM,
    NAT,
    TRI,
  };
})();
if (typeof module !== 'undefined') {
  module.exports = Moteur;
}
