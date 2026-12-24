// Autel maudit dans la vraie page, à deux joueurs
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
  await A.waitForTimeout(7000);
  const cs = '#magies button >> nth=1';
  const an = () => A.textContent('#annonce');
  const mg = () => A.textContent('#res button >> nth=4');
  await A.click(cs);
  console.log('sans magie :', await an());
  for (const g of [A, B]) {
    await g.evaluate(() => {
      __t.Net.partie.pays[1].ressources[4] = 60;
    });
  }
  await A.waitForTimeout(300);
  await A.click(cs);
  const mi = await A.evaluate(() => {
    const S = __t.Net.partie;
    const c = [...S.proprio.keys()].filter((i) => S.proprio[i] === 1);
    const i = c[c.length >> 1];
    return [__t.ex(i), __t.ey(i)];
  });
  await A.mouse.move(...mi);
  await A.waitForTimeout(200);
  await A.screenshot({ path: capture('m1') });
  await A.mouse.click(...mi);
  await A.waitForTimeout(400);
  console.log('posé, magie', await mg(), '| case :', await A.textContent(cs));
  await A.click(cs);
  console.log('trop tôt :', await an());
  await A.waitForTimeout(5200);
  await A.click(cs);
  console.log(
    'prêt :',
    await A.textContent(cs),
    '|',
    await A.textContent('#maudit b'),
    '| boutons bloqués',
    await A.$$eval('#maudit button', (l) => l.map((b) => b.disabled)),
  );
  await A.mouse.click(...mi);
  console.log('sur soi :', await an());
  await A.evaluate(() => {
    const b = __t.Net.partie.pays[2].bord[0];
    __t.vers(b % 1000, (b / 1000) | 0, 6);
  });
  await A.waitForTimeout(200);
  const bb = await A.evaluate(() => {
    const S = __t.Net.partie;
    const c = [...S.proprio.keys()].filter((i) => S.proprio[i] === 2);
    const i = c[c.length >> 1];
    return [__t.ex(i), __t.ey(i)];
  });
  await A.mouse.click(...bb);
  await A.waitForTimeout(300);
  console.log(
    'cible :',
    await A.textContent('#maudit b'),
    await A.$$eval('#maudit button', (l) => l.map((b) => b.textContent)),
  );
  const tr = (g) => g.evaluate(() => Math.round(__t.Net.partie.pays[2].troupes / 10));
  const ti = () => A.textContent('#maudit b');
  const bl = () =>
    A.$$eval('#maudit button', (l) => l.map((b) => b.textContent + (b.disabled ? ' bloqué' : '')));
  const t0 = await tr(A);
  console.log('au départ :', await bl());
  await A.click('#maudit button >> nth=0');
  await A.waitForTimeout(400);
  console.log('après 1 :', await ti());
  await A.click('#maudit button >> nth=3');
  await A.waitForTimeout(350);
  console.log('après Tout :', await ti(), '| Bob', t0, '→', await tr(A), '| magie', await mg());
  await A.waitForTimeout(1500);
  console.log('repousse, de nouveau possible :', await ti(), await bl());
  console.log(
    'tchat de Bob',
    await B.$$eval('#tlignes div', (l) => l.slice(-1).map((x) => x.textContent)),
    '| alerte',
    await B.$$eval('#journal div', (l) => l.map((x) => x.textContent)),
  );
  const ef = (g) => g.isVisible('#effets');
  const oS = (g) => g.textContent('#orS');
  console.log(
    'malus affiché chez A',
    await ef(A),
    await A.innerText('#effets').then((t) => t.split(/\s+/).join(' ')),
    '| chez B',
    await ef(B),
    '| or/s A',
    await oS(A),
    'B',
    await oS(B),
  );
  await A.click('#or');
  console.log('détail :', await an());
  await B.evaluate(() => __t.Net.ordre(4, 1));
  await A.waitForTimeout(500);
  const bo = async (q) => {
    const b = await (await A.$(q)).boundingBox();
    return [b.x, b.y, b.x + b.width, b.y + b.height].map(Math.round);
  };
  console.log(
    'cadres : malus',
    await bo('#effets'),
    'journal',
    await bo('#journal'),
    'barre',
    await bo('#barre'),
    'actions',
    await bo('#apan'),
  );
  await A.screenshot({ path: capture('m3') });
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
  const bd = '#effets button';
  await A.click(bd);
  console.log('1er clic :', await A.textContent(bd), '| autel encore là', await ef(A));
  await A.screenshot({ path: capture('m5') });
  await A.waitForTimeout(3200);
  console.log('3 s après :', await A.textContent(bd));
  await A.click(bd);
  await A.click(bd);
  await A.waitForTimeout(500);
  console.log(
    'détruit : malus visible',
    await ef(A),
    '| panneau',
    await A.isVisible('#maudit'),
    '| or/s',
    await oS(A),
    '|',
    await an(),
    '| case',
    await A.textContent(cs),
    '| tchat de Bob',
    await B.$$eval('#tlignes div', (l) => l.slice(-1).map((x) => x.textContent)),
  );
  {
    const t = (await A.evaluate(() => __t.Net.partie.tour)) + 6;
    const [x, y] = await Promise.all(
      [A, B].map((g) =>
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
        ),
      ),
    );
    verif('identiques après destruction', x === y);
  }
  {
    const ch = '#magies button >> nth=3';
    const v = await A.textContent(ch);
    await A.click(ch);
    await A.waitForTimeout(400);
    console.log('hâte :', v, '→', await A.textContent(ch), '|', await an(), '| magie', await mg());
    await A.click('#cases button >> nth=0');
    await A.waitForTimeout(300);
    console.log('attente affichée :', await A.textContent('#aetat'));
    await A.screenshot({ path: capture('h1') });
  }
  await A.keyboard.press('Escape');
  console.log('Échap ferme :', !(await A.isVisible('#maudit')));
  await A.click('#bats button >> nth=0');
  console.log('bâtiments normaux :', await an(), await A.$$eval('#bats button', (l) => l.length));
  for (let k = 0; k < 2 && !(await A.isVisible('#accueil')); k++) {
    await A.click('#quitter');
    await A.waitForTimeout(400);
  }
  console.log(
    'après Quitter, malus visible :',
    await ef(A),
    '| accueil',
    await A.isVisible('#accueil'),
    '| barre',
    await A.isVisible('#bas'),
  );
  await A.screenshot({ path: capture('m4') });
});
