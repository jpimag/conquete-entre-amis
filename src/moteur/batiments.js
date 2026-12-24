// Bâtiments : où les poser, construction
import { NAVIRE, ATOME, AUTEL, FORT, PORT, REGLES, MIRV, SILO, BATIMENTS } from '../regles/index.js';
import { distance2, distance } from './carte.js';
import { exposer } from './exposer.js';

export function installerBatiments(jeu) {
  const { partie, terre, mer, proprio, batimentSur, annoncer, allies, chemin, eau, rive, cout } = jeu;

  function placer(p, t, c) {
    // renvoie {c,s?} ou {non:raison}
    if (!terre[c] && t !== NAVIRE && t < ATOME) {
      return { non: 'Il faut une terre' };
    }
    if (t === AUTEL && p.nbBatiments[t]) {
      return { non: 'Tu as déjà un autel maudit' };
    }
    if (t < 6 || t === AUTEL) {
      const s = partie.batiments.find(
        (s) => s.proprio === p.id && s.type === t && t !== FORT && distance2(s.c, c) <= 16,
      );
      if (s) {
        return s.pret > partie.tour ? { non: 'Encore en chantier' } : { c: s.c, s };
      }
      if (proprio[c] !== p.id) {
        return { non: 'Construis sur ton territoire' };
      }
      if (t === PORT) {
        c = rive(c, 10, (i) => proprio[i] === p.id);
        if (c < 0) {
          return { non: 'Un port se pose sur la côte' };
        }
      }
      if (partie.batiments.some((s) => distance2(s.c, c) < REGLES.ecart ** 2)) {
        return { non: "Trop près d'un autre bâtiment" };
      }
      return { c };
    }
    if (t === NAVIRE) {
      if (!mer[c]) {
        return { non: 'Vise la mer' };
      }
      if (!partie.batiments.some((s) => s.proprio === p.id && s.type === PORT && s.pret <= partie.tour)) {
        return { non: 'Il te faut un port' };
      }
      return { c };
    }
    if (!terre[c]) {
      return { non: 'Vise une terre' };
    }
    const to = proprio[c];
    if (to && allies(p.id, to)) {
      return { non: to === p.id ? "C'est chez toi" : "C'est ton allié" };
    }
    if (t === MIRV && !to) {
      return { non: 'Vise un joueur' };
    }
    const si = silo(p, c);
    return si ? { c, si } : { non: p.nbBatiments[SILO] ? 'Silo en recharge' : 'Il te faut un silo' };
  }
  function silo(p, c) {
    let b = null;
    let m = 1e9;
    for (const s of partie.batiments) {
      if (s.type === SILO && s.proprio === p.id && s.pret <= partie.tour && (s.cd || 0) <= partie.tour) {
        const d = distance2(s.c, c);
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
      p.nbBatiments[t]++;
      p.faits[t]++;
      r.s.paye[p.id] = (r.s.paye[p.id] || 0) + 1;
      annoncer('bati', { p: p.id, type: t, c: r.c });
    } else {
      const s = {
        id: jeu.ids++,
        type: t,
        c: r.c,
        proprio: p.id,
        niv: 1,
        pret: partie.tour + BATIMENTS[t].temps,
        cd: 0,
        paye: { [p.id]: 1 },
      };
      partie.batiments.push(s);
      batimentSur.set(r.c, s);
      p.nbBatiments[t]++;
      p.faits[t]++;
      annoncer('bati', { p: p.id, type: t, c: r.c });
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
      for (const s of partie.batiments) {
        if (s.proprio === p.id && s.type === PORT && s.pret <= partie.tour && distance2(s.c, c) < m) {
          m = distance2(s.c, c);
          b = s;
        }
      }
      const e = eau(b.c);
      const ch = chemin(c, (i) => i === e);
      if (!ch) {
        p.or += prix;
        return false;
      }
      partie.navires.push({ id: jeu.ids++, proprio: p.id, c: e, ch, k: 0, pv: 1000, ronde: c, cd: 0 });
    } else {
      const s = r.si;
      const D = distance(s.c, c);
      s.cd = partie.tour + Math.ceil(REGLES.silo.recharge / s.niv);
      if (t === MIRV) {
        partie.mirvs++;
      }
      partie.missiles.push({
        id: jeu.ids++,
        proprio: p.id,
        type: t,
        depart: s.c,
        c,
        t0: partie.tour,
        fin: partie.tour + Math.round(30 + D * 0.22),
        to: proprio[c],
      });
      annoncer('missile', { p: p.id, to: proprio[c], type: t });
    }
    return true;
  }
  exposer(jeu, { placer, batir, construire });
}
