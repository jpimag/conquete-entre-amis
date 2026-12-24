'use strict';
// ===== PANNEAU TESTEUR ===== visible seulement en mode testeur (Alt+585 dans le salon). Chaque bouton envoie l'ordre 23 : [outil, pays ou case, valeur]
// Les outils eux-mêmes sont dans moteur.js (fonction tester), les numéros dans regles.js (OUTIL).
const Testeur = (() => {
  const T = [2, 8, 20];
  const BOMBES = { atome: ATOME, hydro: HYDRO, mirv: MIRV };
  let J = null;
  let boite = null;
  let liste = null;
  let sig = '';
  let mode = null;
  let taille = 1;
  let ouvert = true;
  let vise = 0;
  const etats = [];
  const h = (t, c, x) => {
    const e = document.createElement(t);
    if (c) {
      e.className = c;
    }
    if (x !== undefined) {
      e.textContent = x;
    }
    return e;
  };
  const ordre = (o, y = 0, z = 0) => J.Net.ordre(23, o, y, z);
  const S = () => J.S();
  const moi = () => J.moi();
  const cible = () => vise || moi();
  const nom = (i) => (i === moi() ? 'toi' : S().P[i].nom);
  const bouton = (t, f, titre, etat) => {
    const b = h('button', '', t);
    b.type = 'button';
    if (titre) {
      b.title = titre;
    }
    b.onclick = () => {
      f();
      b.blur();
    };
    if (etat) {
      etats.push([b, etat]);
    }
    return b;
  };
  const ligne = (t, ...b) => {
    const l = h('div', 'tl');
    const d = h('div', 'tb');
    d.append(...b);
    l.append(h('span', '', t), d);
    return l;
  };
  // un clic sur la carte fait ce que dit « mode » ; clic droit, Échap ou le même bouton pour arrêter
  const surCarte = (m, t, titre) =>
    bouton(
      t,
      () => choisir(mode === m ? null : m),
      titre,
      () => mode === m,
    );
  function choisir(m) {
    mode = m;
    if (m) {
      J.libre();
      J.dire(
        m === 'viser' ? 'Clique sur le pays à viser' : 'Clique sur la carte, clic droit pour arrêter',
        2600,
      );
    }
  }
  const val = (o, z) => () => ordre(o, cible(), z);
  function construire() {
    liste = h('select');
    liste.setAttribute('aria-label', 'Pays visé');
    liste.onchange = () => {
      vise = +liste.value === moi() ? 0 : +liste.value;
    };
    const tete = h('header');
    const plier = bouton('Fermer', () => montrer(false));
    tete.append(h('b', '', 'Mode testeur'), plier);
    const qui = h('div', 'tq');
    qui.append(liste, surCarte('viser', 'Viser', 'Choisir le pays en cliquant dessus'));
    boite.append(
      tete,
      ligne(
        'Pub',
        bouton('Lancer la pub', () => Pub.lancer(J.dire), 'Seulement sur ton écran'),
      ),
      h('h4', '', 'Pays visé'),
      qui,
      ligne(
        'Terres',
        ...[1, 10, 40, 69, 75].map((z) =>
          bouton(
            z + ' %',
            val(OUTIL.TERRES, z),
            z === 75
              ? 'Assez pour devenir Roi'
              : z === 69
                ? 'Juste sous la couronne'
                : 'Donne cette part de la carte au pays visé',
          ),
        ),
      ),
      ligne('Troupes', bouton('Vider', val(OUTIL.TROUPES, 0)), bouton('Remplir', val(OUTIL.TROUPES, 1))),
      ligne(
        'Or',
        bouton('Zéro', val(OUTIL.OR, 0)),
        bouton('+1M', val(OUTIL.OR, 1)),
        bouton('+100M', val(OUTIL.OR, 100)),
      ),
      ligne(
        'Minerais',
        bouton('Zéro', val(OUTIL.MINERAIS, 0)),
        bouton('+10', val(OUTIL.MINERAIS, 10), '10 de chaque minerai'),
      ),
      ligne('Magie', bouton('Zéro', val(OUTIL.MAGIE, 0)), bouton('+100', val(OUTIL.MAGIE, 100))),
      ligne(
        'Mine',
        ...[1, 2, 3, 4].map((z) =>
          bouton(String(z), val(OUTIL.MINE, z - 1), 'Niveau ' + z, () => {
            const p = S().P[cible()];
            return !!p && p.mine === z - 1;
          }),
        ),
      ),
      ligne(
        'Résistance',
        bouton('Zéro', val(OUTIL.BOOST, 0)),
        bouton('+0,2', val(OUTIL.BOOST, 1)),
        bouton('+1', val(OUTIL.BOOST, 5)),
      ),
      ligne(
        'Pouvoirs',
        bouton('Invincible', val(OUTIL.INVINCIBLE, 0), 'Personne ne peut lui prendre de terre', () => {
          const p = S().P[cible()];
          return !!p && !!p.blinde;
        }),
        bouton('Chantiers finis', val(OUTIL.CHANTIERS, 0), 'Ses bâtiments sont prêts et rechargés'),
      ),
      ligne(
        'Envers moi',
        bouton("S'allier", autre(OUTIL.ALLIER)),
        bouton("M'attaquer", autre(OUTIL.ATTAQUER)),
        bouton('Échanger', autre(OUTIL.ECHANGER), 'Échange vos deux territoires'),
      ),
      ligne(
        'Éliminer',
        bouton('Tuer ce pays', val(OUTIL.TUER, 0), 'Sur toi : pour essayer le retour en fantôme'),
      ),
      h('h4', '', 'Clic sur la carte'),
      ligne(
        'Peindre',
        surCarte('donner', 'Donner', "Donne des terres au pays visé, même s'il est mort"),
        surCarte('effacer', 'Effacer', 'Rend les terres libres'),
        bouton(
          'Taille',
          () => {
            taille = (taille + 1) % T.length;
            J.dire('Pinceau : ' + ['petit', 'moyen', 'grand'][taille]);
          },
          'Petit, moyen ou grand pinceau',
        ),
      ),
      ligne(
        'Bombes',
        surCarte('atome', 'A'),
        surCarte('hydro', 'H'),
        surCarte('mirv', 'MIRV', 'Vise tout le pays cliqué'),
      ),
      h('h4', '', 'Tempête'),
      ligne(
        'Puissance',
        bouton(
          'I',
          () => ordre(OUTIL.FORCE, 0, 10),
          '',
          () => S().temp && S().temp.fixe === 10,
        ),
        bouton(
          'IV',
          () => ordre(OUTIL.FORCE, 0, 50),
          '',
          () => S().temp && S().temp.fixe === 50,
        ),
        bouton(
          'VIII',
          () => ordre(OUTIL.FORCE, 0, 100),
          '',
          () => S().temp && S().temp.fixe === 100,
        ),
        bouton(
          'Normale',
          () => ordre(OUTIL.FORCE, 0, 0),
          '',
          () => S().temp && !S().temp.fixe,
        ),
      ),
      ligne(
        'Place',
        surCarte('tempete', 'Amener ici'),
        bouton(
          'Immobile',
          () => ordre(OUTIL.IMMOBILE),
          '',
          () => S().temp && !!S().temp.fige,
        ),
        bouton('Géante', () => ordre(OUTIL.GEANTE)),
      ),
      h('h4', '', 'Partie'),
      ligne(
        'Chrono',
        bouton(
          'Zéro',
          () => ordre(OUTIL.CHRONO, 0, 0),
          'Remet le chrono à 0:00 (force de la tempête, 5 minutes du fantôme)',
        ),
        bouton('+1 min', () => ordre(OUTIL.CHRONO, 0, 60)),
        bouton('+5 min', () => ordre(OUTIL.CHRONO, 0, 300)),
      ),
      ligne(
        'Règne',
        bouton(
          '−1 min',
          () => (S().roi ? ordre(OUTIL.REGNE, 0, 60) : J.dire("Personne n'est Roi")),
          'Avance le compte à rebours du Roi',
        ),
      ),
      ligne(
        'Bots',
        bouton(
          'Geler',
          () => ordre(OUTIL.GELER),
          'Les bots ne font plus rien',
          () => !!S().fige,
        ),
        bouton('Nettoyer la carte', () => ordre(OUTIL.NETTOYER), 'Enlève la poussière et les radiations'),
      ),
    );
    const v = ligne(
      'Vitesse',
      ...[1, 3, 10].map((z) =>
        bouton(
          '×' + z,
          () => {
            J.Net.vitesse = z;
          },
          '',
          () => J.Net.vitesse === z,
        ),
      ),
    );
    v.id = 'tvite';
    boite.append(v);
  }
  const autre = (o) => () => {
    const c = cible();
    if (c === moi()) {
      return J.dire("Choisis d'abord un autre pays");
    }
    if (o === OUTIL.ATTAQUER && !S().touche(c, moi())) {
      return J.dire(`${nom(c)} ne touche pas ton pays`);
    }
    ordre(o, c);
  };
  function montrer(v) {
    ouvert = v;
    boite.hidden = !v;
    if (!v) {
      mode = null;
    }
    J.garde('cq-testeur', v ? '1' : '0');
  }
  return {
    init(j) {
      J = j;
      boite = document.getElementById('ptest');
      ouvert = J.garde('cq-testeur') !== '0';
      document.getElementById('btest').onclick = () => montrer(!ouvert);
      construire();
    },
    // appelé à chaque rafraîchissement de l'affichage
    suivre(p) {
      const v = !!p && p.testeur && S().phase === 1 && J.Net.mode === 'jeu';
      const o = v && ouvert;
      document.getElementById('btest').hidden = !v;
      boite.hidden = !o;
      document.body.classList.toggle('teste', o);
      if (!o) {
        mode = null;
        return;
      }
      if (vise && !S().P[vise]) {
        vise = 0;
      }
      const l = S()
        .P.filter((q) => q && (q.vivant || q.sorte === 0 || q.id === vise))
        .sort(
          (a, b) =>
            (b.id === moi()) - (a.id === moi()) || a.sorte - b.sorte || a.nom.localeCompare(b.nom, 'fr'),
        );
      const s = l.map((q) => q.id + (q.vivant ? '' : 'x')).join();
      if (s !== sig && document.activeElement !== liste) {
        sig = s;
        liste.replaceChildren(
          ...l.map((q) => {
            const e = h(
              'option',
              '',
              (q.id === moi() ? `Moi (${q.nom})` : q.nom) + (q.vivant ? '' : ' (mort)'),
            );
            e.value = q.id;
            return e;
          }),
        );
      }
      if (document.activeElement !== liste && +liste.value !== cible()) {
        liste.value = cible();
      }
      document.getElementById('tvite').hidden = !!J.Net.net;
      for (const [b, f] of etats) {
        const x = !!f();
        if (b.classList.contains('pris') !== x) {
          b.classList.toggle('pris', x);
        }
      }
    },
    // vrai si le clic sur la case i était pour le testeur
    clic(i) {
      if (!mode) {
        return false;
      }
      const s = S();
      const o = s.o[i];
      if (mode === 'viser') {
        if (!o) {
          J.dire('Personne ici');
        } else {
          vise = o === moi() ? 0 : o;
          mode = null;
          J.dire('Pays visé : ' + nom(o));
        }
      } else if (mode === 'tempete') {
        ordre(OUTIL.TEMPETE, i);
      } else if (BOMBES[mode] !== undefined) {
        if (mode === 'mirv' && !o) {
          J.dire('Clique sur un pays');
        } else {
          ordre(OUTIL.BOMBE, i, BOMBES[mode]);
        }
      } else {
        ordre(OUTIL.PEINDRE, i, (mode === 'donner' ? cible() : 0) * 100 + T[taille]);
      }
      return true;
    },
    arreter() {
      const m = mode;
      mode = null;
      return !!m;
    },
    rayon: () => (mode === 'donner' || mode === 'effacer' ? T[taille] : 0),
    get actif() {
      return !!mode;
    },
    nouvelle() {
      vise = 0;
      mode = null;
      sig = '';
    },
  };
})();
