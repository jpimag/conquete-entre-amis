// Ouvre le jeu dans un vrai navigateur, avec un faux réseau entre les onglets
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { servir } from './serveur.js';
import { verif } from './verif.js';

const CAPTURES = join(import.meta.dirname, '..', 'captures');
mkdirSync(CAPTURES, { recursive: true });

// Chemin d'une capture d'écran : tests/captures/<nom>.png (dossier ignoré par git)
export const capture = (nom) => join(CAPTURES, nom + '.png');

// À exécuter dans la page avant le jeu : rend ses modules accessibles aux tests (Moteur, R, Net…)
export function exposerModules() {
  Object.defineProperty(window, '__t', {
    configurable: true,
    set(v) {
      Object.defineProperty(window, '__t', { value: v, writable: true, configurable: true });
      Object.assign(window, v.modules);
    },
  });
}

// À exécuter dans la page avant le jeu : imite les salons de Claude avec un BroadcastChannel entre onglets
function fauxSalons() {
  const canal = new BroadcastChannel('r');
  const moi = Math.random().toString(36).slice(2, 18);
  const salons = {};
  const taille = (texte) => new TextEncoder().encode(texte).length;
  const ouvrir = (name) => {
    let mienne = {};
    const autres = new Map();
    let sale = false;
    const salon = (salons[name] = {
      autres,
      envoyer() {
        window.__max = Math.max(window.__max || 0, taille(JSON.stringify(mienne)));
        canal.postMessage({ name, peer: moi, p: mienne });
      },
    });
    setInterval(() => {
      if (sale) {
        sale = false;
        salon.envoyer();
      }
    }, 33);
    return {
      name,
      presence(p) {
        const m = { ...mienne };
        for (const k in p) {
          if (p[k] === null) {
            delete m[k];
          } else {
            m[k] = p[k];
          }
        }
        // même limite que le vrai service
        if (taille(JSON.stringify(m)) > 4096) {
          return Promise.reject({ code: 'invalid_argument', message: 'trop gros' });
        }
        mienne = JSON.parse(JSON.stringify(m));
        sale = true;
        return Promise.resolve();
      },
      peers: () => [
        { peer: moi, sameTab: true, isMe: true, presence: mienne },
        ...[...autres]
          .filter(([, v]) => Date.now() - v.t < 1500)
          .map(([peer, v]) => ({ peer, sameTab: false, presence: v.p })),
      ],
      connected: () => true,
      leave() {
        delete salons[name];
        return Promise.resolve();
      },
    };
  };
  canal.onmessage = (e) => {
    const salon = salons[e.data.name];
    if (salon) {
      salon.autres.set(e.data.peer, { p: e.data.p, t: Date.now() });
    }
  };
  setInterval(() => Object.values(salons).forEach((s) => s.envoyer()), 400);
  const accueil = ouvrir('');
  window.claude = {
    use: async (n) => (n === 'room' ? Object.assign(accueil, { join: async (nom) => ouvrir(nom) }) : null),
  };
}

// Position sur l'écran d'un point de la carte
const at = (g, lon, lat) =>
  g.evaluate(
    ([a, b]) => {
      const i = Math.floor((MAPGEO.lat0 - b) * 13.5) * 1000 + Math.floor((a - MAPGEO.lon0) * 13.5);
      return [__t.ex(i), __t.ey(i)];
    },
    [lon, lat],
  );

const etat = (g) =>
  g.evaluate(() => {
    const n = __t.Net;
    const s = n.partie;
    return {
      hote: n.hote,
      mode: n.mode,
      tour: s && s.tour,
      log: n.log.length,
      siege: n.siege,
      terres:
        s && s.pays.slice(1, 5).map((p) => p.nom + (p.absent ? '*' : '') + ':' + p.cases + ':' + p.troupes),
      h: s && s.tour,
    };
  });

// jouer(scénario) : le scénario reçoit { c, pg, at, etat, errs }. Toute erreur de la page fait échouer le test
export async function jouer(scenario) {
  const { url, fermer } = await servir();
  const navigateur = await chromium.launch();
  const c = await navigateur.newContext({ viewport: { width: 1280, height: 760 } });
  await c.addInitScript(exposerModules);
  await c.addInitScript(fauxSalons);
  await c.route(/googleapis|gstatic/, (r) => r.abort());
  const errs = [];
  const pg = async () => {
    const g = await c.newPage();
    g.on('pageerror', (e) => errs.push(e.stack.slice(0, 300)));
    g.on('console', (m) => {
      if (['warning', 'error'].includes(m.type()) && !/ERR_FAILED/.test(m.text())) {
        errs.push(m.text());
      }
    });
    await g.goto(url, { waitUntil: 'domcontentloaded' });
    await g.waitForFunction(() => window.__t && !document.getElementById('solo').disabled);
    await g.waitForTimeout(200);
    return g;
  };
  try {
    await scenario({ c, pg, at, etat, errs });
    verif('aucune erreur dans la page', !errs.length, [...new Set(errs)].slice(0, 6).join(' | '));
  } catch (e) {
    verif('le scénario va au bout', false, e.message.slice(0, 600));
  }
  await navigateur.close();
  fermer();
}
