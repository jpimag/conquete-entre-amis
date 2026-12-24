// Deuxième dimension : la copie de la partie que seule la victime voit
import { R } from '../regles/index.js';
import { HUM, v4, d2 } from './carte.js';

export function installerDimension(jeu) {
  const { S, mer, cote, o, P, de, ev, prendre, max, allies, touche, attaquer, vu, par, file, trahir } = jeu;

  function bots(v) {
    return P.filter((p) => p && p.vivant && p.sorte !== HUM && p.id !== v);
  }
  function force(p, q) {
    return Math.max(p.tr * 0.7, Math.min(q.tr * 0.5, max(p)));
  }
  // côtes de bots les plus proches par la mer : [bot, chemin jusqu'à v, case de débarquement]
  function approches(v, nb) {
    jeu.marque++;
    let q = 0;
    let z = 0;
    const r = [];
    const deja = new Set();
    for (const i of P[v].bord) {
      if (cote[i]) {
        v4(i, (n) => {
          if (mer[n] && vu[n] !== jeu.marque) {
            vu[n] = jeu.marque;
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
          if (vu[n] !== jeu.marque) {
            vu[n] = jeu.marque;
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
  function hante(p, t) {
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
  }
  function voisins(v) {
    return bots(v)
      .filter((p) => !S.hantent.includes(p.id) && touche(p.id, v))
      .sort((a, b) => allies(a.id, v) - allies(b.id, v) || b.tr - a.tr || a.id - b.id);
  }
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
        S.bato.push({ id: jeu.ids++, f, to: v, tr: t, ch, k: Math.max(0, ch.length - 10 - de(12)), dst });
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
  Object.assign(jeu, { hanter });
}
