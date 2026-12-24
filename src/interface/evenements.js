// Réactions aux événements du moteur : sons, notes, effets
import { Net } from '../reseau/net.js';
import { REGLES, BATIMENTS, HYDRO, ACTIONS, SORTS, MONSTRES, PORT, ORDRE } from '../regles/index.js';
import { Screamer } from './panneaux/screamer.js';
import { $ } from './dom.js';
import { borne } from '../commun/nombres.js';
import { LARGEUR, HAUTEUR, cam, vueL, vers } from './carte/camera.js';
import { nombre, nbTroupes, duree, boost } from './format.js';
import { partie, noms } from './carte/terrain.js';
import { effets, rayons } from './carte/effets.js';
import { dire, note } from './panneaux/messages.js';
import { trouve } from './panneaux/ressources.js';
import { maudire } from './panneaux/magie.js';
import { viser } from './panneaux/actions.js';
import { mourir } from './panneaux/mort.js';
import { raconter, maudits } from './panneaux/tchat.js';
import { enSonge, partir } from './songe.js';

export function evenements(evs) {
  if (!partie) {
    return;
  }
  const m = Net.siege;
  const pays = partie.pays;
  const N = (i) => pays[i].nom;
  for (const e of evs) {
    raconter(e, m, pays);
    if (e.t === 'boum') {
      effets.push({ c: e.c, r: e.r, t: performance.now(), d: 900, q: '#ffb347' });
      continue;
    }
    if (e.t === 'tir' || e.t === 'coule') {
      effets.push({ a: e.a, c: e.c, t: performance.now(), d: 400, r: e.t === 'coule' ? 2 : 1, q: '#ffb347' });
    }
    if (e.t === 'maudit') {
      const l = noms[e.to];
      if (l) {
        const c = borne(Math.floor(l.y), 0, HAUTEUR - 1) * LARGEUR + borne(Math.floor(l.x), 0, LARGEUR - 1);
        effets.push(
          { c, r: 7, t: performance.now(), d: 900, q: '#a04dff' },
          { c, t: performance.now(), d: 1500, x: '−' + nbTroupes(e.troupes), k: '#e2b8ff' },
        );
      }
      maudits(e, m, pays);
    }
    if (e.t === 'echange') {
      noms[e.p] = noms[e.to] = null;
      if (m && (e.p === m || e.to === m)) {
        const b = pays[m].cadre;
        vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(cam.z, 2.5));
        if (e.to === m) {
          note(`${N(e.p)} a échangé son territoire avec le tien ! Voici ton nouveau pays.`, 'mal', 10000);
        } else {
          dire(`Tu as pris la place de ${N(e.to)} !`, 4000);
        }
      }
    }
    if (e.t === 'roi') {
      const d = duree(partie.regne() / 10);
      const mien = m && partie.estRoi(m);
      note(
        mien
          ? `Tu es le Roi ! Garde ta couronne ${d} pour gagner. Tous les bots se retournent contre toi.`
          : `${N(e.p)} est le Roi ! Il reste ${d} pour l'arrêter.`,
        mien ? 'bon' : 'mal',
        9000,
      );
    }
    if (e.t === 'poison' && e.to === m) {
      note(
        `${N(e.p)} t'empoisonne : tu ne gagnes plus de troupes pendant ${REGLES.poison.duree / 10} s !`,
        'mal',
        9000,
      );
    } else if (e.t === 'poison' && e.p === m) {
      dire(`${N(e.to)} est empoisonné pendant ${REGLES.poison.duree / 10} s`, 3000);
    }
    if (e.t === 'laser' && e.p !== m) {
      note(`${N(e.p)} tire un rayon laser !`, 'mal', 6000);
    }
    if (e.t === 'rase') {
      rayons.push({ x: e.x, t: performance.now() });
    }
    if (e.t === 'chute') {
      note(
        e.p === m ? 'Tu as perdu ta couronne ! Reprends 70 % des terres.' : `${N(e.p)} a perdu sa couronne.`,
        e.p === m ? 'mal' : 'bon',
        7000,
      );
    }
    if (e.t === 'fantome') {
      noms[e.p] = noms[e.q] = null;
      if (e.p === m) {
        $('mort').hidden = true;
        const b = pays[m].cadre;
        vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(cam.z, 3));
        dire(`Te revoilà ! ${N(e.q)}, c'est toi maintenant`, 4000);
        note(
          `Tu as ${REGLES.fantome.gratuites} actions gratuites et sans attente dans le panneau Actions.`,
          'bon',
          12000,
        );
      }
    }
    if (e.t === 'jeu' && e.p === m) {
      dire(`Bravo ! Résistance ${boost(partie.pays[m])}`, 2500);
    }
    if (e.t === 'epuise' && e.p === m) {
      dire('Il reste des traces : envoie plus de troupes');
    }
    if (e.t === 'ravage') {
      effets.push({ c: e.c, r: 4, t: performance.now(), d: 900, q: '#cfd8e6' });
      if (e.p === m) {
        note(`La tempête a détruit ton bâtiment : ${BATIMENTS[e.type].nom}.`, 'mal', 7000);
      }
    }
    if (e.t === 'abattu') {
      effets.push({ c: e.c, r: 4, t: performance.now(), d: 700, q: '#9be7ff' });
    }
    if (e.t === 'capture' && e.p === m) {
      effets.push({ c: e.c, t: performance.now(), d: 1200, x: '+' + nombre(e.or) });
    }
    if (e.t === 'debut') {
      viser(false);
      maudire(false);
      Screamer.charger();
      dire("C'est parti ! Clique autour de toi pour t'étendre.", 3500);
      if (m) {
        const d = pays[m].depart;
        vers(d % LARGEUR, (d / LARGEUR) | 0, Math.max(cam.z, vueL < 600 ? 5 : 7));
      }
    }
    if (e.t === 'trahison' && (e.a === m || e.b === m)) {
      note(
        e.juste
          ? `${N(e.a)} a rompu avec un traître : pas de pénalité.`
          : e.a === m
            ? `Tu as trahi ${N(e.b)} : défense divisée par 2 pendant ${e.s} s, et les bots se méfient de toi.`
            : `${N(e.a)} a trahi ${e.b === m ? 'ton alliance' : N(e.b)} ! Il est affaibli pendant ${e.s} s.`,
        'mal',
        9000,
      );
    }
    if (e.t === 'missile' && e.p !== m && (e.to === m || e.type >= HYDRO)) {
      note(
        `${N(e.p)} lance : ${BATIMENTS[e.type].nom}${e.to ? ' sur ' + (e.to === m ? 'toi' : N(e.to)) : ''} !`,
        'mal',
        8000,
      );
    }
    if (!m) {
      continue;
    }
    if (e.t === 'demande' && e.b === m) {
      const t = partie.tour + REGLES.demande;
      note(
        `${N(e.a)} te propose une alliance (${nbTroupes(pays[e.a].troupes)} troupes).`,
        '',
        ((t - partie.tour) * 100) / Net.vitesse,
        [
          ['Accepter', () => Net.ordre(ORDRE.REPONDRE_ALLIANCE, e.a, 1), 'fort'],
          ['Refuser', () => Net.ordre(ORDRE.REPONDRE_ALLIANCE, e.a, 0)],
        ],
      );
    } else if ((e.t === 'bientot' && (e.a === m || e.b === m)) || (e.t === 'renouv' && e.b === m)) {
      const a = e.a === m ? e.b : e.a;
      note(
        e.t === 'renouv'
          ? `${N(a)} veut prolonger votre alliance.`
          : `Ton alliance avec ${N(a)} finit dans 30 s.`,
        '',
        14000,
        [['Prolonger', () => Net.ordre(ORDRE.DEMANDER_ALLIANCE, a), 'fort']],
      );
    } else if (e.t === 'allies' && e.force && e.b === m) {
      note(
        `${N(e.a)} t'impose une alliance de 5 minutes avec une émeraude. Tu peux trahir, mais ta défense sera divisée par 2.`,
        'mal',
        10000,
      );
    } else if (e.t === 'bateau' && e.to === m) {
      note(`${N(e.f)} débarque chez toi avec ${nbTroupes(e.troupes)} troupes !`, 'mal');
    } else if (
      e.t === 'attaque' &&
      e.to === m &&
      e.troupes > pays[m].troupes * 0.25 &&
      pays[e.f].sorte !== 2
    ) {
      note(`${N(e.f)} t'attaque avec ${nbTroupes(e.troupes)} troupes !`, 'mal');
    } else if (e.t === 'action' && e.p === m && e.r) {
      trouve(e.r);
    } else if (e.t === 'action' && e.p === m && ACTIONS[e.x] && ACTIONS[e.x].fini) {
      dire("Or ×2 : tu gagnes deux fois plus d'or, pour toute la partie", 3500);
    } else if (e.t === 'sort' && e.p === m) {
      dire(SORTS[e.x].fait(pays[m]), 2800);
    } else if (e.t === 'screamer' && e.b === m) {
      if (!e.vu) {
        Screamer.jouer(e.k);
      }
    } else if (e.t === 'dimension') {
      if (e.to === m && !enSonge) {
        partir();
      } else if (e.p === m) {
        dire(`${N(e.to)} est dans la deuxième dimension pendant ${REGLES.dimension.duree / 10} s`, 4000);
      }
    } else if (e.t === 'retour' && e.to === m) {
      note(
        `Tout était faux ! ${e.p === m ? "Tu t'es envoyé" : N(e.p) + " t'a envoyé"} dans la deuxième dimension.`,
        '',
        9000,
      );
    } else if (e.t === 'screamer' && e.a === m) {
      dire(`${MONSTRES[e.k]} saute au visage de ${N(e.b)} !`, 2600);
    } else if (e.t === 'mort' && e.a === m) {
      mourir();
    } else if (e.t === 'abattu' && (e.p === m || e.to === m)) {
      note(
        e.to === m ? `Ton antimissile a abattu le missile de ${N(e.p)}.` : 'Ton missile a été abattu.',
        e.to === m ? 'bon' : 'mal',
      );
    } else if (e.t === 'coule' && e.to === m) {
      note(`${N(e.p)} a coulé ton débarquement.`, 'mal');
    } else if (e.t === 'commerce' && (e.p === m || e.to === m)) {
      const s = partie.batiments.find((s) => s.proprio === m && s.type === PORT);
      if (s) {
        effets.push({ c: s.c, t: performance.now(), d: 1200, x: '+' + nombre(e.p === m ? e.or : e.or2) });
      }
    } else if (e.t === 'train' && e.p === m) {
      effets.push({ c: e.c, t: performance.now(), d: 1200, x: '+' + nombre(e.or) });
    }
  }
}
