// Bâtiments : où les poser, construction
import { NAVIRE, ATOME, AUTEL, FORT, PORT, R, MIRV, SILO, BAT } from '../regles/index.js';
import { d2, dist } from './carte.js';

export function installerBatiments(jeu) {
  const { S, terre, mer, o, batA, ev, allies, chemin, eau, rive, cout } = jeu;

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
  function silo(p, c) {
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
  }
  function batir(p, t, r) {
    if (r.s) {
      r.s.niv++;
      p.nb[t]++;
      p.faits[t]++;
      r.s.paye[p.id] = (r.s.paye[p.id] || 0) + 1;
      ev('bati', { p: p.id, type: t, c: r.c });
    } else {
      const s = {
        id: jeu.ids++,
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
      S.nav.push({ id: jeu.ids++, o: p.id, c: e, ch, k: 0, pv: 1000, ronde: c, cd: 0 });
    } else {
      const s = r.si;
      const D = dist(s.c, c);
      s.cd = S.tour + Math.ceil(R.silo.recharge / s.niv);
      if (t === MIRV) {
        S.mirvs++;
      }
      S.mis.push({
        id: jeu.ids++,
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
  Object.assign(jeu, { placer, batir, construire });
}
