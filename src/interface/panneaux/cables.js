// Mini-jeu des câbles : relier les 16 couleurs des deux côtés. À gauche côté 0, à droite côté 1
import { borne } from '../../commun/nombres.js';
import { melange } from './melange.js';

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
const NB = COULEURS.length;
const LARGE = 460; // du dessin, d'une plaque à l'autre
const PRISE = 54; // où le fil sort de la plaque
const MARGE = 30; // au-dessus de la première prise

// Élément SVG avec ses attributs et ses enfants
function svg(type, attributs, ...enfants) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const k in attributs) {
    e.setAttribute(k, attributs[k]);
  }
  e.append(...enfants);
  return e;
}
// x compté depuis la plaque du côté donné
const depuis = (cote, x) => (cote ? LARGE - x : x);

// Sur téléphone le jeu remplit l'écran : câbles plus écartés, et à l'horizontale les prises passent en haut et en bas
function mesurer() {
  const tel = document.body.classList.contains('tel');
  const couche = tel && document.body.classList.contains('large');
  const w = innerWidth - 24;
  const h = innerHeight - (couche ? 64 : 96);
  const place = (LARGE * (couche ? w / h : h / w) - 2 * MARGE) / (NB - 1);
  const ecart = tel ? borne(place, 24, 76) : 28;
  return {
    couche,
    ecart,
    haut: 2 * MARGE + ecart * (NB - 1),
    zone: tel ? 170 : 120, // largeur où l'on peut attraper un câble
    zoneLacher: tel ? 170 : 110,
  };
}

