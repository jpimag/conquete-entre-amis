// Six parties entières, jouées avec un scénario fixe qui utilise tous les ordres du jeu.
// Le résultat doit rester exactement celui de parties.json : ce test sonne dès que le jeu ne se calcule plus pareil.
// Après un changement voulu des règles (et de R.version) : node tests/moteur/parties.js --enregistrer
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { M, MAPGEO, verif } from '../outils/moteur.js';

const FICHIER = join(import.meta.dirname, 'parties.json');
const W = MAPGEO.W;
const N = W * MAPGEO.H;
const melange = (h, v) => Math.imul(h ^ v, 16777619) >>> 0;
const hacher = (h, x) => {
  if (typeof x === 'number') {
    if (Number.isInteger(x)) {
      return melange(h, x | 0);
    }
    const f = new Float64Array([x]);
    const u = new Uint32Array(f.buffer);
    return melange(melange(h, u[0]), u[1]);
  }
  if (typeof x === 'string') {
    for (let i = 0; i < x.length; i++) {
      h = melange(h, x.charCodeAt(i));
    }
    return h;
  }
  if (typeof x === 'boolean') {
    return melange(h, x ? 1 : 2);
  }
  if (x == null) {
    return melange(h, 3);
  }
  if (x instanceof Map || x instanceof Set) {
    return hacher(h, [...x]);
  }
  if (ArrayBuffer.isView(x) || Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) {
      h = hacher(h, x[i]);
    }
    return h;
  }
  return hacher(
    h,
    Object.values(x).filter((v) => typeof v !== 'function'),
  );
};
const etat = (S) => {
  let h = 2166136261;
  for (const l of [S.o, S.roc, S.radio, S.mele, S.terre, S.mer, S.cote]) {
    h = hacher(h, l);
  }
  for (const p of S.P) {
    if (p) {
      h = hacher(h, [
        p.n,
        p.tr,
        p.or,
        p.bord,
        p.ally,
        p.dem,
        p.renouv,
        p.rel,
        p.res,
        p.nb,
        p.faits,
        p.moy,
        p.rev,
        p.action,
        p.traitre,
        p.bb,
        p.mine,
        p.multi,
        p.hate,
        p.jeux,
        p.libre,
        p.poison,
      ]);
    }
  }
  return hacher(h, [
    S.att.map((a) => [a.id, a.f, a.to, a.tr, a.repli]),
    S.bat.map((s) => [s.id, s.type, s.c, s.o, s.niv, s.pret, s.cd]),
    S.bato.map((b) => [b.f, b.to, b.tr, b.k, b.ch]),
    S.com.map((b) => [b.o, b.to, b.k, b.or]),
    S.nav.map((n) => [n.o, n.c, n.pv]),
    S.trains.map((t) => [t.o, t.a, t.b, t.fin]),
    S.mis.length,
    S.nRoc,
    S.nRadio,
    S.nTerre,
    S.roi,
    S.roiT,
    S.temp && [S.temp.x, S.temp.y, S.temp.f],
  ]);
};
// générateur du scénario, indépendant du jeu
const gen = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function partie({ graine, niveau, equipe, joueurs, tours, testeur, tribus = 100 }) {
  const a = gen(graine * 77 + 1);
  const de = (n) => Math.floor(a() * n);
  const S = M.creer({
    graine,
    niveau,
    equipe,
    tribus,
    joueurs: Array.from({ length: joueurs }, (_, i) => ({ nom: 'J' + (i + 1), cle: 'c' + i, testeur })),
  });
  const dep = [
    [2, 47],
    [-4, 39.5],
    [12, 43],
    [20, 52],
  ];
  const caseDe = ([lo, la]) =>
    Math.floor((MAPGEO.lat0 - la) * 13.5) * W + Math.floor((lo - MAPGEO.lon0) * 13.5);
  let seq = 0;
  let ev = 2166136261;
  const r = [];
  for (let t = 1; t <= tours; t++) {
    const o = [];
    const mettre = (j, ...q) => o.push([t, j, ++seq, q[0], q[1] || 0, q[2] || 0, q[3] || 0]);
    if (t === 1) {
      for (let j = 1; j <= joueurs; j++) {
        mettre(j, 0, caseDe(dep[j - 1]));
      }
    } else if (S.phase === 1) {
      for (let j = 1; j <= joueurs; j++) {
        const p = S.P[j];
        const NP = S.P.length;
        if (!p.vivant) {
          if (de(60) === 0) {
            mettre(j, 22);
          }
          continue;
        }
        const b = p.bord;
        const cb = () => (b.length ? b[de(b.length)] : de(N));
        const vois = () => {
          const i = cb();
          for (const d of [1, -1, W, -W]) {
            if (S.o[i + d] !== j && S.terre[i + d]) {
              return S.o[i + d];
            }
          }
          return 0;
        };
        const dedans = () => {
          const q = p.bb;
          for (let k = 0; k < 20; k++) {
            const i = (q[1] + de(q[3] - q[1] + 1)) * W + q[0] + de(q[2] - q[0] + 1);
            if (S.o[i] === j) {
              return i;
            }
          }
          return cb();
        };
        if (testeur && t % 200 === 50) {
          mettre(j, 23, 4, j, 20);
          mettre(j, 23, 5, j, 400);
          if (t % 400 === 50) {
            mettre(j, 23, 3, j, 100);
          }
        }
        if (t % 15 === j) {
          mettre(j, 1, vois(), 10 + de(50));
        }
        const k = de(26);
        if (t % 4) {
          continue;
        }
        if (k < 5) {
          mettre(j, 3, de(7), k === 3 ? cb() : dedans());
        } else if (k === 5) {
          mettre(j, 3, 7 + de(3), de(N));
        } else if (k === 6) {
          mettre(j, 2, de(N), 10 + de(40));
        } else if (k === 7) {
          mettre(j, 4, 1 + de(NP - 1));
        } else if (k === 8) {
          for (const x of p.dem.keys()) {
            mettre(j, 5, x, de(2));
          }
        } else if (k === 9 && p.ally.size && de(4) === 0) {
          mettre(j, 6, [...p.ally.keys()][0]);
        } else if (k === 10 && S.att.length) {
          mettre(j, 7, S.att[de(S.att.length)].id);
        } else if (k === 11 && p.ally.size) {
          mettre(j, 8 + de(2), [...p.ally.keys()][0], 10);
        } else if (k === 12 || k === 13) {
          mettre(j, 10, de(8));
        } else if (k === 14) {
          mettre(j, 13, de(4), dedans());
        } else if (k === 15) {
          mettre(j, 14, 1 + de(NP - 1));
        } else if (k === 16) {
          mettre(j, 15, 1 + de(joueurs));
        } else if (k === 17 || k === 18) {
          const x = de(9);
          mettre(
            j,
            16,
            x,
            x === 1
              ? dedans()
              : x === 6
                ? de(W * (de(8) ? 1 : 0) + 1)
                : x === 2
                  ? 1 + de(joueurs)
                  : 1 + de(NP - 1),
          );
        } else if (k === 19) {
          mettre(j, 17, 1 + de(NP - 1), 1 + de(30));
        } else if (k === 20 && de(3) === 0) {
          mettre(j, 18);
        } else if (k === 21 && de(12) === 0) {
          mettre(j, 19, 1 + de(NP - 1));
        } else if (k === 22) {
          mettre(j, 20, 1 + de(30), cb());
        } else if (k === 23) {
          mettre(j, 21);
        } else if (k === 24 && S.nav.length) {
          mettre(j, 11, S.nav[0].id, de(N));
        } else if (testeur && k === 25) {
          const x = 1 + de(23);
          if (x !== 13 || de(5) === 0) {
            if (x !== 22) {
              mettre(j, 23, x, x >= 14 && x <= 16 ? de(N) : 1 + de(NP - 1), de(120));
            }
          }
        }
        if (t === 900 && j === 1) {
          mettre(j, 12, 1);
        }
        if (t === 1100) {
          mettre(1, 12, 0);
        }
      }
    }
    S.pas(o);
    S.sale.length = 0;
    ev = hacher(ev, S.ev);
    S.ev = [];
    if (t % 100 === 0) {
      r.push([S.empreinte(), etat(S), ev].join('-'));
    }
  }
  // une copie joue pareil, puis le cauchemar
  const F = S.copie();
  for (let i = 0; i < 50; i++) {
    F.pas([]);
    F.ev = [];
  }
  const c = etat(F);
  const v = S.P.findIndex((p) => p && p.vivant && p.sorte === 0);
  let songe = 0;
  if (v > 0) {
    const D = S.copie();
    D.cauchemar(v);
    for (let i = 0; i < 60; i++) {
      D.pas([]);
      D.ev = [];
    }
    songe = etat(D);
  }
  return {
    r,
    copie: c,
    songe,
    vivants: S.P.filter((p) => p && p.vivant).length,
    phase: S.phase,
    lasers: N - S.mer.reduce((a, b) => a + b, 0),
  };
}
const cas = [
  { graine: 1, niveau: 0, joueurs: 1, tours: 3000, testeur: true },
  { graine: 2, niveau: 1, joueurs: 2, tours: 3000, testeur: true },
  { graine: 3, niveau: 2, joueurs: 4, tours: 2500, testeur: true },
  { graine: 4, niveau: 3, joueurs: 4, equipe: true, tours: 2500, testeur: true },
  { graine: 5, niveau: 1, joueurs: 2, tours: 4000, testeur: false },
  { graine: 6, niveau: 2, joueurs: 1, tours: 4000, testeur: false, tribus: 0 },
];

const resultats = cas.map(partie);
if (process.argv[2] === '--enregistrer') {
  writeFileSync(FICHIER, JSON.stringify(resultats, null, 1) + '\n');
  console.log('parties.json enregistré');
} else {
  const attendus = JSON.parse(readFileSync(FICHIER, 'utf8'));
  resultats.forEach((r, i) => {
    const k = r.r.findIndex((x, n) => x !== attendus[i].r[n]);
    verif(
      `partie ${i + 1} identique`,
      JSON.stringify(r) === JSON.stringify(attendus[i]),
      k < 0 ? '' : `premier écart vers le tour ${(k + 1) * 100}`,
    );
  });
}
