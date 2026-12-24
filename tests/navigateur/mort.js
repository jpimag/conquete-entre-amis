// Écran de mort et mine, en solo
import { capture, jouer } from '../outils/page.js';

await jouer(async ({ pg, at }) => {
  const g = await pg();
  await g.fill('#nom', 'PLAYER-1');
  await g.click('#solo');
  await g.click('#lancer');
  await g.waitForTimeout(300);
  await g.mouse.click(...(await at(g, 3.6, 48.6)));
  await g.waitForTimeout(3000);
  const m = () =>
    g.evaluate(() => {
      const p = __t.Net.partie.pays[1];
      return [p.mine, p.or, p.action - __t.Net.partie.tour];
    });
  const b = g.locator('#cases button').nth(1);
  const dit = async (q) => console.log(q, await m(), await b.innerText(), 'bloqué', await b.isDisabled());
  await dit('pauvre');
  for (const or of [200000, 800000, 3100000, 9000000]) {
    await g.evaluate((o) => {
      __t.Net.partie.pays[1].or = o;
    }, or);
    await g.waitForTimeout(500);
    await dit('or ' + or);
    if (!(await b.isDisabled())) {
      await b.click();
      await g.waitForTimeout(500);
      await dit('  acheté');
    }
  }
  await g.evaluate(() => {
    __t.Net.partie.pays[1].mine = 1;
  });
  await g.waitForTimeout(400);
  await g.locator('#cases button').nth(0).click();
  await g.waitForTimeout(500);
  await dit('après Miner');
  console.log(
    'annonce',
    await g.textContent('#annonce'),
    '| ressources',
    await g.$$eval('#res b', (l) => l.map((x) => x.textContent).join()),
    '| Miner',
    await g.getAttribute('#cases button', 'title'),
  );
  await g.evaluate(() => {
    const p = __t.Net.partie.pays[1];
    p.ressources = [12, 3, 1, 2];
    p.mine = 3;
    p.action = 0;
    p.or = 0;
  });
  await g.waitForTimeout(400);
  await g.locator('#cases button').nth(0).click();
  await g.waitForTimeout(350);
  console.log('niveau 4 :', await g.textContent('#annonce'));
  await g.mouse.move(720, 190);
  await g.waitForTimeout(400);
  await g.screenshot({ path: capture('m1') });
  console.log(
    'vraie mort',
    await g.evaluate(() => {
      const n = __t.Net;
      const S = n.partie;
      const p = S.pays[1];
      let k = 0;
      for (; k < 3000 && p.vivant; k++) {
        p.troupes = 1;
        const v = S.pays.find(
          (q) => q && q.vivant && q.sorte === 1 && !S.allies(1, q.id) && S.touche(q.id, 1),
        );
        if (v && k % 20 === 0) {
          S.essaiAttaque(v.id, 1, v.troupes * 0.5);
        }
        S.evenements = [];
        S.pas([]);
      }
      const e = S.evenements.filter((e) => e.t === 'mort' && e.a === 1);
      window.__v = e[0] && e[0].p;
      n.evts(S.evenements);
      S.evenements = [];
      return [k, p.vivant, e.length, S.pays.filter((q) => q && q.vivant).length];
    }),
  );
  await g.waitForTimeout(400);
  await g.screenshot({ path: capture('m2') });
  console.log('mort visible', await g.isVisible('#mort'), await g.innerText('.mchips'));
  await g.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await g.click('#mpart');
  await g.waitForTimeout(200);
  console.log('copié :', await g.evaluate(() => navigator.clipboard.readText()).catch(() => '?'));
  await g.click('#mvoir');
  console.log('après Regarder', await g.isVisible('#mort'));
  await g.evaluate(() => {
    __t.Net.evts([{ t: 'mort', a: 1, p: __v, or: 0, c: '' }]);
  });
  await g.click('#mquit');
  await g.waitForTimeout(300);
  console.log('après Quitter : mort', await g.isVisible('#mort'), 'accueil', await g.isVisible('#accueil'));
});
