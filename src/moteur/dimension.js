// Deuxième dimension : la copie de la partie que seule la victime voit
import { REGLES } from '../regles/index.js';
import { HUMAIN, voisines, distance2 } from './carte.js';
import { exposer } from './exposer.js';

export function installerDimension(jeu) {
  const {
    partie,
    mer,
    cote,
    proprio,
    pays,
    tirer,
    annoncer,
    prendre,
    max,
    allies,
    touche,
    attaquer,
    vu,
    par,
    file,
    trahir,
  } = jeu;

  function bots(v) {
    return pays.filter((p) => p && p.vivant && p.sorte !== HUMAIN && p.id !== v);
  }
  function force(p, q) {
    return Math.max(p.troupes * 0.7, Math.min(q.troupes * 0.5, max(p)));
  }
  // côtes de bots les plus proches par la mer : [bot, chemin jusqu'à v, case de débarquement]
  function approches(v, nb) {
    jeu.marque++;
    let q = 0;
    let z = 0;
    const r = [];
    const deja = new Set();
    for (const i of pays[v].bord) {
      if (cote[i]) {
        voisines(i, (n) => {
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
      voisines(i, (n) => {
        if (mer[n]) {
          if (vu[n] !== jeu.marque) {
            vu[n] = jeu.marque;
            par[n] = i;
            file[z++] = n;
          }
          return;
        }
        const b = proprio[n];
        if (!b || b === v || deja.has(b) || pays[b].sorte === HUMAIN || r.length >= nb) {
          return;
        }
        deja.add(b);
        const ch = [];
        for (let k = i; k >= 0; k = par[k]) {
          ch.push(k);
        }
        let dst = -1;
        voisines(ch[ch.length - 1], (m) => {
          if (proprio[m] === v) {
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
    const v = partie.songe;
    const q = pays[v];
    if (allies(p.id, v)) {
      trahir(p.id, v);
    }
    p.traitre = 0;
    p.relations[v] = -100;
    p.demandes.delete(v);
    q.demandes.delete(p.id);
    const a = partie.attaques.find((a) => a.f === p.id && a.to === v && !a.fin && !a.src);
    if (a) {
      a.troupes += t;
    } else {
      p.troupes += t;
      attaquer(p.id, v, t);
    }
  }
  function voisins(v) {
    return bots(v)
      .filter((p) => !partie.hantent.includes(p.id) && touche(p.id, v))
      .sort((a, b) => allies(a.id, v) - allies(b.id, v) || b.troupes - a.troupes || a.id - b.id);
  }
  partie.cauchemar = (v) => {
    const q = pays[v];
    const n = REGLES.dimension.attaquants;
    partie.songe = v;
    partie.songeN = q.cases;
    partie.songeT = partie.tour;
    partie.mini = 30;
    partie.hantent = [];
    for (const p of voisins(v).slice(0, n)) {
      partie.hantent.push(p.id);
      hante(p, force(p, q));
    }
    if (partie.hantent.length < n) {
      for (const [f, ch, dst] of approches(v, n)) {
        if (partie.hantent.length >= n) {
          break;
        }
        if (partie.hantent.includes(f)) {
          continue;
        }
        partie.hantent.push(f);
        const t = Math.floor(force(pays[f], q));
        partie.bateaux.push({
          id: jeu.ids++,
          f,
          to: v,
          troupes: t,
          ch,
          k: Math.max(0, ch.length - 10 - tirer(12)),
          dst,
        });
        annoncer('bateau', { f, to: v, troupes: t });
      }
    }
    // pays isolé : les plus proches surgissent sur sa frontière
    if (partie.hantent.length < n && q.bord.length) {
      const c = q.bord[0];
      for (const p of bots(v)
        .filter((p) => p.bord.length && !partie.hantent.includes(p.id))
        .sort((a, b) => distance2(a.bord[0], c) - distance2(b.bord[0], c) || a.id - b.id)
        .slice(0, n - partie.hantent.length)) {
        if (q.cases <= partie.mini) {
          break;
        }
        partie.hantent.push(p.id);
        const i = q.bord[tirer(q.bord.length)];
        prendre(i, p.id);
        attaquer(p.id, v, Math.floor(force(p, q)), i);
      }
    }
  };
  // le pays doit fondre à un rythme donné : en retard, les mêmes insistent, puis un seul voisin de plus s'y met
  function hanter() {
    const v = partie.songe;
    const q = pays[v];
    const t = partie.tour - partie.songeT;
    const k = Math.min(1, t / REGLES.dimension.duree);
    partie.mini = Math.max(30, partie.songeN * (1 - (1 - REGLES.dimension.mini) * Math.pow(k, 0.8)));
    if (!q.vivant || partie.tour % 5) {
      return;
    }
    const retard = q.cases > partie.mini * 1.15 + 20;
    if (retard && t >= 10 && t % 10 < 5 && partie.hantent.length < REGLES.dimension.renforts) {
      const p = voisins(v)[0];
      if (p) {
        partie.hantent.push(p.id);
        hante(p, force(p, q));
        return;
      }
    }
    for (const i of partie.hantent) {
      const p = pays[i];
      if (
        p.vivant &&
        touche(i, v) &&
        (retard || !partie.attaques.some((a) => a.f === i && a.to === v && !a.fin))
      ) {
        hante(p, force(p, q));
      }
    }
  }
  exposer(jeu, { hanter });
}
