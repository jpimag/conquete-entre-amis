// Drapeaux et couleurs des pays
import { NATIONS, COULEURS, HUMAIN, NATION } from '../../regles/index.js';

/* --- drapeaux --- */
export const DRAPEAUX = NATIONS.map((n) => {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 32;
  const x = c.getContext('2d');
  const [t, v] = n[4].split(':');
  const l = v.split(',');
  const R_ = (q, a, b, w, h) => {
    x.fillStyle = q;
    x.fillRect(a, b, w, h);
  };
  if (t === 'v') {
    l.forEach((q, i) => R_(q, (48 / l.length) * i, 0, 48 / l.length + 1, 32));
  }
  if (t === 'h') {
    l.forEach((q, i) => R_(q, 0, (32 / l.length) * i, 48, 32 / l.length + 1));
  }
  if (t === 'n') {
    R_(l[0], 0, 0, 48, 32);
    R_(l[1], 13, 0, 9, 32);
    R_(l[1], 0, 11.5, 48, 9);
    R_(l[2], 15.5, 0, 4, 32);
    R_(l[2], 0, 14, 48, 4);
  }
  if (v === 'croix') {
    R_('#fff', 0, 0, 48, 32);
    R_('#ce1124', 20.5, 0, 7, 32);
    R_('#ce1124', 0, 12.5, 48, 7);
  }
  if (v === 'suisse') {
    R_('#d52b1e', 0, 0, 48, 32);
    R_('#fff', 21, 6, 6, 20);
    R_('#fff', 14, 13, 20, 6);
  }
  if (v === 'saltire') {
    R_('#005eb8', 0, 0, 48, 32);
    x.strokeStyle = '#fff';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(48, 32);
    x.moveTo(48, 0);
    x.lineTo(0, 32);
    x.stroke();
  }
  if (v === 'turquie') {
    R_('#e30a17', 0, 0, 48, 32);
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(19, 16, 8, 0, 7);
    x.fill();
    x.fillStyle = '#e30a17';
    x.beginPath();
    x.arc(21.5, 16, 6.5, 0, 7);
    x.fill();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(30, 16, 3, 0, 7);
    x.fill();
  }
  x.strokeStyle = '#0006';
  x.lineWidth = 2;
  x.strokeRect(1, 1, 46, 30);
  c.url = c.toDataURL();
  return c;
});
export function couleur(p) {
  return p.sorte === HUMAIN
    ? COULEURS[p.ci % COULEURS.length]
    : p.sorte === NATION
      ? NATIONS[p.ni][3]
      : '#d9d3c6';
}
