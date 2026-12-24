// Les mini-jeux dans la vraie page, joués à la souris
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
  const nb = (n) => A.click('.mnb button >> text=/^' + n + '$/', { delay: 0 });
  const etat = () =>
    A.evaluate(() => [
      document.querySelectorAll('.mnb .ok').length,
      document.querySelector('#mjeu p')?.textContent,
    ]);
  console.log('bouton :', await A.innerText('#jouer').then((t) => t.split('\\n').join(' '))); // le vrai tirage, vu à travers le bouton : 400 ouvertures
  console.log(
    'tirage nombres / câbles',
    await A.evaluate(() => {
      const n = [0, 0];
      for (let k = 0; k < 400; k++) {
        document.getElementById('jouer').disabled = false;
        document.getElementById('jouer').click();
        n[document.querySelector('.mnb') ? 0 : 1]++;
        MiniJeux.fermer();
      }
      return n;
    }),
  );
  await A.evaluate(() => {
    let k = 0;
    MiniJeux.tirer = () => k++ % 2;
  });
  await A.waitForTimeout(200);
  await A.click('#jouer');
  await A.waitForTimeout(200);
  console.log(
    'cases',
    await A.$$eval('.mnb button', (l) => [l.length, new Set(l.map((b) => b.textContent)).size]),
  );
  for (let n = 1; n <= 5; n++) {
    await nb(n);
  }
  console.log('après 1 à 5', await etat());
  await A.screenshot({ path: capture('j1') });
  await nb(9);
  await A.waitForTimeout(100);
  await A.screenshot({ path: capture('j2') });
  await A.waitForTimeout(500);
  console.log('après une erreur', await etat());
  await A.mouse.click(640, 300);
  await A.waitForTimeout(200);
  console.log(
    'clic sur la carte : toujours ouvert',
    await A.isVisible('.mnb'),
    '| bouton inactif',
    await A.isDisabled('#jouer'),
  );
  for (let n = 1; n <= 40; n++) {
    await nb(n);
  }
  await A.waitForTimeout(350);
  console.log('fini', await etat(), await A.textContent('#boost'));
  await A.waitForTimeout(900);
  console.log(
    'fermé tout seul',
    !(await A.isVisible('#mjeu')),
    '| annonce :',
    await A.textContent('#annonce'),
  );
  await A.waitForTimeout(3500);
  await A.click('#jouer');
  await A.waitForTimeout(250);
  const bouts = await A.evaluate(() => {
    const r = [[], []];
    for (const e of document.querySelectorAll('.mcables [data-c]')) {
      const b = e.getBoundingClientRect();
      const k = e.previousSibling.getAttribute('fill');
      r[+e.dataset.c].push([k, b.x + b.width * (e.dataset.c === '1' ? 0.8 : 0.2), b.y + b.height / 2]);
    }
    return r;
  });
  console.log(
    'câbles',
    bouts.map((l) => l.length),
    'couleurs',
    new Set(bouts[0].map((b) => b[0])).size,
  );
  const tirer = async (a, b) => {
    await A.mouse.move(a[1], a[2]);
    await A.mouse.down();
    await A.mouse.move((a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    await A.mouse.move(b[1], b[2]);
    await A.mouse.up();
  };
  const droite = (k) => bouts[1].find((b) => b[0] === k);
  const on = () => A.$$eval('.lampe.on', (l) => l.length);
  for (const g of bouts[0].slice(0, 5)) {
    await tirer(g, droite(g[0]));
  }
  console.log('reliés', await on());
  const g = bouts[0][6];
  await tirer(g, [0, (g[1] + droite(g[0])[1]) / 2, g[2]]);
  console.log('lâché dans le vide, reliés', await on());
  await A.mouse.move(g[1], g[2]);
  await A.mouse.down();
  await A.mouse.move(g[1] + 130, g[2] + 40);
  await A.screenshot({ path: capture('j3') });
  await A.mouse.up();
  await tirer(
    g,
    bouts[1].find((b) => b[0] !== g[0] && !bouts[0].slice(0, 5).some((x) => x[0] === b[0])),
  );
  await A.waitForTimeout(700);
  console.log('après une erreur, reliés', await on());
  for (const [i, g] of bouts[0].entries()) {
    if (i % 2) {
      await tirer(droite(g[0]), g);
    } else {
      await tirer(g, droite(g[0]));
    }
  }
  await A.waitForTimeout(200);
  console.log('tous reliés', await on());
  await A.screenshot({ path: capture('j4') });
  await A.waitForTimeout(1300);
  console.log(
    'fermé',
    !(await A.isVisible('#mjeu')),
    await A.textContent('#boost'),
    '| chez Bob :',
    await B.evaluate(() => __t.Net.partie.pays[1].jeux),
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
  await A.click('#jouer');
  await A.waitForTimeout(200);
  for (let k = 0; k < 2 && !(await A.isVisible('#accueil')); k++) {
    await A.click('#quitter');
    await A.waitForTimeout(400);
  }
  console.log('après Quitter, mini-jeu visible :', await A.isVisible('#mini'));
});
