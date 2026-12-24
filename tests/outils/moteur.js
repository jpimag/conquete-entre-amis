// Prépare le moteur (sans navigateur) pour les tests
import { inflateRawSync } from 'node:zlib';
import * as M from '../../src/moteur/index.js';
import * as G from '../../src/regles/index.js';
import { MAPGEO } from '../../src/donnees/carte-europe.js';

M.charger(inflateRawSync(Buffer.from(MAPGEO.data, 'base64')), MAPGEO.W, MAPGEO.H);

export { verif } from './verif.js';
export { G, M, MAPGEO };
