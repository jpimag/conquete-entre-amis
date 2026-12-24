// Dessin d'une image, 60 fois par seconde
import { R, BAT, FORT, SAM, ATOME, SORTS, AUTEL, prixMagie } from '../regles/index.js';
import { Net } from '../reseau/net.js';
import { Telephone } from './telephone.js';
import { Testeur } from './panneau-testeur.js';
import { etat } from './etat.js';
import { borne } from '../commun/nombres.js';
import { W, H, c, cam, lw, lh, dpr, caseA, ex, ey } from './camera.js';
import { nb, tr } from './format.js';
import { pic } from './icones.js';
import { DR, coul } from './drapeaux.js';
import { S, moi, base, tc, noms, vueS, peindre, adopter, nommer } from './terrain.js';
import { aspirer, tornade } from './tempete.js';
import { luttes, reperer } from './luttes.js';
import { tableau } from './hud.js';
import { resD } from './ressources.js';
import { lance, bandeX } from './magie.js';
import { revenir } from './songe.js';

/* --- dessin --- */
export const fx = [];

let tNom = 0;

let tLutte = 0;
function surCh(b, v, f) {
  const n = b.ch.length - 1;
  const k = borne(b.k + v * f, 0, n);
  const i = k | 0;
  const a = b.ch[i];
  const z = b.ch[Math.min(n, i + 1)];
  const t = k - i;
  return [ex(a) + (ex(z) - ex(a)) * t, ey(a) + (ey(z) - ey(a)) * t];
}
// un rayon : halo rouge, cœur blanc, et une boule de feu là où il touche. Il vient du ciel, donc du haut de l'écran
export const rayons = [];
function rayon(X, Y, a, now, z) {
  const L = (R.laser.largeur + 1) * z;
  const x = cam.x + (X + 0.5) * z;
  const y = cam.y + Y * z;
  const v = 1 + Math.sin(now / 35) * 0.08;
  if (x < -L * 2 || x > lw + L * 2 || y < 0) {
    return;
  }
  c.save();
  c.globalAlpha = a;
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(x - L, 0, x + L, 0);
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
  c.fillStyle = g;
  c.fillRect(x - L, 0, L * 2, Math.min(y, lh));
  const r = L * 1.5 * v;
  const h = c.createRadialGradient(x, y, 0, x, y, r);
  h.addColorStop(0, '#fff');
  h.addColorStop(0.3, '#ffd27acc');
  h.addColorStop(1, '#ff300000');
  c.fillStyle = h;
  if (y < lh + r) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  c.restore();
}
export function image() {
  requestAnimationFrame(image);
  if (Net.faux && (Net.rattrape || Net.mode !== 'jeu' || Net.S.tour > Net.finFaux + 30)) {
    revenir();
  }
  const v = vueS();
  if (!v || !base) {
    return;
  }
  if (v !== S || Net.neuf) {
    Net.neuf = false;
    adopter(v);
  }
  peindre();
  const now = performance.now();
  if (now > tNom) {
    tNom = now + 700;
    nommer();
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#3f7bab';
  c.fillRect(0, 0, lw, lh);
  c.imageSmoothingEnabled = cam.z * dpr < 1;
  c.drawImage(tc, cam.x, cam.y, W * cam.z, H * cam.z);
  const f = Net.pause ? 0 : borne((now - (Net.quand || now)) / (100 / Net.vitesse), 0, 1);
  const z = cam.z;
  const vu = (x, y, m = 40) => x > -m && y > -m && x < lw + m && y < lh + m;
  // trains et bateaux
  for (const t of S.trains) {
    const k = borne((S.tour + f - t.t0) / (t.fin - t.t0), 0, 1);
    const x = ex(t.a);
    const y = ey(t.a);
    const X = ex(t.b);
    const Y = ey(t.b);
    if (z < 1.5) {
      continue;
    }
    c.strokeStyle = '#3b3b46aa';
    c.lineWidth = Math.max(1.5, z * 0.3);
    c.setLineDash([z, z * 0.6]);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = coul(S.P[t.o]);
    c.strokeStyle = '#17202e';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x + (X - x) * k, y + (Y - y) * k, borne(z * 0.7, 3, 7), 0, 7);
    c.fill();
    c.stroke();
  }
  for (const b of S.com) {
    const [x, y] = surCh(b, 1, f);
    if (!vu(x, y)) {
      continue;
    }
    const r = borne(z * 0.5, 1.6, 5);
    c.fillStyle = '#fff';
    c.fillRect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2);
    c.fillStyle = coul(S.P[b.o]);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const b of S.bato) {
    const [x, y] = surCh(b, b.retour ? -0.75 : 0.75, f);
    const r = borne(z * 1.5, 8, 16);
    if (b.f === moi || b.to === moi) {
      c.strokeStyle = b.f === moi ? '#ffffffb0' : '#ff6b6bd0';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      c.beginPath();
      for (let k = b.k | 0; k < b.ch.length; k += 3) {
        c.lineTo(ex(b.ch[k]), ey(b.ch[k]));
      }
      c.stroke();
      c.setLineDash([]);
    }
    if (!vu(x, y)) {
      continue;
    }
    c.fillStyle = coul(S.P[b.f]);
    c.strokeStyle = '#17202e';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
    pic(c, 'bateau', x, y, r * 1.3, '#17202e');
    if (z > 1.5 || b.f === moi) {
      c.font = `700 ${borne(r, 12, 14)}px Overpass,sans-serif`;
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.strokeStyle = '#17202e';
      c.lineWidth = 3;
      c.strokeText(tr(b.tr), x, y + r + 13);
      c.fillText(tr(b.tr), x, y + r + 13);
    }
  }
  for (const n of S.nav) {
    const [x, y] = n.ch ? surCh(n, 0.6, f) : [ex(n.c), ey(n.c)];
    if (!vu(x, y)) {
      continue;
    }
    const r = borne(z * 2, 9, 20);
    c.fillStyle = n.o === moi ? '#f4f6f8' : moi && S.allies(moi, n.o) ? '#46d66e' : '#17202e';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.fillStyle = coul(S.P[n.o]);
    c.beginPath();
    c.arc(x, y, r - 2, 0, 7);
    c.fill();
    pic(c, 'navire', x, y, r * 1.3, '#17202e');
    if (n.pv < 1000) {
      c.fillStyle = '#17202e';
      c.fillRect(x - r, y + r + 2, 2 * r, 5);
      c.fillStyle = '#3ddc84';
      c.fillRect(x - r + 1, y + r + 3, ((2 * r - 2) * n.pv) / 1000, 3);
    }
    if (etat.sel === n.id) {
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, r + 4, 0, 7);
      c.stroke();
    }
  }
  // bâtiments
  for (const s of S.bat) {
    const x = ex(s.c);
    const y = ey(s.c);
    if (!vu(x, y)) {
      continue;
    }
    const n = BAT[s.type].id;
    if (z < 1.3 && s.o !== moi) {
      continue;
    }
    const r = borne(z * 2.2, 7, 17);
    const pr = s.pret > S.tour;
    c.globalAlpha = pr ? 0.55 : 1;
    c.fillStyle = s.o === moi ? '#fff' : '#17202ecc';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.fillStyle = coul(S.P[s.o]);
    c.beginPath();
    c.arc(x, y, r - 1.8, 0, 7);
    c.fill();
    pic(c, n, x, y, r * 1.25, '#17202e');
    c.globalAlpha = 1;
    if (pr) {
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, r + 3, -1.57, -1.57 + 6.283 * (1 - (s.pret - S.tour) / BAT[s.type].temps));
      c.stroke();
    }
    if (s.niv > 1 && r > 8) {
      c.font = '700 13px Overpass,sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.strokeStyle = '#17202e';
      c.fillStyle = '#fff';
      c.strokeText(s.niv, x + r, y - r + 6);
      c.fillText(s.niv, x + r, y - r + 6);
    }
    if (
      (((etat.pose === FORT && s.type === FORT) || (etat.pose === SAM && s.type === SAM)) && s.o === moi) ||
      (etat.pose >= ATOME && s.type === SAM && !S.allies(s.o, moi))
    ) {
      c.strokeStyle = '#17202e88';
      c.lineWidth = 2;
      c.setLineDash([5, 5]);
      c.beginPath();
      c.arc(x, y, (s.type === FORT ? R.fort.rayon : S.portee(s)) * z, 0, 7);
      c.stroke();
      c.setLineDash([]);
    }
  }
  const chiffre = tornade(z, now, f);
  aspirer(z);
  // noms
  let roi = 0;
  for (let i = 1; i < S.P.length; i++) {
    if (S.P[i].vivant && S.P[i].n > (roi ? S.P[roi].n : 0)) {
      roi = i;
    }
  }
  c.textAlign = 'center';
  c.lineJoin = 'round';
  for (let i = 1; i < S.P.length; i++) {
    const l = noms[i];
    const p = S.P[i];
    if (!l || !p.vivant) {
      continue;
    }
    l.x += (l.X - l.x) * 0.1;
    l.y += (l.Y - l.y) * 0.1;
    l.d += (l.D - l.d) * 0.1;
    const t = Math.min((l.d * z) / Math.max(3.2, p.nom.length * 0.5), l.d * z * 0.42, 64);
    if (t < 7.5 && !(i === moi && S.phase)) {
      continue;
    }
    const T = Math.max(t, i === moi ? 12 : 0);
    const x = cam.x + l.x * z;
    const y = cam.y + l.y * z;
    if (!vu(x, y, 200)) {
      continue;
    }
    c.font = `${p.sorte === 2 ? 600 : 700} ${T}px Overpass,sans-serif`;
    c.fillStyle = i === moi ? '#0b0f16' : p.sorte === 0 ? '#10151f' : p.sorte === 1 ? '#33373f' : '#5f5e60';
    c.lineWidth = T * 0.14;
    c.strokeStyle = p.sorte === 2 ? '#ffffff55' : '#ffffff80';
    c.strokeText(p.nom, x, y);
    c.fillText(p.nom, x, y);
    const w = c.measureText(p.nom).width;
    if (p.sorte === 1) {
      const h = T * 0.72;
      c.drawImage(DR[p.ni], x - w / 2 - h * 1.5 - T * 0.25, y - h * 0.95, h * 1.5, h);
    }
    c.font = `600 ${T * 0.62}px Overpass,sans-serif`;
    c.strokeText(tr(p.tr), x, y + T * 0.68);
    c.fillText(tr(p.tr), x, y + T * 0.68);
    let X = x;
    const hy = y - T * 1.25;
    const ic = [];
    if (i === roi && S.phase) {
      ic.push(['roi', '#ffd23f']);
    }
    if (moi && i !== moi && S.allies(moi, i)) {
      ic.push(['main', '#0d7a35']);
    }
    if (S.estTraitre(p)) {
      ic.push(['traitre', '#d8233c']);
    }
    if (p.poison > S.tour) {
      ic.push(['poison', '#1f9d3a']);
    }
    if (moi && S.P[moi].dem.has(i)) {
      ic.push(['main', '#1e62d8']);
    }
    X -= (ic.length - 1) * T * 0.5;
    const s = Math.max(12, T * 0.85);
    for (const [n, q] of ic) {
      const g = n === 'roi' && S.roi === i ? 2.2 : 1;
      pic(c, n, X, hy - (g - 1) * s * 0.45, s * g, q);
      X += s * 1.1;
    }
  }
  // par-dessus les noms
  if (chiffre) {
    chiffre();
  }
  // lasers : la bande visée, puis les rayons qui descendent
  const bande = (X, q) => {
    const g = R.laser.largeur >> 1;
    const x0 = cam.x + (X - g) * z;
    c.fillStyle = q;
    c.fillRect(x0, cam.y, (2 * g + 1) * z, H * z);
    c.strokeStyle = '#ff5a5a';
    c.lineWidth = 2;
    c.setLineDash([8, 6]);
    c.strokeRect(x0, cam.y, (2 * g + 1) * z, H * z);
    c.setLineDash([]);
  };
  if (lance >= 0 && SORTS[lance].laser && moi) {
    const X = bandeX >= 0 ? bandeX : Telephone.actif ? -1 : Math.floor((etat.souris[0] - cam.x) / z);
    if (X >= 0 && X < W && etat.souris[0] >= 0) {
      bande(X, '#ff2a2a33');
    }
  }
  for (const l of S.lasers) {
    rayon(l.x, Math.min(H, (H * (l.t + f)) / R.laser.duree), 1, now, z);
  }
  for (let k = rayons.length - 1; k >= 0; k--) {
    const l = rayons[k];
    const a = (now - l.t) / 700;
    if (a >= 1) {
      rayons.splice(k, 1);
    } else {
      rayon(l.x, H, 1 - a, now, z);
    }
  }
  {
    const r = Testeur.rayon();
    if (r && etat.souris[0] > 0) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.arc(etat.souris[0], etat.souris[1], r * z, 0, 7);
      c.stroke();
      c.setLineDash([]);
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
    c.font = `900 ${borne(z * 2.6, 14, 20)}px Overpass,sans-serif`;
    c.textAlign = 'center';
    c.lineWidth = 5;
    c.strokeStyle = '#0b1220';
    c.fillStyle = a.to === moi ? '#ff5a5a' : '#5bb7ff';
    const t = tr(a.tr);
    c.strokeText(t, x, y + 5);
    c.fillText(t, x, y + 5);
  }
  // missiles et effets
  for (const m of S.mis) {
    const k = borne((S.tour + f - m.t0) / (m.fin - m.t0), 0, 1);
    const x = ex(m.de);
    const y = ey(m.de);
    const X = ex(m.c);
    const Y = ey(m.c);
    const h = Math.hypot(X - x, Y - y) * 0.35 + 20;
    const A = (q) => [x + (X - x) * q, y + (Y - y) * q - Math.sin(q * Math.PI) * h];
    c.strokeStyle = m.o === moi ? '#fff' : '#ff3b3b';
    c.lineWidth = 2.5;
    c.beginPath();
    for (let q = Math.max(0, k - 0.35); q <= k; q += 0.02) {
      c.lineTo(...A(q));
    }
    c.stroke();
    const [a, b] = A(k);
    c.fillStyle = '#17202e';
    c.beginPath();
    c.arc(a, b, 6, 0, 7);
    c.fill();
    c.fillStyle = '#ff5a36';
    c.beginPath();
    c.arc(a, b, 3.5, 0, 7);
    c.fill();
    c.strokeStyle = '#ff3b3b';
    c.setLineDash([6, 5]);
    c.beginPath();
    c.arc(X, Y, BAT[m.type].rayon[1] * z, 0, 7);
    c.stroke();
    c.setLineDash([]);
  }
  for (let k = fx.length - 1; k >= 0; k--) {
    const e = fx[k];
    const a = (now - e.t) / e.d;
    if (a >= 1) {
      fx.splice(k, 1);
      continue;
    }
    const x = ex(e.c);
    const y = ey(e.c);
    c.globalAlpha = 1 - a;
    if (e.a !== undefined) {
      c.strokeStyle = '#ffe08a';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(ex(e.a), ey(e.a));
      c.lineTo(x, y);
      c.stroke();
    }
    if (e.r) {
      c.fillStyle = e.q;
      c.beginPath();
      c.arc(x, y, e.r * z * (0.3 + a * 0.8), 0, 7);
      c.fill();
    }
    if (e.x) {
      c.font = '700 16px Overpass,sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 4;
      c.strokeStyle = '#17202e';
      c.fillStyle = e.k || '#ffd23f';
      c.strokeText(e.x, x, y - 10 - a * 24);
      c.fillText(e.x, x, y - 10 - a * 24);
    }
    c.globalAlpha = 1;
  }
  if (S.phase === 0 && moi && S.P[moi].depart !== undefined) {
    const i = S.P[moi].depart;
    const r = 22 + Math.sin(now / 200) * 6;
    c.strokeStyle = '#fff';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(ex(i), ey(i), Math.max(r, z * 5), 0, 7);
    c.stroke();
  }
  // minerai choisi, à côté de la souris
  if (etat.enduit >= 0 && moi) {
    const [x, y] = etat.souris;
    const v = resD[etat.enduit];
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0f1a2ee0';
    c.beginPath();
    c.arc(x + 26, y + 24, 20, 0, 7);
    c.fill();
    c.drawImage(v, x + 13, y + 24 - (v.height * 13) / 12, 26, (v.height * 26) / 12);
  }
  // aperçu de pose
  if (etat.pose >= 0 && moi) {
    const i = caseA(...etat.souris);
    if (i >= 0) {
      const v = S.placer(S.P[moi], etat.pose, i);
      const mg = etat.pose === AUTEL;
      const ok =
        !v.non && (mg ? S.P[moi].res[4] >= prixMagie(R.autel) : S.P[moi].or >= S.cout(S.P[moi], etat.pose));
      const j = v.c ?? i;
      const x = ex(j);
      const y = ey(j);
      const r =
        etat.pose === FORT
          ? R.fort.rayon
          : etat.pose === SAM
            ? R.sam.rayon
            : BAT[etat.pose].rayon
              ? BAT[etat.pose].rayon[1]
              : 0;
      c.strokeStyle = c.fillStyle = ok ? '#3ddc84' : '#ff6b6b';
      if (r) {
        c.globalAlpha = 0.18;
        c.beginPath();
        c.arc(x, y, r * z, 0, 7);
        c.fill();
        c.globalAlpha = 1;
        c.lineWidth = 2;
        c.stroke();
      }
      c.beginPath();
      c.arc(x, y, 16, 0, 7);
      c.fill();
      pic(c, BAT[etat.pose].id, x, y, 20, '#17202e');
      const t =
        v.non ||
        (ok
          ? (v.s ? 'Améliorer : ' : '') +
            (mg ? prixMagie(R.autel) + ' de magie' : nb(S.cout(S.P[moi], etat.pose)) + ' or')
          : mg
            ? 'Pas assez de magie'
            : "Pas assez d'or");
      c.font = '700 15px Overpass,sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 4;
      c.strokeStyle = '#17202e';
      c.fillStyle = '#fff';
      c.strokeText(t, x, y - 24);
      c.fillText(t, x, y - 24);
    }
  }
  if (now > etat.tHud) {
    etat.tHud = now + 200;
    tableau();
  }
}