// Vieux câbles qui pendent, colliers et plaques de métal
const VIEUX_CABLES = [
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
];
function dessinerDecor(g, haut) {
  const decor = svg('g', { transform: `scale(1 ${haut / 480})` });
  g.append(svg('rect', { width: LARGE, height: haut, fill: 'url(#mfond)' }), decor);
  for (const [stroke, d] of VIEUX_CABLES) {
    decor.append(
      svg('path', { d, fill: 'none', stroke, 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0.75 }),
    );
  }
  for (const [x, y] of [
    [194, 66],
    [256, 40],
  ]) {
    decor.append(
      svg('rect', {
        x,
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
  for (const x of [0, LARGE - 30]) {
    g.append(svg('rect', { x, width: 30, height: haut, fill: '#4a4d52' }));
  }
}
function degrade() {
  const arrets = [
    [0, '#0c0c0e'],
    [0.25, '#232327'],
    [0.6, '#2b2b30'],
    [1, '#0e0e10'],
  ];
  return svg(
    'defs',
    {},
    svg(
      'linearGradient',
      { id: 'mfond' },
      ...arrets.map(([offset, c]) => svg('stop', { offset, 'stop-color': c })),
    ),
  );
}

// Le bout d'un câble : brins de cuivre, gaine de couleur, et une zone large pour l'attraper
function dessinerBout(cote, i, couleur, y, { ecart, zone }) {
  const g = svg('g', { class: 'bout' });
  for (let q = -2; q <= 2; q++) {
    const points = [
      [32, q * 2],
      [42, -q * 2.4],
      [49, q * 1.6],
      [57, q * 3],
    ].map(([x, dy]) => `${depuis(cote, x)} ${y + dy}`);
    g.append(
      svg('path', {
        d: 'M' + points.join('L'),
        fill: 'none',
        stroke: q % 2 ? '#c96a3a' : '#8d4524',
        'stroke-width': 2,
      }),
    );
  }
  g.append(
    svg('rect', {
      x: cote ? LARGE - 36 : 0,
      y: y - 6,
      width: 36,
      height: 12,
      fill: COULEURS[couleur],
      stroke: '#0008',
    }),
    svg('rect', {
      x: cote ? LARGE - zone : 0,
      y: y - ecart / 2,
      width: zone,
      height: ecart,
      fill: 'transparent',
      'data-c': cote,
      'data-i': i,
    }),
  );
  return g;
}

// Un fil tendu : ombre, couleur et reflet
function creerFil(couleur) {
  const traits = [
    ['#000', 13, 0.55],
    [couleur, 9, 1],
    ['#fff', 2, 0.3],
  ].map(([stroke, w, opacity]) =>
    svg('path', { fill: 'none', stroke, 'stroke-width': w, opacity, 'stroke-linecap': 'round' }),
  );
  return {
    g: svg('g', {}, ...traits),
    tendre([x0, y0], [x, y]) {
      const m = (x - x0) * 0.45;
      for (const t of traits) {
        t.setAttribute('d', `M${x0} ${y0}C${x0 + m} ${y0} ${x - m} ${y} ${x} ${y}`);
      }
    },
  };
}

// gagne() quand les 16 sont reliés, rate() à la première erreur, qui efface tout
export function cables(gagne, rate) {
  const taille = mesurer();
  const { couche, ecart, haut } = taille;
  const hauteurDe = (i) => MARGE + i * ecart;
  const prise = (cote, i) => [depuis(cote, PRISE), hauteurDe(i)];
  const ordre = [0, 1].map(() => melange(COULEURS.map((_, i) => i)));
  const lies = new Set();
  const lampes = [];
  const fils = svg('g', {});
  const dessin = svg('g', couche ? { transform: 'matrix(0 1 1 0 0 0)' } : {});
  const s = svg('svg', {
    viewBox: couche ? `0 0 ${haut} ${LARGE}` : `0 0 ${LARGE} ${haut}`,
    class: 'mcables',
    role: 'img',
    'aria-label': 'Câbles à relier par couleur',
  });
  s.append(degrade(), dessin);
  dessinerDecor(dessin, haut);
  dessin.append(fils);
  for (const cote of [0, 1]) {
    ordre[cote].forEach((couleur, i) => {
      const y = hauteurDe(i);
      if (cote) {
        lampes[couleur] = svg('rect', { x: LARGE - 26, y: y + 8, width: 22, height: 5, class: 'lampe' });
        dessin.append(lampes[couleur]);
      }
      dessin.append(dessinerBout(cote, i, couleur, y, taille));
    });
  }

  let tenu = null; // le câble au bout du doigt : { cote, i, couleur, fil }
  let stop = false;
  // point du dessin sous le doigt
  const point = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(dessin.getScreenCTM().inverse());
    return [borne(p.x, 0, LARGE), borne(p.y, 0, haut)];
  };
  const lacher = () => {
    if (tenu) {
      tenu.fil.g.remove();
      tenu = null;
    }
  };
  const recommencer = () => {
    fils.replaceChildren();
    lies.clear();
    for (const l of lampes) {
      l.classList.remove('on');
    }
    s.classList.remove('non');
    stop = false;
  };
  s.addEventListener('pointerdown', (e) => {
    const { c, i } = e.target.dataset;
    if (stop || tenu || e.button || c === undefined) {
      return;
    }
    const couleur = ordre[+c][+i];
    if (lies.has(couleur)) {
      return;
    }
    s.setPointerCapture(e.pointerId);
    tenu = { cote: +c, i: +i, couleur, fil: creerFil(COULEURS[couleur]) };
    fils.append(tenu.fil.g);
    tenu.fil.tendre(prise(tenu.cote, tenu.i), point(e));
  });
  s.addEventListener('pointermove', (e) => {
    if (tenu) {
      tenu.fil.tendre(prise(tenu.cote, tenu.i), point(e));
    }
  });
  s.addEventListener('pointercancel', lacher);
  s.addEventListener('pointerup', (e) => {
    if (!tenu) {
      return;
    }
    const [x, y] = point(e);
    const { cote, i, couleur, fil } = tenu;
    const enFace = 1 - cote;
    const i2 = borne(Math.round((y - MARGE) / ecart), 0, NB - 1);
    const couleur2 = ordre[enFace][i2];
    // lâché dans le vide : le câble revient, ce n'est pas une erreur
    if (depuis(enFace, x) > taille.zoneLacher || lies.has(couleur2)) {
      lacher();
      return;
    }
    fil.tendre(prise(cote, i), prise(enFace, i2));
    tenu = null;
    if (couleur2 !== couleur) {
      stop = true;
      s.classList.add('non');
      rate();
      setTimeout(recommencer, 550);
      return;
    }
    lies.add(couleur);
    lampes[couleur].classList.add('on');
    if (lies.size === NB) {
      stop = true;
      gagne();
    }
  });
  return s;
}
