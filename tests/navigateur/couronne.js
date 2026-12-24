// La couronne dans la vraie page, à deux : compte à rebours chez tous, chute, victoire
import { OUTIL } from '../../src/regles/index.js';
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
  await A.keyboard.down('Alt');
  for (const k of '585') {
    await A.keyboard.press('Digit' + k);
  }
  await A.keyboard.up('Alt');
  await A.waitForTimeout(250);
  await A.click('#lancer');
  await A.waitForTimeout(700);
  await A.mouse.click(...(await at(A, 3.6, 48.6)));
  await A.waitForTimeout(200);
  await B.mouse.click(...(await at(B, -4, 39.5)));
  await A.waitForTimeout(6500);
  // avec le panneau testeur : 75 % des terres, puis 40 %, puis 75 % et la fin du règne
  const etat = (g) =>
    g
      .isVisible('#couronne')
      .then(async (v) => (v ? (await g.innerText('#couronne')).split('\n').join(' · ') : 'rien'));
  const outil = (...o) => A.evaluate((o) => __t.Net.ordre(23, ...o), o);
  const vu = (g, v) =>
    g.waitForFunction((v) => document.getElementById('couronne').hidden !== v, v, {
      timeout: 15000,
      polling: 50,
    });
  await outil(OUTIL.TERRES, 1, 75);
  await vu(A, true);
  await vu(B, true);
  console.log('A :', await etat(A), '| B :', await etat(B));
  await A.waitForTimeout(300);
  await A.evaluate(() => {
    const b = __t.Net.partie.pays[__t.Net.partie.roi || 1].cadre;
    __t.vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 4);
  });
  await A.waitForTimeout(700);
  await A.screenshot({ path: capture('c1') });
  await B.screenshot({ path: capture('c2') });
  console.log(
    'tchat :',
    await B.$$eval('#tlignes div', (l) =>
      l
        .map((x) => x.textContent)
        .filter((t) => /couronn/.test(t))
        .at(-1),
    ),
  );
  await outil(OUTIL.TERRES, 1, 40);
  await vu(A, false);
  await vu(B, false);
  console.log(
    'chute : A',
    await etat(A),
    '| tchat',
    await B.$$eval('#tlignes div', (l) =>
      l
        .map((x) => x.textContent)
        .filter((t) => /couronn/.test(t))
        .at(-1),
    ),
  );
  await outil(OUTIL.TERRES, 1, 75);
  await vu(A, true);
  await outil(OUTIL.REGNE, 0, 152);
  for (const g of [A, B]) {
    await g.waitForFunction(() => document.querySelector('#couronne.urgent'), null, {
      timeout: 15000,
      polling: 50,
    });
  }
  console.log('fin de règne : A', await etat(A), '| B', await etat(B));
  await B.screenshot({ path: capture('c3') });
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
  await A.waitForSelector('#fin:not([hidden])', { timeout: 20000 });
  await A.waitForTimeout(300);
  console.log(
    'écran de fin : A',
    (await A.innerText('#fin .carte')).split('\\n')[0],
    '| B',
    await B.textContent('#ftitre'),
    '/',
    await B.textContent('#ftexte'),
    '| bandeau',
    await etat(A),
  );
  await A.screenshot({ path: capture('c4') });
});
