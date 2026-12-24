// Réactions aux événements du moteur : sons, notes, effets.
// Le moteur les nomme (e.t). Champs habituels : p = celui qui agit, to = sa cible, a et b = les deux pays, c = la case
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

const SPECTATEUR = -1;
const nom = (i) => partie.pays[i].nom;
const effet = (e) => effets.push({ t: performance.now(), ...e });
const gain = (c, or) => effet({ c, d: 1200, x: '+' + nombre(or) });

// La caméra va sur mon pays, qui vient de changer de place
function allerChezMoi(m, zoom) {
  const b = partie.pays[m].cadre;
  vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(cam.z, zoom));
}

function proposerDeProlonger(m, e, texte) {
  const a = e.a === m ? e.b : e.a;
  note(texte(nom(a)), '', 14000, [['Prolonger', () => Net.ordre(ORDRE.DEMANDER_ALLIANCE, a), 'fort']]);
}

// Une réaction par événement : (e, m) avec m = mon numéro de pays, ou SPECTATEUR
const REACTIONS = {
  // --- combats et missiles ---
  attaque(e, m) {
    if (e.to === m && e.troupes > partie.pays[m].troupes * 0.25 && partie.pays[e.f].sorte !== 2) {
      note(`${nom(e.f)} t'attaque avec ${nbTroupes(e.troupes)} troupes !`, 'mal');
    }
  },
  bateau(e, m) {
    if (e.to === m) {
      note(`${nom(e.f)} débarque chez toi avec ${nbTroupes(e.troupes)} troupes !`, 'mal');
    }
  },
  tir: (e) => effet({ a: e.a, c: e.c, d: 400, r: 1, q: '#ffb347' }),
  coule(e, m) {
    effet({ a: e.a, c: e.c, d: 400, r: 2, q: '#ffb347' });
    if (e.to === m) {
      note(`${nom(e.p)} a coulé ton débarquement.`, 'mal');
    }
  },
  missile(e, m) {
    if (e.p !== m && (e.to === m || e.type >= HYDRO)) {
      const cible = e.to ? ' sur ' + (e.to === m ? 'toi' : nom(e.to)) : '';
      note(`${nom(e.p)} lance : ${BATIMENTS[e.type].nom}${cible} !`, 'mal', 8000);
    }
  },
  boum: (e) => effet({ c: e.c, r: e.r, d: 900, q: '#ffb347' }),
  abattu(e, m) {
    effet({ c: e.c, r: 4, d: 700, q: '#9be7ff' });
    if (e.to === m) {
      note(`Ton antimissile a abattu le missile de ${nom(e.p)}.`, 'bon');
    } else if (e.p === m) {
      note('Ton missile a été abattu.', 'mal');
    }
  },
  epuise(e, m) {
    if (e.p === m) {
      dire('Il reste des traces : envoie plus de troupes');
    }
  },
  ravage(e, m) {
    effet({ c: e.c, r: 4, d: 900, q: '#cfd8e6' });
    if (e.p === m) {
      note(`La tempête a détruit ton bâtiment : ${BATIMENTS[e.type].nom}.`, 'mal', 7000);
    }
  },

  // --- alliances ---
  demande(e, m) {
    if (e.b !== m) {
      return;
    }
    note(
      `${nom(e.a)} te propose une alliance (${nbTroupes(partie.pays[e.a].troupes)} troupes).`,
      '',
      (REGLES.demande * 100) / Net.vitesse,
      [
        ['Accepter', () => Net.ordre(ORDRE.REPONDRE_ALLIANCE, e.a, 1), 'fort'],
        ['Refuser', () => Net.ordre(ORDRE.REPONDRE_ALLIANCE, e.a, 0)],
      ],
    );
  },
  bientot(e, m) {
    if (e.a === m || e.b === m) {
      proposerDeProlonger(m, e, (allie) => `Ton alliance avec ${allie} finit dans 30 s.`);
    }
  },
  renouv(e, m) {
    if (e.b === m) {
      proposerDeProlonger(m, e, (allie) => `${allie} veut prolonger votre alliance.`);
    }
  },
  allies(e, m) {
    if (e.force && e.b === m) {
      note(
        `${nom(e.a)} t'impose une alliance de 5 minutes avec une émeraude. Tu peux trahir, mais ta défense sera divisée par 2.`,
        'mal',
        10000,
      );
    }
  },
  trahison(e, m) {
    if (e.a !== m && e.b !== m) {
      return;
    }
    let t = `${nom(e.a)} a trahi ton alliance ! Il est affaibli pendant ${e.s} s.`;
    if (e.juste) {
      t = `${nom(e.a)} a rompu avec un traître : pas de pénalité.`;
    } else if (e.a === m) {
      t = `Tu as trahi ${nom(e.b)} : défense divisée par 2 pendant ${e.s} s, et les bots se méfient de toi.`;
    }
    note(t, 'mal', 9000);
  },

  // --- or ---
  capture(e, m) {
    if (e.p === m) {
      gain(e.c, e.or);
    }
  },
  commerce(e, m) {
    const port =
      (e.p === m || e.to === m) && partie.batiments.find((s) => s.proprio === m && s.type === PORT);
    if (port) {
      gain(port.c, e.p === m ? e.or : e.or2);
    }
  },
  train(e, m) {
    if (e.p === m) {
      gain(e.c, e.or);
    }
  },

  // --- actions et sorts ---
  action(e, m) {
    if (e.p !== m) {
      return;
    }
    if (e.r) {
      trouve(e.r);
    } else if (ACTIONS[e.x] && ACTIONS[e.x].fini) {
      dire("Or ×2 : tu gagnes deux fois plus d'or, pour toute la partie", 3500);
    }
  },
  jeu(e, m) {
    if (e.p === m) {
      dire(`Bravo ! Résistance ${boost(partie.pays[m])}`, 2500);
    }
  },
  sort(e, m) {
    if (e.p === m) {
      dire(SORTS[e.x].fait(partie.pays[m]), 2800);
    }
  },
  maudit(e) {
    const l = noms[e.to];
    if (l) {
      const c = borne(Math.floor(l.y), 0, HAUTEUR - 1) * LARGEUR + borne(Math.floor(l.x), 0, LARGEUR - 1);
      effet({ c, r: 7, d: 900, q: '#a04dff' });
      effet({ c, d: 1500, x: '−' + nbTroupes(e.troupes), k: '#e2b8ff' });
    }
    maudits(e, Net.siege, partie.pays);
  },
  poison(e, m) {
    const s = REGLES.poison.duree / 10;
    if (e.to === m) {
      note(`${nom(e.p)} t'empoisonne : tu ne gagnes plus de troupes pendant ${s} s !`, 'mal', 9000);
    } else if (e.p === m) {
      dire(`${nom(e.to)} est empoisonné pendant ${s} s`, 3000);
    }
  },
  laser(e, m) {
    if (e.p !== m) {
      note(`${nom(e.p)} tire un rayon laser !`, 'mal', 6000);
    }
  },
  rase: (e) => rayons.push({ x: e.x, t: performance.now() }),
  screamer(e, m) {
    if (e.b === m) {
      // e.vu : déjà montré pendant la deuxième dimension
      if (!e.vu) {
        Screamer.jouer(e.k);
      }
    } else if (e.a === m) {
      dire(`${MONSTRES[e.k]} saute au visage de ${nom(e.b)} !`, 2600);
    }
  },
  dimension(e, m) {
    if (e.to === m && !enSonge) {
      partir();
    } else if (e.p === m) {
      dire(`${nom(e.to)} est dans la deuxième dimension pendant ${REGLES.dimension.duree / 10} s`, 4000);
    }
  },
  retour(e, m) {
    if (e.to === m) {
      const qui = e.p === m ? "Tu t'es envoyé" : nom(e.p) + " t'a envoyé";
      note(`Tout était faux ! ${qui} dans la deuxième dimension.`, '', 9000);
    }
  },
  echange(e, m) {
    noms[e.p] = noms[e.to] = null;
    if (e.p !== m && e.to !== m) {
      return;
    }
    allerChezMoi(m, 2.5);
    if (e.to === m) {
      note(`${nom(e.p)} a échangé son territoire avec le tien ! Voici ton nouveau pays.`, 'mal', 10000);
    } else {
      dire(`Tu as pris la place de ${nom(e.to)} !`, 4000);
    }
  },

  // --- déroulement de la partie ---
  debut(e, m) {
    viser(false);
    maudire(false);
    Screamer.charger();
    dire("C'est parti ! Clique autour de toi pour t'étendre.", 3500);
    if (m === SPECTATEUR) {
      return;
    }
    const d = partie.pays[m].depart;
    vers(d % LARGEUR, (d / LARGEUR) | 0, Math.max(cam.z, vueL < 600 ? 5 : 7));
  },
  roi(e, m) {
    const d = duree(partie.regne() / 10);
    const mien = m !== SPECTATEUR && partie.estRoi(m);
    note(
      mien
        ? `Tu es le Roi ! Garde ta couronne ${d} pour gagner. Tous les bots se retournent contre toi.`
        : `${nom(e.p)} est le Roi ! Il reste ${d} pour l'arrêter.`,
      mien ? 'bon' : 'mal',
      9000,
    );
  },
  chute(e, m) {
    if (e.p === m) {
      note('Tu as perdu ta couronne ! Reprends 70 % des terres.', 'mal', 7000);
    } else {
      note(`${nom(e.p)} a perdu sa couronne.`, 'bon', 7000);
    }
  },
  mort(e, m) {
    if (e.a === m) {
      mourir();
    }
  },
  fantome(e, m) {
    noms[e.p] = noms[e.q] = null;
    if (e.p !== m) {
      return;
    }
    $('mort').hidden = true;
    allerChezMoi(m, 3);
    dire(`Te revoilà ! ${nom(e.q)}, c'est toi maintenant`, 4000);
    note(
      `Tu as ${REGLES.fantome.gratuites} actions gratuites et sans attente dans le panneau Actions.`,
      'bon',
      12000,
    );
  },
};

export function evenements(evs) {
  if (!partie) {
    return;
  }
  // pas 0 : dans les événements, le pays 0 veut dire « terres libres »
  const m = Net.siege || SPECTATEUR;
  for (const e of evs) {
    raconter(e, Net.siege, partie.pays);
    if (Object.hasOwn(REACTIONS, e.t)) {
      REACTIONS[e.t](e, m);
    }
  }
}
