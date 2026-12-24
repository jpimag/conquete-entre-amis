// Bandeaux et compteurs, mis à jour plusieurs fois par seconde
import { Net } from '../reseau/net.js';
import { Telephone } from './telephone.js';
import { Pub } from './pub.js';
import { Testeur } from './panneau-testeur.js';
import { MiniJeux } from './mini-jeux.js';
import { AUTEL, R, BAT, NAVIRE } from '../regles/index.js';
import { etat } from './etat.js';
import { $, el, set } from './dom.js';
import { borne } from '../commun/nombres.js';
import { nb, tr, orDe, boost } from './format.js';
import { svg } from './icones.js';
import { DR, coul } from './drapeaux.js';
import { S, moi, noms } from './terrain.js';
import { cam, vers, caseA } from './camera.js';
import { boutons } from './construction.js';
import { regner } from './couronne.js';
import { dire } from './messages.js';
import { boutique, malusT } from './magie.js';
import { recharge } from './actions.js';
import { hanter } from './mort.js';

export function tableau() {
  const now = performance.now();
  const jeu = Net.mode === 'jeu' || Net.mode === 'fin';
  const p = moi ? S.P[moi] : null;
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
    dire('Rattrapage de la partie… ' + Math.floor((S.tour / Math.max(1, Net.cible)) * 100) + ' %', 500);
  } else if (S.phase === 0 && p) {
    const r = Math.ceil((S.finChoix - S.tour) / 10);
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
    p && p.vivant && S.phase === 1 ? p : null,
    p
      ? {
          bats: `${boutons.filter((b, t) => p.testeur || p.or >= S.cout(p, t)).length} dispo`,
          magies: String(p.res[4]),
          actions: p.libre
            ? `${p.libre} gratuites`
            : p.action > S.tour
              ? `${Math.ceil((p.action - S.tour) / 10)} s`
              : 'Prêt',
          jouer: boost(p),
          tchat: 'Écrire',
        }
      : {},
  );
  $('annonce').hidden = now > etat.tDire;
  $('bas').hidden = $('actions').hidden = $('res').hidden = !p || !p.vivant || S.phase !== 1;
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
  $('effets').hidden = $('bas').hidden || !p.nb[AUTEL];
  {
    const t = S.temp;
    const v = !$('bas').hidden && t && t.v === moi;
    $('effetT').hidden = !v;
    if (v) {
      set(malusT, `−${Math.round((t.f * R.tempete.malus) / 100)} % de défense`);
    }
  }
  const s = S.phase ? Math.max(0, ((S.tour - S.debut) / 10) | 0) : 0;
  set($('temps'), String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
  $('vit').hidden = $('pause').hidden = !!Net.net;
  set($('vit'), '×' + Net.vitesse);
  set($('pause'), Net.pause ? 'Reprendre' : 'Pause');
  $('moi').hidden = !p;
  // classement
  const tot = S.total();
  const r = S.P.filter((q) => q && q.vivant).sort((a, b) => b.n - a.n);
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
          i.style.background = coul(q);
          n.append(i, q.nom);
          l.append(
            el('td', '', k + 1),
            n,
            el('td', '', ((q.n / tot) * 100).toFixed(q.n / tot < 0.1 ? 2 : 1).replace('.', ',') + ' %'),
            el('td', '', orDe(q)),
            el('td', '', tr(q.cap || S.max(q))),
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
    const pays = S.P.some((q) => q && q.sorte === 1);
    const l = pays ? r.filter((q) => q.sorte !== 2) : r;
    set($('rangN'), p && p.vivant ? `${l.indexOf(p) + 1}/${l.length}` : `${l.length} pays`);
    set($('rangT'), $('temps').textContent);
  }
  // joueur survolé
  const q = etat.survol && S.P[etat.survol] && S.P[etat.survol].vivant ? S.P[etat.survol] : null;
  const I = $('info');
  I.hidden = !q;
  if (q) {
    const l = [];
    const n = el('b');
    if (q.sorte === 1) {
      const f = el('img');
      f.src = DR[q.ni].url;
      f.alt = '';
      n.append(f);
    }
    n.append(q.nom);
    l.push(
      n,
      el('span', '', q === p ? 'Toi' : q.sorte === 0 ? 'Joueur' : q.sorte === 1 ? 'Pays' : 'Tribu'),
      el('b', '', `${tr(q.tr)} / ${tr(q.cap || S.max(q))}`),
      el('b', 'o', `${orDe(q)} or (+${nb(q.rev * 10 + q.moy)}/s)`),
    );
    if (p && q !== p) {
      if (S.allies(moi, q.id)) {
        const f = p.ally.get(q.id);
        l.push(
          el(
            'b',
            'a',
            f
              ? `Allié, encore ${Math.floor(Math.max(0, f - S.tour) / 600)}:${String(Math.floor(Math.max(0, f - S.tour) / 10) % 60).padStart(2, '0')}`
              : 'Coéquipier',
          ),
        );
      } else if (q.sorte) {
        l.push(
          el(
            'span',
            '',
            q.rel[moi] < -50
              ? 'Te déteste'
              : q.rel[moi] < 0
                ? 'Méfiant'
                : q.rel[moi] > 20
                  ? 'Amical'
                  : 'Neutre',
          ),
        );
      }
    }
    if (q.jeux) {
      l.push(el('b', 'a', `Résistance ${boost(q)}`));
    }
    if (q.poison > S.tour) {
      l.push(el('b', 'a', `Empoisonné, encore ${Math.ceil((q.poison - S.tour) / 10)} s`));
    }
    if (S.estTraitre(q)) {
      l.push(el('b', 't', `Traître, encore ${Math.ceil((q.traitre - S.tour) / 10)} s`));
    }
    q.nb.forEach((k, t) => {
      if (k) {
        const e = el('span', 'bt');
        e.append(svg(BAT[t].id), String(k));
        e.title = BAT[t].nom;
        l.push(e);
      }
    });
    const ci = caseA(...etat.souris);
    const rk = ci >= 0 && S.o[ci] === q.id ? S.roc[ci] : 0;
    if (rk) {
      l.push(el('b', '', ['', 'Fer', 'Diamant', 'Netherite'][rk]));
    }
    I.replaceChildren(...l);
  }
  if (!p || !p.vivant || S.phase !== 1) {
    return;
  }
  recharge(p);
  boutique(p);
  const cap = p.cap || S.max(p);
  const g = p.gain || 0;
  set($('gain'), (g < 0 ? '' : '+') + nb(Math.abs(g)) + '/s');
  $('gain').className = p.poison > S.tour ? 'poison' : p.tr > cap * 0.7 ? 'lent' : '';
  if (p.poison > S.tour) {
    set($('gain'), `Poison ${Math.ceil((p.poison - S.tour) / 10)} s`);
  }
  set($('tr'), `${tr(p.tr)} / ${tr(cap)}`);
  $('jauge').firstElementChild.style.width = borne((p.tr / cap) * 100, 0, 100) + '%';
  set($('orT'), orDe(p));
  set($('orS'), '+' + nb(p.rev * 10 + p.moy) + '/s');
  set($('env'), `${$('pct').value} % (${tr((p.tr * $('pct').value) / 100)})`);
  boutons.forEach((b, t) => {
    const k = S.cout(p, t);
    set(b.p, nb(k).replace(',00', '').replace(',0', ''));
    set(b.n, String(t < 6 ? p.nb[t] : t === NAVIRE ? S.nav.filter((n) => n.o === moi).length : ''));
    b.classList.toggle('cher', p.or < k);
  });
  const at = [];
  for (const a of S.att) {
    if (a.fin) {
      continue;
    }
    if (a.f === moi) {
      const d = el('div');
      const x = el('button', '', '×');
      x.title = 'Rappeler les troupes';
      x.onclick = () => Net.ordre(7, a.id);
      d.append(
        svg('epee'),
        el('b', '', tr(a.tr)),
        a.repli ? 'Repli…' : a.to ? S.P[a.to].nom : 'Terres libres',
      );
      if (!a.repli) {
        d.append(x);
      }
      at.push(d);
    }
  }
  for (const b of S.bato) {
    if (b.f === moi) {
      const d = el('div');
      const x = el('button', '', '×');
      x.title = 'Faire demi-tour';
      x.onclick = () => Net.ordre(7, b.id);
      d.append(
        svg('bateau'),
        el('b', '', tr(b.tr)),
        b.retour ? 'Retour…' : b.to ? S.P[b.to].nom : 'Terres libres',
      );
      if (!b.retour) {
        d.append(x);
      }
      at.push(d);
    }
  }
  for (const a of S.att) {
    if (a.to === moi && !a.fin) {
      const d = el('div', 'in');
      d.append(svg('epee'), el('b', '', tr(a.tr)), S.P[a.f].nom);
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
