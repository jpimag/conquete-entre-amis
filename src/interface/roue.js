// Menu rond du clic droit
import { Telephone } from './telephone.js';
import { VILLE, USINE, PORT, FORT, SILO, SAM, BAT, NAVIRE, ATOME, HYDRO, MIRV, R } from '../regles/index.js';
import { Net } from '../reseau/net.js';
import { etat } from './etat.js';
import { $, el } from './dom.js';
import { borne } from '../commun/nombres.js';
import { nb } from './format.js';
import { svg } from './icones.js';
import { S, moi } from './terrain.js';
import { lw, lh, caseA } from './camera.js';
import { dire, note } from './messages.js';
import { dessin, forcer } from './ressources.js';
import { pct, peut, naviguer } from './commandes.js';

export function fermer() {
  $('roue').hidden = true;
  Telephone.fermer();
}
export function roue(x, y) {
  const i = caseA(x, y);
  if (i < 0 || !peut()) {
    return;
  }
  const to = S.o[i];
  const p = S.P[moi];
  const l = [];
  const a = (n, t, f, o = {}) => l.push({ n, t, f, ...o });
  etat.survol = to;
  etat.tVu = performance.now();
  if (to === moi) {
    for (const t of [VILLE, USINE, PORT, FORT, SILO, SAM]) {
      const v = S.placer(p, t, i);
      const k = S.cout(p, t);
      a(BAT[t].id, v.s ? 'Améliorer' : BAT[t].nom, () => Net.ordre(3, t, i), {
        off: !!v.non || p.or < k,
        s: nb(k),
        titre: v.non || BAT[t].info,
      });
    }
  } else if (!S.terre[i]) {
    a('navire', 'Navire', () => Net.ordre(3, NAVIRE, i), {
      off: !!S.placer(p, NAVIRE, i).non || p.or < S.cout(p, NAVIRE),
      s: nb(S.cout(p, NAVIRE)),
      titre: BAT[NAVIRE].info,
    });
  } else {
    const al = to && S.allies(moi, to);
    const q = S.P[to];
    if (!al) {
      a('epee', 'Attaquer', () => Net.ordre(1, to, pct(), i), { off: !S.touche(moi, to) });
      a('bateau', 'Débarquer', () => naviguer(i));
      if (to) {
        a(
          'main',
          'Alliance',
          () => {
            Net.ordre(4, to);
            dire('Demande envoyée à ' + q.nom);
          },
          { off: (p['r' + to] || 0) > S.tour },
        );
      }
      if (to) {
        a('emeraude', "Forcer l'alliance", () => forcer(to), {
          off: !p.res[2],
          d: 'emeraude',
          titre: p.res[2]
            ? "Coûte 1 émeraude. L'alliance est immédiate. Trahir lui coûtera la pénalité."
            : 'Il te faut 1 émeraude : mine pour en trouver',
        });
      }
      for (const t of [ATOME, HYDRO, MIRV]) {
        const k = S.cout(p, t);
        if (p.nb[SILO]) {
          a(BAT[t].id, BAT[t].nom, () => Net.ordre(3, t, i), {
            off: !!S.placer(p, t, i).non || p.or < k,
            s: nb(k),
          });
        }
      }
    } else {
      a(
        'gens',
        'Troupes',
        () => {
          Net.ordre(8, to, pct());
          dire(`${pct()} % de tes troupes envoyées à ${q.nom}`);
        },
        {
          s: pct() + ' %',
          off: q.poison > S.tour,
          titre: q.poison > S.tour ? 'Empoisonné : il ne peut pas recevoir de troupes' : '',
        },
      );
      a(
        'or',
        'Or',
        () => {
          Net.ordre(9, to, pct());
          dire(`${pct()} % de ton or envoyé à ${q.nom}`);
        },
        { s: pct() + ' %' },
      );
      if (p.ally.has(to)) {
        const f = p.ally.get(to);
        a(
          'plus',
          'Prolonger',
          () => {
            Net.ordre(4, to);
            dire('Prolongation proposée');
          },
          { off: f - S.tour > 600, titre: 'Possible dans la dernière minute' },
        );
        a('brise', S.estTraitre(q) ? 'Rompre' : 'Trahir', () => {}, { mal: 1, to });
      }
    }
  }
  const r = lw < 500 || lh < 420 ? (l.length > 6 ? 84 : 78) : 92;
  const R_ = $('roue');
  const mg = Math.ceil(r * (l.length > 5 ? 1.12 : 1)) + 44;
  const cx = borne(x, mg, lw - mg);
  const cy = borne(y, mg, lh - mg);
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
            S.estTraitre(S.P[o.to])
              ? "C'est un traître : rompre est sans pénalité."
              : `Trahir coûte cher : défense divisée par 2 pendant ${((p.trahisons + 1) * R.traitre) / 10} s et les bots te refuseront.`,
            'mal',
          );
          return;
        }
        if (o.mal) {
          Net.ordre(6, o.to);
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
