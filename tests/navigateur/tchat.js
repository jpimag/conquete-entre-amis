// Tchat, tiroir Actions et recharge, à deux joueurs (faux réseau d'essai-page.js)
import { capture, jouer } from '../outils/page.js';

await jouer(async ({ pg, at }) => {
  const A = await pg();
  await A.fill('#nom', 'PLAYER-1');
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
  await A.keyboard.press('t');
  await A.keyboard.type('salut Bob ! <b>prêt</b> à perdre ?');
  await A.keyboard.press('Enter');
  await B.waitForTimeout(600);
  await B.keyboard.press('Enter');
  await B.keyboard.type('jamais, ça va être à moi');
  await B.keyboard.press('Enter');
  await A.waitForTimeout(700);
  console.log('A voit', JSON.stringify(await A.$$eval('#tlignes div', (l) => l.map((x) => x.textContent))));
  console.log('B voit', JSON.stringify(await B.$$eval('#tlignes div', (l) => l.map((x) => x.textContent))));
  for (const g of [A, B]) {
    await g.evaluate(() => {
      REGLES.filons[0] = [['netherite', 1, 1, 100]];
    });
  }
  await B.click('#cases button >> nth=0');
  await A.waitForTimeout(500);
  for (const g of [A, B]) {
    console.log(
      'netherite, dernière ligne :',
      await g.$eval('#tlignes div:last-child', (x) => x.textContent),
    );
  }
  {
    const f = () => {
      const q = __t.Net.partie.pays[2];
      return JSON.stringify([q.ressources, q.action, q.or - (q.or % 1000) > 20000]);
    };
    console.log(
      'Bob a miné, vu par lui',
      await B.evaluate(f),
      'par A',
      await A.evaluate(f),
      '| annonce',
      await B.textContent('#annonce'),
    );
  }
  await A.click('#cases button >> nth=2');
  await A.waitForTimeout(700);
  console.log(
    'recharge',
    await A.textContent('#aetat'),
    'cases bloquées',
    await A.$$eval('#cases button:disabled', (l) => l.length),
    'même tour',
    (await A.evaluate(() => __t.Net.partie.pays[1].action)) ===
      (await B.evaluate(() => __t.Net.partie.pays[1].action)),
  );
  await A.evaluate(() => {
    const S = __t.Net.partie;
    const i = (n) => S.pays.findIndex((p) => p && p.nom === n);
    __t.Net.evts([
      { t: 'mort', a: S.pays.findIndex((p) => p && p.sorte === 2), p: 1, or: 5000, c: '' },
      { t: 'mort', a: i('Pologne'), p: 1, or: 120000, c: '' },
      { t: 'mort', a: i('Belgique'), p: i('France'), or: 0, c: 'siege' },
      { t: 'mort', a: i('Suisse'), p: 1, or: 0, c: 'bombe' },
      { t: 'trahison', a: i('Italie'), b: i('Autriche') },
      { t: 'coule', p: 2, to: 1, a: S.pays[1].bord[0], c: S.pays[1].bord[0] },
      { t: 'absent', p: 2, x: 1 },
    ]);
  });
  await A.evaluate(() => {
    const S = __t.Net.partie;
    for (const i of S.pays[1].bord) {
      for (const n of [i - 1, i + 1]) {
        if (Moteur.terre[n] && !S.proprio[n]) {
          return __t.Net.ordre(1, 0, 20, n);
        }
      }
    }
  });
  await A.waitForTimeout(500);
  await A.screenshot({ path: capture('t1') });
  console.log(
    'annonces',
    JSON.stringify(await A.$$eval('#tlignes div', (l) => l.slice(5).map((x) => x.textContent))),
  );
  await A.click('#tiroir');
  await A.keyboard.press('t');
  await A.waitForTimeout(500);
  await A.screenshot({ path: capture('t2') });
  await A.keyboard.press('Escape');
  await A.setViewportSize({ width: 390, height: 800 });
  await A.waitForTimeout(400);
  await A.screenshot({ path: capture('t3') });
  await A.setViewportSize({ width: 700, height: 760 });
  await A.waitForTimeout(400);
  await A.screenshot({ path: capture('t4') });
  await A.setViewportSize({ width: 1920, height: 950 });
  await A.waitForTimeout(400);
  await A.screenshot({ path: capture('t5') });
  await A.setViewportSize({ width: 1280, height: 760 });
  await A.waitForTimeout(12500);
  console.log(
    'après 15 s',
    await A.textContent('#aetat'),
    'cases bloquées',
    await A.$$eval('#cases button:disabled', (l) => l.length),
  );
});
