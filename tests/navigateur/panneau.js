// Le panneau testeur dans la vraie page : A est testeur, Bob non ; puis en solo
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ pg, at }) => {
  const alt = async (g) => {
    await g.keyboard.down('Alt');
    for (const k of '585') {
      await g.keyboard.press('Digit' + k);
    }
    await g.keyboard.up('Alt');
    await g.waitForTimeout(250);
  };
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
  await alt(A);
  await A.click('#lancer');
  await A.waitForTimeout(700);
  await A.mouse.click(...(await at(A, 3.6, 48.6)));
  await A.waitForTimeout(200);
  await B.mouse.click(...(await at(B, -4, 39.5)));
  await A.waitForTimeout(6800);
  console.log(
    'panneau : A',
    await A.isVisible('#ptest'),
    '| Bob',
    await B.isVisible('#ptest'),
    await B.isVisible('#btest'),
  );
  const b = (l, t) =>
    A.locator('#ptest .tl', { has: A.locator('span', { hasText: l }) })
      .locator('button', { hasText: t })
      .first();
  const cl = async (l, t) => {
    await b(l, t).click();
    await A.waitForTimeout(350);
  };
  const p = (i) =>
    A.evaluate((i) => {
      const p = __t.Net.partie.pays[i];
      return [
        +((p.cases / __t.Net.partie.total()) * 100).toFixed(1),
        Math.round(p.troupes / 1e4),
        p.ressources.join(),
        p.mine,
        p.jeux,
      ];
    }, i);
  await cl('Bots', 'Geler');
  console.log(
    'gelés',
    await A.evaluate(() => __t.Net.partie.fige),
    await b('Bots', 'Geler').getAttribute('class'),
  );
  await cl('Terres', '10 %');
  await cl('Troupes', 'Remplir');
  await cl('Magie', '+100');
  console.log('moi [%, K, minerais, mine, boost]', await p(1));
  await A.evaluate(() => {
    const b = __t.Net.partie.pays[1].cadre;
    __t.vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 2);
  });
  await A.waitForTimeout(500);
  await A.screenshot({ path: capture('p1') });
  await A.selectOption('#ptest select', { label: 'Bob' });
  await cl('Résistance', '+0,2');
  await cl('Mine', '3');
  await cl('Minerais', '+10');
  console.log(
    'Bob',
    await p(2),
    '| vu par Bob',
    await B.evaluate(() => __t.Net.partie.pays[2].ressources.join()),
    await B.textContent('#boost'),
  );
  await cl('Peindre', 'Donner');
  await A.evaluate(() => __t.vers(520, 250, 4));
  await A.waitForTimeout(200);
  const n0 = await A.evaluate(() => __t.Net.partie.pays[2].cases);
  await A.mouse.move(600, 300);
  await A.waitForTimeout(150);
  await A.screenshot({ path: capture('p2') });
  await A.mouse.click(600, 300);
  await A.waitForTimeout(400);
  console.log('pinceau : Bob', n0, '→', await A.evaluate(() => __t.Net.partie.pays[2].cases));
  await A.mouse.click(600, 300, { button: 'right' });
  await A.waitForTimeout(150);
  console.log(
    'clic droit :',
    await A.textContent('#annonce'),
    await b('Peindre', 'Donner').getAttribute('class'),
  );
  await A.click('#ptest .tq button');
  const xy = await A.evaluate(() => {
    const S = __t.Net.partie;
    const q = S.pays.find((q) => q && q.vivant && q.nom === 'Pologne');
    const b = q.bord[0];
    __t.vers(b % 1000, (b / 1000) | 0, 6);
    return b;
  });
  await A.waitForTimeout(200);
  await A.mouse.click(...(await A.evaluate((i) => [__t.ex(i), __t.ey(i)], xy)));
  await A.waitForTimeout(300);
  console.log('viser :', await A.$eval('#ptest select', (s) => s.selectedOptions[0].textContent));
  await cl('Éliminer', 'Tuer');
  console.log(
    'Pologne vivante',
    await A.evaluate(() => __t.Net.partie.pays.find((q) => q && q.nom === 'Pologne').vivant),
  );
  await cl('Bombes', 'H');
  await A.mouse.click(600, 300);
  await A.waitForTimeout(900);
  console.log('bombe H, radiations', await A.evaluate(() => __t.Net.partie.nbRadio));
  await A.keyboard.press('Escape');
  await cl('Bots', 'Nettoyer');
  console.log('nettoyé', await A.evaluate(() => __t.Net.partie.nbRadio));
  await cl('Place', 'Amener');
  await A.mouse.click(600, 300);
  await A.waitForTimeout(300);
  await cl('Puissance', 'VIII');
  console.log(
    'tempête',
    await A.evaluate(() => [
      __t.Net.partie.tempete.f,
      Math.round(
        __t.ex(
          Math.round(__t.Net.partie.tempete.y / 100) * 1000 + Math.round(__t.Net.partie.tempete.x / 100),
        ),
      ),
    ]),
    await b('Puissance', 'VIII').getAttribute('class'),
  );
  await A.keyboard.press('Escape');
  await A.selectOption('#ptest select', { index: 0 });
  await cl('Terres', '75 %');
  await A.waitForTimeout(1300);
  console.log('Roi', await A.isVisible('#couronne'), '| chez Bob', await B.isVisible('#couronne'));
  await cl('Règne', '1 min');
  await cl('Éliminer', 'Tuer');
  await A.waitForTimeout(400);
  console.log('mort', await A.isVisible('#mort'), '| panneau encore là', await A.isVisible('#ptest'));
  await A.screenshot({ path: capture('p3') });
  await A.click('#mfantome');
  await A.waitForTimeout(700);
  console.log('revenu', await A.evaluate(() => __t.Net.partie.pays[1].vivant));
  await A.click('#jouer');
  await A.waitForTimeout(200);
  console.log('mini-jeu ouvert : panneau caché', !(await A.isVisible('#ptest')));
  console.log(
    'tchat de Bob :',
    (await B.$$eval('#tlignes div', (l) => l.map((x) => x.textContent).filter((t) => /Test/.test(t)))).slice(
      0,
      4,
    ),
    '| lignes chez A :',
    await A.$$eval('#tlignes div', (l) => l.filter((x) => /Test/.test(x.textContent)).length),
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
  for (let k = 0; k < 2 && !(await B.isVisible('#accueil')); k++) {
    await B.click('#quitter');
    await B.waitForTimeout(300);
  }
  await B.click('#solo');
  await alt(B);
  await B.click('#lancer');
  await B.waitForTimeout(400);
  await B.mouse.click(...(await at(B, 3.6, 48.6)));
  await B.waitForSelector('#ptest:not([hidden])', { timeout: 12000 });
  await B.locator('#tvite button', { hasText: '×10' }).click();
  const t1 = await B.evaluate(() => __t.Net.partie.tour);
  await B.waitForTimeout(2000);
  console.log('solo ×10 :', (await B.evaluate(() => __t.Net.partie.tour)) - t1, 'tours en 2 s');
  await B.click('#btest');
  console.log('bouton Test : panneau fermé', !(await B.isVisible('#ptest')));
  for (let k = 0; k < 2 && !(await B.isVisible('#accueil')); k++) {
    await B.click('#quitter');
    await B.waitForTimeout(300);
  }
  console.log('après Quitter', await B.isVisible('#ptest'), await B.isVisible('#btest'));
});
