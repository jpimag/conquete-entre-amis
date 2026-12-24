'use strict';
// ===== MINI-JEUX ===== chacun fini donne de la résistance (ordre 21). Tout se passe chez le joueur, le hasard ici est donc libre.
// 0 : appuyer sur les nombres de 1 à 40 dans l'ordre. 1 : relier 16 câbles par couleur. Une erreur et on recommence.
const MiniJeux = (() => {
  const NB = 40;
  const COULEURS = [
    '#ff2020',
    '#ff8c00',
    '#ffe800',
    '#a4ff1a',
    '#12c812',
    '#0a6b35',
    '#1ff0b4',
    '#00d9ff',
    '#3d8bff',
    '#2222ff',
    '#8a2bff',
    '#ff1ff0',
    '#ffa3d6',
    '#9c5a2c',
    '#f5f5f5',
    '#7d8590',
  ];
  const melange = (l) => {
    for (let i = l.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  };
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
  const v = (t, a, ...f) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', t);
    for (const k in a) {
      e.setAttribute(k, a[k]);
    }
    e.append(...f);
    return e;
  };
  let zone = null;
  let mot = null;
  let fin = 0;

  function nombres(gagne, rate) {
    const g = h('div', 'mnb');
    let n = 1;
    let stop = false;
    for (const x of melange(Array.from({ length: NB }, (_, i) => i + 1))) {
      const b = h('button', '', x);
      const appui = () => {
        if (stop || b.classList.contains('ok')) {
          return;
        }
        if (x === n) {
          b.classList.add('ok');
          if (n++ === NB) {
            stop = true;
            gagne();
          }
          return;
        }
        stop = true;
        b.classList.add('non');
        rate();
        setTimeout(() => {
          for (const e of g.children) {
            e.className = '';
          }
          n = 1;
          stop = false;
        }, 450);
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button === 0) {
          appui();
        }
      });
      b.addEventListener('click', (e) => {
        if (!e.detail) {
          appui();
        }
      });
      g.append(b);
    }
    const cadre = h('div', 'mcadre');
    cadre.append(g);
    return cadre;
  }

  function cables(gagne, rate) {
    const N = COULEURS.length;
    const L = 460;
    const PRISE = 54;
    // sur téléphone le jeu remplit l'écran : câbles plus écartés, et à l'horizontale les prises passent en haut et en bas
    const tel = document.body.classList.contains('tel');
    const couche = tel && document.body.classList.contains('large');
    const a = innerWidth - 24;
    const b = innerHeight - (couche ? 64 : 96);
    const E = tel ? Math.max(24, Math.min(76, (L * (couche ? a / b : b / a) - 60) / (N - 1))) : 28;
    const HT = 60 + E * (N - 1);
    const Y = (i) => 30 + i * E;
    const ordre = [0, 1].map(() => melange(COULEURS.map((_, i) => i)));
    const lies = new Set();
    const fils = v('g', {});
    const lampes = [];
    const decor = v('g', { transform: `scale(1 ${HT / 480})` });
    const g0 = v('g', couche ? { transform: 'matrix(0 1 1 0 0 0)' } : {});
    let tire = null;
    let stop = false;
    const s = v('svg', {
      viewBox: couche ? `0 0 ${HT} ${L}` : `0 0 ${L} ${HT}`,
      class: 'mcables',
      role: 'img',
      'aria-label': 'Câbles à relier par couleur',
    });
    // décor : fond sombre, vieux câbles qui pendent, plaques de métal
    s.append(
      v(
        'defs',
        {},
        v(
          'linearGradient',
          { id: 'mfond' },
          ...[
            [0, '#0c0c0e'],
            [0.25, '#232327'],
            [0.6, '#2b2b30'],
            [1, '#0e0e10'],
          ].map(([o, c]) => v('stop', { offset: o, 'stop-color': c })),
        ),
      ),
      g0,
    );
    g0.append(v('rect', { width: L, height: HT, fill: 'url(#mfond)' }), decor);
    for (const [c, d] of [
      ['#5f1414', 'M205 0V70C200 125 120 120 40 95'],
      ['#6b5713', 'M216 0V60C210 150 110 150 40 120'],
      ['#16205e', 'M210 0V200C205 275 120 275 40 268'],
      ['#050506', 'M200 80C195 240 120 235 40 222'],
      ['#050506', 'M196 200V480'],
      ['#5f1414', 'M214 70C240 220 330 205 430 208'],
      ['#16205e', 'M262 60C255 260 330 300 430 300'],
      ['#6b5713', 'M272 0V250C268 350 190 372 40 370'],
      ['#6b5713', 'M280 60C300 150 360 140 430 140'],
      ['#050506', 'M268 250C280 350 350 352 430 352'],
      ['#5f1414', 'M268 300V480'],
    ]) {
      decor.append(
        v('path', {
          d,
          fill: 'none',
          stroke: c,
          'stroke-width': 8,
          'stroke-linecap': 'round',
          opacity: 0.75,
        }),
      );
    }
    for (const [x, y] of [
      [208, 66],
      [270, 40],
    ]) {
      decor.append(
        v('rect', {
          x: x - 14,
          y,
          width: 28,
          height: 11,
          rx: 4,
          fill: '#5b5f66',
          stroke: '#26282c',
          'stroke-width': 2,
        }),
      );
    }
    for (const x of [0, L - 30]) {
      g0.append(v('rect', { x, width: 30, height: HT, fill: '#4a4d52' }));
    }
    const X = (c, x) => (c ? L - x : x);
    g0.append(fils);
    for (const c of [0, 1]) {
      ordre[c].forEach((k, i) => {
        const y = Y(i);
        const g = v('g', { class: 'bout' });
        if (c) {
          g0.append((lampes[k] = v('rect', { x: L - 26, y: y + 8, width: 22, height: 5, class: 'lampe' })));
        }
        for (let q = -2; q <= 2; q++) {
          g.append(
            v('path', {
              d: `M${X(c, 32)} ${y + q * 2}L${X(c, 42)} ${y - q * 2.4}L${X(c, 49)} ${y + q * 1.6}L${X(c, 57)} ${y + q * 3}`,
              fill: 'none',
              stroke: q % 2 ? '#c96a3a' : '#8d4524',
              'stroke-width': 2,
            }),
          );
        }
        g.append(
          v('rect', {
            x: c ? L - 36 : 0,
            y: y - 6,
            width: 36,
            height: 12,
            fill: COULEURS[k],
            stroke: '#0008',
          }),
          v('rect', {
            x: c ? L - (tel ? 170 : 120) : 0,
            y: y - E / 2,
            width: tel ? 170 : 120,
            height: E,
            fill: 'transparent',
            'data-c': c,
            'data-i': i,
          }),
        );
        g0.append(g);
      });
    }
    const point = (e) => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(g0.getScreenCTM().inverse());
      return [Math.max(0, Math.min(L, p.x)), Math.max(0, Math.min(HT, p.y))];
    };
    const fil = (k) => {
      const l = [
        ['#000', 13, 0.55],
        [COULEURS[k], 9, 1],
        ['#fff', 2, 0.3],
      ].map(([c, w, o]) =>
        v('path', { fill: 'none', stroke: c, 'stroke-width': w, opacity: o, 'stroke-linecap': 'round' }),
      );
      const g = v('g', {}, ...l);
      fils.append(g);
      return {
        g,
        vers(x0, y0, x, y) {
          const m = (x - x0) * 0.45;
          const d = `M${x0} ${y0}C${x0 + m} ${y0} ${x - m} ${y} ${x} ${y}`;
          for (const e of l) {
            e.setAttribute('d', d);
          }
        },
      };
    };
    s.addEventListener('pointerdown', (e) => {
      const c = e.target.dataset.c;
      if (stop || tire || e.button || c === undefined) {
        return;
      }
      const i = +e.target.dataset.i;
      const k = ordre[+c][i];
      if (lies.has(k)) {
        return;
      }
      s.setPointerCapture(e.pointerId);
      tire = { c: +c, i, k, f: fil(k) };
      tire.f.vers(X(tire.c, PRISE), Y(i), ...point(e));
    });
    s.addEventListener('pointermove', (e) => {
      if (tire) {
        tire.f.vers(X(tire.c, PRISE), Y(tire.i), ...point(e));
      }
    });
    const lacher = () => {
      if (tire) {
        tire.f.g.remove();
        tire = null;
      }
    };
    s.addEventListener('pointercancel', lacher);
    s.addEventListener('pointerup', (e) => {
      if (!tire) {
        return;
      }
      const [x, y] = point(e);
      const { c, i, k, f } = tire;
      const i2 = Math.max(0, Math.min(N - 1, Math.round((y - 30) / E)));
      const k2 = ordre[1 - c][i2];
      // lâché dans le vide : le câble revient, ce n'est pas une erreur
      if ((c ? x : L - x) > (tel ? 170 : 110) || lies.has(k2)) {
        return lacher();
      }
      f.vers(X(c, PRISE), Y(i), X(1 - c, PRISE), Y(i2));
      tire = null;
      if (k2 === k) {
        lies.add(k);
        lampes[k].classList.add('on');
        if (lies.size === N) {
          stop = true;
          gagne();
        }
        return;
      }
      stop = true;
      s.classList.add('non');
      rate();
      setTimeout(() => {
        fils.replaceChildren();
        lies.clear();
        for (const l of lampes) {
          l.classList.remove('on');
        }
        s.classList.remove('non');
        stop = false;
      }, 550);
    });
    return s;
  }

  const JEUX = [
    { nom: `Appuie de 1 à ${NB} dans l'ordre`, faire: nombres },
    { nom: 'Relie les câbles de la même couleur', faire: cables },
  ];
  function ouvrir(z, n, gagne) {
    fermer();
    zone = z;
    const j = JEUX[n];
    const t = h('h3', '', j.nom);
    const p = h('p', '', 'Une erreur et tu recommences');
    p.setAttribute('role', 'status');
    const rate = () => {
      p.textContent = 'Raté, recommence !';
      p.className = 'non';
      clearTimeout(mot);
      mot = setTimeout(() => {
        p.textContent = 'Une erreur et tu recommences';
        p.className = '';
      }, 1600);
    };
    const ok = () => {
      clearTimeout(mot);
      p.textContent = 'Terminé !';
      p.className = 'oui';
      gagne();
      fin = setTimeout(fermer, 800);
    };
    const x = h('button', 'mfermer', 'Fermer');
    x.type = 'button';
    x.onclick = fermer;
    z.replaceChildren(t, p, x, j.faire(ok, rate));
    z.hidden = false;
    document.body.classList.add('joue');
  }
  function fermer() {
    if (!zone) {
      return;
    }
    clearTimeout(mot);
    clearTimeout(fin);
    zone.hidden = true;
    zone.replaceChildren();
    zone = null;
    document.body.classList.remove('joue');
  }
  return {
    ouvrir,
    fermer,
    tirer: () => (Math.random() * JEUX.length) | 0, // une chance sur deux
    get ouvert() {
      return !!zone;
    },
  };
})();
