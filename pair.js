// ===== LIAISON SANS COMPTE (hors de Claude) =====
// Les navigateurs se parlent directement (WebRTC, bibliothèque PeerJS). Un joueur sert de relais :
// il porte l'identifiant du salon. S'il s'en va, un autre reprend cet identifiant tout seul.
const Pair = (() => {
  const PREFIXE = 'conquete-entre-amis-';
  const moi = Math.random().toString(36).slice(2, 14);
  const salons = new Set();
  const charger = () =>
    window.Peer
      ? Promise.resolve()
      : new Promise((ok, non) => {
          const s = document.createElement('script');
          s.src = 'peerjs.min.js';
          s.onload = ok;
          s.onerror = () => non(new Error('PeerJS absent'));
          document.head.append(s);
        });
  function salon(nom) {
    let mien = {};
    let sale = false;
    let fini = false;
    let peer = null;
    let relais = false;
    let lien = null;
    let ok = false;
    let essai = 0;
    let vuR = 0;
    let envoi = 0;
    let tTic = 0;
    const autres = new Map();
    const liens = new Map();
    const id = PREFIXE + nom;
    const envoyer = (c, m) => {
      try {
        if (c && c.open) {
          c.send(m);
        }
      } catch {}
    };
    const tous = (m, sauf) => {
      for (const c of liens.keys()) {
        if (c !== sauf) {
          envoyer(c, m);
        }
      }
    };
    const fermer = () => {
      ok = false;
      relais = false;
      lien = null;
      liens.clear();
      const p = peer;
      peer = null;
      if (p) {
        try {
          p.destroy();
        } catch {}
      }
    };
    const recommencer = (n) => {
      if (fini || n !== essai) {
        return;
      }
      fermer();
      autres.clear();
      const k = ++essai;
      setTimeout(
        () => {
          if (!fini && k === essai) {
            rejoindre();
          }
        },
        400 + Math.random() * 900,
      );
    };
    const recu = (m, c) => {
      if (!m || typeof m !== 'object' || typeof m.i !== 'string' || m.i === moi || m.i.length > 20) {
        return;
      }
      if (m.x) {
        if (!relais) {
          autres.delete(m.i);
        }
        return;
      }
      if (!m.p || typeof m.p !== 'object' || (!autres.has(m.i) && autres.size >= 16)) {
        return;
      }
      if (relais) {
        const l = liens.get(c);
        if (!l) {
          return;
        }
        if (l.i && l.i !== m.i) {
          return;
        }
        l.i = m.i;
        l.t = Date.now();
      }
      autres.set(m.i, m.p);
      if (relais) {
        tous(m, c);
      }
    };
    function rejoindre() {
      const n = ++essai;
      const p = (peer = new Peer(window.CONQUETE_PAIR || {}));
      let fait = false;
      setTimeout(() => {
        if (!ok) {
          recommencer(n);
        }
      }, 12000);
      p.on('open', () => {
        if (n !== essai) {
          return;
        }
        const c = p.connect(id, { reliable: true, serialization: 'json' });
        c.on('open', () => {
          if (n !== essai) {
            return;
          }
          fait = ok = true;
          lien = c;
          vuR = Date.now();
          sale = true;
        });
        c.on('data', (m) => {
          if (n !== essai) {
            return;
          }
          vuR = Date.now();
          if (m && m.z) {
            return recommencer(n);
          }
          recu(m, c);
        });
        c.on('close', () => recommencer(n));
        c.on('error', () => recommencer(n));
      });
      p.on('error', (e) => {
        if (n !== essai) {
          return;
        }
        if (e.type === 'peer-unavailable' && !fait) {
          fermer();
          tenir();
        } else if (!ok) {
          recommencer(n);
        }
      });
    }
    function tenir() {
      const n = ++essai;
      const p = (peer = new Peer(id, window.CONQUETE_PAIR || {}));
      setTimeout(() => {
        if (!ok) {
          recommencer(n);
        }
      }, 12000);
      p.on('open', () => {
        if (n === essai) {
          ok = relais = true;
        }
      });
      p.on('disconnected', () => {
        if (n === essai && !fini) {
          setTimeout(() => {
            try {
              if (n === essai && !p.destroyed && p.disconnected) {
                p.reconnect();
              }
            } catch {}
          }, 1500);
        }
      });
      p.on('connection', (c) => {
        if (n !== essai || liens.size >= 12) {
          return c.close();
        }
        c.on('open', () => {
          liens.set(c, { i: '', t: Date.now() });
          envoyer(c, { i: moi, p: mien });
          for (const [i, q] of autres) {
            envoyer(c, { i, p: q });
          }
        });
        c.on('data', (m) => n === essai && recu(m, c));
        const off = () => perdre(c);
        c.on('close', off);
        c.on('error', off);
      });
      p.on('error', (e) => {
        if (n === essai && !ok) {
          recommencer(n);
        } else if (e.type !== 'network' && e.type !== 'peer-unavailable') {
          console.info('relais', e.type);
        }
      });
    }
    function perdre(c) {
      const l = liens.get(c);
      if (!l) {
        return;
      }
      liens.delete(c);
      if (l.i && ![...liens.values()].some((x) => x.i === l.i)) {
        autres.delete(l.i);
        tous({ i: l.i, x: 1 });
      }
    }
    const S = {
      name: nom,
      presence(o) {
        const m = { ...mien };
        for (const k in o) {
          if (o[k] === null) {
            delete m[k];
          } else {
            m[k] = o[k];
          }
        }
        mien = JSON.parse(JSON.stringify(m));
        sale = true;
        return Promise.resolve();
      },
      peers: () => [
        { peer: moi, sameTab: true, isMe: true, presence: mien },
        ...[...autres].map(([peer, presence]) => ({ peer, sameTab: false, isMe: false, presence })),
      ],
      connected: () => ok,
      leave() {
        fini = true;
        essai++;
        salons.delete(S);
        if (lien) {
          try {
            lien.close();
          } catch {}
        }
        fermer();
        return Promise.resolve();
      },
      tic() {
        const t = Date.now();
        const dort = tTic && t - tTic > 9000;
        tTic = t;
        // page endormie (téléphone en veille) : les autres nous ont oublié, même si on était le relais
        if (dort && !fini) {
          return recommencer(essai);
        }
        if (ok && (sale || t - envoi > 1000)) {
          sale = false;
          envoi = t;
          const m = { i: moi, p: mien };
          if (relais) {
            tous(m);
          } else {
            envoyer(lien, m);
          }
        }
        if (ok && !relais && t - vuR > 5000) {
          recommencer(essai);
        }
        if (relais) {
          for (const [c, l] of [...liens]) {
            if (t - l.t > 12000) {
              perdre(c);
              try {
                c.close();
              } catch {}
            }
          }
        }
      },
    };
    addEventListener('pagehide', () => {
      if (relais) {
        tous({ z: 1 });
      }
      if (lien) {
        try {
          lien.close();
        } catch {}
      }
    });
    salons.add(S);
    rejoindre();
    return S;
  }
  return {
    ouvrir: async () => {
      if (!window.RTCPeerConnection) {
        return null;
      }
      await charger();
      return { join: async (n) => salon(n) };
    },
    tic() {
      for (const s of salons) {
        s.tic();
      }
    },
  };
})();
