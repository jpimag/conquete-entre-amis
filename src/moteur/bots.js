// Cerveau des bots : observer, noter, agir
import { R, FORT, SILO, ATOME, HYDRO, SAM, VILLE, PORT, USINE, NAVIRE } from '../regles/index.js';
import { W, H, N, HUM, TRI, v4, d2, dist } from './carte.js';
import { borne } from '../commun/nombres.js';

export function installerBots(jeu) {
  const {
    niveau,
    S,
    terre,
    mer,
    cote,
    o,
    P,
    L,
    alea,
    de,
    ev,
    NP,
    max,
    allies,
    estTraitre,
    attaquer,
    eau,
    debarquer,
    cout,
    placer,
    construire,
    allier,
    demander,
    trahir,
    veut,
    estRoi,
    contre,
  } = jeu;

  /* --- cerveau des bots : observer, noter, agir --- */
  function part(p, to, tr) {
    return tr >= 100 && attaquer(p.id, to, tr);
  }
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
        if (P[go].sorte === TRI) {
          part(p, go, Math.min(p.tr * 0.4, Math.max(p.tr * 0.2, P[go].tr * 2.2)));
        } else {
          part(p, go, p.tr * 0.45);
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
  Object.assign(jeu, { penser });
}
