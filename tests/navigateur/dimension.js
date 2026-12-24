// Deuxième dimension dans la vraie page : A envoie Bob, Bob croit que tout le monde l'attaque
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ pg, at }) => {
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
  await A.waitForTimeout(6500);
  for (let k = 0; k < 5; k++) {
    await B.evaluate(() => __t.Net.ordre(1, 0, 25));
    await A.waitForTimeout(900);
  }
  const cd = '#magies button >> nth=2';
  const n = () => B.evaluate(() => [__t.Net.partie.pays[2].cases, __t.partie.pays[2].cases, !!__t.Net.faux]);
  const lg = (g) => g.$$eval('#tlignes div', (l) => l.map((x) => x.textContent));
  const jo = (g) => g.$$eval('#journal div', (l) => l.map((x) => x.textContent));
  const bl = () => B.evaluate(() => +getComputedStyle(document.getElementById('blanc')).opacity);
  await A.click(cd);
  console.log('sans magie :', await A.textContent('#annonce'));
  for (const g of [A, B]) {
    await g.evaluate(() => {
      __t.Net.partie.pays[1].ressources[4] = 140;
    });
  }
  await A.waitForTimeout(250);
  console.log('case', await A.textContent(cd), '|', await A.getAttribute(cd, 'title'));
  await A.click(cd);
  console.log(
    'choix :',
    await A.$$eval('#cibles button', (l) => l.map((b) => b.textContent)),
    await A.textContent('#cibles b'),
  );
  await A.screenshot({ path: capture('d0') });
  await B.evaluate(() => {
    const b = __t.Net.partie.pays[2].bord[0];
    __t.vers(b % 1000, (b / 1000) | 0, 6);
  });
  await B.waitForTimeout(200);
  console.log('avant [vrai, affiché, copie]', await n());
  await A.click('#cibles button >> nth=0');
  const t0 = Date.now();
  await A.waitForTimeout(500);
  console.log(
    'A lit :',
    await A.textContent('#annonce'),
    '| magie',
    await A.textContent('#res button >> nth=4'),
  );
  await B.waitForTimeout(900);
  console.log('1,4 s', await n(), 'notes', await jo(B));
  await B.screenshot({ path: capture('d1') });
  await B.click('#cases button >> nth=0');
  await B.keyboard.press('t');
  await B.keyboard.type('au secours');
  await B.keyboard.press('Enter');
  await B.waitForTimeout(1900);
  console.log('3,5 s', await n(), 'attaques affichées', await B.$$eval('#attaques div', (l) => l.length));
  await B.screenshot({ path: capture('d2') });
  console.log('chat de A pendant', (await lg(A)).slice(-2));
  let mx = 0;
  let tb = 0;
  let td = 0;
  while (Date.now() - t0 < 11000) {
    const o = await bl();
    if (o > 0.03 && !tb) {
      tb = Date.now() - t0;
    }
    if (o > mx) {
      mx = o;
      if (o > 0.99 && !td) {
        td = 1;
        await B.screenshot({ path: capture('d3') });
      }
    }
    if (tb && mx > 0.99 && o < 0.02) {
      break;
    }
    await B.waitForTimeout(40);
  }
  console.log('blanc à', tb, 'ms, maximum', mx, '| fini à', Date.now() - t0, 'ms');
  await B.waitForTimeout(300);
  console.log(
    'après',
    await n(),
    '| fausses lignes restantes',
    await B.$$eval('.reve', (l) => l.length),
    '| mort affiché',
    await B.isVisible('#mort'),
  );
  console.log('chat de B', (await lg(B)).slice(-3), 'notes', await jo(B));
  console.log('chat de A', (await lg(A)).slice(-2));
  await B.screenshot({ path: capture('d4') });
  console.log(
    'minage dans le rêve annulé :',
    await B.evaluate(() => __t.Net.partie.pays[2].action <= __t.Net.partie.tour),
  );
  await B.click('#cases button >> nth=0');
  await B.waitForTimeout(500);
  console.log(
    'B rejoue vraiment :',
    await A.evaluate(() => __t.Net.partie.pays[2].action > __t.Net.partie.tour),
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
});
