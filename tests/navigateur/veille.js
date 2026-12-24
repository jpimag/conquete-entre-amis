// Le téléphone d'un joueur s'endort 15 s puis se réveille : d'abord l'hôte (qui sert de relais), puis un autre. Même serveur PeerJS local que essai-pair
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { exposerModules } from '../outils/page.js';
import { servir } from '../outils/serveur.js';
import { verif } from '../outils/verif.js';

const { url, fermer } = await servir();
PeerServer({ host: '127.0.0.1', port: 9124, path: '/' });
const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const c = await b.newContext({ viewport: { width: 390, height: 664 } });
await c.addInitScript(exposerModules);
await c.addInitScript(() => {
  window.CONQUETE_PAIR = {
    host: '127.0.0.1',
    port: 9124,
    path: '/',
    secure: false,
    config: { iceServers: [] },
  };
});
await c.route(/googleapis|gstatic/, (r) => r.abort());
const errs = [];
const pg = async (h) => {
  const g = await c.newPage();
  g.on('pageerror', (e) => errs.push(e.stack.slice(0, 300)));
  g.on('console', (m) => m.type() === 'warning' && errs.push(m.text().slice(0, 200)));
  await g.goto(url + (h || ''), { waitUntil: 'domcontentloaded' });
  await g.waitForFunction(() => !document.getElementById('creer').disabled);
  return g;
};
const etat = (g) =>
  g.evaluate(() => {
    const n = __t.Net;
    const s = n.partie;
    return JSON.stringify({
      hote: n.hote,
      mode: n.mode,
      tour: s && s.tour,
      ordres: n.log.length,
      gens: n.net && n.gens().map((x) => x.nom),
      j: s && s.pays.slice(1, 5).map((p) => p.nom + (p.absent ? '*' : '') + ':' + p.cases),
    });
  });
const A = await pg();
await A.fill('#nom', 'Alice');
await A.click('#creer');
await A.waitForSelector('#salon:not([hidden])');
const code = await A.textContent('#lecode');
const L = [A];
await A.waitForTimeout(800);
for (const n of ['Bob', 'Chloé']) {
  const g = await pg('#' + code);
  await g.fill('#nom', n);
  await g.click('#rejoindre');
  L.push(g);
}
await A.waitForFunction(() => __t.Net.gens().length === 3, null, { timeout: 15000 });
await A.click('#lancer');
await A.waitForTimeout(800);
const dep = [
  [3, 47.5],
  [-4, 39],
  [20, 53.6],
];
for (let i = 0; i < 3; i++) {
  await L[i].evaluate(
    ([a, b]) =>
      __t.Net.ordre(0, Math.floor((MAPGEO.lat0 - b) * 13.5) * 1000 + Math.floor((a - MAPGEO.lon0) * 13.5)),
    dep[i],
  );
}
await A.waitForFunction(() => __t.Net.partie.phase === 1, null, { timeout: 15000 });
const hotes = () => Promise.all(L.map((g) => g.evaluate(() => __t.Net.hote)));
const dormir = async (i, n) => {
  const T = await L[(i + 1) % 3].evaluate(() => __t.Net.partie.tour);
  await L[i].evaluate(() => {
    const t = Date.now() + 15000;
    while (Date.now() < t) {
      // la page est figée, comme un téléphone endormi
    }
  });
  const t0 = Date.now();
  const ok = await Promise.all(
    L.map((g) =>
      g
        .waitForFunction(
          (T) => {
            const N = __t.Net;
            return (
              N.partie &&
              N.mode === 'jeu' &&
              !N.rattrape &&
              N.partie.tour > T + 150 &&
              N.gens().length === 3 &&
              N.partie.pays.slice(1, 4).every((p) => !p.absent)
            );
          },
          T,
          { timeout: 20000 },
        )
        .then(
          () => 1,
          () => 0,
        ),
    ),
  );
  verif(
    n + ' : tout le monde se retrouve',
    ok.every((x) => x),
    ((Date.now() - t0) / 1000).toFixed(1) + ' s après le réveil',
  );
  if (!ok.every((x) => x)) {
    for (const g of L) {
      console.log(await etat(g));
    }
  }
  const h = await hotes();
  verif(n + ' : un seul hôte', h.filter((x) => x).length === 1, h.join());
  const t = Math.max(...(await Promise.all(L.map((g) => g.evaluate(() => __t.Net.partie.tour))))) + 15;
  const e = await Promise.all(
    L.map((g) =>
      g.evaluate(
        (t) =>
          new Promise((r) => {
            setTimeout(() => r('trop long'), 9000);
            const S = __t.Net.partie;
            const pas = S.pas;
            S.pas = (o) => {
              pas(o);
              if (S.tour === t) {
                r(S.empreinte());
              }
            };
          }),
        t,
      ),
    ),
  );
  verif(n + ' : parties identiques', new Set(e).size === 1 && e[0] !== 'trop long', e.join());
};
await dormir(0, 'hôte endormi');
await dormir((await hotes()).indexOf(false), 'joueur endormi');
verif('aucune erreur', !errs.filter((e) => !/warn|Lost|Peer/i.test(e)).length, [...new Set(errs)].join());
await b.close();
fermer();
process.exit();
