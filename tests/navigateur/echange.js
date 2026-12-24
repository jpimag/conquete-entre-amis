// Or ×2 et changement de pays dans la vraie page, à deux joueurs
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
  for (let k = 0; k < 4; k++) {
    await B.evaluate(() => __t.Net.ordre(1, 0, 25));
    await A.waitForTimeout(700);
  }
  const an = () => A.textContent('#annonce');
  const c = (i) => '#cases button >> nth=' + i;
  const n = (g) => g.evaluate(() => [1, 2].map((i) => __t.Net.partie.pays[i].cases));
  const jo = (g) => g.$$eval('#journal div', (l) => l.map((x) => x.textContent));
  console.log(
    'cases',
    await A.$$eval('#cases button', (l) => l.map((b) => b.textContent + (b.disabled ? ' bloqué' : ''))),
  ); // l'or est donné au même tour chez les deux, sinon le test lui-même crée un écart d'un tour de revenus
  const T0 = (await A.evaluate(() => __t.Net.partie.tour)) + 8;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      S.pas = (o) => {
        pas(o);
        if (S.tour === T) {
          S.pays[1].or = 161e6;
        }
      };
    }, T0);
  }
  await A.waitForTimeout(1300);
  const cp = await Promise.all(
    [A, B].map((g) =>
      g.evaluate(
        (T) =>
          new Promise((r) => {
            const S = __t.Net.partie;
            const pas = S.pas;
            S.pas = (o) => {
              pas(o);
              if (S.tour === T) {
                r(S.empreinte());
              }
            };
          }),
        T0 + 22,
      ),
    ),
  );
  verif('identiques avant achat', cp[0] === cp[1]);
  const o1 = await A.textContent('#orS');
  await A.click(c(4));
  await A.waitForTimeout(500);
  console.log(
    'Or ×2 :',
    o1,
    '→',
    await A.textContent('#orS'),
    '|',
    await an(),
    '| case',
    await A.textContent(c(4)),
  );
  for (const g of [A, B]) {
    await g.evaluate(() => {
      const p = __t.Net.partie.pays[1];
      p.action = 0;
    });
  }
  await A.waitForTimeout(300);
  await A.click(c(5));
  await A.waitForTimeout(250);
  console.log(await an(), '| case active', await A.$eval(c(5), (b) => b.classList.contains('choix')));
  await A.screenshot({ path: capture('e1') });
  await A.evaluate(() => {
    const b = __t.Net.partie.pays[2].cadre;
    __t.vers((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 6);
  });
  await A.waitForTimeout(250);
  const pb = await A.evaluate(() => {
    const S = __t.Net.partie;
    const l = [...S.proprio.keys()].filter((i) => S.proprio[i] === 2);
    const i = l[l.length >> 1];
    return [__t.ex(i), __t.ey(i)];
  });
  console.log('avant [A,B]', await n(A));
  await A.mouse.click(...pb);
  await A.waitForTimeout(700);
  console.log('après', await n(A), await n(B), '| A lit', await an(), '| B lit', await jo(B));
  await A.waitForTimeout(700);
  await A.screenshot({ path: capture('e3') });
  await B.screenshot({ path: capture('e4') });
  console.log('tchat', await B.$$eval('#tlignes div', (l) => l.slice(-1).map((x) => x.textContent)));
  await A.evaluate(() => {});
  await A.keyboard.press('Escape');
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
