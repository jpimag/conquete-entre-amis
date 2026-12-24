// Qui joue : les amis, puis les nations à leur vraie place, puis les tribus au hasard
import { MAPGEO } from '../donnees/carte-europe.js';
import { NATIONS, TRIBU1, TRIBU2 } from '../regles/index.js';
import { couvre, distance2, fleuve, HUMAIN, LARGEUR, NATION, NB_CASES, nbTerre, TRIBU } from './carte.js';
import { nouveauPays } from './etat-initial.js';

function terreLaPlusProche(terre, c) {
  let mieux = c;
  let ecart = 1e9;
  couvre(c, 400, (i, d) => {
    if (terre[i] && d < ecart) {
      ecart = d;
      mieux = i;
    }
  });
  return mieux;
}

function caseDeNation(terre, [, lon, lat]) {
  const x = Math.floor((lon - MAPGEO.lon0) * MAPGEO.ppd);
  const y = Math.floor((MAPGEO.lat0 - lat) * MAPGEO.ppd);
  const c = y * LARGEUR + x;
  return terre[c] ? c : terreLaPlusProche(terre, c);
}

// Renvoie les bots à poser sur la carte : [[pays, case], …]. Les joueurs, eux, choisissent leur départ
export function peupler(partie, { joueurs, nations, tribus }, tirer) {
  const { pays, terre } = partie;
  const departs = [];
  function ajouter(sorte, nom, infos) {
    const p = Object.assign(nouveauPays(pays.length, sorte, nom, partie.niveau), infos);
    pays.push(p);
    return p;
  }

  joueurs.forEach((j, k) => ajouter(HUMAIN, j.nom, { cle: j.cle, ci: k, testeur: !!j.testeur }));

  NATIONS.slice(0, nations).forEach((n, k) => {
    departs.push([ajouter(NATION, n[0], { ni: k }), caseDeNation(terre, n)]);
  });

  const noms = new Set();
  const ecart2 = (nbTerre / (tribus + nations + 1)) * 0.55;
  let reste = tribus;
  for (let essais = 0; reste > 0 && essais < 20000; essais++) {
    const c = tirer(NB_CASES);
    if (!terre[c] || fleuve[c] || departs.some(([, d]) => distance2(d, c) < ecart2)) {
      continue;
    }
    let nom;
    do {
      nom = TRIBU1[tirer(TRIBU1.length)] + ' des ' + TRIBU2[tirer(TRIBU2.length)];
    } while (noms.has(nom));
    noms.add(nom);
    departs.push([ajouter(TRIBU, nom), c]);
    reste--;
  }

  for (const p of pays) {
    if (p) {
      p.relations = new Int16Array(pays.length);
    }
  }
  return departs;
}
