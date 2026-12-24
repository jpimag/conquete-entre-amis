// Poison et rayon laser dans la vraie page, à deux, puis au doigt sur téléphone
import { capture, exposerModules, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ c, pg, at, errs }) => {
  const A = await pg();
  await A.fill('#nom', 'Alice');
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
  await A.waitForFunction(() => __t.partie.phase === 1);
  await A.waitForTimeout(500);
  const T = (await A.evaluate(() => __t.partie.tour)) + 8;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      S.pas = (o) => {
        pas(o);
        if (S.tour === T) {
          S.pays[1].ressources[4] = 450;
          S.pays[1].ressources[1] = 45;
        }
      };
    }, T);
  }
  await A.waitForTimeout(1500);
  const po = '#magies button >> nth=5';
  const la = '#magies button >> nth=6';
  const an = (g) => g.textContent('#annonce');
  const lg = (g) => g.$$eval('#tlignes div', (l) => l.slice(-3).map((x) => x.textContent));
  console.log(
    'cases :',
    await A.textContent(po),
    '|',
    await A.textContent(la),
    '|',
    await A.getAttribute(la, 'aria-label'),
  );
  await A.click(po);
  console.log('poison :', await an(A));
  const viser = (g, q) =>
    g.evaluate((q) => {
      const S = __t.partie;
      const b = S.pays[q].cadre;
      let m = null;
      let d = 1e9;
      for (let i = 0; i < 574000; i++) {
        if (S.proprio[i] === q) {
          const x = i % 1000;
          const y = (i / 1000) | 0;
          const e = (x - (b[0] + b[2]) / 2) ** 2 + (y - (b[1] + b[3]) / 2) ** 2;
          if (e < d) {
            d = e;
            m = [x, y];
          }
        }
      }
      __t.vers(m[0] + 0.5, m[1] + 0.5, 6);
    }, q);
  await viser(A, 2);
  await A.waitForTimeout(150);
  await A.mouse.click(640, 380);
  await A.waitForTimeout(900);
  console.log(
    'Bob voit :',
    await B.textContent('#gain'),
    '|',
    await B.$$eval('#journal div', (l) => l.map((x) => x.textContent)),
    '| magie de A',
    await A.textContent('#res button >> nth=4'),
    '| tchat',
    await lg(B),
  );
  await B.screenshot({ path: capture('la-poison') });
  await A.click(la);
  console.log('laser :', await an(A));
  await A.evaluate(() => __t.vers(420, 250, 1.9));
  await A.mouse.move(700, 300);
  await A.waitForTimeout(250);
  await A.screenshot({ path: capture('la-vise') });
  await A.mouse.click(700, 300);
  await A.waitForTimeout(1300);
  await A.screenshot({ path: capture('la-tir') });
  await A.waitForTimeout(2600);
  await A.screenshot({ path: capture('la-apres') });
  const X = await A.evaluate(() => Math.floor((700 - __t.cam.x) / __t.cam.z));
  for (const [n, g] of [
    ['A', A],
    ['B', B],
  ]) {
    console.log(
      n,
      'terre restante dans la bande',
      await g.evaluate((X) => {
        let k = 0;
        for (let y = 0; y < 574; y++) {
          for (let x = X - 18; x <= X + 18; x++) {
            if (__t.partie.terre[y * 1000 + x]) {
              k++;
            }
          }
        }
        return k;
      }, X),
    );
  }
  console.log('diamants', await A.textContent('#res button >> nth=1'), '| tchat', await lg(B));
  await A.click(la);
  await A.mouse.click(700, 300, { button: 'right' });
  await A.waitForTimeout(250);
  await A.mouse.click(700, 300);
  await A.waitForTimeout(400);
  console.log(
    'clic droit annule :',
    await A.evaluate(() => __t.partie.pays[1].ressources[1] === 25 && !__t.partie.lasers.length),
  );
  const t = (await A.evaluate(() => __t.Net.partie.tour)) + 12;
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
  // téléphone
  const c2 = await c
    .browser()
    .newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  await c2.addInitScript(exposerModules);
  const g = await c2.newPage();
  g.on('pageerror', (e) => errs.push(e.message));
  await c2.route(/googleapis|gstatic/, (r) => r.abort());
  await g.goto(A.url().split('#')[0]);
  await g.waitForFunction(() => !document.getElementById('solo').disabled);
  await g.tap('#solo');
  await g.tap('#lancer');
  await g.waitForTimeout(300);
  await g.evaluate(() => __t.Net.ordre(0, 332 * 1000 + 378));
  await g.waitForFunction(() => __t.partie.phase === 1, null, { timeout: 15000 });
  await g.evaluate(() => {
    __t.partie.pays[1].ressources[1] = 20;
  });
  await g.waitForTimeout(300);
  await g.tap('#onglets [data-f=magies]');
  await g.waitForTimeout(300);
  await g.screenshot({ path: capture('la-tel1') });
  await g.tap(la);
  await g.evaluate(() => __t.vers(420, 250, 1.6));
  await g.touchscreen.tap(250, 300);
  await g.waitForTimeout(300);
  console.log(
    'téléphone, 1er toucher :',
    await g.textContent('#annonce'),
    '| tiré',
    await g.evaluate(() => __t.partie.lasers.length),
  );
  await g.screenshot({ path: capture('la-tel2') });
  await g.touchscreen.tap(252, 350);
  await g.waitForTimeout(500);
  console.log(
    '2e toucher : tiré',
    await g.evaluate(() => __t.partie.lasers.length + ' / ' + __t.partie.pays[1].ressources[1]),
  );
  await g.screenshot({ path: capture('la-tel3') });
});
