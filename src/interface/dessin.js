// Dessin d'une image, 60 fois par seconde
import { REGLES, BATIMENTS, FORT, SAM, ATOME, SORTS, AUTEL, prixMagie } from '../regles/index.js';
import { Net } from '../reseau/net.js';
import { Telephone } from './telephone.js';
import { Testeur } from './panneau-testeur.js';
import { etat } from './etat.js';
import { borne } from '../commun/nombres.js';
import { LARGEUR, HAUTEUR, ctx, cam, vueL, vueH, dpr, caseA, ecranX, ecranY } from './camera.js';
import { nombre, nbTroupes } from './format.js';
import { pic } from './icones.js';
import { DRAPEAUX, couleur } from './drapeaux.js';
import { partie, moi, base, tc, noms, vueS, peindre, adopter, nommer } from './terrain.js';
import { aspirer, tornade } from './tempete.js';
import { luttes, reperer } from './luttes.js';
import { tableau } from './hud.js';
import { resD } from './ressources.js';
import { lance, bandeX } from './magie.js';
import { revenir } from './songe.js';

/* --- dessin --- */
export const effets = [];

let tNom = 0;

let tLutte = 0;
function surCh(b, v, f) {
  const n = b.ch.length - 1;
  const k = borne(b.k + v * f, 0, n);
  const i = k | 0;
  const a = b.ch[i];
  const z = b.ch[Math.min(n, i + 1)];
  const t = k - i;
  return [ecranX(a) + (ecranX(z) - ecranX(a)) * t, ecranY(a) + (ecranY(z) - ecranY(a)) * t];
}
// un rayon : halo rouge, cœur blanc, et une boule de feu là où il touche. Il vient du ciel, donc du haut de l'écran
export const rayons = [];
function rayon(X, Y, a, now, z) {
  const L = (REGLES.laser.largeur + 1) * z;
  const x = cam.x + (X + 0.5) * z;
  const y = cam.y + Y * z;
  const v = 1 + Math.sin(now / 35) * 0.08;
  if (x < -L * 2 || x > vueL + L * 2 || y < 0) {
    return;
  }
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - L, 0, x + L, 0);
  for (const [p, q] of [
    [0, '#ff000000'],
    [0.25, '#ff1a1a66'],
    [0.42, '#ff6a5acc'],
    [0.5, '#ffffff'],
    [0.58, '#ff6a5acc'],
    [0.75, '#ff1a1a66'],
    [1, '#ff000000'],
  ]) {
    g.addColorStop(p, q);
  }
  ctx.fillStyle = g;
  ctx.fillRect(x - L, 0, L * 2, Math.min(y, vueH));
  const r = L * 1.5 * v;
  const h = ctx.createRadialGradient(x, y, 0, x, y, r);
  h.addColorStop(0, '#fff');
  h.addColorStop(0.3, '#ffd27acc');
  h.addColorStop(1, '#ff300000');
  ctx.fillStyle = h;
  if (y < vueH + r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
export function image() {
  requestAnimationFrame(image);
  if (Net.faux && (Net.rattrape || Net.mode !== 'jeu' || Net.partie.tour > Net.finFaux + 30)) {
    revenir();
  }
  const v = vueS();
  if (!v || !base) {
    return;
  }
  if (v !== partie || Net.neuf) {
    Net.neuf = false;
    adopter(v);
  }
  peindre();
  const now = performance.now();
  if (now > tNom) {
    tNom = now + 700;
    nommer();
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#3f7bab';
  ctx.fillRect(0, 0, vueL, vueH);
  ctx.imageSmoothingEnabled = cam.z * dpr < 1;
  ctx.drawImage(tc, cam.x, cam.y, LARGEUR * cam.z, HAUTEUR * cam.z);
  const f = Net.pause ? 0 : borne((now - (Net.quand || now)) / (100 / Net.vitesse), 0, 1);
  const z = cam.z;
  const vu = (x, y, m = 40) => x > -m && y > -m && x < vueL + m && y < vueH + m;
  // trains et bateaux
  for (const t of partie.trains) {
    const k = borne((partie.tour + f - t.t0) / (t.fin - t.t0), 0, 1);
    const x = ecranX(t.a);
    const y = ecranY(t.a);
    const X = ecranX(t.b);
    const Y = ecranY(t.b);
    if (z < 1.5) {
      continue;
    }
    ctx.strokeStyle = '#3b3b46aa';
    ctx.lineWidth = Math.max(1.5, z * 0.3);
    ctx.setLineDash([z, z * 0.6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = couleur(partie.pays[t.proprio]);
    ctx.strokeStyle = '#17202e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + (X - x) * k, y + (Y - y) * k, borne(z * 0.7, 3, 7), 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  for (const b of partie.cargos) {
    const [x, y] = surCh(b, 1, f);
    if (!vu(x, y)) {
      continue;
    }
    const r = borne(z * 0.5, 1.6, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2);
    ctx.fillStyle = couleur(partie.pays[b.proprio]);
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const b of partie.bateaux) {
    const [x, y] = surCh(b, b.retour ? -0.75 : 0.75, f);
    const r = borne(z * 1.5, 8, 16);
    if (b.f === moi || b.to === moi) {
      ctx.strokeStyle = b.f === moi ? '#ffffffb0' : '#ff6b6bd0';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      for (let k = b.k | 0; k < b.ch.length; k += 3) {
        ctx.lineTo(ecranX(b.ch[k]), ecranY(b.ch[k]));
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (!vu(x, y)) {
      continue;
    }
    ctx.fillStyle = couleur(partie.pays[b.f]);
    ctx.strokeStyle = '#17202e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    ctx.stroke();
    pic(ctx, 'bateau', x, y, r * 1.3, '#17202e');
    if (z > 1.5 || b.f === moi) {
      ctx.font = `700 ${borne(r, 12, 14)}px Overpass,sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#17202e';
      ctx.lineWidth = 3;
      ctx.strokeText(nbTroupes(b.troupes), x, y + r + 13);
      ctx.fillText(nbTroupes(b.troupes), x, y + r + 13);
    }
  }
  for (const n of partie.navires) {
    const [x, y] = n.ch ? surCh(n, 0.6, f) : [ecranX(n.c), ecranY(n.c)];
    if (!vu(x, y)) {
      continue;
    }
    const r = borne(z * 2, 9, 20);
    ctx.fillStyle =
      n.proprio === moi ? '#f4f6f8' : moi && partie.allies(moi, n.proprio) ? '#46d66e' : '#17202e';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = couleur(partie.pays[n.proprio]);
    ctx.beginPath();
    ctx.arc(x, y, r - 2, 0, 7);
    ctx.fill();
    pic(ctx, 'navire', x, y, r * 1.3, '#17202e');
    if (n.pv < 1000) {
      ctx.fillStyle = '#17202e';
      ctx.fillRect(x - r, y + r + 2, 2 * r, 5);
      ctx.fillStyle = '#3ddc84';
      ctx.fillRect(x - r + 1, y + r + 3, ((2 * r - 2) * n.pv) / 1000, 3);
    }
    if (etat.sel === n.id) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, 7);
      ctx.stroke();
    }
  }
  // bâtiments
  for (const s of partie.batiments) {
    const x = ecranX(s.c);
    const y = ecranY(s.c);
    if (!vu(x, y)) {
      continue;
    }
    const n = BATIMENTS[s.type].id;
    if (z < 1.3 && s.proprio !== moi) {
      continue;
    }
    const r = borne(z * 2.2, 7, 17);
    const pr = s.pret > partie.tour;
    ctx.globalAlpha = pr ? 0.55 : 1;
    ctx.fillStyle = s.proprio === moi ? '#fff' : '#17202ecc';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = couleur(partie.pays[s.proprio]);
    ctx.beginPath();
    ctx.arc(x, y, r - 1.8, 0, 7);
    ctx.fill();
    pic(ctx, n, x, y, r * 1.25, '#17202e');
    ctx.globalAlpha = 1;
    if (pr) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 3, -1.57, -1.57 + 6.283 * (1 - (s.pret - partie.tour) / BATIMENTS[s.type].temps));
      ctx.stroke();
    }
    if (s.niv > 1 && r > 8) {
      ctx.font = '700 13px Overpass,sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#17202e';
      ctx.fillStyle = '#fff';
      ctx.strokeText(s.niv, x + r, y - r + 6);
      ctx.fillText(s.niv, x + r, y - r + 6);
    }
    if (
      (((etat.pose === FORT && s.type === FORT) || (etat.pose === SAM && s.type === SAM)) &&
        s.proprio === moi) ||
      (etat.pose >= ATOME && s.type === SAM && !partie.allies(s.proprio, moi))
    ) {
      ctx.strokeStyle = '#17202e88';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, (s.type === FORT ? REGLES.fort.rayon : partie.portee(s)) * z, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const chiffre = tornade(z, now, f);
  aspirer(z);
  // noms
  let roi = 0;
  for (let i = 1; i < partie.pays.length; i++) {
    if (partie.pays[i].vivant && partie.pays[i].cases > (roi ? partie.pays[roi].cases : 0)) {
      roi = i;
    }
  }
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (let i = 1; i < partie.pays.length; i++) {
    const l = noms[i];
    const p = partie.pays[i];
    if (!l || !p.vivant) {
      continue;
    }
    l.x += (l.X - l.x) * 0.1;
    l.y += (l.Y - l.y) * 0.1;
    l.d += (l.D - l.d) * 0.1;
    const t = Math.min((l.d * z) / Math.max(3.2, p.nom.length * 0.5), l.d * z * 0.42, 64);
    if (t < 7.5 && !(i === moi && partie.phase)) {
      continue;
    }
    const T = Math.max(t, i === moi ? 12 : 0);
    const x = cam.x + l.x * z;
    const y = cam.y + l.y * z;
    if (!vu(x, y, 200)) {
      continue;
    }
    ctx.font = `${p.sorte === 2 ? 600 : 700} ${T}px Overpass,sans-serif`;
    ctx.fillStyle = i === moi ? '#0b0f16' : p.sorte === 0 ? '#10151f' : p.sorte === 1 ? '#33373f' : '#5f5e60';
    ctx.lineWidth = T * 0.14;
    ctx.strokeStyle = p.sorte === 2 ? '#ffffff55' : '#ffffff80';
    ctx.strokeText(p.nom, x, y);
    ctx.fillText(p.nom, x, y);
    const w = ctx.measureText(p.nom).width;
    if (p.sorte === 1) {
      const h = T * 0.72;
      ctx.drawImage(DRAPEAUX[p.ni], x - w / 2 - h * 1.5 - T * 0.25, y - h * 0.95, h * 1.5, h);
    }
    ctx.font = `600 ${T * 0.62}px Overpass,sans-serif`;
    ctx.strokeText(nbTroupes(p.troupes), x, y + T * 0.68);
    ctx.fillText(nbTroupes(p.troupes), x, y + T * 0.68);
    let X = x;
    const hy = y - T * 1.25;
    const ic = [];
    if (i === roi && partie.phase) {
      ic.push(['roi', '#ffd23f']);
    }
    if (moi && i !== moi && partie.allies(moi, i)) {
      ic.push(['main', '#0d7a35']);
    }
    if (partie.estTraitre(p)) {
      ic.push(['traitre', '#d8233c']);
    }
    if (p.poison > partie.tour) {
      ic.push(['poison', '#1f9d3a']);
    }
    if (moi && partie.pays[moi].demandes.has(i)) {
      ic.push(['main', '#1e62d8']);
    }
    X -= (ic.length - 1) * T * 0.5;
    const s = Math.max(12, T * 0.85);
    for (const [n, q] of ic) {
      const g = n === 'roi' && partie.roi === i ? 2.2 : 1;
      pic(ctx, n, X, hy - (g - 1) * s * 0.45, s * g, q);
      X += s * 1.1;
    }
  }
  // par-dessus les noms
  if (chiffre) {
    chiffre();
  }
  // lasers : la bande visée, puis les rayons qui descendent
  const bande = (X, q) => {
    const g = REGLES.laser.largeur >> 1;
    const x0 = cam.x + (X - g) * z;
    ctx.fillStyle = q;
    ctx.fillRect(x0, cam.y, (2 * g + 1) * z, HAUTEUR * z);
    ctx.strokeStyle = '#ff5a5a';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(x0, cam.y, (2 * g + 1) * z, HAUTEUR * z);
    ctx.setLineDash([]);
  };
  if (lance >= 0 && SORTS[lance].laser && moi) {
    const X = bandeX >= 0 ? bandeX : Telephone.actif ? -1 : Math.floor((etat.souris[0] - cam.x) / z);
    if (X >= 0 && X < LARGEUR && etat.souris[0] >= 0) {
      bande(X, '#ff2a2a33');
    }
  }
  for (const l of partie.lasers) {
    rayon(l.x, Math.min(HAUTEUR, (HAUTEUR * (l.t + f)) / REGLES.laser.duree), 1, now, z);
  }
  for (let k = rayons.length - 1; k >= 0; k--) {
    const l = rayons[k];
    const a = (now - l.t) / 700;
    if (a >= 1) {
      rayons.splice(k, 1);
    } else {
      rayon(l.x, HAUTEUR, 1 - a, now, z);
    }
  }
  {
    const r = Testeur.rayon();
    if (r && etat.souris[0] > 0) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(etat.souris[0], etat.souris[1], r * z, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // troupes sur les frontières : bleu = j'attaque, rouge = on m'attaque
  if (now > tLutte) {
    tLutte = now + 250;
    reperer();
  }
  for (const { a, q } of luttes) {
    if (a.fin) {
      continue;
    }
    q.x += (q.X - q.x) * 0.15;
    q.y += (q.Y - q.y) * 0.15;
    const x = cam.x + q.x * z;
    const y = cam.y + q.y * z;
    if (!vu(x, y)) {
      continue;
    }
    ctx.font = `900 ${borne(z * 2.6, 14, 20)}px Overpass,sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b1220';
    ctx.fillStyle = a.to === moi ? '#ff5a5a' : '#5bb7ff';
    const t = nbTroupes(a.troupes);
    ctx.strokeText(t, x, y + 5);
    ctx.fillText(t, x, y + 5);
  }
  // missiles et effets
  for (const m of partie.missiles) {
    const k = borne((partie.tour + f - m.t0) / (m.fin - m.t0), 0, 1);
    const x = ecranX(m.tirer);
    const y = ecranY(m.tirer);
    const X = ecranX(m.c);
    const Y = ecranY(m.c);
    const h = Math.hypot(X - x, Y - y) * 0.35 + 20;
    const A = (q) => [x + (X - x) * q, y + (Y - y) * q - Math.sin(q * Math.PI) * h];
    ctx.strokeStyle = m.proprio === moi ? '#fff' : '#ff3b3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let q = Math.max(0, k - 0.35); q <= k; q += 0.02) {
      ctx.lineTo(...A(q));
    }
    ctx.stroke();
    const [a, b] = A(k);
    ctx.fillStyle = '#17202e';
    ctx.beginPath();
    ctx.arc(a, b, 6, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ff5a36';
    ctx.beginPath();
    ctx.arc(a, b, 3.5, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#ff3b3b';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(X, Y, BATIMENTS[m.type].rayon[1] * z, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (let k = effets.length - 1; k >= 0; k--) {
    const e = effets[k];
    const a = (now - e.t) / e.d;
    if (a >= 1) {
      effets.splice(k, 1);
      continue;
    }
    const x = ecranX(e.c);
    const y = ecranY(e.c);
    ctx.globalAlpha = 1 - a;
    if (e.a !== undefined) {
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ecranX(e.a), ecranY(e.a));
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    if (e.r) {
      ctx.fillStyle = e.q;
      ctx.beginPath();
      ctx.arc(x, y, e.r * z * (0.3 + a * 0.8), 0, 7);
      ctx.fill();
    }
    if (e.x) {
      ctx.font = '700 16px Overpass,sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#17202e';
      ctx.fillStyle = e.k || '#ffd23f';
      ctx.strokeText(e.x, x, y - 10 - a * 24);
      ctx.fillText(e.x, x, y - 10 - a * 24);
    }
    ctx.globalAlpha = 1;
  }
  if (partie.phase === 0 && moi && partie.pays[moi].depart !== undefined) {
    const i = partie.pays[moi].depart;
    const r = 22 + Math.sin(now / 200) * 6;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ecranX(i), ecranY(i), Math.max(r, z * 5), 0, 7);
    ctx.stroke();
  }
  // minerai choisi, à côté de la souris
  if (etat.enduit >= 0 && moi) {
    const [x, y] = etat.souris;
    const v = resD[etat.enduit];
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0f1a2ee0';
    ctx.beginPath();
    ctx.arc(x + 26, y + 24, 20, 0, 7);
    ctx.fill();
    ctx.drawImage(v, x + 13, y + 24 - (v.height * 13) / 12, 26, (v.height * 26) / 12);
  }
  // aperçu de pose
  if (etat.pose >= 0 && moi) {
    const i = caseA(...etat.souris);
    if (i >= 0) {
      const v = partie.placer(partie.pays[moi], etat.pose, i);
      const mg = etat.pose === AUTEL;
      const ok =
        !v.non &&
        (mg
          ? partie.pays[moi].ressources[4] >= prixMagie(REGLES.autel)
          : partie.pays[moi].or >= partie.cout(partie.pays[moi], etat.pose));
      const j = v.c ?? i;
      const x = ecranX(j);
      const y = ecranY(j);
      const r =
        etat.pose === FORT
          ? REGLES.fort.rayon
          : etat.pose === SAM
            ? REGLES.sam.rayon
            : BATIMENTS[etat.pose].rayon
              ? BATIMENTS[etat.pose].rayon[1]
              : 0;
      ctx.strokeStyle = ctx.fillStyle = ok ? '#3ddc84' : '#ff6b6b';
      if (r) {
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(x, y, r * z, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, 7);
      ctx.fill();
      pic(ctx, BATIMENTS[etat.pose].id, x, y, 20, '#17202e');
      const t =
        v.non ||
        (ok
          ? (v.s ? 'Améliorer : ' : '') +
            (mg
              ? prixMagie(REGLES.autel) + ' de magie'
              : nombre(partie.cout(partie.pays[moi], etat.pose)) + ' or')
          : mg
            ? 'Pas assez de magie'
            : "Pas assez d'or");
      ctx.font = '700 15px Overpass,sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#17202e';
      ctx.fillStyle = '#fff';
      ctx.strokeText(t, x, y - 24);
      ctx.fillText(t, x, y - 24);
    }
  }
  if (now > etat.tHud) {
    etat.tHud = now + 200;
    tableau();
  }
}
