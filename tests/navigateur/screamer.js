// Screamer dans la vraie page : deux joueurs, choix de la cible, image, son, tchat, puis testeur en solo
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ c, pg, at }) => {
  if (process.env.PLANCHE) {
    await c.route(/screamer\/.*webp/, (r) =>
      r.fulfill({ path: process.env.PLANCHE, contentType: 'image/webp' }),
    );
  }
  const A = await pg();
  await A.fill('#nom', 'InfinityFaster');
  await A.click('#creer');
  await A.waitForTimeout(400);
  const code = await A.textContent('#lecode');
  const B = await pg();
  await B.fill('#nom', 'Bob');
  await B.fill('#code', code);
  await B.click('#rejoindre');
  await A.waitForTimeout(900);
  await A.click('#lancer');
  await A.waitForTimeout(700);
  await A.mouse.click(...(await at(A, 3.6, 48.6)));
  await A.waitForTimeout(200);
  await B.mouse.click(...(await at(B, -4, 39.5)));
  await A.waitForTimeout(6800);
  const cas = '#cases button >> nth=2';
  console.log('sans diamant : bouton actif', !(await A.isDisabled(cas)), '|', await A.textContent(cas));
  // au même tour chez les deux, sinon les parties diffèrent et se resynchronisent
  const T0 = (await A.evaluate(() => __t.Net.partie.tour)) + 6;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      S.pas = (o) => {
        pas(o);
        if (S.tour === T) {
          for (const p of S.pays.slice(1, 3)) {
            p.ressources[1] = 2;
            p.or = 3e6;
          }
        }
      };
    }, T0);
  }
  await A.waitForTimeout(1100);
  await A.click(cas);
  console.log('cibles proposées', await A.$$eval('#cibles button', (l) => l.map((x) => x.textContent)));
  await A.screenshot({ path: capture('s1') });
  await A.click('#cibles button:has-text("Annuler")');
  console.log(
    'annuler : retour aux cases',
    await A.isVisible('#cases'),
    await A.evaluate(() => __t.Net.partie.pays[1].ressources[1]),
  );
  await B.evaluate(() => {
    window.__s = 0;
    const o = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__s++;
      return o.apply(this, a);
    };
  });
  await A.click(cas);
  await A.click('#cibles button:has-text("Bob")');
  const vu = await B.waitForSelector('#screamer', { timeout: 4000, state: 'attached' }).then(
    () => true,
    () => false,
  );
  const t0 = Date.now();
  await B.waitForTimeout(600);
  await B.screenshot({ path: capture('s2') });
  console.log(
    'Bob voit le screamer',
    vu,
    "| pas l'envoyeur",
    (await A.$('#screamer')) === null,
    '| sons joués',
    await B.evaluate(() => __s),
  );
  await B.waitForSelector('#screamer', { state: 'detached', timeout: 4000 });
  console.log('fini en', Date.now() - t0, 'ms');
  console.log(
    'diamants',
    await A.evaluate(() => __t.Net.partie.pays[1].ressources[1]),
    'attente',
    await A.textContent('#aetat'),
    '| cases bloquées ensemble',
    await A.$$eval('#cases button', (l) => l.slice(0, 3).map((b) => b.disabled)),
    '|',
    await A.textContent('#annonce'),
  );
  console.log(
    'tchat',
    await B.$$eval('#tlignes div', (l) => l.at(-1).textContent),
    '| clics passent',
    await B.evaluate(() => document.elementFromPoint(600, 300).id),
  );
  await B.click('#cases button >> nth=1');
  await B.waitForTimeout(500);
  console.log(
    'Bob améliore sa mine :',
    await B.textContent('#aetat'),
    await B.$$eval('#cases button', (l) => l.slice(0, 3).map((b) => b.disabled)),
  );
  const t = (await A.evaluate(() => __t.Net.partie.tour)) + 6;
  const h = (g) =>
    g.evaluate(
      (t) =>
        new Promise((r) => {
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
    );
  const [x, y] = await Promise.all([h(A), h(B)]);
  verif('empreintes identiques', x === y);
  await B.click('#quitter');
  await B.click('#quitter');
  await B.waitForTimeout(300);
  await B.click('#solo');
  await B.keyboard.down('Alt');
  for (const k of '585') {
    await B.keyboard.press('Numpad' + k);
  }
  await B.keyboard.up('Alt');
  await B.screenshot({ path: capture('s3') });
  await B.click('#lancer');
  await B.waitForTimeout(400);
  await B.mouse.click(...(await at(B, 3.6, 48.6)));
  await B.waitForTimeout(3500);
  await B.click(cas);
  console.log('testeur en solo', await B.$$eval('#cibles button', (l) => l.map((x) => x.textContent)));
  await B.click('#cibles button >> nth=0');
  await B.waitForSelector('#screamer', { timeout: 4000, state: 'attached' });
  await B.waitForTimeout(900);
  await B.screenshot({ path: capture('s4') });
});
