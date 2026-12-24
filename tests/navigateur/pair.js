// Vrai test WebRTC entre 4 pages, avec un serveur PeerJS local (paquet npm « peer »)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { capture, exposerModules } from '../outils/page.js';
import { servir } from '../outils/serveur.js';
import { verif } from '../outils/verif.js';

const { url, fermer } = await servir();
PeerServer({ host: '127.0.0.1', port: 9123, path: '/' });
const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const c = await b.newContext({ viewport: { width: 700, height: 520 } });
await c.addInitScript(exposerModules);
await c.addInitScript(() => {
  window.CONQUETE_PAIR = {
    host: '127.0.0.1',
    port: 9123,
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
for (const n of ['Bob', 'Chloé', 'David']) {
  const g = await pg('#' + code);
  await g.fill('#nom', n);
  await g.click('#rejoindre');
  L.push(g);
}
await A.waitForFunction(() => __t.Net.gens().length === 4, null, { timeout: 15000 });
await A.screenshot({ path: capture('d1') });
await A.click('#lancer');
await A.waitForTimeout(800);
const dep = [
  [3, 47.5],
  [-4, 39],
  [20, 53.6],
  [36, 51.5],
];
for (let i = 0; i < 4; i++) {
  await L[i].evaluate(
    ([a, b]) =>
      __t.Net.ordre(0, Math.floor((MAPGEO.lat0 - b) * 13.5) * 1000 + Math.floor((a - MAPGEO.lon0) * 13.5)),
    dep[i],
  );
}
await A.waitForTimeout(6500);
const agir = async (l) => {
  for (let k = 0; k < 5; k++) {
    for (const g of l) {
      await g.evaluate(() => {
        const S = __t.Net.partie;
        const m = __t.Net.siege;
        for (const i of S.pays[m].bord) {
          for (const n of [i - 1, i + 1, i - 1000, i + 1000]) {
            if (Moteur.terre[n] && S.proprio[n] !== m) {
              return __t.Net.ordre(1, S.proprio[n], 25, n);
            }
          }
        }
      });
    }
    await l[0].waitForTimeout(500);
  }
};
await agir(L);
for (const g of L) {
  console.log(await etat(g));
}
if (process.argv[2]) {
  await A.close({ runBeforeUnload: false });
} else {
  await A.goto('about:blank');
}
const t0 = Date.now();
const ok = await L[1]
  .waitForFunction(() => __t.Net.partie.tour > 130, null, { timeout: 25000 })
  .then(
    () => 1,
    () => 0,
  );
verif(
  'Alice (hôte et relais) est partie, la partie reprend',
  ok === 1,
  ((Date.now() - t0) / 1000).toFixed(1) + ' s',
);
await agir(L.slice(1));
await L[1].waitForTimeout(700);
for (const g of L.slice(1)) {
  console.log(await etat(g));
}
const X = await pg();
await X.fill('#code', 'ZZZZ');
await X.click('#rejoindre');
const t1 = Date.now();
await X.waitForSelector('#erreur:not([hidden])', { timeout: 20000 }).catch(() => 0);
console.log(((Date.now() - t1) / 1000).toFixed(1), 's');
verif('mauvais code refusé', !!(await X.textContent('#erreur')), await X.textContent('#erreur'));
verif('aucune erreur dans les pages', !errs.length, [...new Set(errs)].join(' | '));
await b.close();
fermer();
process.exit();
