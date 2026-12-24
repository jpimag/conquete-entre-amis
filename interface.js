// ===== AFFICHAGE ET COMMANDES =====
{
  const $ = (i) => document.getElementById(i);
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) {
      e.className = c;
    }
    if (x !== undefined) {
      e.textContent = x;
    }
    return e;
  };
  const borne = (v, a, b) => (v < a ? a : v > b ? b : v);
  const W = MAPGEO.W;
  const H = MAPGEO.H;
  const NC = W * H;
  const nb = (n) => {
    n = Math.floor(n);
    const c = (v, s) =>
      (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)).toString().replace('.', ',') + s;
    return n >= 1e6 ? c(n / 1e6, 'M') : n >= 1e3 ? c(n / 1e3, 'K') : String(n);
  };
  const tr = (n) => nb(n / 10);
  /* --- icônes (dessinées pour ce jeu) : f = plein, s = trait --- */
  const IC = {
    fantome:
      'M12 2a8 8 0 0 0-8 8v12l2.700-2.300L9.300 22l2.700-2.300 2.700 2.300 2.600-2.300L20 22V10a8 8 0 0 0-8-8zM9 8.200a1.700 2 0 1 1 0 4 1.700 2 0 0 1 0-4zM15 8.200a1.700 2 0 1 1 0 4 1.700 2 0 0 1 0-4z',
    tempete:
      'M3 3h18v2.500H3zM5 7.500h15V10H5zM8 12h10v2.500H8zM10 16.500h6V19h-6zM12.500 21h2.500v2h-2.500z',
    pieces:
      'M9 3c4 0 7 1.300 7 3s-3 3-7 3-7-1.300-7-3 3-3 7-3zM2 8.500c1.500 1.200 4 1.800 7 1.800s5.500-.6 7-1.800V11c0 1.700-3 3-7 3s-7-1.300-7-3zM2 13.500c1.500 1.200 4 1.800 7 1.800V19c-4 0-7-1.300-7-3zM16 12c3.300 0 6 1.100 6 2.500S19.300 17 16 17s-6-1.100-6-2.500S12.700 12 16 12zM10 16.800c1.400.9 3.500 1.400 6 1.400s4.600-.5 6-1.400v2c0 1.400-2.700 2.500-6 2.500s-6-1.100-6-2.500z',
    portail:
      'M12 1.500a10.500 10.500 0 1 1-.010 0zm0 2.600a7.900 7.900 0 1 0 .010 0zM12 6.500a5.500 5.500 0 1 1-5.500 5.500h2.400A3.100 3.100 0 1 0 12 8.900z',
    autel:
      'M12 1c2.500 3 3.500 4.500 3.500 6.500a3.500 3.500 0 0 1-7 0C8.500 5.500 9.500 4 12 1zM4 12.500h16v3H4zM6 17h12v2.500H6zM3 20.500h18V23H3z',
    magie: 'M12 1l2.600 8.400L23 12l-8.400 2.600L12 23l-2.600-8.400L1 12l8.400-2.600z',
    cri: 'M12 2C6.500 2 3 6 3 11c0 3 1 5 3 6.500V22h3v-2h1.500v2h3v-2H15v2h3v-4.500c2-1.500 3-3.500 3-6.500 0-5-3.500-9-9-9zM8 8.500a2.200 2.200 0 1 1-.010 0zM16 8.500a2.200 2.200 0 1 1-.010 0zM8.500 14.500h7L12 18z',
    pioche: 's:M4 21L15 8M6 4c6-1 12 3 14 11M6 4c4 0 7 2 9 4',
    sablier: 's:M6 3h12M6 21h12M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9',
    barres: 'M3 11h4v10H3zM10 4h4v17h-4zM17 14h4v7h-4z',
    partage:
      's:M8.600 10.600l6.800-4M8.600 13.400l6.800 4M18 8a3 3 0 1 0-.010 0M6 15a3 3 0 1 0-.010 0M18 22a3 3 0 1 0-.010 0',
    ok: 's:M4 12l6 6L20 6',
    ville: 'M3 21V9h6v12zM10 21V3h8v18zM19 21v-9h3v9z',
    usine: 'M2 21V11l6 4v-4l6 4V3h6v18z',
    port: 's:M12 8v13M4 13c0 5 4 8 8 8s8-3 8-8M8 11h8M12 8a2.5 2.5 0 1 1 .01 0',
    fort: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.500-2-8-6-8-11V5z',
    silo: 'M12 1c3 3 4 6 4 9v6H8v-6c0-3 1-6 4-9zM7 12l-3 5v3l3-2zM17 12l3 5v3l-3-2zM10 18h4l-2 5z',
    sam: 'M3 21h12v-3H3zM5 15L16 4l4 4L9 18zM18 2h4v4z',
    navire: 'M1 14h22l-3 6H5zM6 13V9h4V4h4v5h4v4z',
    atome:
      'M12 12L7 3.300A10 10 0 0 1 17 3.300zM12 12h10a10 10 0 0 1-5 8.700zM12 12l-5 8.700A10 10 0 0 1 2 12z',
    hydro: 'M12 2c5 0 9 3 9 6 0 2-2 4-5 4h-2l1 7 4 2H5l4-2 1-7H8c-3 0-5-2-5-4 0-3 4-6 9-6z',
    mirv: 'M5 2l2 3v7l-2 3-2-3V5zM12 8l2 3v8l-2 3-2-3v-8zM19 2l2 3v7l-2 3-2-3V5z',
    epee: 'M20 2l2 2L10 16l3 3-2 2-3-3-4 4-2-2 4-4-3-3 2-2 3 3z',
    bateau: 'M2 15h20l-4 6H6zM11 3v10H4zM13 6v7h6z',
    main: 's:M2 12l5-5 5 2 5-2 5 5-7 7-3-1-3 1zM12 9l-3 4 3 1 3-2 3 3',
    brise:
      'M12 21C5 16 2 12 2 8a5 5 0 0 1 8-4l-2 4 4 3-2 4 3 2zM14 20c5-4 8-8 8-12a5 5 0 0 0-9-3l-1 3 4 3-3 4z',
    gens: 'M8 11a4 4 0 1 1 .01 0zM1 21c0-5 3-8 7-8s7 3 7 8zM17 11a3 3 0 1 1 .01 0zM16.500 13c4 0 6.500 3 6.500 8h-6c0-3-1-6-3-7z',
    or: 'M12 2a10 10 0 1 0 .01 0zM12 7l5 5-5 5-5-5z',
    croix: 's:M5 5l14 14M19 5L5 19',
    poison:
      'M9 2h6v2h-1v4.500l5.300 9.200A2.900 2.900 0 0 1 16.800 22H7.200a2.900 2.900 0 0 1-2.500-4.300L10 8.500V4H9zM9.500 13.500a1.500 1.500 0 1 0 .010 0zM13.700 15.500a1.700 1.700 0 1 0 .010 0z',
    laser:
      'M10.500 1h3v14h-3zM11 17h2v6h-2zM3 21l5-4.500 1.300 1.400L4.300 22.500zM21 21l-5-4.500-1.300 1.400 5 4.600zM2 15.500h6v2H2zM16 15.500h6v2h-6z',
    traitre: 'M12 2l8 3v6c0 5-3.500 9-8 11l1-7-4-3 4-4z',
    roi: 'M2 7l5 4 5-8 5 8 5-4-2 12H4z',
    plus: 's:M12 4v16M4 12h16',
    gauche: 's:M15 4l-8 8 8 8',
    droite: 's:M9 4l8 8-8 8',
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (n, c = 'currentColor') => {
    const s = document.createElementNS(NS, 'svg');
    const p = document.createElementNS(NS, 'path');
    const t = IC[n].startsWith('s:');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', t ? IC[n].slice(2) : IC[n]);
    p.setAttribute(t ? 'stroke' : 'fill', c);
    if (t) {
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke-width', '2.4');
    }
    s.append(p);
    return s;
  };
  const CH = {};
  for (const k in IC) {
    CH[k] = new Path2D(IC[k].replace('s:', ''));
  }
  const pic = (c, n, x, y, t, col) => {
    c.save();
    c.translate(x - t / 2, y - t / 2);
    c.scale(t / 24, t / 24);
    if (IC[n].startsWith('s:')) {
      c.strokeStyle = col;
      c.lineWidth = 2.6;
      c.stroke(CH[n]);
    } else {
      c.fillStyle = col;
      c.fill(CH[n]);
    }
    c.restore();
  };
  /* --- drapeaux --- */
  const DR = NATIONS.map((n) => {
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
  const coul = (p) =>
    p.sorte === 0 ? COULEURS[p.ci % COULEURS.length] : p.sorte === 1 ? NATIONS[p.ni][3] : '#d9d3c6';

  /* --- terrain --- */
  let demo = null;
  let S = null;
  let moi = 0;
  let base = null;
  let img;
  let px;
  let tc;
  let tx;
  let rgb = [];
  let nuit = [];
  let noms = [];
  let plein = true;
  const vueS = () => (Net.mode === 'jeu' || Net.mode === 'fin' ? Net.faux || Net.S : demo);
  function fond() {
    base = new Uint8ClampedArray(NC * 3);
    const T = Moteur;
    const d = new Uint8Array(NC).fill(99);
    const q = [];
    for (let i = 0; i < NC; i++) {
      if (T.terre[i]) {
        d[i] = 0;
        q.push(i);
      }
    }
    for (let k = 0; k < q.length; k++) {
      const i = q[k];
      const x = i % W;
      const v = d[i] + 1;
      if (v > 6) {
        continue;
      }
      for (const n of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (n >= 0 && n < NC && d[n] > v) {
          d[n] = v;
          q.push(n);
        }
      }
    }
    for (let i = 0; i < NC; i++) {
      let c;
      if (!T.terre[i]) {
        const f = T.mer[i] ? borne((7 - d[i]) / 7, 0, 1) : 0.6;
        c = [63 + f * 45, 123 + f * 38, 171 + f * 32];
      } else if (T.fleuve[i]) {
        c = [116, 164, 206];
      } else {
        const h = T.relief[i];
        if (h < 10) {
          const f = borne((h - 4) / 6, 0, 1) * 0.6;
          c = [186 + f * 40, 212 - f * 8, 138 + f * 26];
        } else if (h < 20) {
          c = [228 - (h - 10) * 1.5, 208 - (h - 10) * 1.8, 164 - (h - 10) * 1.2];
        } else {
          const g = 226 + Math.min(20, (h - 20) * 2.5);
          c = [g, g, g];
        }
        const o = i > W && T.terre[i - W - 1] ? borne((h - T.relief[i - W - 1]) * 1.6, -12, 12) : 0;
        c = c.map((v) => v + o);
      }
      base[i * 3] = c[0];
      base[i * 3 + 1] = c[1];
      base[i * 3 + 2] = c[2];
    }
    tc = document.createElement('canvas');
    tc.width = W;
    tc.height = H;
    tx = tc.getContext('2d');
    img = tx.createImageData(W, H);
    px = img.data;
    for (let i = 3; i < px.length; i += 4) {
      px[i] = 255;
    }
  }
  const lire = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  function teinte(i) {
    const o = S.o;
    const p = o[i];
    const k = i * 4;
    const b = i * 3;
    let r = base[b];
    let g = base[b + 1];
    let u = base[b + 2];
    // rasé par un laser
    if (!S.terre[i] && Moteur.terre[i]) {
      const f = (i * 7 + ((i / W) | 0) * 13) % 7 < 2 ? 6 : 0;
      px[k] = 74 + f;
      px[k + 1] = 134 + f;
      px[k + 2] = 180 + f;
      return;
    }
    if (p) {
      const x = i % W;
      const bo =
        (x && o[i - 1] !== p) ||
        (x < W - 1 && o[i + 1] !== p) ||
        (i >= W && o[i - W] !== p) ||
        (i < NC - W && o[i + W] !== p);
      const c = rgb[p];
      if (bo) {
        let q = nuit[p];
        if (p === moi) {
          q = [244, 246, 248];
        } else if (moi && S.allies(moi, p)) {
          q = [70, 214, 110];
        }
        r = q[0];
        g = q[1];
        u = q[2];
      } else {
        const a = Moteur.fleuve[i] ? 0.22 : S.P[p].sorte === 2 ? 0.56 : 0.62;
        r += (c[0] - r) * a;
        g += (c[1] - g) * a;
        u += (c[2] - u) * a;
      }
    } else if (S.radio[i] === 2) {
      const f = (i * 7 + ((i / W) | 0) * 13) % 5 < 2 ? 0.8 : 1;
      r = (r * 0.4 + 66) * f;
      g = (g * 0.4 + 58) * f;
      u = (u * 0.4 + 62) * f;
    } else if (S.radio[i]) {
      // poussière de la tempête
      r = r * 0.45 + 70;
      g = g * 0.45 + 110;
      u = u * 0.3 + 20;
    }
    const m = S.roc[i];
    if (m) {
      const q = GRAIN[m];
      const x = i % W;
      const y = (i / W) | 0;
      const a = (x + 2 * y) % 5 === 0 ? 0.85 : p && (r === nuit[p][0] || (r > 243 && g > 245)) ? 0.25 : 0.42;
      r += (q[0] - r) * a;
      g += (q[1] - g) * a;
      u += (q[2] - u) * a;
    }
    px[k] = r;
    px[k + 1] = g;
    px[k + 2] = u;
  }
  const GRAIN = [0, [236, 240, 246], [52, 232, 224], [52, 36, 46]]; // fer, diamant, netherite : la nuance et les points sur la carte
  let sigAl = '';
  // La tempête : un tourbillon en gros pixels, un par case de la carte, assez transparent pour voir les pays dessous.
  // Que du dessin, rien ici ne change la partie. Sa puissance s'écrit au milieu, de I à VIII
  const ROMAIN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const puissance = (f) => borne(1 + Math.floor(((f - 10) * 7) / 90), 1, 8);
  const PX = 272;
  const tvC = document.createElement('canvas');
  tvC.width = tvC.height = PX;
  const tvX = tvC.getContext('2d');
  const tvI = tvX.createImageData(PX, PX);
  let tvT = 0;
  let rVu = 0;
  // du plus sombre au plus clair : rouge, vert, bleu, opacité
  const TEINTES = [
    [24, 30, 46, 165],
    [58, 68, 92, 140],
    [122, 136, 164, 130],
    [226, 234, 248, 165],
  ];
  function pixeliser(r, now) {
    const d = tvI.data;
    const a = now / 420;
    const m = PX / 2;
    const m0 = Math.max(0, Math.floor(m - r - 2));
    const m1 = PX - m0;
    d.fill(0);
    for (let y = m0; y < m1; y++) {
      for (let x = m0; x < m1; x++) {
        const X = x - m;
        const Y = y - m;
        const l = Math.sqrt(X * X + Y * Y) / r;
        const q = Math.imul(Math.imul(x, 374761393) ^ Math.imul(y, 668265263), 1274126177);
        const h = (((q ^ (q >>> 15)) >>> 8) & 1023) / 1023;
        // bord effiloché
        if (l > 1 || (l > 0.74 && h < (l - 0.74) * 3.2)) {
          continue;
        }
        const v = Math.sin(3 * Math.atan2(Y, X) + l * 7.5 + a * 2);
        const t = TEINTES[l < 0.24 ? 0 : v > 0.62 ? 3 : v > 0.1 ? 2 : v > -0.5 ? 1 : 0];
        const i = (y * PX + x) * 4;
        d[i] = t[0];
        d[i + 1] = t[1];
        d[i + 2] = t[2];
        d[i + 3] = t[3] * (l < 0.24 ? 1 : 1.08 - l * 0.45);
      }
    }
    // débris
    for (let b = 0; b < 14; b++) {
      const l = r * (0.32 + 0.6 * ((b * 0.618) % 1));
      const w = -a * (1.5 - (0.8 * l) / r) + b * 2.4;
      const i = (Math.round(m + Math.sin(w) * l) * PX + Math.round(m + Math.cos(w) * l)) * 4;
      const q = b % 3 ? [201, 180, 138] : [93, 107, 82];
      d[i] = q[0];
      d[i + 1] = q[1];
      d[i + 2] = q[2];
      d[i + 3] = 235;
    }
    tvX.putImageData(tvI, 0, 0);
  }
  // Volume : nul de loin ou dézoomé, maximum quand la tempête est au milieu de l'écran et la caméra très proche
  function aspirer(z) {
    const t = S.temp;
    let v = 0;
    if (t && t.r && Net.mode === 'jeu' && !Net.pause && !document.hidden) {
      const d =
        Math.hypot(cam.x + (t.x / 100) * z - lw / 2, cam.y + (t.y / 100) * z - lh / 2) - t.r * z * 0.5;
      const pres = borne(1 - d / (Math.hypot(lw, lh) * 0.55), 0, 1);
      const zoom = borne((z - 1.5) / 16, 0, 1);
      v = 0.5 * Math.pow(zoom, 1.3) * pres * pres;
    }
    Aspirateur.regler(v);
  }
  function tornade(z, now, f) {
    const t = S.temp;
    if (!t || !t.r) {
      return;
    }
    const X = Math.round((t.x + t.vx * f) / 100);
    const Y = Math.round((t.y + t.vy * f) / 100);
    const x = cam.x + (X + 0.5) * z;
    const y = cam.y + (Y + 0.5) * z;
    rVu = rVu ? rVu + (t.r - rVu) * 0.18 : t.r;
    const r = rVu * z;
    if (x < -r - 40 || y < -r - 40 || x > lw + r + 40 || y > lh + r + 40) {
      return;
    }
    if (now - tvT > 80) {
      tvT = now;
      pixeliser(rVu, now);
    }
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(tvC, cam.x + (X - PX / 2) * z, cam.y + (Y - PX / 2) * z, PX * z, PX * z);
    c.restore();
    return () => {
      c.save();
      const n = ROMAIN[puissance(t.f) - 1];
      const p = borne(r * (n.length > 3 ? 0.42 : 0.55), 14, 90);
      c.font = `700 ${p}px Overpass,sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = Math.max(3, p * 0.14);
      c.strokeStyle = '#17202e';
      c.fillStyle = '#fff';
      c.strokeText(n, x, y + p * 0.05);
      c.fillText(n, x, y + p * 0.05);
      c.restore();
    };
  }
  function peindre() {
    if (S.refait) {
      S.refait = false;
      plein = true;
    }
    if (plein) {
      for (let i = 0; i < NC; i++) {
        teinte(i);
      }
      S.sale.length = 0;
      tx.putImageData(img, 0, 0);
      plein = false;
      return;
    }
    const al = moi ? [...S.P[moi].ally.keys()].join() : '';
    if (al !== sigAl) {
      sigAl = al;
      plein = true;
      return peindre();
    }
    const s = S.sale;
    if (!s.length) {
      return;
    }
    let y0 = H;
    let y1 = 0;
    for (const i of s) {
      const x = i % W;
      const y = (i / W) | 0;
      if (y < y0) {
        y0 = y;
      }
      if (y > y1) {
        y1 = y;
      }
      teinte(i);
      if (x) {
        teinte(i - 1);
      }
      if (x < W - 1) {
        teinte(i + 1);
      }
      if (y) {
        teinte(i - W);
      }
      if (y < H - 1) {
        teinte(i + W);
      }
    }
    y0 = Math.max(0, y0 - 1);
    y1 = Math.min(H - 1, y1 + 1);
    tx.putImageData(img, 0, 0, 0, y0, W, y1 - y0 + 1);
    s.length = 0;
  }
  function adopter(s) {
    // vers la deuxième dimension ou retour : rien ne doit clignoter
    if (S && (s.source === S || S.source === s) && Net.siege === moi) {
      S = s;
      plein = true;
      sigAl = '';
      tHud = 0;
      fermer();
      return;
    }
    S = s;
    moi = s === demo ? 0 : Net.siege;
    rgb = S.P.map((p) => (p ? lire(coul(p)) : 0));
    nuit = rgb.map((c, i) => c && (S.P[i].sorte === 2 ? [172, 166, 156] : c.map((v) => v * 0.62)));
    noms = [];
    plein = true;
    sigAl = '';
    sel = 0;
    poser(-1);
    Testeur.nouvelle();
    vuTest.clear();
  }
  const DP = new Uint8Array(NC);
  function nommer() {
    const o = S.o;
    const m = S.P.map(() => [0, 0]);
    for (let i = 0; i < NC; i++) {
      const p = o[i];
      if (!p) {
        DP[i] = 0;
        continue;
      }
      const x = i % W;
      let v = 1;
      if (x && i >= W) {
        const a = o[i - 1] === p ? DP[i - 1] : 0;
        const b = o[i - W] === p ? DP[i - W] : 0;
        const c = o[i - W - 1] === p ? DP[i - W - 1] : 0;
        v = 1 + Math.min(a, b, c);
        if (v > 250) {
          v = 250;
        }
      }
      DP[i] = v;
      if (v > m[p][0]) {
        m[p] = [v, i];
      }
    }
    m.forEach(([d, i], p) => {
      if (!d || p === 0) {
        noms[p] = null;
        return;
      }
      const X = (i % W) + 1 - d / 2;
      const Y = ((i / W) | 0) + 1 - d / 2;
      const a = noms[p];
      noms[p] = { x: a ? a.x : X, y: a ? a.y : Y, d: a ? a.d : d, X, Y, D: d };
    });
  }

  /* --- caméra --- */
  const cv = $('vue');
  const c = cv.getContext('2d');
  const cam = { x: 0, y: 0, z: 1 };
  let lw = 0;
  let lh = 0;
  let dpr = 1;
  const zmin = () => Math.min(lw / W, lh / H) * 0.9;
  function taille() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    lw = innerWidth;
    lh = innerHeight;
    cv.width = lw * dpr;
    cv.height = lh * dpr;
    caler();
  }
  function caler() {
    cam.z = borne(cam.z, zmin(), 28);
    const w = W * cam.z;
    const h = H * cam.z;
    const m = 0.5;
    cam.x = borne(cam.x, lw * m - w, lw * (1 - m));
    cam.y = borne(cam.y, lh * m - h, lh * (1 - m));
  }
  const zoomer = (f, x, y) => {
    const z = borne(cam.z * f, zmin(), 28);
    const k = z / cam.z;
    cam.x = x - (x - cam.x) * k;
    cam.y = y - (y - cam.y) * k;
    cam.z = z;
    caler();
  };
  const vers = (X, Y, z) => {
    cam.z = z || cam.z;
    cam.x = lw / 2 - X * cam.z;
    cam.y = lh / 2 - Y * cam.z;
    caler();
  };
  const tout = () => {
    cam.z = Math.max(lw / W, lh / H);
    vers(W / 2, H * 0.52);
  };
  const caseA = (x, y) => {
    const X = Math.floor((x - cam.x) / cam.z);
    const Y = Math.floor((y - cam.y) / cam.z);
    return X >= 0 && Y >= 0 && X < W && Y < H ? Y * W + X : -1;
  };
  const ex = (i) => cam.x + ((i % W) + 0.5) * cam.z;
  const ey = (i) => cam.y + (((i / W) | 0) + 0.5) * cam.z;

  /* --- troupes en combat, affichées sur la frontière --- */
  let luttes = [];
  const placeLutte = new Map();
  function reperer() {
    luttes = [];
    const vus = new Set();
    if (!moi) {
      return;
    }
    for (const a of S.att) {
      if (a.fin || a.repli || !a.to || (a.f !== moi && a.to !== moi)) {
        continue;
      }
      const l = [];
      const o = S.o;
      let X = 0;
      let Y = 0;
      for (const i of S.P[a.f].bord) {
        const x = i % W;
        if (
          (x && S.terre[i - 1] && o[i - 1] === a.to) ||
          (x < W - 1 && S.terre[i + 1] && o[i + 1] === a.to) ||
          (i >= W && S.terre[i - W] && o[i - W] === a.to) ||
          (i < NC - W && S.terre[i + W] && o[i + W] === a.to)
        ) {
          l.push(i);
          X += x;
          Y += (i / W) | 0;
        }
      }
      if (!l.length) {
        continue;
      }
      const p = placeLutte.get(a.id);
      const x0 = p ? p.X : a.src ? a.c % W : X / l.length;
      const y0 = p ? p.Y : a.src ? (a.c / W) | 0 : Y / l.length;
      let b = l[0];
      let m = 1e9;
      for (const i of l) {
        const d = ((i % W) - x0) ** 2 + (((i / W) | 0) - y0) ** 2;
        if (d < m) {
          m = d;
          b = i;
        }
      }
      const bx = (b % W) + 0.5;
      const by = ((b / W) | 0) + 0.5;
      const q = p || { x: bx, y: by };
      q.X = bx;
      q.Y = by;
      placeLutte.set(a.id, q);
      vus.add(a.id);
      luttes.push({ a, q });
    }
    for (const k of placeLutte.keys()) {
      if (!vus.has(k)) {
        placeLutte.delete(k);
      }
    }
  }
  /* --- dessin --- */
  const fx = [];
  let enduit = -1;
  let pose = -1;
  let sel = 0;
  let souris = [-99, -99];
  let survol = 0;
  let tNom = 0;
  let tHud = 0;
  let tLutte = 0;
  const surCh = (b, v, f) => {
    const n = b.ch.length - 1;
    const k = borne(b.k + v * f, 0, n);
    const i = k | 0;
    const a = b.ch[i];
    const z = b.ch[Math.min(n, i + 1)];
    const t = k - i;
    return [ex(a) + (ex(z) - ex(a)) * t, ey(a) + (ey(z) - ey(a)) * t];
  };
  // un rayon : halo rouge, cœur blanc, et une boule de feu là où il touche. Il vient du ciel, donc du haut de l'écran
  const rayons = [];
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
  function image() {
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
      if (sel === n.id) {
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
        (((pose === FORT && s.type === FORT) || (pose === SAM && s.type === SAM)) && s.o === moi) ||
        (pose >= ATOME && s.type === SAM && !S.allies(s.o, moi))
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
      const X = bandeX >= 0 ? bandeX : Telephone.actif ? -1 : Math.floor((souris[0] - cam.x) / z);
      if (X >= 0 && X < W && souris[0] >= 0) {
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
      if (r && souris[0] > 0) {
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.setLineDash([6, 5]);
        c.beginPath();
        c.arc(souris[0], souris[1], r * z, 0, 7);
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
    if (enduit >= 0 && moi) {
      const [x, y] = souris;
      const v = resD[enduit];
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#0f1a2ee0';
      c.beginPath();
      c.arc(x + 26, y + 24, 20, 0, 7);
      c.fill();
      c.drawImage(v, x + 13, y + 24 - (v.height * 13) / 12, 26, (v.height * 26) / 12);
    }
    // aperçu de pose
    if (pose >= 0 && moi) {
      const i = caseA(...souris);
      if (i >= 0) {
        const v = S.placer(S.P[moi], pose, i);
        const mg = pose === AUTEL;
        const ok =
          !v.non && (mg ? S.P[moi].res[4] >= prixMagie(R.autel) : S.P[moi].or >= S.cout(S.P[moi], pose));
        const j = v.c ?? i;
        const x = ex(j);
        const y = ey(j);
        const r =
          pose === FORT
            ? R.fort.rayon
            : pose === SAM
              ? R.sam.rayon
              : BAT[pose].rayon
                ? BAT[pose].rayon[1]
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
        pic(c, BAT[pose].id, x, y, 20, '#17202e');
        const t =
          v.non ||
          (ok
            ? (v.s ? 'Améliorer : ' : '') +
              (mg ? prixMagie(R.autel) + ' de magie' : nb(S.cout(S.P[moi], pose)) + ' or')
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
    if (now > tHud) {
      tHud = now + 200;
      tableau();
    }
  }

  /* --- panneaux --- */
  const orDe = (p) => (p.testeur && !p.absent ? '∞' : nb(p.or));
  const set = (e, t) => {
    if (e.textContent !== t) {
      e.textContent = t;
    }
  };
  const boutons = BAT.slice(0, 10).map((b, t) => {
    const e = el('button');
    e.type = 'button';
    e.title = `${b.nom} : ${b.info}`;
    e.setAttribute('aria-label', b.nom);
    const k = el('kbd', '', (t + 1) % 10);
    const n = el('em', '', '0');
    const p = el('span', '', '');
    e.append(k, n, svg(b.id), el('small', 'nom', b.nom.replace('Navire de guerre', 'Navire')), p);
    e.n = n;
    e.p = p;
    e.onclick = () => poser(pose === t ? -1 : t);
    $('bats').append(e);
    return e;
  });
  function poser(t) {
    if (t >= 0) {
      Testeur.arreter();
    }
    pose = t;
    boutons.forEach((b, i) => b.classList.toggle('pris', i === t));
    if (enduit >= 0) {
      choisir(-1);
    }
    if (t >= 0) {
      maudire(false);
      sel = 0;
      dire(`${BAT[t].nom} : ${BAT[t].info}.`, 2600);
    }
  }
  const duree = (r) => `${(r / 60) | 0}:${String(r % 60).padStart(2, '0')}`;
  // Couronne : qui règne, et combien de temps il reste. Vu par tout le monde
  const kQui = el('span');
  const kT = el('b');
  const kQuoi = el('small');
  {
    const d = el('div');
    d.append(kQui, kQuoi);
    $('couronne').append(svg('roi'), d, kT);
  }
  function regner() {
    const v = !!S.roi && S.phase === 1;
    $('couronne').hidden = !v;
    document.body.classList.toggle('regne', v);
    if (!v) {
      return;
    }
    const r = Math.max(0, Math.ceil((S.regne() - (S.tour - S.roiT)) / 10));
    const mien = moi > 0 && S.estRoi(moi);
    const eq = S.equipe && S.P[S.roi].sorte === 0;
    set(kQui, mien ? (eq ? 'Votre équipe règne' : 'Tu es le Roi') : `${S.P[S.roi].nom} est le Roi`);
    set(kQuoi, mien ? 'Garde ta couronne encore' : "Temps pour l'arrêter");
    set(kT, duree(r));
    $('couronne').classList.toggle('mien', mien);
    $('couronne').classList.toggle('urgent', r <= 15);
  }
  const boost = (p) => '×' + (1 + (p.jeux * R.jeu.gain) / 100).toFixed(1).replace('.', ',');
  $('jouer').onclick = () => {
    const p = moi && S.P[moi];
    if (Pub.attente) {
      return dire(`Regarde d'abord la pub : encore ${Pub.attente} s`, 1500);
    }
    if (p && !MiniJeux.ouvert) {
      MiniJeux.ouvrir($('mjeu'), MiniJeux.tirer(), () => Net.ordre(21));
    }
  };
  let tDire = 0;
  function dire(t, d = 1800) {
    $('annonce').textContent = Telephone.texte(t);
    $('annonce').hidden = false;
    tDire = performance.now() + d;
  }
  function tableau() {
    const now = performance.now();
    const jeu = Net.mode === 'jeu' || Net.mode === 'fin';
    const p = moi ? S.P[moi] : null;
    for (const e of document.querySelectorAll('.jeu')) {
      e.hidden = !jeu;
    }
    if (!jeu) {
      document.body.classList.remove('regne', 'teste');
      Telephone.suivre(false);
      Pub.suivre(false);
      $('annonce').hidden = now > tDire;
      return;
    }
    if (Net.rattrape) {
      dire('Rattrapage de la partie… ' + Math.floor((S.tour / Math.max(1, Net.cible)) * 100) + ' %', 500);
    } else if (S.phase === 0 && p) {
      const r = Math.ceil((S.finChoix - S.tour) / 10);
      dire(
        p.depart === undefined
          ? 'Choisis ton emplacement de départ' + (Net.net ? ` (${r} s)` : '')
          : `Départ choisi. Tu peux encore changer (${r} s)`,
        500,
      );
    }
    hanter(p);
    regner();
    Testeur.suivre(p);
    if (Telephone.actif && (survol === moi || now - tVu > 6000)) {
      survol = 0;
    }
    Pub.suivre(Net.mode === 'jeu');
    Telephone.suivre(
      Net.mode === 'jeu',
      p && p.vivant && S.phase === 1 ? p : null,
      p
        ? {
            bats: `${boutons.filter((b, t) => p.testeur || p.or >= S.cout(p, t)).length} dispo`,
            magies: String(p.res[4]),
            actions: p.libre
              ? `${p.libre} gratuites`
              : p.action > S.tour
                ? `${Math.ceil((p.action - S.tour) / 10)} s`
                : 'Prêt',
            jouer: boost(p),
            tchat: 'Écrire',
          }
        : {},
    );
    $('annonce').hidden = now > tDire;
    $('bas').hidden = $('actions').hidden = $('res').hidden = !p || !p.vivant || S.phase !== 1;
    {
      const v = !$('bas').hidden || (!!Net.faux && MiniJeux.ouvert);
      $('mini').hidden = !v;
      if (!v) {
        MiniJeux.fermer();
      }
      if (p) {
        set($('boost'), boost(p));
      }
      $('jouer').disabled = MiniJeux.ouvert && !Telephone.actif;
    }
    $('effets').hidden = $('bas').hidden || !p.nb[AUTEL];
    {
      const t = S.temp;
      const v = !$('bas').hidden && t && t.v === moi;
      $('effetT').hidden = !v;
      if (v) {
        set(malusT, `−${Math.round((t.f * R.tempete.malus) / 100)} % de défense`);
      }
    }
    const s = S.phase ? Math.max(0, ((S.tour - S.debut) / 10) | 0) : 0;
    set($('temps'), String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
    $('vit').hidden = $('pause').hidden = !!Net.net;
    set($('vit'), '×' + Net.vitesse);
    set($('pause'), Net.pause ? 'Reprendre' : 'Pause');
    $('moi').hidden = !p;
    // classement
    const tot = S.total();
    const r = S.P.filter((q) => q && q.vivant).sort((a, b) => b.n - a.n);
    const m = p ? r.indexOf(p) : -1;
    const idx = [0, 1, 2, 3, 4];
    if (m > 4) {
      for (const k of [m - 1, m, m + 1]) {
        if (k > 4 && k < r.length) {
          idx.push(k);
        }
      }
    }
    $('classement')
      .querySelector('tbody')
      .replaceChildren(
        ...idx
          .filter((k) => r[k])
          .map((k) => {
            const q = r[k];
            const l = el('tr', (q === p ? 'moi ' : '') + (k > 2 && m !== k ? (k < 5 ? 'ex' : 'vo') : ''));
            const n = el('td');
            const i = el('i');
            i.style.background = coul(q);
            n.append(i, q.nom);
            l.append(
              el('td', '', k + 1),
              n,
              el('td', '', ((q.n / tot) * 100).toFixed(q.n / tot < 0.1 ? 2 : 1).replace('.', ',') + ' %'),
              el('td', '', orDe(q)),
              el('td', '', tr(q.cap || S.max(q))),
            );
            l.onclick = () => {
              const v = noms[q.id];
              if (v) {
                vers(v.X, v.Y, Math.max(cam.z, 2));
              }
            };
            return l;
          }),
      );
    // téléphone : ma place parmi les pays et les joueurs (sans les petites tribus, sauf s'il n'y a qu'elles)
    if (Telephone.actif) {
      const pays = S.P.some((q) => q && q.sorte === 1);
      const l = pays ? r.filter((q) => q.sorte !== 2) : r;
      set($('rangN'), p && p.vivant ? `${l.indexOf(p) + 1}/${l.length}` : `${l.length} pays`);
      set($('rangT'), $('temps').textContent);
    }
    // joueur survolé
    const q = survol && S.P[survol] && S.P[survol].vivant ? S.P[survol] : null;
    const I = $('info');
    I.hidden = !q;
    if (q) {
      const l = [];
      const n = el('b');
      if (q.sorte === 1) {
        const f = el('img');
        f.src = DR[q.ni].url;
        f.alt = '';
        n.append(f);
      }
      n.append(q.nom);
      l.push(
        n,
        el('span', '', q === p ? 'Toi' : q.sorte === 0 ? 'Joueur' : q.sorte === 1 ? 'Pays' : 'Tribu'),
        el('b', '', `${tr(q.tr)} / ${tr(q.cap || S.max(q))}`),
        el('b', 'o', `${orDe(q)} or (+${nb(q.rev * 10 + q.moy)}/s)`),
      );
      if (p && q !== p) {
        if (S.allies(moi, q.id)) {
          const f = p.ally.get(q.id);
          l.push(
            el(
              'b',
              'a',
              f
                ? `Allié, encore ${Math.floor(Math.max(0, f - S.tour) / 600)}:${String(Math.floor(Math.max(0, f - S.tour) / 10) % 60).padStart(2, '0')}`
                : 'Coéquipier',
            ),
          );
        } else if (q.sorte) {
          l.push(
            el(
              'span',
              '',
              q.rel[moi] < -50
                ? 'Te déteste'
                : q.rel[moi] < 0
                  ? 'Méfiant'
                  : q.rel[moi] > 20
                    ? 'Amical'
                    : 'Neutre',
            ),
          );
        }
      }
      if (q.jeux) {
        l.push(el('b', 'a', `Résistance ${boost(q)}`));
      }
      if (q.poison > S.tour) {
        l.push(el('b', 'a', `Empoisonné, encore ${Math.ceil((q.poison - S.tour) / 10)} s`));
      }
      if (S.estTraitre(q)) {
        l.push(el('b', 't', `Traître, encore ${Math.ceil((q.traitre - S.tour) / 10)} s`));
      }
      q.nb.forEach((k, t) => {
        if (k) {
          const e = el('span', 'bt');
          e.append(svg(BAT[t].id), String(k));
          e.title = BAT[t].nom;
          l.push(e);
        }
      });
      const ci = caseA(...souris);
      const rk = ci >= 0 && S.o[ci] === q.id ? S.roc[ci] : 0;
      if (rk) {
        l.push(el('b', '', ['', 'Fer', 'Diamant', 'Netherite'][rk]));
      }
      I.replaceChildren(...l);
    }
    if (!p || !p.vivant || S.phase !== 1) {
      return;
    }
    recharge(p);
    boutique(p);
    const cap = p.cap || S.max(p);
    const g = p.gain || 0;
    set($('gain'), (g < 0 ? '' : '+') + nb(Math.abs(g)) + '/s');
    $('gain').className = p.poison > S.tour ? 'poison' : p.tr > cap * 0.7 ? 'lent' : '';
    if (p.poison > S.tour) {
      set($('gain'), `Poison ${Math.ceil((p.poison - S.tour) / 10)} s`);
    }
    set($('tr'), `${tr(p.tr)} / ${tr(cap)}`);
    $('jauge').firstElementChild.style.width = borne((p.tr / cap) * 100, 0, 100) + '%';
    set($('orT'), orDe(p));
    set($('orS'), '+' + nb(p.rev * 10 + p.moy) + '/s');
    set($('env'), `${$('pct').value} % (${tr((p.tr * $('pct').value) / 100)})`);
    boutons.forEach((b, t) => {
      const k = S.cout(p, t);
      set(b.p, nb(k).replace(',00', '').replace(',0', ''));
      set(b.n, String(t < 6 ? p.nb[t] : t === NAVIRE ? S.nav.filter((n) => n.o === moi).length : ''));
      b.classList.toggle('cher', p.or < k);
    });
    const at = [];
    for (const a of S.att) {
      if (a.fin) {
        continue;
      }
      if (a.f === moi) {
        const d = el('div');
        const x = el('button', '', '×');
        x.title = 'Rappeler les troupes';
        x.onclick = () => Net.ordre(7, a.id);
        d.append(
          svg('epee'),
          el('b', '', tr(a.tr)),
          a.repli ? 'Repli…' : a.to ? S.P[a.to].nom : 'Terres libres',
        );
        if (!a.repli) {
          d.append(x);
        }
        at.push(d);
      }
    }
    for (const b of S.bato) {
      if (b.f === moi) {
        const d = el('div');
        const x = el('button', '', '×');
        x.title = 'Faire demi-tour';
        x.onclick = () => Net.ordre(7, b.id);
        d.append(
          svg('bateau'),
          el('b', '', tr(b.tr)),
          b.retour ? 'Retour…' : b.to ? S.P[b.to].nom : 'Terres libres',
        );
        if (!b.retour) {
          d.append(x);
        }
        at.push(d);
      }
    }
    for (const a of S.att) {
      if (a.to === moi && !a.fin) {
        const d = el('div', 'in');
        d.append(svg('epee'), el('b', '', tr(a.tr)), S.P[a.f].nom);
        at.push(d);
      }
    }
    const A = $('attaques');
    if (!A.matches(':active')) {
      A.replaceChildren(...at);
      for (const s of A.querySelectorAll('svg')) {
        s.style.width = s.style.height = '16px';
      }
    }
  }
  function note(t, cl = '', d = 6000, act) {
    const e = el('div', cl, Telephone.texte(t));
    if (enSonge) {
      e.classList.add('reve');
    }
    if (act) {
      const r = el('div', 'rang');
      for (const [n, f, k] of act) {
        const b = el('button', k || '', n);
        b.onclick = () => {
          f();
          e.remove();
        };
        r.append(b);
      }
      e.append(r);
    }
    $('journal').append(e);
    while ($('journal').children.length > 3) {
      $('journal').firstChild.remove();
    }
    setTimeout(() => e.remove(), d);
    return e;
  }
  /* --- ressources de la mine --- */
  const LINGOT = [
    '....########',
    '...#llllllm#',
    '..#lmmmmmmd#',
    '.#lmmmmmmdd#',
    '##########d#',
    '#mmmmmmmm#d#',
    '#mmmmmmmm##.',
    '#dddddddd#..',
    '##########..',
  ];
  const GEMME = [
    '...######...',
    '..#llmmmd#..',
    '.#llmmmmdd#.',
    '#llmmmmmmdd#',
    '.#mlmmmmdd#.',
    '..#mlmmdd#..',
    '...#mmdd#...',
    '....#dd#....',
    '.....##.....',
  ];
  const TAILLE = [
    '....####....',
    '...#llmm#...',
    '..#llmmmm#..',
    '..#lmmmmd#..',
    '..#lmmmmd#..',
    '..#lmmmmd#..',
    '..#mmmmdd#..',
    '...#mddd#...',
    '....####....',
  ];
  const FIOLE = [
    '....####....',
    '....#ll#....',
    '...##ll##...',
    '..#lmmmmd#..',
    '.#lmmmmmmd#.',
    '.#lmmlmmmd#.',
    '.#mmmmmmdd#.',
    '..#mmmddd#..',
    '...######...',
  ];
  const OBJET = {
    magie: ['Magie', FIOLE, '#f3c8ff', '#b44dff', '#6f1fb8', '#2e0a52'],
    or: ['Or', LINGOT, '#fffb9a', '#ffd23f', '#c98a12', '#6b4708'],
    fer: ['Fer', LINGOT, '#ffffff', '#d6d9de', '#8f959e', '#454b55'],
    diamant: ['Diamant', GEMME, '#d8fffb', '#4aedd9', '#1fa39a', '#0b4f4c'],
    emeraude: ['Émeraude', TAILLE, '#b4ffcc', '#2ee56b', '#12933f', '#07461d'],
    netherite: ['Netherite', LINGOT, '#b7a6ad', '#6f6167', '#4a3f44', '#1b1518'],
  };
  function dessin(k) {
    const [, m, l, c, d, b] = OBJET[k];
    const v = document.createElement('canvas');
    v.width = 12;
    v.height = m.length;
    const x = v.getContext('2d');
    m.forEach((r, j) =>
      [...r].forEach((q, i) => {
        if (q !== '.') {
          x.fillStyle = q === 'l' ? l : q === 'm' ? c : q === 'd' ? d : b;
          x.fillRect(i, j, 1, 1);
        }
      }),
    );
    return v;
  }
  const USAGE = {
    fer: 'petite résistance aux attaques',
    diamant: "résiste un peu mieux qu'un poste de défense, et totalement à la bombe A",
    netherite: 'la meilleure résistance aux attaques, et invulnérable à toutes les bombes',
    emeraude: 'force un pays à devenir ton allié',
    magie: "gagnée avec l'action Magie",
  };
  const resD = RESSOURCES.map(dessin);
  const resN = RESSOURCES.map((k, i) => {
    const e = el('button');
    const b = el('b', '', '0');
    e.type = 'button';
    e.title = `${OBJET[k][0]} : ${USAGE[k]}${R.couche[k] ? `. 1 clic = ${R.couche[k].cases} cases` : ''}`;
    e.setAttribute('aria-pressed', 'false');
    e.append(dessin(k), b);
    e.onclick = () => {
      if (!peut()) {
        return;
      }
      if (k === 'magie') {
        return dire(
          S.P[moi].res[i]
            ? 'Dépense ta magie dans les cases violettes, sous les bâtiments'
            : "Tu n'as pas de magie : utilise l'action Magie",
        );
      }
      if (enduit === i) {
        return choisir(-1);
      }
      if (!S.P[moi].res[i]) {
        return dire(
          `Tu n'as pas ${k === 'emeraude' ? "d'" : 'de '}${OBJET[k][0].toLowerCase()} : mine pour en trouver`,
        );
      }
      choisir(i);
    };
    $('res').append(e);
    return b;
  });
  function choisir(k) {
    if (k >= 0) {
      Testeur.arreter();
      maudire(false);
      poser(-1);
      sel = 0;
      dire(
        k === 2
          ? 'Émeraude : clique sur un pays pour forcer une alliance'
          : `${OBJET[RESSOURCES[k]][0]} : clique sur ton territoire, plusieurs fois pour l'étaler`,
        3200,
      );
    } else if (/ : (clique|touche) sur/.test($('annonce').textContent)) {
      tDire = 0;
    }
    enduit = k;
    resN.forEach((b, i) => {
      b.parentNode.classList.toggle('pris', i === k);
      b.parentNode.setAttribute('aria-pressed', i === k);
    });
  }
  function forcer(to) {
    const q = S.P[to];
    if (!to || to === moi) {
      return dire('Clique sur un pays ennemi');
    }
    if (S.allies(moi, to)) {
      return dire(`${q.nom} est déjà ton allié`);
    }
    Net.ordre(14, to);
    choisir(-1);
  }
  function enduire(i) {
    if (S.o[i] !== moi) {
      return dire('Clique sur ton territoire');
    }
    if (!S.couvrable(moi, enduit, i)) {
      return dire('Tout ce territoire est déjà renforcé');
    }
    Net.ordre(13, enduit, i);
  }
  const chances = (n) =>
    `Niveau ${n + 1} : ` +
    R.filons[n]
      .map(
        ([k, a, b, c]) => `${OBJET[k][0].toLowerCase()} ${a === b ? nb(a) : `${nb(a)} à ${nb(b)}`} (${c} %)`,
      )
      .join(', ');
  function trouve([k, n]) {
    const t =
      OBJET[k][0].toLowerCase() + (n > 1 && k !== 'or' && (k === 'diamant' || k === 'emeraude') ? 's' : '');
    dire(`+${nb(n)} ${t}`, 2600);
    $('annonce').prepend(dessin(k));
    const e = k === 'or' ? $('or') : resN[RESSOURCES.indexOf(k)].parentNode;
    e.classList.remove('plus');
    void e.offsetWidth;
    e.classList.add('plus');
  }
  /* --- étage magie --- */
  const sorts = Array.from({ length: 10 }, (_, i) => {
    const s = SORTS[i];
    if (!s) {
      $('magies').append(el('i'));
      return;
    }
    const e = el('button');
    const t = el('b');
    const p = el('small');
    const h = el('span');
    e.type = 'button';
    h.append(svg(s.icone), t);
    e.t = t;
    e.p = el('span');
    p.append(dessin(s.res === 1 ? 'diamant' : 'magie'), e.p);
    e.append(h, el('small', 'nom', s.nom), p);
    e.onclick = () => {
      if (!peut()) {
        return;
      }
      const m = S.P[moi];
      const c = s.prix(m);
      if (s.bat && m.nb[s.bat]) {
        return S.autel(moi) ? maudire(vise < 0) : dire('Autel maudit encore en construction');
      }
      if (c === undefined) {
        return dire(`${s.nom} : déjà au maximum`);
      }
      if (m.res[s.res ?? 4] < c) {
        return dire(manque(s, m));
      }
      if (s.pays || s.laser) {
        return jeter(i);
      }
      if (s.cible) {
        return viser(true, s.cible, (q) => {
          if ((q.dimFin || 0) > S.tour) {
            return dire(`${q.nom} y est déjà`);
          }
          Net.ordre(16, i, q.id);
        });
      }
      if (s.bat) {
        return poser(pose === s.bat ? -1 : s.bat);
      }
      Net.ordre(16, i);
    };
    $('magies').append(e);
    return e;
  });
  function boutique(p) {
    sorts.forEach((e, i) => {
      if (!e) {
        return;
      }
      const s = SORTS[i];
      const c = s.prix(p);
      set(e.t, s.texte(p));
      const pose_ = s.bat && p.nb[s.bat];
      const pret = pose_ && S.autel(moi);
      set(e.p, pose_ ? (pret ? 'Viser' : '5 s') : c === undefined ? s.fini || 'Max' : c);
      e.classList.toggle('pose', !!pose_);
      e.classList.toggle('pris', (!!s.bat && (pose === s.bat || vise >= 0)) || lance === i);
      e.title = s.info(p);
      e.setAttribute(
        'aria-label',
        `${s.nom} ${s.texte(p)}, ${c === undefined ? 'maximum atteint' : c + (s.res === 1 ? ' diamants' : ' de magie')}`,
      );
      e.classList.toggle('cher', pose_ ? !pret : c === undefined || p.res[s.res ?? 4] < c);
    });
    malediction(p);
  }
  /* --- effets en cours, en bas à droite --- */
  const malusT = el('b');
  {
    const t = el('span');
    t.append(malusT, el('small', '', 'La tempête est sur ton pays'));
    $('effetT').append(svg('tempete'), t);
  }
  {
    const t = el('span');
    t.append(
      el('b', '', `−${R.autelOr} % d'or gagné`),
      el('small', '', 'Effet de ton autel maudit, mine comprise'),
    );
    const b = el('button', '', 'Détruire');
    b.type = 'button';
    b.title = 'Détruit ton autel maudit : tu retrouves tout ton or, la magie dépensée est perdue';
    let sur = 0;
    let h;
    const fin = () => {
      sur = 0;
      b.textContent = 'Détruire';
      b.classList.remove('sur');
    };
    b.onclick = () => {
      if (!peut()) {
        return;
      }
      clearTimeout(h);
      if (sur) {
        fin();
        Net.ordre(18);
      } else {
        sur = 1;
        b.textContent = 'Sûr ?';
        b.classList.add('sur');
        h = setTimeout(fin, 3000);
      }
    };
    $('effets').append(svg('autel'), t, b);
  }
  /* --- autel maudit : on choisit un pays, puis on dépense autant de magie qu'on veut --- */
  let vise = -1; // -1 fermé, 0 choix du pays, sinon numéro du pays
  const paliers = [1, 5, 10, 0].map((n) => {
    const b = el('button');
    b.type = 'button';
    b.t = el('span');
    b.p = el('small');
    b.append(b.t, dessin('magie'), b.p);
    b.onclick = () => {
      if (!peut() || vise < 1) {
        return;
      }
      const m = S.P[moi].res[4];
      const k = n || m;
      if (!k || m < k) {
        return dire('Pas assez de magie');
      }
      Net.ordre(17, vise, k);
    };
    return b;
  });
  const mTitre = el('b');
  const mFin = el('button', '', 'Fermer');
  mFin.type = 'button';
  mFin.onclick = () => maudire(false);
  {
    const r = el('div');
    r.append(...paliers, mFin);
    $('maudit').append(mTitre, r);
  }
  /* --- changer de pays : on clique sur un adversaire et l'échange se fait aussitôt --- */
  let troque = false;
  /* --- sorts qui se visent sur la carte : poison (un pays) et laser (une bande) --- */
  let lance = -1;
  let bandeX = -1; // sort en main, et bande déjà choisie sur téléphone
  function jeter(k) {
    const v = lance !== k;
    Testeur.arreter();
    poser(-1);
    if (enduit >= 0) {
      choisir(-1);
    }
    maudire(false);
    sel = 0;
    if (v) {
      lance = k;
      dire(
        SORTS[k].laser ? 'Rayon laser : clique là où il doit passer' : 'Empoisonner : clique sur un pays',
        4000,
      );
    }
  }
  function viserSort(i) {
    const k = lance;
    const s = SORTS[k];
    const p = S.P[moi];
    const r = s.res ?? 4;
    if (p.res[r] < s.prix(p)) {
      maudire(false);
      return dire(manque(s, p));
    }
    if (s.laser) {
      const X = i % W;
      if (
        (Telephone.actif && Math.abs(X - bandeX) > R.laser.largeur / 2) ||
        (Telephone.actif && bandeX < 0)
      ) {
        bandeX = X;
        return dire('Touche encore la bande rouge pour tirer', 4000);
      }
      Net.ordre(16, k, bandeX >= 0 ? bandeX : X);
      dire('Feu !', 1500);
      return maudire(false);
    }
    const to = S.o[i];
    if (!to) {
      return dire('Clique sur un pays');
    }
    if (to === moi) {
      return dire('Tu ne peux pas empoisonner ton propre pays');
    }
    if (S.allies(moi, to)) {
      return dire(`${S.P[to].nom} est ton allié`);
    }
    if (!S.empoisonnable(moi, to)) {
      return dire(`${S.P[to].nom} est déjà empoisonné`);
    }
    Net.ordre(16, k, to);
    maudire(false);
  }
  const manque = (s, p) =>
    s.res === 1
      ? `Il te faut ${s.prix(p)} diamants, tu en as ${p.res[1]}`
      : `Il te faut ${s.prix(p)} de magie, tu en as ${p.res[4]}`;
  function troquer(v) {
    if (v) {
      Testeur.arreter();
      poser(-1);
      if (enduit >= 0) {
        choisir(-1);
      }
      maudire(false);
      sel = 0;
      troque = true;
      dire('Changer de pays : clique sur le pays que tu veux', 4000);
    } else {
      troque = false;
    }
    tHud = 0;
  }
  function proposer(to) {
    if (!to) {
      return dire('Clique sur un pays');
    }
    if (to === moi) {
      return dire("C'est déjà ton pays");
    }
    if (S.allies(moi, to)) {
      return dire(`${S.P[to].nom} est ton allié`);
    }
    troquer(false);
    const p = S.P[moi];
    if (!S.echangeable(moi, to)) {
      return dire('Échange impossible');
    }
    if (p.or < R.echange) {
      return dire("Pas assez d'or");
    }
    if (S.tour < p.action) {
      return dire('Attends la fin du temps de recharge');
    }
    Net.ordre(19, to);
  }
  function maudire(v) {
    lance = bandeX = -1;
    troque = false;
    if (v) {
      Testeur.arreter();
      poser(-1);
      if (enduit >= 0) {
        choisir(-1);
      }
      sel = 0;
      vise = 0;
      dire('Autel maudit : clique sur un pays', 3200);
    } else {
      vise = -1;
    }
    $('maudit').hidden = vise < 0;
    boite.classList.toggle('monte', vise >= 0);
    tHud = 0;
  }
  function cibler(to) {
    if (!to) {
      return dire('Clique sur un pays');
    }
    if (to === moi) {
      return dire('Tu ne peux pas maudire ton propre pays');
    }
    if (S.allies(moi, to)) {
      return dire(`${S.P[to].nom} est ton allié`);
    }
    vise = to;
    tHud = 0;
  }
  function malediction(p) {
    if (vise < 0) {
      return;
    }
    if (!S.autel(moi)) {
      return maudire(false);
    }
    if (vise && !S.maudissable(moi, vise)) {
      vise = 0;
    }
    const q = S.P[vise];
    const K = R.malediction;
    const m = p.res[4];
    const reste = q ? S.quota(q) : 0;
    const tout = Math.min(m, Math.ceil(reste / K));
    const mini = q ? Math.ceil(((q.cap || S.max(q)) * R.mauditMin) / 100) : 0;
    $('maudit').hidden = false;
    set(
      mTitre,
      q
        ? reste
          ? `Maudire ${q.nom} : ${tr(q.tr)} troupes, minimum ${tr(mini)}`
          : `${q.nom} est déjà au minimum : ${R.mauditMin} % de son maximum (${tr(mini)})`
        : 'Clique sur le pays à maudire',
    );
    paliers.forEach((b, i) => {
      const n = [1, 5, 10, tout][i];
      set(
        b.t,
        `${i === 3 ? 'Tout ' : ''}−${tr(i === 3 ? Math.min(n * K, reste) : n * K).replace(/,0+(?=\D)/, '')}`,
      );
      set(b.p, n);
      b.setAttribute('aria-label', `Tuer ${tr(n * K)} troupes pour ${n} de magie`);
      b.disabled = !q || !n || n > tout;
    });
  }
  /* --- panneau Actions --- */
  const petit = () => innerWidth < 900;
  let ouvert = (Net.garde('cq-actions') || (petit() ? '0' : '1')) === '1';
  const cases = ACTIONS.map((a, i) => {
    const b = el('button', a ? '' : 'vide');
    b.type = 'button';
    if (a) {
      b.title = a.info || '';
      if (IC[a.icone]) {
        b.append(svg(a.icone));
      }
      b.append(el('span', '', a.nom));
      b.append(el('small', a.prix ? 'prix' : 'niv'));
    } else {
      b.append(el('span', '', 'Vide'));
    }
    b.onclick = () => {
      if (!peut()) {
        return;
      }
      if (S.tour < S.P[moi].action && !(S.P[moi].libre && !(a && a.cher))) {
        return dire('Attends la fin du temps de recharge');
      }
      if (a && a.pays) {
        return troquer(!troque);
      }
      if (a && a.prix) {
        return Net.ordre(10, i);
      }
      if (a && a.cible) {
        return viser(true);
      }
      Net.ordre(10, i);
      if (!a) {
        dire("Case vide : pas encore d'effet");
      }
    };
    $('cases').append(b);
    return b;
  });
  // Screamer : on choisit un vrai joueur, encore en vie et connecté
  const effrayables = () =>
    S.P.filter((q) => q && q.sorte === 0 && q.vivant && !q.absent && (q.id !== moi || q.testeur));
  function viser(v, titre = 'À qui faire peur ?', agir = (q) => Net.ordre(15, q.id)) {
    const l = v && moi && S ? effrayables() : [];
    if (v && !l.length) {
      dire('Aucun autre vrai joueur à viser');
      v = false;
    }
    if (v && Telephone.actif) {
      Telephone.ouvrir('actions');
    } else if (v && !ouvert) {
      tiroir(true);
    }
    $('cibles').hidden = !v;
    $('cases').hidden = !!v;
    if (!v) {
      return;
    }
    const non = el('button', '', 'Annuler');
    non.type = 'button';
    non.onclick = () => viser(false);
    $('cibles').replaceChildren(
      el('b', '', titre),
      ...l.map((q) => {
        const b = el('button');
        const i = el('i');
        b.type = 'button';
        i.style.background = coul(q);
        b.append(i, q.id === moi ? 'Moi (essai)' : q.nom);
        b.onclick = () => {
          viser(false);
          if (peut()) {
            agir(q);
          }
        };
        return b;
      }),
      non,
    );
    $('cibles').children[1].focus({ preventScroll: true });
  }
  function tiroir(v) {
    ouvert = v;
    $('actions').classList.toggle('ferme', !v);
    $('tiroir').replaceChildren(svg(v ? 'droite' : 'gauche'));
    $('tiroir').setAttribute('aria-expanded', v);
    $('tiroir').setAttribute('aria-label', v ? 'Fermer les actions' : 'Ouvrir les actions');
    $('apan').inert = !v && !Telephone.actif;
  }
  $('tiroir').onclick = () => {
    if (Telephone.actif) {
      return Telephone.basculer('actions');
    }
    tiroir(!ouvert);
    Net.garde('cq-actions', ouvert ? '1' : '0');
  };
  tiroir(ouvert);
  function recharge(p) {
    p.res.forEach((n, i) => set(resN[i], n));
    if (enduit >= 0 && !p.res[enduit]) {
      choisir(-1);
    }
    const att = Math.max(0, p.action - S.tour);
    const r = p.libre ? 0 : att;
    set(
      $('aetat'),
      p.libre
        ? `${p.libre} action${p.libre > 1 ? 's' : ''} gratuite${p.libre > 1 ? 's' : ''}`
        : r
          ? `Encore ${Math.ceil(r / 10)} s`
          : 'Prêt',
    );
    $('actions').classList.toggle('attend', r > 0);
    $('ajauge').firstElementChild.style.width = (1 - r / attente(p)) * 100 + '%';
    cases.forEach((b, i) => {
      const a = ACTIONS[i];
      if (a && a.cible) {
        const g = p.testeur || p.libre || p.res[1] >= R.screamer;
        b.disabled = r > 0 || !g;
        set(
          b.lastChild,
          p.testeur || p.libre || !R.screamer
            ? 'Gratuit'
            : `${R.screamer} diamant${R.screamer > 1 ? 's' : ''}`,
        );
        b.title = g ? a.info : `Il te faut ${R.screamer} diamant : mine pour en trouver`;
        return;
      }
      if (!a || !a.prix) {
        b.disabled = r > 0;
        if (a && a.detail) {
          set(b.lastChild, a.detail(p));
        } else if (a) {
          set(b.lastChild, `Niveau ${p.mine + 1}`);
          b.title = chances(p.mine);
        }
        return;
      }
      const c = a.prix(p);
      const g = p.libre && !a.cher && !a.pays;
      b.disabled = c === undefined || (!g && (att > 0 || p.or < c));
      set(b.lastChild, c === undefined ? a.fini || 'Niveau max' : g ? 'Gratuit' : nb(c).replace(',0', ''));
      b.classList.toggle('choix', !!a.pays && troque);
      b.title =
        a.info && a.nom !== 'Améliorer la mine'
          ? a.info
          : c === undefined
            ? 'La mine est au niveau maximum'
            : chances(p.mine + 1);
    });
  }
  /* --- écran de mort --- */
  // Revenir en fantôme : sur l'écran de mort, et en bas de l'écran quand on regarde la suite
  const revenants = ['mfantome', 'fantome'].map((i) => {
    const b = $(i);
    const t = el('span');
    const s = el('small');
    b.append(svg('fantome'), t, s);
    t.textContent = 'Revenir en fantôme';
    b.onclick = () => {
      if (moi && S.peutRevenir(S.P[moi])) {
        Net.ordre(22);
      }
    };
    return { b, s };
  });
  function hanter(p) {
    const v = Net.mode === 'jeu' && !Net.faux && !Net.rattrape && !!p && !p.vivant && S.peutRevenir(p);
    const r = v ? Math.ceil((R.fantome.limite - (S.tour - S.debut)) / 10) : 0;
    for (const { b, s } of revenants) {
      b.hidden = !v || (b.id === 'fantome' && !$('mort').hidden);
      if (v) {
        set(s, `dans un petit pays au hasard, encore ${(r / 60) | 0}:${String(r % 60).padStart(2, '0')}`);
      }
    }
  }
  let bilan = '';
  function mourir() {
    const s = Math.max(0, ((S.tour - S.debut) / 10) | 0);
    const t = `${(s / 60) | 0}min ${s % 60}s`;
    const r = `#${S.P.filter((q) => q && q.vivant && q.id !== moi).length + 1}/${S.P.length - 1}`;
    $('mtemps').replaceChildren(svg('sablier'), t);
    $('mrang').replaceChildren(svg('barres'), r);
    $('mpart').replaceChildren(svg('partage'));
    bilan =
      `J'ai survécu ${t} (${r}) dans OPEN ~what? ` +
      (window.claude ? 'https://jpimag.github.io/conquete-entre-amis/' : location.href.split('#')[0]);
    fermer();
    $('mort').hidden = false;
    hanter(S.P[moi]);
    ($('mfantome').hidden ? $('mvoir') : $('mfantome')).focus();
  }
  $('mvoir').onclick = () => ($('mort').hidden = true);
  $('mquit').onclick = () => {
    $('mort').hidden = true;
    Net.sortir();
  };
  $('mpart').onclick = async () => {
    try {
      await navigator.clipboard.writeText(bilan);
      $('mpart').replaceChildren(svg('ok'));
      setTimeout(() => $('mpart').replaceChildren(svg('partage')), 2000);
    } catch {
      prompt('Copie ce texte :', bilan);
    }
  };
  /* --- tchat --- */
  const boite = $('tchat');
  // Le nom d'un vrai joueur est entouré de \u0001 pour s'afficher en violet
  const violet = (n) => `\u0001${n.replaceAll('\u0001', '')}\u0001`;
  function ligne(parts, cl = '') {
    const e = el('div', cl);
    if (enSonge) {
      e.classList.add('reve');
    }
    for (const x of [].concat(parts)) {
      if (typeof x === 'string') {
        x.split('\u0001').forEach((s, i) => {
          if (s) {
            e.append(i % 2 ? el('span', 'violet', s) : s);
          }
        });
      } else {
        e.append(x);
      }
    }
    $('tlignes').append(e);
    while ($('tlignes').children.length > 80) {
      $('tlignes').firstChild.remove();
    }
    setTimeout(() => e.classList.add('vieux'), 10000);
    $('tlignes').scrollTop = 1e6;
  }
  function ecrire(v) {
    boite.classList.toggle('ouvert', v);
    $('tform').hidden = !v;
    if (v) {
      $('tmsg').focus();
    } else {
      $('tmsg').value = '';
      $('tmsg').blur();
    }
    $('tlignes').scrollTop = 1e6;
  }
  $('btchat').onclick = () => ecrire($('tform').hidden);
  $('tform').onsubmit = (e) => {
    e.preventDefault();
    Net.parler($('tmsg').value);
    ecrire(false);
  };
  $('tmsg').onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      ecrire(false);
    }
  };
  Net.tchat = (n, t) => ligne(`<${violet(n)}> ${t.replaceAll('\u0001', '')}`);
  const vuTest = new Map(); // les autres joueurs voient ce que fait le testeur, au plus une ligne par outil toutes les 20 s
  const NOMOUTIL = [
    '',
    'terres',
    'troupes',
    'or',
    'minerais',
    'magie',
    'mine',
    'résistance',
    'invincible',
    'chantiers',
    'alliance',
    'attaque',
    'échange',
    'élimination',
    'pinceau',
    'bombe',
    'tempête déplacée',
    'force de la tempête',
    'tempête immobile',
    'tempête géante',
    'chrono',
    'règne du Roi',
    'bots gelés ou dégelés',
    'carte nettoyée',
  ];
  function raconter(e, m, P) {
    const N = (i) => (P[i].sorte === 0 ? violet(P[i].nom) : P[i].nom);
    const h = (i) => i && P[i].sorte === 0;
    const gros = (i) => P[i].sorte !== 2;
    if (e.t === 'debut') {
      for (const p of P) {
        if (p && p.sorte === 0) {
          ligne(`${violet(p.nom)} a rejoint la partie`, 'jaune');
        }
      }
      for (const p of P) {
        if (p && p.testeur) {
          ligne(`${violet(p.nom)} est en mode testeur : or illimité, actions sans attente`, 'gris');
        }
      }
    } else if (e.t === 'mort' && gros(e.a)) {
      const a = N(e.a);
      const k = e.p ? N(e.p) : '';
      ligne(
        (!k
          ? `${a} est mort(e)`
          : e.c === 'siege'
            ? `${a} a suffoqué, encerclé(e) par ${k}`
            : e.c === 'laser'
              ? e.p === e.a
                ? `${a} s'est rasé tout seul avec son laser`
                : `${a} a été rasé(e) de la carte par le laser de ${k}`
              : e.c === 'bombe'
                ? e.p === e.a
                  ? `${a} s'est fait exploser`
                  : `${a} a été réduit(e) en cendres par ${k}`
                : `${a} est mort(e), éradiqué(e) par ${k}`) + (e.p === m && e.or ? ` (+${nb(e.or)} or)` : ''),
      );
    } else if (e.t === 'action' && e.r && e.r[0] === 'netherite') {
      ligne([`${N(e.p)} a trouvé de la `, el('span', 'violet', '[Netherite]'), ' !']);
    } else if (e.t === 'bati' && e.type === AUTEL) {
      ligne([`${N(e.p)} a construit un `, el('span', 'violet', '[Autel maudit]')]);
    } else if (e.t === 'poison' && (gros(e.to) || h(e.p))) {
      ligne([`${N(e.p)} a empoisonné ${N(e.to)} : `, el('span', 'vert', '[Poison]')]);
    } else if (e.t === 'laser') {
      ligne([`${N(e.p)} a tiré le `, el('span', 'violet', '[Rayon laser]')]);
    } else if (e.t === 'retour') {
      ligne([
        `${N(e.p)} a envoyé ${e.p === e.to ? 'son propre esprit' : N(e.to)} dans la `,
        el('span', 'violet', '[Deuxième dimension]'),
      ]);
    } else if (e.t === 'test') {
      if (!Net.net || e.p === m || S.tour < (vuTest.get(e.x) || 0)) {
        return;
      }
      vuTest.set(e.x, S.tour + 200);
      const c = e.y > 0 && e.y < P.length && e.x <= OUTIL.TUER ? P[e.y].nom : '';
      ligne(`[Test] ${N(e.p)} : ${NOMOUTIL[e.x]}${c ? ` (${c})` : ''}`, 'gris');
    } else if (e.t === 'roi') {
      ligne([
        `${N(e.p)} est couronné : `,
        el('span', 'violet', "[Roi d'Europe]"),
        " Tous les bots l'attaquent !",
      ]);
    } else if (e.t === 'chute') {
      ligne(`${N(e.p)} a perdu sa couronne`);
    } else if (e.t === 'fantome') {
      ligne([`${N(e.p)} revient en fantôme et prend possession de : `, el('span', 'violet', `[${N(e.q)}]`)]);
    } else if (e.t === 'echange') {
      ligne([
        `${N(e.p)} a échangé son territoire avec ${N(e.to)} : `,
        el('span', 'violet', '[Changement de pays]'),
      ]);
    } else if (e.t === 'ravage' && h(e.p)) {
      ligne(`La tempête a détruit un bâtiment de ${N(e.p)} : ${BAT[e.type].nom}`);
    } else if (e.t === 'sort' && SORTS[e.x].icone === 'tempete') {
      ligne([`${N(e.p)} a rendu la tempête `, el('span', 'violet', '[Géante]')]);
    } else if (e.t === 'casse') {
      ligne([`${N(e.p)} a détruit son `, el('span', 'violet', '[Autel maudit]')]);
      if (e.p === m) {
        dire('Autel maudit détruit : tu gagnes de nouveau tout ton or', 3500);
      }
    } else if (e.t === 'screamer') {
      ligne(
        e.a === e.b
          ? `${N(e.a)} s'est fait peur tout seul avec ${MONSTRES[e.k]}`
          : `${N(e.b)} a eu la peur de sa vie : ${MONSTRES[e.k]} envoyé par ${N(e.a)}`,
      );
    } else if (e.t === 'trahison' && gros(e.a) && gros(e.b)) {
      ligne(
        e.juste
          ? `${N(e.a)} a rompu avec le traître ${N(e.b)}`
          : `${N(e.a)} a poignardé ${N(e.b)} dans le dos`,
      );
    } else if (e.t === 'allies' && e.force) {
      ligne([`${N(e.a)} a forcé ${N(e.b)} à devenir son allié avec une `, el('span', 'vert', '[Émeraude]')]);
    } else if (e.t === 'allies' && (h(e.a) || h(e.b))) {
      ligne(`${N(e.a)} et ${N(e.b)} sont maintenant alliés`);
    } else if (e.t === 'fini' && (h(e.a) || h(e.b))) {
      ligne(`L'alliance entre ${N(e.a)} et ${N(e.b)} est terminée`);
    } else if (e.t === 'coule' && (h(e.p) || h(e.to))) {
      ligne(`Les troupes de ${N(e.to)} se sont noyées sous les tirs de ${N(e.p)}`);
    } else if (e.t === 'missile' && (e.type >= HYDRO || h(e.p) || h(e.to))) {
      ligne(`${N(e.p)} a lancé : ${BAT[e.type].nom}${e.to ? ' sur ' + N(e.to) : ''}`);
    } else if (e.t === 'refus' && e.a === m) {
      ligne(`${N(e.b)} refuse ton alliance`, 'gris');
    } else if (e.t === 'don' && (e.a === m || e.b === m)) {
      const q = e.k === 8 ? tr(e.n) + ' troupes' : nb(e.n) + ' or';
      ligne(e.b === m ? `${N(e.a)} t'a donné ${q}` : `Tu as donné ${q} à ${N(e.b)}`, 'gris');
    } else if (e.t === 'absent') {
      ligne(e.x ? `${N(e.p)} a quitté la partie` : `${N(e.p)} a rejoint la partie`, 'jaune');
    } else if (e.t === 'fin' && S.gagnant) {
      ligne([`${N(S.gagnant)} a obtenu le progrès `, el('span', 'violet', "[Maître de l'Europe]")]);
    }
  }
  // Les malédictions qui se suivent sont regroupées en une seule ligne
  const cumul = new Map();
  function maudits(e, m, P) {
    const k = e.p + '>' + e.to;
    const o = cumul.get(k) || { tr: 0 };
    o.tr += e.tr;
    clearTimeout(o.t);
    o.t = setTimeout(() => {
      cumul.delete(k);
      if (P[e.to].sorte !== 2) {
        const N = (i) => (P[i].sorte === 0 ? violet(P[i].nom) : P[i].nom);
        ligne(`${N(e.p)} a maudit ${N(e.to)} : ${tr(o.tr)} troupes en moins`);
      }
      if (e.to === m) {
        note(`${P[e.p].nom} te maudit : tu perds ${tr(o.tr)} troupes !`, 'mal', 7000);
      }
    }, 1200);
    cumul.set(k, o);
  }
  const bateauVu = 0;
  /* --- deuxième dimension : la victime voit une copie de la partie où tout le monde l'attaque.
   Ses ordres vont dans la copie, la vraie partie continue sans elle et ses nouvelles attendent le retour --- */
  let enSonge = false;
  let retard = [];
  let blanchit = false;
  function partir() {
    if (Net.faux) {
      return;
    }
    const F = Net.S.copie();
    F.cauchemar(Net.siege);
    Net.fauxOrdres = [];
    Net.finFaux = Net.S.tour + R.dimension.duree;
    Net.faux = F;
    retard = [];
    blanchit = false;
    adopter(F);
    const l = F.ev;
    F.ev = [];
    Net.songer(l);
  }
  function blanchir() {
    if (blanchit) {
      return;
    }
    blanchit = true;
    $('blanc').classList.add('on');
    const F = Net.faux;
    setTimeout(() => {
      if (Net.faux === F) {
        revenir();
      }
      setTimeout(() => $('blanc').classList.remove('on'), 450);
    }, 450);
  }
  function revenir() {
    Net.faux = null;
    blanchit = false;
    for (const e of document.querySelectorAll('.reve')) {
      e.remove();
    }
    fx.length = 0;
    $('annonce').hidden = true;
    tDire = 0;
    const l = retard;
    retard = [];
    if (Net.S && Net.mode === 'jeu') {
      adopter(Net.S);
      evenements(l);
    }
  }
  Net.songer = (evs) => {
    if (!Net.faux) {
      return;
    }
    const m = Net.siege;
    enSonge = true;
    try {
      evenements(
        evs.filter(
          (e) =>
            !(
              (e.t === 'mort' && e.a === m) ||
              e.t === 'retour' ||
              e.t === 'fin' ||
              e.t === 'maudit' ||
              (e.t === 'screamer' && e.a !== m)
            ),
        ),
      );
    } finally {
      enSonge = false;
    }
    if (Net.S.tour >= Net.finFaux || evs.some((e) => e.t === 'mort' && e.a === m)) {
      blanchir();
    }
  };
  Net.evts = (evs) => {
    if (!Net.faux) {
      return S === Net.S && evenements(evs);
    }
    const m = Net.siege;
    if (evs.some((e) => e.t === 'mort' && e.a === m)) {
      retard.push(...evs);
      return revenir();
    }
    for (const e of evs) {
      if (e.t === 'screamer' && e.b === m) {
        Screamer.jouer(e.k);
      }
    }
    retard.push(...evs.map((e) => (e.t === 'screamer' ? { ...e, vu: 1 } : e)));
  };
  function evenements(evs) {
    if (!S) {
      return;
    }
    const m = Net.siege;
    const P = S.P;
    const N = (i) => P[i].nom;
    for (const e of evs) {
      raconter(e, m, P);
      if (e.t === 'boum') {
        fx.push({ c: e.c, r: e.r, t: performance.now(), d: 900, q: '#ffb347' });
        continue;
      }
      if (e.t === 'tir' || e.t === 'coule') {
        fx.push({ a: e.a, c: e.c, t: performance.now(), d: 400, r: e.t === 'coule' ? 2 : 1, q: '#ffb347' });
      }
      if (e.t === 'maudit') {
        const l = noms[e.to];
        if (l) {
          const c = borne(Math.floor(l.y), 0, H - 1) * W + borne(Math.floor(l.x), 0, W - 1);
          fx.push(
            { c, r: 7, t: performance.now(), d: 900, q: '#a04dff' },
            { c, t: performance.now(), d: 1500, x: '−' + tr(e.tr), k: '#e2b8ff' },
          );
        }
        maudits(e, m, P);
      }
      if (e.t === 'echange') {
        noms[e.p] = noms[e.to] = null;
        if (m && (e.p === m || e.to === m)) {
          const b = P[m].bb;
          vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(cam.z, 2.5));
          if (e.to === m) {
            note(`${N(e.p)} a échangé son territoire avec le tien ! Voici ton nouveau pays.`, 'mal', 10000);
          } else {
            dire(`Tu as pris la place de ${N(e.to)} !`, 4000);
          }
        }
      }
      if (e.t === 'roi') {
        const d = duree(S.regne() / 10);
        const mien = m && S.estRoi(m);
        note(
          mien
            ? `Tu es le Roi ! Garde ta couronne ${d} pour gagner. Tous les bots se retournent contre toi.`
            : `${N(e.p)} est le Roi ! Il reste ${d} pour l'arrêter.`,
          mien ? 'bon' : 'mal',
          9000,
        );
      }
      if (e.t === 'poison' && e.to === m) {
        note(
          `${N(e.p)} t'empoisonne : tu ne gagnes plus de troupes pendant ${R.poison.duree / 10} s !`,
          'mal',
          9000,
        );
      } else if (e.t === 'poison' && e.p === m) {
        dire(`${N(e.to)} est empoisonné pendant ${R.poison.duree / 10} s`, 3000);
      }
      if (e.t === 'laser' && e.p !== m) {
        note(`${N(e.p)} tire un rayon laser !`, 'mal', 6000);
      }
      if (e.t === 'rase') {
        rayons.push({ x: e.x, t: performance.now() });
      }
      if (e.t === 'chute') {
        note(
          e.p === m
            ? 'Tu as perdu ta couronne ! Reprends 70 % des terres.'
            : `${N(e.p)} a perdu sa couronne.`,
          e.p === m ? 'mal' : 'bon',
          7000,
        );
      }
      if (e.t === 'fantome') {
        noms[e.p] = noms[e.q] = null;
        if (e.p === m) {
          $('mort').hidden = true;
          const b = P[m].bb;
          vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(cam.z, 3));
          dire(`Te revoilà ! ${N(e.q)}, c'est toi maintenant`, 4000);
          note(
            `Tu as ${R.fantome.gratuites} actions gratuites et sans attente dans le panneau Actions.`,
            'bon',
            12000,
          );
        }
      }
      if (e.t === 'jeu' && e.p === m) {
        dire(`Bravo ! Résistance ${boost(S.P[m])}`, 2500);
      }
      if (e.t === 'epuise' && e.p === m) {
        dire('Il reste des traces : envoie plus de troupes');
      }
      if (e.t === 'ravage') {
        fx.push({ c: e.c, r: 4, t: performance.now(), d: 900, q: '#cfd8e6' });
        if (e.p === m) {
          note(`La tempête a détruit ton bâtiment : ${BAT[e.type].nom}.`, 'mal', 7000);
        }
      }
      if (e.t === 'abattu') {
        fx.push({ c: e.c, r: 4, t: performance.now(), d: 700, q: '#9be7ff' });
      }
      if (e.t === 'capture' && e.p === m) {
        fx.push({ c: e.c, t: performance.now(), d: 1200, x: '+' + nb(e.or) });
      }
      if (e.t === 'debut') {
        viser(false);
        maudire(false);
        Screamer.charger();
        dire("C'est parti ! Clique autour de toi pour t'étendre.", 3500);
        if (m) {
          const d = P[m].depart;
          vers(d % W, (d / W) | 0, Math.max(cam.z, lw < 600 ? 5 : 7));
        }
      }
      if (e.t === 'trahison' && (e.a === m || e.b === m)) {
        note(
          e.juste
            ? `${N(e.a)} a rompu avec un traître : pas de pénalité.`
            : e.a === m
              ? `Tu as trahi ${N(e.b)} : défense divisée par 2 pendant ${e.s} s, et les bots se méfient de toi.`
              : `${N(e.a)} a trahi ${e.b === m ? 'ton alliance' : N(e.b)} ! Il est affaibli pendant ${e.s} s.`,
          'mal',
          9000,
        );
      }
      if (e.t === 'missile' && e.p !== m && (e.to === m || e.type >= HYDRO)) {
        note(
          `${N(e.p)} lance : ${BAT[e.type].nom}${e.to ? ' sur ' + (e.to === m ? 'toi' : N(e.to)) : ''} !`,
          'mal',
          8000,
        );
      }
      if (!m) {
        continue;
      }
      if (e.t === 'demande' && e.b === m) {
        const t = S.tour + R.demande;
        note(
          `${N(e.a)} te propose une alliance (${tr(P[e.a].tr)} troupes).`,
          '',
          ((t - S.tour) * 100) / Net.vitesse,
          [
            ['Accepter', () => Net.ordre(5, e.a, 1), 'fort'],
            ['Refuser', () => Net.ordre(5, e.a, 0)],
          ],
        );
      } else if ((e.t === 'bientot' && (e.a === m || e.b === m)) || (e.t === 'renouv' && e.b === m)) {
        const a = e.a === m ? e.b : e.a;
        note(
          e.t === 'renouv'
            ? `${N(a)} veut prolonger votre alliance.`
            : `Ton alliance avec ${N(a)} finit dans 30 s.`,
          '',
          14000,
          [['Prolonger', () => Net.ordre(4, a), 'fort']],
        );
      } else if (e.t === 'allies' && e.force && e.b === m) {
        note(
          `${N(e.a)} t'impose une alliance de 5 minutes avec une émeraude. Tu peux trahir, mais ta défense sera divisée par 2.`,
          'mal',
          10000,
        );
      } else if (e.t === 'bateau' && e.to === m) {
        note(`${N(e.f)} débarque chez toi avec ${tr(e.tr)} troupes !`, 'mal');
      } else if (e.t === 'attaque' && e.to === m && e.tr > P[m].tr * 0.25 && P[e.f].sorte !== 2) {
        note(`${N(e.f)} t'attaque avec ${tr(e.tr)} troupes !`, 'mal');
      } else if (e.t === 'action' && e.p === m && e.r) {
        trouve(e.r);
      } else if (e.t === 'action' && e.p === m && ACTIONS[e.x] && ACTIONS[e.x].fini) {
        dire("Or ×2 : tu gagnes deux fois plus d'or, pour toute la partie", 3500);
      } else if (e.t === 'sort' && e.p === m) {
        dire(SORTS[e.x].fait(P[m]), 2800);
      } else if (e.t === 'screamer' && e.b === m) {
        if (!e.vu) {
          Screamer.jouer(e.k);
        }
      } else if (e.t === 'dimension') {
        if (e.to === m && !enSonge) {
          partir();
        } else if (e.p === m) {
          dire(`${N(e.to)} est dans la deuxième dimension pendant ${R.dimension.duree / 10} s`, 4000);
        }
      } else if (e.t === 'retour' && e.to === m) {
        note(
          `Tout était faux ! ${e.p === m ? "Tu t'es envoyé" : N(e.p) + " t'a envoyé"} dans la deuxième dimension.`,
          '',
          9000,
        );
      } else if (e.t === 'screamer' && e.a === m) {
        dire(`${MONSTRES[e.k]} saute au visage de ${N(e.b)} !`, 2600);
      } else if (e.t === 'mort' && e.a === m) {
        mourir();
      } else if (e.t === 'abattu' && (e.p === m || e.to === m)) {
        note(
          e.to === m ? `Ton antimissile a abattu le missile de ${N(e.p)}.` : 'Ton missile a été abattu.',
          e.to === m ? 'bon' : 'mal',
        );
      } else if (e.t === 'coule' && e.to === m) {
        note(`${N(e.p)} a coulé ton débarquement.`, 'mal');
      } else if (e.t === 'commerce' && (e.p === m || e.to === m)) {
        const s = S.bat.find((s) => s.o === m && s.type === PORT);
        if (s) {
          fx.push({ c: s.c, t: performance.now(), d: 1200, x: '+' + nb(e.p === m ? e.or : e.or2) });
        }
      } else if (e.t === 'train' && e.p === m) {
        fx.push({ c: e.c, t: performance.now(), d: 1200, x: '+' + nb(e.or) });
      }
    }
  }

  /* --- commandes --- */
  const pct = () => +$('pct').value;
  const peut = () => moi && S.P[moi].vivant && S.phase === 1 && S === vueS() && !Net.rattrape;
  function frapper(i) {
    const to = S.o[i];
    if (!S.terre[i]) {
      return dire("C'est de l'eau : vise une terre");
    }
    if (to === moi) {
      return;
    }
    if (!to && S.radio[i] && S.traces(moi, i).length) {
      Net.ordre(20, pct(), i);
      return dire('Ton armée nettoie toutes les traces');
    }
    if (to && S.allies(moi, to)) {
      return dire(`${S.P[to].nom} est ton allié`);
    }
    if (S.touche(moi, to) && (to || pres(i))) {
      return Net.ordre(1, to, pct(), i);
    }
    naviguer(i);
  }
  // terre libre reliée à moi ?
  const pres = (i) => {
    const t = [i];
    const v = new Set(t);
    for (let k = 0; k < t.length && k < 9000; k++) {
      const n = t[k];
      const x = n % W;
      for (const j of [x ? n - 1 : -1, x < W - 1 ? n + 1 : -1, n - W, n + W]) {
        if (j >= 0 && j < NC && !v.has(j)) {
          if (S.o[j] === moi) {
            return true;
          }
          if (S.terre[j] && !S.o[j]) {
            v.add(j);
            t.push(j);
          }
        }
      }
    }
    return t.length >= 9000;
  };
  function naviguer(i) {
    const r = S.trajet(moi, i);
    if (typeof r === 'string') {
      return dire(
        {
          max: `${R.bateaux} débarquements au maximum`,
          loin: 'Pas de côte assez proche de ce point',
          mer: 'Aucun passage par la mer',
          allie: "C'est ton allié",
        }[r] || 'Impossible',
      );
    }
    Net.ordre(2, i, pct());
    dire('Débarquement en route');
  }
  Testeur.init({
    Net,
    S: () => S,
    moi: () => moi,
    dire,
    garde: Net.garde,
    libre() {
      poser(-1);
      if (enduit >= 0) {
        choisir(-1);
      }
      maudire(false);
      sel = 0;
    },
  });
  function clic(x, y) {
    fermer();
    const i = caseA(x, y);
    if (i < 0 || !moi || Net.rattrape) {
      return;
    }
    survol = S.o[i];
    tVu = performance.now();
    if (S.phase === 1 && S === vueS() && Testeur.clic(i)) {
      return;
    }
    if (S.phase === 0) {
      if (!S.terre[i]) {
        return dire('Choisis une terre');
      }
      if (S.o[i] && S.o[i] !== moi) {
        return dire('Cette place est prise');
      }
      return Net.ordre(0, i);
    }
    if (!peut()) {
      return;
    }
    if (troque) {
      return proposer(S.o[i]);
    }
    if (lance >= 0) {
      return viserSort(i);
    }
    if (vise >= 0) {
      return cibler(S.o[i]);
    }
    if (enduit >= 0) {
      return enduit === 2 ? forcer(S.o[i]) : enduire(i);
    }
    if (pose >= 0) {
      const v = S.placer(S.P[moi], pose, i);
      if (v.non) {
        return dire(v.non);
      }
      if (pose === AUTEL) {
        if (S.P[moi].res[4] < prixMagie(R.autel)) {
          return dire('Pas assez de magie');
        }
        Net.ordre(
          16,
          SORTS.findIndex((s) => s.bat === AUTEL),
          i,
        );
        dire('Autel maudit en construction : prêt dans 5 s', 3000);
        return poser(-1);
      }
      if (S.P[moi].or < S.cout(S.P[moi], pose)) {
        return dire("Pas assez d'or");
      }
      Net.ordre(3, pose, i);
      if (!maj) {
        poser(-1);
      }
      return;
    }
    const n = S.nav.find((n) => n.o === moi && Math.hypot(ex(n.c) - x, ey(n.c) - y) < 18);
    if (n) {
      sel = sel === n.id ? 0 : n.id;
      return dire(sel ? 'Navire choisi : clique en mer pour le déplacer' : 'Navire désélectionné');
    }
    if (sel && S.mer[i]) {
      Net.ordre(11, sel, i);
      sel = 0;
      return dire('Navire en route');
    }
    frapper(i);
  }
  let tVu = 0;
  function fermer() {
    $('roue').hidden = true;
    Telephone.fermer();
  }
  function roue(x, y) {
    const i = caseA(x, y);
    if (i < 0 || !peut()) {
      return;
    }
    const to = S.o[i];
    const p = S.P[moi];
    const l = [];
    const a = (n, t, f, o = {}) => l.push({ n, t, f, ...o });
    survol = to;
    tVu = performance.now();
    if (to === moi) {
      for (const t of [VILLE, USINE, PORT, FORT, SILO, SAM]) {
        const v = S.placer(p, t, i);
        const k = S.cout(p, t);
        a(BAT[t].id, v.s ? 'Améliorer' : BAT[t].nom, () => Net.ordre(3, t, i), {
          off: !!v.non || p.or < k,
          s: nb(k),
          titre: v.non || BAT[t].info,
        });
      }
    } else if (!S.terre[i]) {
      a('navire', 'Navire', () => Net.ordre(3, NAVIRE, i), {
        off: !!S.placer(p, NAVIRE, i).non || p.or < S.cout(p, NAVIRE),
        s: nb(S.cout(p, NAVIRE)),
        titre: BAT[NAVIRE].info,
      });
    } else {
      const al = to && S.allies(moi, to);
      const q = S.P[to];
      if (!al) {
        a('epee', 'Attaquer', () => Net.ordre(1, to, pct(), i), { off: !S.touche(moi, to) });
        a('bateau', 'Débarquer', () => naviguer(i));
        if (to) {
          a(
            'main',
            'Alliance',
            () => {
              Net.ordre(4, to);
              dire('Demande envoyée à ' + q.nom);
            },
            { off: (p['r' + to] || 0) > S.tour },
          );
        }
        if (to) {
          a('emeraude', "Forcer l'alliance", () => forcer(to), {
            off: !p.res[2],
            d: 'emeraude',
            titre: p.res[2]
              ? "Coûte 1 émeraude. L'alliance est immédiate. Trahir lui coûtera la pénalité."
              : 'Il te faut 1 émeraude : mine pour en trouver',
          });
        }
        for (const t of [ATOME, HYDRO, MIRV]) {
          const k = S.cout(p, t);
          if (p.nb[SILO]) {
            a(BAT[t].id, BAT[t].nom, () => Net.ordre(3, t, i), {
              off: !!S.placer(p, t, i).non || p.or < k,
              s: nb(k),
            });
          }
        }
      } else {
        a(
          'gens',
          'Troupes',
          () => {
            Net.ordre(8, to, pct());
            dire(`${pct()} % de tes troupes envoyées à ${q.nom}`);
          },
          {
            s: pct() + ' %',
            off: q.poison > S.tour,
            titre: q.poison > S.tour ? 'Empoisonné : il ne peut pas recevoir de troupes' : '',
          },
        );
        a(
          'or',
          'Or',
          () => {
            Net.ordre(9, to, pct());
            dire(`${pct()} % de ton or envoyé à ${q.nom}`);
          },
          { s: pct() + ' %' },
        );
        if (p.ally.has(to)) {
          const f = p.ally.get(to);
          a(
            'plus',
            'Prolonger',
            () => {
              Net.ordre(4, to);
              dire('Prolongation proposée');
            },
            { off: f - S.tour > 600, titre: 'Possible dans la dernière minute' },
          );
          a('brise', S.estTraitre(q) ? 'Rompre' : 'Trahir', () => {}, { mal: 1, to });
        }
      }
    }
    const r = lw < 500 || lh < 420 ? (l.length > 6 ? 84 : 78) : 92;
    const R_ = $('roue');
    const mg = Math.ceil(r * (l.length > 5 ? 1.12 : 1)) + 44;
    const cx = borne(x, mg, lw - mg);
    const cy = borne(y, mg, lh - mg);
    R_.style.left = cx + 'px';
    R_.style.top = cy + 'px';
    R_.replaceChildren(
      ...l.map((o, k) => {
        const b = el('button', o.mal ? 'mal' : '');
        const g = -Math.PI / 2 + (k * 2 * Math.PI) / l.length;
        const ry = l.length === 1 ? 0 : r * (l.length > 5 ? 1.12 : 1);
        b.style.left = Math.cos(g) * ry + 'px';
        b.style.top = Math.sin(g) * ry + 'px';
        const t = el('span', '', o.t);
        b.append(o.d ? dessin(o.d) : svg(o.n), t);
        if (o.s) {
          b.append(el('span', '', o.s));
        }
        b.disabled = !!o.off;
        b.title = o.titre || '';
        b.onclick = () => {
          if (o.mal && !b.sur) {
            b.sur = 1;
            t.textContent = 'Confirmer ?';
            note(
              S.estTraitre(S.P[o.to])
                ? "C'est un traître : rompre est sans pénalité."
                : `Trahir coûte cher : défense divisée par 2 pendant ${((p.trahisons + 1) * R.traitre) / 10} s et les bots te refuseront.`,
              'mal',
            );
            return;
          }
          if (o.mal) {
            Net.ordre(6, o.to);
          } else {
            o.f();
          }
          fermer();
        };
        return b;
      }),
    );
    R_.hidden = false;
  }
  const doigts = new Map();
  let seuil = 7;
  let debutX = 0;
  let debutY = 0;
  let bouge = 0;
  let appui = 0;
  let maj = false;
  let long = false;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    if (!doigts.size) {
      bouge = 0;
      long = false;
      debutX = e.clientX;
      debutY = e.clientY;
      seuil = e.pointerType === 'mouse' ? 7 : 14;
    }
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    souris = [e.clientX, e.clientY];
    clearTimeout(appui);
    if (e.pointerType !== 'mouse' && doigts.size === 1 && pose < 0) {
      appui = setTimeout(() => {
        if (bouge <= seuil && doigts.size === 1) {
          long = true;
          roue(e.clientX, e.clientY);
          if (navigator.vibrate) {
            navigator.vibrate(15);
          }
        }
      }, 450);
    }
  });
  cv.addEventListener('pointermove', (e) => {
    souris = [e.clientX, e.clientY];
    const o = doigts.get(e.pointerId);
    if (!o) {
      const i = caseA(...souris);
      if (S && e.pointerType === 'mouse') {
        survol = i >= 0 ? S.o[i] : 0;
      }
      return;
    }
    const n = [e.clientX, e.clientY];
    const dx = n[0] - o[0];
    const dy = n[1] - o[1];
    bouge = Math.max(bouge, Math.hypot(n[0] - debutX, n[1] - debutY)); // un doigt tremble : on mesure l'écart avec le départ, pas le chemin parcouru
    if (doigts.size === 2) {
      bouge = 99;
      const q = [...doigts].find((d) => d[0] !== e.pointerId)[1];
      const h = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomer(h(n, q) / Math.max(1, h(o, q)), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2);
    } else if (bouge > seuil && !long) {
      cam.x += dx;
      cam.y += dy;
      caler();
      fermer();
    }
    doigts.set(e.pointerId, n);
  });
  cv.addEventListener('pointerup', (e) => {
    clearTimeout(appui);
    if (!doigts.delete(e.pointerId) || bouge > seuil || long) {
      return;
    }
    if (e.button === 2) {
      if (Testeur.arreter()) {
        dire('Terminé');
      } else if (pose >= 0) {
        poser(-1);
      } else if (enduit >= 0) {
        choisir(-1);
      } else if (vise >= 0 || troque || lance >= 0) {
        maudire(false);
      } else {
        roue(e.clientX, e.clientY);
      }
    } else if (e.button === 0) {
      clic(e.clientX, e.clientY);
    }
  });
  cv.addEventListener('pointercancel', (e) => {
    clearTimeout(appui);
    doigts.delete(e.pointerId);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      fermer();
      zoomer(Math.exp(-borne(e.deltaY, -120, 120) * 0.0022), e.clientX, e.clientY);
    },
    { passive: false },
  );
  const centrer = () => {
    const n = noms[moi];
    if (n) {
      vers(n.X, n.Y, Math.max(cam.z, 3));
    }
  };
  addEventListener('keydown', (e) => {
    maj = e.shiftKey;
    if ((/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range') || Net.mode !== 'jeu') {
      return;
    }
    const k = /^(Digit|Numpad)(\d)$/.exec(e.code);
    if (k && peut()) {
      const t = (+k[2] + 9) % 10;
      poser(pose === t ? -1 : t);
    } else if (
      (e.key === 't' || e.key === 'T' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault();
      ecrire(true);
    } else if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey) {
      $('tiroir').click();
    } else if (e.key === 'Escape') {
      Pub.fermer();
      Testeur.arreter();
      $('mort').hidden = true;
      poser(-1);
      maudire(false);
      sel = 0;
      fermer();
    } else if (e.code === 'Space') {
      e.preventDefault();
      centrer();
    }
    const a = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (a && e.target.type !== 'range') {
      cam.x += a[0];
      cam.y += a[1];
      caler();
    }
  });
  addEventListener('keyup', (e) => (maj = e.shiftKey));

  // Alt+585 dans le salon : mode testeur (pavé numérique ou chiffres du haut)
  let combi = '';
  addEventListener(
    'keydown',
    (e) => {
      const k = /^(Digit|Numpad)(\d)$/.exec(e.code);
      if (Net.mode !== 'salon' || e.repeat || !k || !(e.altKey || e.getModifierState('AltGraph'))) {
        return;
      }
      e.preventDefault();
      combi = (combi + k[2]).slice(-3);
      if (combi === '585') {
        combi = '';
        Net.tester();
      }
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.key === 'Alt' || e.key === 'AltGraph') {
        combi = '';
      }
    },
    true,
  );

  /* --- écrans --- */
  const err = (t) => {
    $('erreur').textContent = t || '';
    $('erreur').hidden = !t;
  };
  let pret = false;
  let sig = '';
  function ecrans() {
    const m = Net.mode;
    $('accueil').hidden = m !== 'accueil' && m !== 'attente';
    $('salon').hidden = m !== 'salon';
    $('fin').hidden = m !== 'fin' || vuFin;
    if (m !== 'fin') {
      vuFin = false;
    }
    if (m !== 'jeu') {
      $('mort').hidden = $('effets').hidden = $('effetT').hidden = true;
    }
    if (m !== 'jeu') {
      Aspirateur.regler(0);
      MiniJeux.fermer();
    }
    fermer();
    const occ = m === 'attente';
    for (const b of ['creer', 'rejoindre']) {
      $(b).disabled = !pret || !Net.room || occ;
    }
    $('solo').disabled = !pret || occ;
    $('rejoindre').textContent = occ ? 'Recherche…' : 'Rejoindre';
    const e = m === 'accueil' && Net.lire();
    $('reprendre').hidden = !e;
    $('reprendre').disabled = !pret || (e && e.code && !Net.room);
    if (m === 'salon') {
      const lead = Net.hote || !Net.net;
      const g = Net.net ? Net.gens() : [];
      $('scode').hidden = !Net.net;
      $('stitre').textContent = Net.net ? 'Salon privé' : 'Partie en solo';
      $('lecode').textContent = Net.code;
      $('copier').hidden = !!window.claude;
      $('places').hidden = $('avis').hidden = !Net.net;
      $('places').replaceChildren(
        ...Array.from({ length: R.maxHumains }, (_, i) =>
          el(
            'li',
            g[i] ? '' : 'vide',
            g[i] ? g[i].nom + (g[i].k === Net.K ? ' (toi)' : g[i].test ? ' · testeur' : '') : 'Place libre',
          ),
        ),
      );
      $('niveau').value = Net.cfg.niveau;
      $('nations').value = Net.cfg.nations;
      $('tribus').value = Net.cfg.tribus;
      $('mode').value = Net.cfg.equipe;
      $('mode').parentElement.hidden = !Net.net;
      for (const i of ['niveau', 'nations', 'tribus', 'mode']) {
        $(i).disabled = !lead;
      }
      $('testeur').hidden = !Net.testeur;
      $('lancer').hidden = !lead;
      $('attente').textContent = !lead
        ? "L'hôte lance la partie quand tout le monde est là."
        : g.length > R.maxHumains
          ? 'Les 4 premiers jouent, les autres regardent.'
          : Net.net
            ? 'Garde cette page ouverte pendant la partie.'
            : Telephone.actif
              ? 'Astuce : laisse ton doigt appuyé sur la carte pour les alliances et la construction. Deux doigts pour zoomer.'
              : 'Astuce : clic droit (ou appui long) sur la carte pour les alliances et la construction.';
    }
    if (m === 'fin' && Net.S) {
      const w = Net.S.P[Net.S.gagnant];
      const eq = Net.cfg.equipe && Net.siege && w && w.sorte === 0;
      const g = w && (w.id === Net.siege || eq);
      $('ftitre').textContent = g ? 'Victoire !' : (w ? w.nom : 'Personne') + ' gagne';
      $('ftexte').textContent = g
        ? eq
          ? "Votre équipe domine l'Europe."
          : "L'Europe est à toi."
        : "Personne n'a réussi à lui reprendre la couronne.";
      $('encore').hidden = !!Net.net && !Net.hote;
    }
  }
  let vuFin = false;
  Net.change = ecrans;
  Net.erreur = err;
  const pseudo = () => {
    Net.nom = $('nom').value.trim().slice(0, 14) || 'Joueur';
    Net.garde('cq-n', Net.nom);
    err();
    $('journal').replaceChildren();
    $('tlignes').replaceChildren();
  };
  $('niveau').replaceChildren(...NIVEAU.map((n, i) => new Option(n.nom, i)));
  $('creer').onclick = () => {
    pseudo();
    Net.creer();
  };
  $('solo').onclick = () => {
    pseudo();
    Net.salon();
  };
  $('rejoindre').onclick = () => {
    pseudo();
    const c = $('code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) {
      return err('Le code fait 4 lettres.');
    }
    Net.rejoindre(c);
  };
  $('code').onkeydown = (e) => {
    if (e.key === 'Enter' && !$('rejoindre').disabled) {
      $('rejoindre').click();
    }
  };
  $('reprendre').onclick = () => {
    const e = Net.lire();
    if (e) {
      err();
      Net.reprendre(e);
    }
  };
  const regler = () => {
    Net.cfg = {
      niveau: +$('niveau').value,
      tribus: +$('tribus').value,
      nations: +$('nations').value,
      equipe: Net.net ? +$('mode').value : 0,
    };
    if (!Net.cfg.nations && !Net.cfg.tribus) {
      Net.cfg.tribus = 50;
    }
    Net.publier();
    ecrans();
  };
  for (const i of ['niveau', 'nations', 'tribus', 'mode']) {
    $(i).onchange = regler;
  }
  $('lancer').onclick = () => {
    regler();
    Net.lancer();
    tout();
  };
  $('copier').onclick = async () => {
    const u = location.href.split('#')[0] + '#' + Net.code;
    try {
      await navigator.clipboard.writeText(u);
      $('copier').textContent = 'Lien copié';
    } catch {
      $('copier').textContent = u;
    }
    setTimeout(() => ($('copier').textContent = "Copier le lien d'invitation"), 4000);
  };
  $('encore').onclick = () => Net.salon();
  $('regarder').onclick = () => {
    vuFin = true;
    ecrans();
  };
  $('retour').onclick = $('sortir').onclick = () => Net.sortir();
  let surQ = 0;
  $('quitter').onclick = () => {
    if (Date.now() - surQ < 3000) {
      $('quitter').textContent = 'Quitter';
      surQ = 0;
      Net.sortir();
    } else {
      surQ = Date.now();
      $('quitter').textContent = 'Sûr ?';
      setTimeout(() => ($('quitter').textContent = 'Quitter'), 3000);
    }
  };
  $('or').onclick = () => {
    const p = S && moi && S.P[moi];
    if (p) {
      dire(
        `Or par seconde : base ${nb(orNet(p, R.or * 10))}, commerce et trains ${nb(p.moy)}${p.double ? ' (×2 acheté)' : ''}${p.nb[AUTEL] ? ` (−${R.autelOr} % avec l'autel maudit)` : ''}`,
        5000,
      );
    }
  };
  $('vit').onclick = () => (Net.vitesse = (Net.vitesse % 3) + 1);
  $('pause').onclick = () => (Net.pause = !Net.pause);
  $('moi').onclick = centrer;
  $('pct').oninput = () => (tHud = 0);

  /* --- téléphone --- */
  // ce que j'ai en main ; « ' ' » : l'autel maudit a déjà son propre panneau
  const enMain = () =>
    pose >= 0
      ? BAT[pose].nom
      : enduit >= 0
        ? OBJET[RESSOURCES[enduit]][0]
        : troque
          ? 'Changer de pays'
          : lance >= 0
            ? SORTS[lance].nom
            : vise >= 0
              ? ' '
              : sel
                ? 'Navire de guerre'
                : Testeur.actif
                  ? 'Mode testeur'
                  : '';
  Telephone.init({
    dire,
    outil: enMain,
    annuler() {
      Testeur.arreter();
      poser(-1);
      if (enduit >= 0) {
        choisir(-1);
      }
      maudire(false);
      sel = 0;
      tDire = 0;
      tHud = 0;
    },
    tester() {
      if (Net.mode === 'salon') {
        Net.tester();
      }
    },
    change() {
      tiroir(ouvert);
      if (Net.mode === 'salon') {
        ecrans();
      }
    },
  });

  /* --- pub --- */
  Pub.init({
    libre: () => !MiniJeux.ouvert && !Net.faux && !Net.rattrape && S && S.phase === 1 && $('mort').hidden,
    pause: () => Net.pause,
  });

  /* --- démarrage --- */
  function battre() {
    Pair.tic();
    Net.battre();
    if (demo && Net.mode !== 'jeu' && Net.mode !== 'fin') {
      for (let k = 0; k < 2; k++) {
        demo.pas([]);
      }
      demo.ev.length = 0;
      if (demo.phase === 2) {
        creerDemo();
      }
    }
    if (Net.mode === 'salon' && Net.net) {
      const s = JSON.stringify(Net.gens().map((m) => [m.k, m.nom, m.test])) + Net.hote;
      if (s !== sig) {
        sig = s;
        ecrans();
      }
    }
  }
  const creerDemo = () => {
    demo = Moteur.creer({ graine: (Math.random() * 2 ** 31) | 0, niveau: 2, tribus: 90, joueurs: [] });
  };
  let dw = 0;
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])));
    w.onmessage = () => {
      dw = Date.now();
      battre();
    };
  } catch {}
  setInterval(() => {
    if (Date.now() - dw > 1000) {
      battre();
    }
  }, 50);
  addEventListener('resize', () => {
    taille();
    $('tlignes').scrollTop = 1e6;
  });
  taille();
  tout();
  async function demarrer(d) {
    $('nom').value = (d && d.nom) || Net.garde('cq-n') || '';
    const h = location.hash.slice(1).toUpperCase();
    if (/^[A-Z]{4}$/.test(h)) {
      $('code').value = h;
    }
    ecrans();
    try {
      const b = Uint8Array.from(atob(MAPGEO.data), (x) => x.charCodeAt(0));
      const r = new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
      Moteur.charger(new Uint8Array(await r.arrayBuffer()), W, H);
    } catch (e) {
      $('etat').textContent = 'La carte ne se charge pas : mets ton navigateur à jour.';
      console.error(e);
      return;
    }
    fond();
    creerDemo();
    for (let k = 0; k < 500; k++) {
      demo.pas([]);
    }
    demo.ev.length = 0;
    pret = true;
    $('etat').textContent = 'Connexion au multijoueur…';
    ecrans();
    requestAnimationFrame(image);
    const use = window.claude && window.claude.use;
    let r = null;
    try {
      r = use ? await window.claude.use('room') : await Pair.ouvrir();
    } catch (e) {
      console.warn('multijoueur', e);
    }
    Net.room = r;
    $('etat').textContent = r
      ? "Multijoueur prêt, jusqu'à 4 joueurs."
      : 'Multijoueur indisponible dans cette vue. Le jeu en solo marche.';
    ecrans();
    if (d && d.e && d.e.v === R.version && Net.mode === 'accueil') {
      Net.reprendre(d.e);
    }
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) {
    hot.snapshot(() => ({ nom: $('nom').value, e: Net.etat() }));
  }
  if (hot && hot.ready) {
    hot.ready(demarrer);
  } else {
    demarrer(hot && hot.data);
  }
  window.__t = {
    Net,
    cam,
    vers,
    ex,
    ey,
    get S() {
      return S;
    },
  };
}
