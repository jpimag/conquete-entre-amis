// Une image de la carte, environ 60 fois par seconde
import { Net } from '../../reseau/net.js';
import { borne } from '../../commun/nombres.js';
import { etat } from '../etat.js';
import { tableau } from '../panneaux/hud.js';
import { revenir } from '../songe.js';
import { dessinerBatiments } from './batiments.js';
import { cam, ctx, dpr, HAUTEUR, LARGEUR, vueH, vueL } from './camera.js';
import { dessinerMinerai, dessinerPinceauTesteur, dessinerPose } from './curseur.js';
import { dessinerDepart, dessinerEffets, dessinerLasers, dessinerLuttes } from './effets.js';
import { dessinerNoms } from './noms.js';
import { aspirer, tornade } from './tempete.js';
import { adopter, base, nommer, partie, peindre, tc, vueS } from './terrain.js';
import {
  dessinerBateaux,
  dessinerCargos,
  dessinerMissiles,
  dessinerNavires,
  dessinerTrains,
} from './unites.js';

let tNom = 0;

function dessinerFond() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#3f7bab';
  ctx.fillRect(0, 0, vueL, vueH);
  ctx.imageSmoothingEnabled = cam.z * dpr < 1;
  ctx.drawImage(tc, cam.x, cam.y, LARGEUR * cam.z, HAUTEUR * cam.z);
}

export function image() {
  requestAnimationFrame(image);
  if (Net.faux && (Net.rattrape || Net.mode !== 'jeu' || Net.partie.tour > Net.finFaux + 30)) {
    revenir();
  }
  const aVoir = vueS();
  if (!aVoir || !base) {
    return;
  }
  if (aVoir !== partie || Net.neuf) {
    Net.neuf = false;
    adopter(aVoir);
  }
  peindre();
  const now = performance.now();
  if (now > tNom) {
    tNom = now + 700;
    nommer();
  }
  // z : zoom. f : où on en est entre deux tours de jeu (0 à 1), pour que tout glisse sans à-coups
  const f = Net.pause ? 0 : borne((now - (Net.quand || now)) / (100 / Net.vitesse), 0, 1);
  const vue = { z: cam.z, f, now };

  // de l'arrière vers l'avant
  dessinerFond();
  dessinerTrains(vue);
  dessinerCargos(vue);
  dessinerBateaux(vue);
  dessinerNavires(vue);
  dessinerBatiments(vue);
  const ecrireForce = tornade(vue.z, now, f);
  aspirer(vue.z);
  dessinerNoms(vue);
  if (ecrireForce) {
    ecrireForce();
  }
  dessinerLasers(vue);
  dessinerPinceauTesteur(vue);
  dessinerLuttes(vue);
  dessinerMissiles(vue);
  dessinerEffets(vue);
  dessinerDepart(vue);
  dessinerMinerai();
  dessinerPose(vue);

  if (now > etat.tHud) {
    etat.tHud = now + 200;
    tableau();
  }
}
