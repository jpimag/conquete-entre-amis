// Menu rond du clic droit
import { Telephone } from '../telephone.js';
import {
  VILLE,
  USINE,
  PORT,
  FORT,
  SILO,
  SAM,
  BATIMENTS,
  NAVIRE,
  ATOME,
  HYDRO,
  MIRV,
  REGLES,
  ORDRE,
  EMERAUDE,
} from '../../regles/index.js';
import { Net } from '../../reseau/net.js';
import { etat } from '../etat.js';
import { $, el } from '../dom.js';
import { borne } from '../../commun/nombres.js';
import { nombre } from '../format.js';
import { svg } from '../carte/icones.js';
import { partie, moi } from '../carte/terrain.js';
import { vueL, vueH, caseA } from '../carte/camera.js';
import { dire, note } from './messages.js';
import { dessin, forcer } from './ressources.js';
import { pct, peut, naviguer } from '../commandes.js';

export function fermer() {
  $('roue').hidden = true;
  Telephone.fermer();
}
export function roue(x, y) {
  const i = caseA(x, y);
  if (i < 0 || !peut()) {
    return;
  }
  const to = partie.proprio[i];
  const p = partie.pays[moi];
  const l = [];
  const a = (n, t, f, o = {}) => l.push({ n, t, f, ...o });
  etat.survol = to;
  etat.tVu = performance.now();
  if (to === moi) {
    for (const t of [VILLE, USINE, PORT, FORT, SILO, SAM]) {
      const v = partie.placer(p, t, i);
      const k = partie.cout(p, t);
      a(BATIMENTS[t].id, v.s ? 'Améliorer' : BATIMENTS[t].nom, () => Net.ordre(ORDRE.CONSTRUIRE, t, i), {
        off: !!v.non || p.or < k,
        s: nombre(k),
        titre: v.non || BATIMENTS[t].info,
      });
    }
  } else if (!partie.terre[i]) {
    a('navire', 'Navire', () => Net.ordre(ORDRE.CONSTRUIRE, NAVIRE, i), {
      off: !!partie.placer(p, NAVIRE, i).non || p.or < partie.cout(p, NAVIRE),
      s: nombre(partie.cout(p, NAVIRE)),
      titre: BATIMENTS[NAVIRE].info,
    });
  } else {
    const al = to && partie.allies(moi, to);
    const q = partie.pays[to];
    if (!al) {
      a('epee', 'Attaquer', () => Net.ordre(ORDRE.ATTAQUER, to, pct(), i), { off: !partie.touche(moi, to) });
      a('bateau', 'Débarquer', () => naviguer(i));
      if (to) {
        a(
          'main',
          'Alliance',
          () => {
            Net.ordre(ORDRE.DEMANDER_ALLIANCE, to);
            dire('Demande envoyée à ' + q.nom);
          },
          { off: (p.prochaineDemande.get(to) || 0) > partie.tour },
        );
      }
      if (to) {
        a('emeraude', "Forcer l'alliance", () => forcer(to), {
          off: !p.ressources[EMERAUDE],
          d: 'emeraude',
          titre: p.ressources[EMERAUDE]
            ? "Coûte 1 émeraude. L'alliance est immédiate. Trahir lui coûtera la pénalité."
            : 'Il te faut 1 émeraude : mine pour en trouver',
        });
      }
      for (const t of [ATOME, HYDRO, MIRV]) {
        const k = partie.cout(p, t);
        if (p.nbBatiments[SILO]) {
          a(BATIMENTS[t].id, BATIMENTS[t].nom, () => Net.ordre(ORDRE.CONSTRUIRE, t, i), {
            off: !!partie.placer(p, t, i).non || p.or < k,
            s: nombre(k),
          });
        }
      }
    } else {
      a(
        'gens',
        'Troupes',
        () => {
          Net.ordre(ORDRE.DONNER_TROUPES, to, pct());
          dire(`${pct()} % de tes troupes envoyées à ${q.nom}`);
        },
        {
          s: pct() + ' %',
          off: q.poison > partie.tour,
          titre: q.poison > partie.tour ? 'Empoisonné : il ne peut pas recevoir de troupes' : '',
        },
      );
      a(
        'or',
        'Or',
        () => {
          Net.ordre(ORDRE.DONNER_OR, to, pct());
          dire(`${pct()} % de ton or envoyé à ${q.nom}`);
        },
        { s: pct() + ' %' },
      );
      if (p.allies.has(to)) {
        const f = p.allies.get(to);
        a(
          'plus',
          'Prolonger',
          () => {
            Net.ordre(ORDRE.DEMANDER_ALLIANCE, to);
            dire('Prolongation proposée');
          },
          { off: f - partie.tour > 600, titre: 'Possible dans la dernière minute' },
        );
        a('brise', partie.estTraitre(q) ? 'Rompre' : 'Trahir', () => {}, { mal: 1, to });
      }
    }
  }
  const r = vueL < 500 || vueH < 420 ? (l.length > 6 ? 84 : 78) : 92;
  const R_ = $('roue');
  const mg = Math.ceil(r * (l.length > 5 ? 1.12 : 1)) + 44;
  const cx = borne(x, mg, vueL - mg);
  const cy = borne(y, mg, vueH - mg);
  R_.style.left = cx + 'px';
  R_.style.top = cy + 'px';
  R_.replaceChildren(
    ...l.map((o, k) => {
      const b = el('button', o.mal ? 'mal' : '');
      const g = -Math.PI / 2 + (k * 2 * Math.PI) / l.length;
      const ry = l.length === 1 ? 0 : r * (l.length > 5 ? 1.12 : 1);
      b.style.left = Math.cos(g) * ry + 'px';
      b.style.top = Math.sin(g) * ry + 'px';
      const t = el('span', '', o.t);
      b.append(o.d ? dessin(o.d) : svg(o.n), t);
      if (o.s) {
        b.append(el('span', '', o.s));
      }
      b.disabled = !!o.off;
      b.title = o.titre || '';
      b.onclick = () => {
        if (o.mal && !b.sur) {
          b.sur = 1;
          t.textContent = 'Confirmer ?';
          note(
            partie.estTraitre(partie.pays[o.to])
              ? "C'est un traître : rompre est sans pénalité."
              : `Trahir coûte cher : défense divisée par 2 pendant ${((p.trahisons + 1) * REGLES.traitre) / 10} s et les bots te refuseront.`,
            'mal',
          );
          return;
        }
        if (o.mal) {
          Net.ordre(ORDRE.TRAHIR, o.to);
        } else {
          o.f();
        }
        fermer();
      };
      return b;
    }),
  );
  R_.hidden = false;
}
