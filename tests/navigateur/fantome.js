// Mort puis retour en fantôme dans la vraie page, à deux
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
  for (let k = 0; k < 8; k++) {
    await B.evaluate(() => __t.Net.ordre(1, 0, 40));
    await A.waitForTimeout(500);
  }
  // au même tour chez les deux : A n'a plus de troupes et se fait envahir
  const T0 = (await A.evaluate(() => __t.Net.partie.tour)) + 8;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      let fait = false;
      S.pas = (o) => {
        pas(o);
        const p = S.pays[1];
        if (fait || S.tour < T) {
          return;
        }
        if (!p.vivant) {
          fait = true;
          return;
        }
        p.troupes = 1;
        if (S.tour % 5 === 0) {
          const v =
            S.pays.find((q) => q && q.vivant && q.sorte === 1 && S.touche(q.id, 1)) ||
            S.pays.find((q) => q && q.vivant && q.sorte === 2 && S.touche(q.id, 1));
          if (v) {
            v.troupes = Math.max(v.troupes, 4e6);
            S.essaiAttaque(v.id, 1, 3e6);
          }
        }
      };
    }, T0);
  }
  const mort = await A.waitForSelector('#mort:not([hidden])', { timeout: 30000 }).then(
    () => true,
    () => false,
  );
  await A.waitForTimeout(300);
  console.log(
    'écran de mort',
    mort,
    '| bouton :',
    await A.innerText('#mfantome')
      .catch(() => 'absent')
      .then((t) => t.split('\\n').join(' · ')),
  );
  await A.screenshot({ path: capture('f1') });
  await A.click('#mvoir');
  await A.waitForTimeout(300);
  console.log(
    'en regardant, bouton en bas',
    await A.isVisible('#fantome'),
    '| chez Bob',
    await B.isVisible('#fantome'),
  );
  await A.screenshot({ path: capture('f2') });
  await A.click('#fantome');
  await A.waitForTimeout(900);
  console.log(
    'revenu',
    await A.evaluate(() => {
      const p = __t.Net.partie.pays[1];
      return [p.vivant, p.cases, p.libre];
    }),
    '|',
    await A.textContent('#annonce'),
    '|',
    await A.textContent('#aetat'),
    '| bouton encore là',
    await A.isVisible('#fantome'),
  );
  console.log('tchat de Bob :', await B.$$eval('#tlignes div', (l) => l.at(-1).textContent));
  await A.screenshot({ path: capture('f3') });
  console.log(
    'prix affichés',
    await A.$$eval('#cases button', (l) =>
      l.map((b) => b.lastChild.textContent + (b.disabled ? ' (bloqué)' : '')),
    ),
  );
  for (const n of [1, 0, 0, 3]) {
    await A.click('#cases button >> nth=' + n);
    await A.waitForTimeout(350);
  }
  console.log(
    'après 4 actions :',
    await A.textContent('#aetat'),
    '| mine',
    await A.evaluate(() => __t.Net.partie.pays[1].mine),
  );
  await A.click('#cases button >> nth=2');
  await A.waitForTimeout(200);
  await A.click('#cibles button:has-text("Bob")');
  console.log(
    'Bob reçoit le screamer',
    await B.waitForSelector('#screamer', { timeout: 4000, state: 'attached' }).then(
      () => true,
      () => false,
    ),
    '|',
    await A.textContent('#aetat'),
  );
  for (let k = 0; k < 5; k++) {
    await A.click('#cases button >> nth=3');
    await A.waitForTimeout(350);
  }
  console.log('les 10 utilisées :', await A.textContent('#aetat'));
  await A.click('#cases button >> nth=3');
  await A.waitForTimeout(400);
  console.log('la suivante :', await A.textContent('#aetat'));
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
  for (let k = 0; k < 2 && !(await A.isVisible('#accueil')); k++) {
    await A.click('#quitter');
    await A.waitForTimeout(400);
  }
  console.log('après Quitter, bouton visible', await A.isVisible('#fantome'));
});
