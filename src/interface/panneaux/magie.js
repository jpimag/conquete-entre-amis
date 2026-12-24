// Étage magie, autel maudit, changement de pays et sorts à viser
import { SORTS, REGLES, ORDRE, DIAMANT, MAGIE } from '../../regles/index.js';
import { Net } from '../../reseau/net.js';
import { Testeur } from './testeur.js';
import { Telephone } from '../telephone.js';
import { etat } from '../etat.js';
import { $, el, set } from '../dom.js';
import { LARGEUR } from '../carte/camera.js';
import { nbTroupes } from '../format.js';
import { svg } from '../carte/icones.js';
import { partie, moi } from '../carte/terrain.js';
import { poser } from './construction.js';
import { dire } from './messages.js';
import { dessin, choisir } from './ressources.js';
import { viser } from './actions.js';
import { boite } from './tchat.js';
import { peut } from '../commandes.js';

/* --- étage magie --- */
const sorts = Array.from({ length: 10 }, (_, i) => {
  const s = SORTS[i];
  if (!s) {
    $('magies').append(el('i'));
    return;
  }
  const e = el('button');
  const t = el('b');
  const p = el('small');
  const h = el('span');
  e.type = 'button';
  h.append(svg(s.icone), t);
  e.t = t;
  e.p = el('span');
  p.append(dessin(s.res === 1 ? 'diamant' : 'magie'), e.p);
  e.append(h, el('small', 'nom', s.nom), p);
  e.onclick = () => {
    if (!peut()) {
      return;
    }
    const m = partie.pays[moi];
    const c = s.prix(m);
    if (s.bat && m.nbBatiments[s.bat]) {
      return partie.autel(moi) ? maudire(vise < 0) : dire('Autel maudit encore en construction');
    }
    if (c === undefined) {
      return dire(`${s.nom} : déjà au maximum`);
    }
    if (m.ressources[s.res ?? MAGIE] < c) {
      return dire(manque(s, m));
    }
    if (s.pays || s.laser) {
      return jeter(i);
    }
    if (s.cible) {
      return viser(true, s.cible, (q) => {
        if ((q.dimFin || 0) > partie.tour) {
          return dire(`${q.nom} y est déjà`);
        }
        Net.ordre(ORDRE.JETER_SORT, i, q.id);
      });
    }
    if (s.bat) {
      return poser(etat.pose === s.bat ? -1 : s.bat);
    }
    Net.ordre(ORDRE.JETER_SORT, i);
  };
  $('magies').append(e);
  return e;
});
export function boutique(p) {
  sorts.forEach((e, i) => {
    if (!e) {
      return;
    }
    const s = SORTS[i];
    const c = s.prix(p);
    set(e.t, s.texte(p));
    const pose_ = s.bat && p.nbBatiments[s.bat];
    const pret = pose_ && partie.autel(moi);
    set(e.p, pose_ ? (pret ? 'Viser' : '5 s') : c === undefined ? s.fini || 'Max' : c);
    e.classList.toggle('pose', !!pose_);
    e.classList.toggle('pris', (!!s.bat && (etat.pose === s.bat || vise >= 0)) || lance === i);
    e.title = s.info(p);
    e.setAttribute(
      'aria-label',
      `${s.nom} ${s.texte(p)}, ${c === undefined ? 'maximum atteint' : c + (s.res === 1 ? ' diamants' : ' de magie')}`,
    );
    e.classList.toggle('cher', pose_ ? !pret : c === undefined || p.ressources[s.res ?? MAGIE] < c);
  });
  malediction(p);
}
/* --- effets en cours, en bas à droite --- */
export const malusT = el('b');
{
  const t = el('span');
  t.append(malusT, el('small', '', 'La tempête est sur ton pays'));
  $('effetT').append(svg('tempete'), t);
}
{
  const t = el('span');
  t.append(
    el('b', '', `−${REGLES.autelOr} % d'or gagné`),
    el('small', '', 'Effet de ton autel maudit, mine comprise'),
  );
  const b = el('button', '', 'Détruire');
  b.type = 'button';
  b.title = 'Détruit ton autel maudit : tu retrouves tout ton or, la magie dépensée est perdue';
  let sur = 0;
  let h;
  const fin = () => {
    sur = 0;
    b.textContent = 'Détruire';
    b.classList.remove('sur');
  };
  b.onclick = () => {
    if (!peut()) {
      return;
    }
    clearTimeout(h);
    if (sur) {
      fin();
      Net.ordre(ORDRE.CASSER_AUTEL);
    } else {
      sur = 1;
      b.textContent = 'Sûr ?';
      b.classList.add('sur');
      h = setTimeout(fin, 3000);
    }
  };
  $('effets').append(svg('autel'), t, b);
}
/* --- autel maudit : on choisit un pays, puis on dépense autant de magie qu'on veut --- */
export let vise = -1; // -1 fermé, 0 choix du pays, sinon numéro du pays
const paliers = [1, 5, 10, 0].map((n) => {
  const b = el('button');
  b.type = 'button';
  b.t = el('span');
  b.p = el('small');
  b.append(b.t, dessin('magie'), b.p);
  b.onclick = () => {
    if (!peut() || vise < 1) {
      return;
    }
    const m = partie.pays[moi].ressources[MAGIE];
    const k = n || m;
    if (!k || m < k) {
      return dire('Pas assez de magie');
    }
    Net.ordre(ORDRE.MAUDIRE, vise, k);
  };
  return b;
});
const mTitre = el('b');
const mFin = el('button', '', 'Fermer');
mFin.type = 'button';
mFin.onclick = () => maudire(false);
{
  const r = el('div');
  r.append(...paliers, mFin);
  $('maudit').append(mTitre, r);
}
/* --- changer de pays : on clique sur un adversaire et l'échange se fait aussitôt --- */
export let troque = false;
/* --- sorts qui se visent sur la carte : poison (un pays) et laser (une bande) --- */
export let lance = -1;
export let bandeX = -1; // sort en main, et bande déjà choisie sur téléphone
function jeter(k) {
  const v = lance !== k;
  Testeur.arreter();
  poser(-1);
  if (etat.enduit >= 0) {
    choisir(-1);
  }
  maudire(false);
  etat.sel = 0;
  if (v) {
    lance = k;
    dire(
      SORTS[k].laser ? 'Rayon laser : clique là où il doit passer' : 'Empoisonner : clique sur un pays',
      4000,
    );
  }
}
export function viserSort(i) {
  const k = lance;
  const s = SORTS[k];
  const p = partie.pays[moi];
  const r = s.res ?? MAGIE;
  if (p.ressources[r] < s.prix(p)) {
    maudire(false);
    return dire(manque(s, p));
  }
  if (s.laser) {
    const X = i % LARGEUR;
    if (
      (Telephone.actif && Math.abs(X - bandeX) > REGLES.laser.largeur / 2) ||
      (Telephone.actif && bandeX < 0)
    ) {
      bandeX = X;
      return dire('Touche encore la bande rouge pour tirer', 4000);
    }
    Net.ordre(ORDRE.JETER_SORT, k, bandeX >= 0 ? bandeX : X);
    dire('Feu !', 1500);
    return maudire(false);
  }
  const to = partie.proprio[i];
  if (!to) {
    return dire('Clique sur un pays');
  }
  if (to === moi) {
    return dire('Tu ne peux pas empoisonner ton propre pays');
  }
  if (partie.allies(moi, to)) {
    return dire(`${partie.pays[to].nom} est ton allié`);
  }
  if (!partie.empoisonnable(moi, to)) {
    return dire(`${partie.pays[to].nom} est déjà empoisonné`);
  }
  Net.ordre(ORDRE.JETER_SORT, k, to);
  maudire(false);
}
function manque(s, p) {
  return s.res === 1
    ? `Il te faut ${s.prix(p)} diamants, tu en as ${p.ressources[DIAMANT]}`
    : `Il te faut ${s.prix(p)} de magie, tu en as ${p.ressources[MAGIE]}`;
}
export function troquer(v) {
  if (v) {
    Testeur.arreter();
    poser(-1);
    if (etat.enduit >= 0) {
      choisir(-1);
    }
    maudire(false);
    etat.sel = 0;
    troque = true;
    dire('Changer de pays : clique sur le pays que tu veux', 4000);
  } else {
    troque = false;
  }
  etat.tHud = 0;
}
export function proposer(to) {
  if (!to) {
    return dire('Clique sur un pays');
  }
  if (to === moi) {
    return dire("C'est déjà ton pays");
  }
  if (partie.allies(moi, to)) {
    return dire(`${partie.pays[to].nom} est ton allié`);
  }
  troquer(false);
  const p = partie.pays[moi];
  if (!partie.echangeable(moi, to)) {
    return dire('Échange impossible');
  }
  if (p.or < REGLES.echange) {
    return dire("Pas assez d'or");
  }
  if (partie.tour < p.action) {
    return dire('Attends la fin du temps de recharge');
  }
  Net.ordre(ORDRE.CHANGER_DE_PAYS, to);
}
export function maudire(v) {
  lance = bandeX = -1;
  troque = false;
  if (v) {
    Testeur.arreter();
    poser(-1);
    if (etat.enduit >= 0) {
      choisir(-1);
    }
    etat.sel = 0;
    vise = 0;
    dire('Autel maudit : clique sur un pays', 3200);
  } else {
    vise = -1;
  }
  $('maudit').hidden = vise < 0;
  boite.classList.toggle('monte', vise >= 0);
  etat.tHud = 0;
}
export function cibler(to) {
  if (!to) {
    return dire('Clique sur un pays');
  }
  if (to === moi) {
    return dire('Tu ne peux pas maudire ton propre pays');
  }
  if (partie.allies(moi, to)) {
    return dire(`${partie.pays[to].nom} est ton allié`);
  }
  vise = to;
  etat.tHud = 0;
}
function malediction(p) {
  if (vise < 0) {
    return;
  }
  if (!partie.autel(moi)) {
    return maudire(false);
  }
  if (vise && !partie.maudissable(moi, vise)) {
    vise = 0;
  }
  const q = partie.pays[vise];
  const K = REGLES.malediction;
  const m = p.ressources[MAGIE];
  const reste = q ? partie.quota(q) : 0;
  const tout = Math.min(m, Math.ceil(reste / K));
  const mini = q ? Math.ceil(((q.cap || partie.max(q)) * REGLES.mauditMin) / 100) : 0;
  $('maudit').hidden = false;
  set(
    mTitre,
    q
      ? reste
        ? `Maudire ${q.nom} : ${nbTroupes(q.troupes)} troupes, minimum ${nbTroupes(mini)}`
        : `${q.nom} est déjà au minimum : ${REGLES.mauditMin} % de son maximum (${nbTroupes(mini)})`
      : 'Clique sur le pays à maudire',
  );
  paliers.forEach((b, i) => {
    const n = [1, 5, 10, tout][i];
    set(
      b.t,
      `${i === 3 ? 'Tout ' : ''}−${nbTroupes(i === 3 ? Math.min(n * K, reste) : n * K).replace(/,0+(?=\D)/, '')}`,
    );
    set(b.p, n);
    b.setAttribute('aria-label', `Tuer ${nbTroupes(n * K)} troupes pour ${n} de magie`);
    b.disabled = !q || !n || n > tout;
  });
}
