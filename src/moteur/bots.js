// Cerveau des bots : observer, noter, agir
import { REGLES, FORT, SILO, ATOME, HYDRO, SAM, VILLE, PORT, USINE, NAVIRE } from '../regles/index.js';
import { LARGEUR, HAUTEUR, NB_CASES, HUMAIN, TRIBU, voisines, distance2, distance } from './carte.js';
import { borne } from '../commun/nombres.js';

export function installerBots(jeu) {
  const {
    niveau,
    partie,
    terre,
    mer,
    cote,
    proprio,
    pays,
    L: reglagesBots,
    alea,
    tirer,
    annoncer,
    nbPays,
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
    const plein = p.troupes / m;
    const tri = p.sorte === TRIBU;
    const vois = new Map();
    const pas = p.bord.length > 900 ? 3 : 1;
    for (let k = tirer(pas); k < p.bord.length; k += pas) {
      const i = p.bord[k];
      voisines(i, (n) => {
        if (terre[n] && proprio[n] !== p.id) {
          const e = vois.get(proprio[n]);
          if (e) {
            e.k++;
          } else {
            vois.set(proprio[n], { k: 1, c: n });
          }
        }
      });
    }
    for (const [a] of p.demandes) {
      if (pays[a].vivant && partie.tour > p.demandes.get(a) - REGLES.demande + 12) {
        if (veut(p, a)) {
          allier(a, p.id);
        } else {
          p.demandes.delete(a);
          annoncer('refus', { a, b: p.id });
        }
      }
    }
    const libre = vois.has(0) && !partie.attaques.some((a) => a.f === p.id && !a.to && !a.src);
    if (tri) {
      const seuil = 0.5 + (p.id % 7) * 0.02;
      const res = 0.32;
      if (libre && plein > 0.12) {
        return part(p, 0, p.troupes * 0.35);
      }
      if (plein > seuil) {
        const c = [...vois.keys()].filter((x) => x && !allies(p.id, x) && pays[x].troupes < p.troupes * 1.3);
        const r = contre(p) && [...vois.keys()].find(estRoi);
        if (r) {
          part(p, r, p.troupes - res * m);
        } else if (c.length && !contre(p) && alea() < 0.35) {
          part(p, c[tirer(c.length)], p.troupes - res * m);
        }
      }
      return;
    }
    // une nation
    if (libre && plein > 0.1) {
      part(p, 0, p.troupes * (plein > 0.3 ? 0.3 : 0.2));
    }
    const subi = partie.attaques.filter((a) => a.to === p.id && !a.fin);
    const menace = subi.reduce((s, a) => s + a.troupes, 0);
    if (subi.length) {
      const g1 = subi.reduce((a, b) => (b.troupes > a.troupes ? b : a));
      if (
        vois.has(g1.f) &&
        p.troupes > menace * 0.5 &&
        !(contre(p) && !estRoi(g1.f) && pays[g1.f].sorte !== HUMAIN) &&
        alea() < 0.6
      ) {
        part(p, g1.f, Math.min(p.troupes * 0.4, g1.troupes * 1.2));
      }
    }
    const actives = partie.attaques.filter((a) => a.f === p.id && a.to && !a.fin).length;
    if (plein > 0.42 && actives < 2 && menace < p.troupes * 0.4) {
      let best = 0;
      let go = 0;
      for (const [x, e] of vois) {
        if (!x || allies(p.id, x)) {
          continue;
        }
        const q = pays[x];
        const r = p.troupes / (q.troupes + 2000);
        let s =
          Math.min(r, 6) * 20 +
          (q.sorte === TRIBU ? 35 : 0) +
          (estTraitre(q) ? 40 : 0) -
          p.relations[x] * 0.3 +
          Math.min(20, e.k * 0.2) +
          (q.cases > partie.nbTerre * 0.25 ? 30 : 0) +
          (partie.attaques.some((a) => a.to === x) ? 12 : 0) +
          tirer(12);
        if (r < 1.05 && q.sorte !== TRIBU) {
          s -= 70;
        }
        if (q.nbBatiments[FORT]) {
          s -= 12;
        }
        if (q.sorte === HUMAIN) {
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
        if (pays[go].sorte === TRIBU) {
          part(p, go, Math.min(p.troupes * 0.4, Math.max(p.troupes * 0.2, pays[go].troupes * 2.2)));
        } else {
          part(p, go, p.troupes * 0.45);
        }
      } else if (niveau && !partie.roi && alea() < reglagesBots.trahison) {
        for (const x of p.allies.keys()) {
          if (vois.has(x) && pays[x].sorte !== TRIBU && p.troupes > pays[x].troupes * 3) {
            trahir(p.id, x);
            part(p, x, p.troupes * 0.5);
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
          pays[x].sorte !== TRIBU &&
          !allies(p.id, x) &&
          pays[x].troupes > p.troupes * 0.8 &&
          p.relations[x] > -20 &&
          pays[x].troupes > t
        ) {
          t = pays[x].troupes;
          b = x;
        }
      }
      if (b && p.allies.size < 3) {
        demander(p.id, b);
      }
    }
    for (const [x, f] of p.allies) {
      if (
        f - partie.tour < 250 &&
        p.relations[x] >= 0 &&
        !p.renouvellements.has(x) &&
        pays[x].troupes > p.troupes * 0.5
      ) {
        demander(p.id, x);
      }
    }
    if (p.nbBatiments[SILO] && alea() < reglagesBots.bombes && p.or >= cout(p, ATOME) * 1.2) {
      let b = 0;
      let t = 0;
      for (let x = 1; x < nbPays; x++) {
        const q = pays[x];
        if (q.vivant && x !== p.id && q.sorte !== TRIBU && !allies(p.id, x)) {
          const s =
            q.cases *
            (p.relations[x] < -10 ? 2 : 1) *
            (vois.has(x) ? 1.5 : 0.6) *
            (contre(p) && !estRoi(x) ? 0 : 1);
          if (s > t) {
            t = s;
            b = x;
          }
        }
      }
      if (b) {
        const cib = partie.batiments.filter((s) => s.proprio === b && s.type !== FORT);
        const c = cib.length ? cib[tirer(cib.length)].c : pays[b].bord[tirer(pays[b].bord.length)];
        const gros = p.or > cout(p, HYDRO) * 1.1;
        if (
          !partie.batiments.some(
            (s) => s.type === SAM && s.proprio === b && distance2(s.c, c) < REGLES.sam.rayon ** 2,
          ) ||
          alea() < 0.3
        ) {
          construire(p, gros ? HYDRO : ATOME, c);
        }
      }
    }
  }
  function mer_(p) {
    const c0 = p.bord[tirer(p.bord.length)];
    if (partie.bateaux.some((b) => b.f === p.id)) {
      return;
    }
    let bc = -1;
    let bs = 0;
    for (let k = 0; k < 40; k++) {
      const x = borne((c0 % LARGEUR) + tirer(180) - 90, 0, LARGEUR - 1);
      const y = borne(((c0 / LARGEUR) | 0) + tirer(180) - 90, 0, HAUTEUR - 1);
      const i = y * LARGEUR + x;
      if (!cote[i] || proprio[i] === p.id || (allies(p.id, proprio[i]) && proprio[i])) {
        continue;
      }
      const q = pays[proprio[i]];
      const roi = contre(p) && proprio[i] && estRoi(proprio[i]);
      const s = ((roi ? 6 : q ? Math.min(3, p.troupes / (q.troupes + 1)) : 4) * 100) / (30 + distance(i, c0));
      if (q && contre(p) && !roi) {
        continue;
      }
      if ((!q || roi || p.troupes > q.troupes * 1.3) && s > bs) {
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
    const nb = p.nbBatiments;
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
    if (v >= 2 && !nb[SILO] && reglagesBots.bombes) {
      env.push([SILO, 1]);
    }
    if (v >= 2 && nb[SAM] < 1 + v / 4) {
      env.push([SAM, 1]);
    }
    if (nb[PORT] && partie.navires.filter((n) => n.proprio === p.id).length < 1 + niveau) {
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
      const s = partie.batiments.find((s) => s.proprio === p.id && s.type === PORT && s.pret <= partie.tour);
      if (s) {
        const e = eau(s.c);
        for (let k = 0; k < 12; k++) {
          const c = e + tirer(41) - 20 + (tirer(41) - 20) * LARGEUR;
          if (c >= 0 && c < NB_CASES && mer[c]) {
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
        c = p.bord[tirer(p.bord.length)];
        if (t === PORT && !cote[c]) {
          continue;
        }
      } else {
        c =
          (p.cadre[1] + tirer(p.cadre[3] - p.cadre[1] + 1)) * LARGEUR +
          p.cadre[0] +
          tirer(p.cadre[2] - p.cadre[0] + 1);
      }
      if (proprio[c] !== p.id || placer(p, t, c).non) {
        continue;
      }
      let s = alea() * 10;
      if (t === FORT) {
        let e = 0;
        voisines(c, (n) => {
          if (proprio[n] && proprio[n] !== p.id && !allies(p.id, proprio[n])) {
            e = pays[proprio[n]].troupes;
          }
        });
        s += e / 2000;
      } else if (t !== PORT) {
        let m = 1e9;
        for (let z = 0; z < p.bord.length; z += 17) {
          m = Math.min(m, distance2(p.bord[z], c));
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
      const s = partie.batiments.find(
        (s) => s.proprio === p.id && s.type === t && t !== FORT && s.pret <= partie.tour,
      );
      if (s) {
        construire(p, t, s.c);
      }
    }
  }
  Object.assign(jeu, { penser });
}
