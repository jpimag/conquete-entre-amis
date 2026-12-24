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
// Un choix du menu : { icone ou dessin (minerai), texte, f: action, detail, off: grisé, titre, traitre: pays à trahir }
const sansOr = (p, type) => p.or < partie.cout(p, type);

// Clic sur mes terres : construire ou améliorer
function choixChezMoi(p, i) {
  return [VILLE, USINE, PORT, FORT, SILO, SAM].map((t) => {
    const place = partie.placer(p, t, i);
    return {
      icone: BATIMENTS[t].id,
      texte: place.s ? 'Améliorer' : BATIMENTS[t].nom,
      f: () => Net.ordre(ORDRE.CONSTRUIRE, t, i),
      detail: nombre(partie.cout(p, t)),
      off: !!place.non || sansOr(p, t),
      titre: place.non || BATIMENTS[t].info,
    };
  });
}

function choixEnMer(p, i) {
  return [
    {
      icone: 'navire',
      texte: 'Navire',
      f: () => Net.ordre(ORDRE.CONSTRUIRE, NAVIRE, i),
      detail: nombre(partie.cout(p, NAVIRE)),
      off: !!partie.placer(p, NAVIRE, i).non || sansOr(p, NAVIRE),
      titre: BATIMENTS[NAVIRE].info,
    },
  ];
}

// Terres libres (to = 0) ou pays qui n'est pas mon allié
function choixEnnemi(p, i, to) {
  const l = [
    {
      icone: 'epee',
      texte: 'Attaquer',
      f: () => Net.ordre(ORDRE.ATTAQUER, to, pct(), i),
      off: !partie.touche(moi, to),
    },
    { icone: 'bateau', texte: 'Débarquer', f: () => naviguer(i) },
  ];
  if (to) {
    l.push(
      {
        icone: 'main',
        texte: 'Alliance',
        f() {
          Net.ordre(ORDRE.DEMANDER_ALLIANCE, to);
          dire('Demande envoyée à ' + partie.pays[to].nom);
        },
        off: (p.prochaineDemande.get(to) || 0) > partie.tour,
      },
      {
        dessin: 'emeraude',
        texte: "Forcer l'alliance",
        f: () => forcer(to),
        off: !p.ressources[EMERAUDE],
        titre: p.ressources[EMERAUDE]
          ? "Coûte 1 émeraude. L'alliance est immédiate. Trahir lui coûtera la pénalité."
          : 'Il te faut 1 émeraude : mine pour en trouver',
      },
    );
  }
  if (p.nbBatiments[SILO]) {
    for (const t of [ATOME, HYDRO, MIRV]) {
      l.push({
        icone: BATIMENTS[t].id,
        texte: BATIMENTS[t].nom,
        f: () => Net.ordre(ORDRE.CONSTRUIRE, t, i),
        off: !!partie.placer(p, t, i).non || sansOr(p, t),
        detail: nombre(partie.cout(p, t)),
      });
    }
  }
  return l;
}

function choixAllie(p, to) {
  const q = partie.pays[to];
  const empoisonne = q.poison > partie.tour;
  const l = [
    {
      icone: 'gens',
      texte: 'Troupes',
      f() {
        Net.ordre(ORDRE.DONNER_TROUPES, to, pct());
        dire(`${pct()} % de tes troupes envoyées à ${q.nom}`);
      },
      detail: pct() + ' %',
      off: empoisonne,
      titre: empoisonne ? 'Empoisonné : il ne peut pas recevoir de troupes' : '',
    },
    {
      icone: 'or',
      texte: 'Or',
      f() {
        Net.ordre(ORDRE.DONNER_OR, to, pct());
        dire(`${pct()} % de ton or envoyé à ${q.nom}`);
      },
      detail: pct() + ' %',
    },
  ];
  // une alliance signée, pas une équipe
  if (p.allies.has(to)) {
    l.push(
      {
        icone: 'plus',
        texte: 'Prolonger',
        f() {
          Net.ordre(ORDRE.DEMANDER_ALLIANCE, to);
          dire('Prolongation proposée');
        },
        off: p.allies.get(to) - partie.tour > 600,
        titre: 'Possible dans la dernière minute',
      },
      {
        icone: 'brise',
        texte: partie.estTraitre(q) ? 'Rompre' : 'Trahir',
        f: () => Net.ordre(ORDRE.TRAHIR, to),
        traitre: to,
      },
    );
  }
  return l;
}

function choixPour(i) {
  const p = partie.pays[moi];
  const to = partie.proprio[i];
  if (to === moi) {
    return choixChezMoi(p, i);
  }
  if (!partie.terre[i]) {
    return choixEnMer(p, i);
  }
  return to && partie.allies(moi, to) ? choixAllie(p, to) : choixEnnemi(p, i, to);
}

function creerBouton(o) {
  const b = el('button', o.traitre ? 'mal' : '');
  const texte = el('span', '', o.texte);
  b.append(o.dessin ? dessin(o.dessin) : svg(o.icone), texte);
  if (o.detail) {
    b.append(el('span', '', o.detail));
  }
  b.disabled = !!o.off;
  b.title = o.titre || '';
  let confirme = !o.traitre;
  b.onclick = () => {
    if (confirme) {
      o.f();
      fermer();
      return;
    }
    // trahir demande un deuxième clic
    confirme = true;
    texte.textContent = 'Confirmer ?';
    const s = ((partie.pays[moi].trahisons + 1) * REGLES.traitre) / 10;
    note(
      partie.estTraitre(partie.pays[o.traitre])
        ? "C'est un traître : rompre est sans pénalité."
        : `Trahir coûte cher : défense divisée par 2 pendant ${s} s et les bots te refuseront.`,
      'mal',
    );
  };
  return b;
}

// Ouvre le menu autour du point (x, y) de l'écran
export function roue(x, y) {
  const i = caseA(x, y);
  if (i < 0 || !peut()) {
    return;
  }
  etat.survol = partie.proprio[i];
  etat.tVu = performance.now();
  const choix = choixPour(i);
  const n = choix.length;
  // plus de choix, plus grand cercle ; plus petit écran, plus petit cercle
  const petit = vueL < 500 || vueH < 420;
  const base = petit ? (n > 6 ? 84 : 78) : 92;
  const rayon = base * (n > 5 ? 1.12 : 1);
  const marge = Math.ceil(rayon) + 44;
  const cercle = $('roue');
  cercle.style.left = borne(x, marge, vueL - marge) + 'px';
  cercle.style.top = borne(y, marge, vueH - marge) + 'px';
  cercle.replaceChildren(
    ...choix.map((o, k) => {
      const b = creerBouton(o);
      const angle = -Math.PI / 2 + (k * 2 * Math.PI) / n;
      const r = n === 1 ? 0 : rayon;
      b.style.left = Math.cos(angle) * r + 'px';
      b.style.top = Math.sin(angle) * r + 'px';
      return b;
    }),
  );
  cercle.hidden = false;
}
