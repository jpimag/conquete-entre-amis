// Bandeaux et compteurs, mis à jour plusieurs fois par seconde
import { Net } from '../../reseau/net.js';
import { Telephone } from '../telephone.js';
import { Pub } from './pub.js';
import { Testeur } from './testeur.js';
import { MiniJeux } from './mini-jeux.js';
import { AUTEL, REGLES, BATIMENTS, NAVIRE, ORDRE, MAGIE } from '../../regles/index.js';
import { etat } from '../etat.js';
import { $, el, set } from '../dom.js';
import { borne } from '../../commun/nombres.js';
import { nombre, nbTroupes, orDe, boost } from '../format.js';
import { svg } from '../carte/icones.js';
import { DRAPEAUX, couleur } from '../carte/drapeaux.js';
import { partie, moi, noms } from '../carte/terrain.js';
import { cam, vers, caseA } from '../carte/camera.js';
import { boutons } from './construction.js';
import { regner } from './couronne.js';
import { dire } from './messages.js';
import { boutique, malusT } from './magie.js';
import { recharge } from './actions.js';
import { hanter } from './mort.js';

export function tableau() {
  const now = performance.now();
  const jeu = Net.mode === 'jeu' || Net.mode === 'fin';
  const p = moi ? partie.pays[moi] : null;
  for (const e of document.querySelectorAll('.jeu')) {
    e.hidden = !jeu;
  }
  if (!jeu) {
    document.body.classList.remove('regne', 'teste');
    Telephone.suivre(false);
    Pub.suivre(false);
    $('annonce').hidden = now > etat.tDire;
    return;
  }
  if (Net.rattrape) {
    dire('Rattrapage de la partie… ' + Math.floor((partie.tour / Math.max(1, Net.cible)) * 100) + ' %', 500);
  } else if (partie.phase === 0 && p) {
    const r = Math.ceil((partie.finChoix - partie.tour) / 10);
    dire(
      p.depart === undefined
        ? 'Choisis ton emplacement de départ' + (Net.net ? ` (${r} s)` : '')
        : `Départ choisi. Tu peux encore changer (${r} s)`,
      500,
    );
  }
  hanter(p);
  regner();
  Testeur.suivre(p);
  if (Telephone.actif && (etat.survol === moi || now - etat.tVu > 6000)) {
    etat.survol = 0;
  }
  Pub.suivre(Net.mode === 'jeu');
  Telephone.suivre(
    Net.mode === 'jeu',
    p && p.vivant && partie.phase === 1 ? p : null,
    p
      ? {
          bats: `${boutons.filter((b, t) => p.testeur || p.or >= partie.cout(p, t)).length} dispo`,
          magies: String(p.ressources[MAGIE]),
          actions: p.libre
            ? `${p.libre} gratuites`
            : p.action > partie.tour
              ? `${Math.ceil((p.action - partie.tour) / 10)} s`
              : 'Prêt',
          jouer: boost(p),
          tchat: 'Écrire',
        }
      : {},
  );
  $('annonce').hidden = now > etat.tDire;
  $('bas').hidden = $('actions').hidden = $('res').hidden = !p || !p.vivant || partie.phase !== 1;
  {
    const v = !$('bas').hidden || (!!Net.faux && MiniJeux.ouvert);
    $('mini').hidden = !v;
    if (!v) {
      MiniJeux.fermer();
    }
    if (p) {
      set($('boost'), boost(p));
    }
    $('jouer').disabled = MiniJeux.ouvert && !Telephone.actif;
  }
  $('effets').hidden = $('bas').hidden || !p.nbBatiments[AUTEL];
  {
    const t = partie.tempete;
    const v = !$('bas').hidden && t && t.v === moi;
    $('effetT').hidden = !v;
    if (v) {
      set(malusT, `−${Math.round((t.f * REGLES.tempete.malus) / 100)} % de défense`);
    }
  }
  const s = partie.phase ? Math.max(0, ((partie.tour - partie.debut) / 10) | 0) : 0;
  set($('temps'), String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
  $('vit').hidden = $('pause').hidden = !!Net.net;
  set($('vit'), '×' + Net.vitesse);
  set($('pause'), Net.pause ? 'Reprendre' : 'Pause');
  $('moi').hidden = !p;
  // classement
  const tot = partie.total();
  const r = partie.pays.filter((q) => q && q.vivant).sort((a, b) => b.cases - a.cases);
  const m = p ? r.indexOf(p) : -1;
  const idx = [0, 1, 2, 3, 4];
  if (m > 4) {
    for (const k of [m - 1, m, m + 1]) {
      if (k > 4 && k < r.length) {
        idx.push(k);
      }
    }
  }
  $('classement')
    .querySelector('tbody')
    .replaceChildren(
      ...idx
        .filter((k) => r[k])
        .map((k) => {
          const q = r[k];
          const l = el('tr', (q === p ? 'moi ' : '') + (k > 2 && m !== k ? (k < 5 ? 'ex' : 'vo') : ''));
          const n = el('td');
          const i = el('i');
          i.style.background = couleur(q);
          n.append(i, q.nom);
          l.append(
            el('td', '', k + 1),
            n,
            el(
              'td',
              '',
              ((q.cases / tot) * 100).toFixed(q.cases / tot < 0.1 ? 2 : 1).replace('.', ',') + ' %',
            ),
            el('td', '', orDe(q)),
            el('td', '', nbTroupes(q.cap || partie.max(q))),
          );
          l.onclick = () => {
            const v = noms[q.id];
            if (v) {
              vers(v.X, v.Y, Math.max(cam.z, 2));
            }
          };
          return l;
        }),
    );
  // téléphone : ma place parmi les pays et les joueurs (sans les petites tribus, sauf s'il n'y a qu'elles)
  if (Telephone.actif) {
    const pays = partie.pays.some((q) => q && q.sorte === 1);
    const l = pays ? r.filter((q) => q.sorte !== 2) : r;
    set($('rangN'), p && p.vivant ? `${l.indexOf(p) + 1}/${l.length}` : `${l.length} pays`);
    set($('rangT'), $('temps').textContent);
  }
  // joueur survolé
  const q =
    etat.survol && partie.pays[etat.survol] && partie.pays[etat.survol].vivant
      ? partie.pays[etat.survol]
      : null;
  const I = $('info');
  I.hidden = !q;
  if (q) {
    const l = [];
    const n = el('b');
    if (q.sorte === 1) {
      const f = el('img');
      f.src = DRAPEAUX[q.ni].url;
      f.alt = '';
      n.append(f);
    }
    n.append(q.nom);
    l.push(
      n,
      el('span', '', q === p ? 'Toi' : q.sorte === 0 ? 'Joueur' : q.sorte === 1 ? 'Pays' : 'Tribu'),
      el('b', '', `${nbTroupes(q.troupes)} / ${nbTroupes(q.cap || partie.max(q))}`),
      el('b', 'o', `${orDe(q)} or (+${nombre(q.rev * 10 + q.moy)}/s)`),
    );
    if (p && q !== p) {
      if (partie.allies(moi, q.id)) {
        const f = p.allies.get(q.id);
        l.push(
          el(
            'b',
            'a',
            f
              ? `Allié, encore ${Math.floor(Math.max(0, f - partie.tour) / 600)}:${String(Math.floor(Math.max(0, f - partie.tour) / 10) % 60).padStart(2, '0')}`
              : 'Coéquipier',
          ),
        );
      } else if (q.sorte) {
        l.push(
          el(
            'span',
            '',
            q.relations[moi] < -50
              ? 'Te déteste'
              : q.relations[moi] < 0
                ? 'Méfiant'
                : q.relations[moi] > 20
                  ? 'Amical'
                  : 'Neutre',
          ),
        );
      }
    }
    if (q.jeux) {
      l.push(el('b', 'a', `Résistance ${boost(q)}`));
    }
    if (q.poison > partie.tour) {
      l.push(el('b', 'a', `Empoisonné, encore ${Math.ceil((q.poison - partie.tour) / 10)} s`));
    }
    if (partie.estTraitre(q)) {
      l.push(el('b', 't', `Traître, encore ${Math.ceil((q.traitre - partie.tour) / 10)} s`));
    }
    q.nbBatiments.forEach((k, t) => {
      if (k) {
        const e = el('span', 'bt');
        e.append(svg(BATIMENTS[t].id), String(k));
        e.title = BATIMENTS[t].nom;
        l.push(e);
      }
    });
    const ci = caseA(...etat.souris);
    const rk = ci >= 0 && partie.proprio[ci] === q.id ? partie.minerais[ci] : 0;
    if (rk) {
      l.push(el('b', '', ['', 'Fer', 'Diamant', 'Netherite'][rk]));
    }
    I.replaceChildren(...l);
  }
  if (!p || !p.vivant || partie.phase !== 1) {
    return;
  }
  recharge(p);
  boutique(p);
  const cap = p.cap || partie.max(p);
  const g = p.gain || 0;
  set($('gain'), (g < 0 ? '' : '+') + nombre(Math.abs(g)) + '/s');
  $('gain').className = p.poison > partie.tour ? 'poison' : p.troupes > cap * 0.7 ? 'lent' : '';
  if (p.poison > partie.tour) {
    set($('gain'), `Poison ${Math.ceil((p.poison - partie.tour) / 10)} s`);
  }
  set($('tr'), `${nbTroupes(p.troupes)} / ${nbTroupes(cap)}`);
  $('jauge').firstElementChild.style.width = borne((p.troupes / cap) * 100, 0, 100) + '%';
  set($('orT'), orDe(p));
  set($('orS'), '+' + nombre(p.rev * 10 + p.moy) + '/s');
  set($('env'), `${$('pct').value} % (${nbTroupes((p.troupes * $('pct').value) / 100)})`);
  boutons.forEach((b, t) => {
    const k = partie.cout(p, t);
    set(b.p, nombre(k).replace(',00', '').replace(',0', ''));
    set(
      b.compteur,
      String(
        t < 6 ? p.nbBatiments[t] : t === NAVIRE ? partie.navires.filter((n) => n.proprio === moi).length : '',
      ),
    );
    b.classList.toggle('cher', p.or < k);
  });
  const at = [];
  for (const a of partie.attaques) {
    if (a.fin) {
      continue;
    }
    if (a.f === moi) {
      const d = el('div');
      const x = el('button', '', '×');
      x.title = 'Rappeler les troupes';
      x.onclick = () => Net.ordre(ORDRE.RAPPELER, a.id);
      d.append(
        svg('epee'),
        el('b', '', nbTroupes(a.troupes)),
        a.repli ? 'Repli…' : a.to ? partie.pays[a.to].nom : 'Terres libres',
      );
      if (!a.repli) {
        d.append(x);
      }
      at.push(d);
    }
  }
  for (const b of partie.bateaux) {
    if (b.f === moi) {
      const d = el('div');
      const x = el('button', '', '×');
      x.title = 'Faire demi-tour';
      x.onclick = () => Net.ordre(ORDRE.RAPPELER, b.id);
      d.append(
        svg('bateau'),
        el('b', '', nbTroupes(b.troupes)),
        b.retour ? 'Retour…' : b.to ? partie.pays[b.to].nom : 'Terres libres',
      );
      if (!b.retour) {
        d.append(x);
      }
      at.push(d);
    }
  }
  for (const a of partie.attaques) {
    if (a.to === moi && !a.fin) {
      const d = el('div', 'in');
      d.append(svg('epee'), el('b', '', nbTroupes(a.troupes)), partie.pays[a.f].nom);
      at.push(d);
    }
  }
  const A = $('attaques');
  if (!A.matches(':active')) {
    A.replaceChildren(...at);
    for (const s of A.querySelectorAll('svg')) {
      s.style.width = s.style.height = '16px';
    }
  }
}
