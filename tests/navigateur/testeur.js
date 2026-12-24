// Mode testeur : Alt+585 dans le salon, à deux joueurs puis en solo
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ pg, at }) => {
  const alt = async (g, t) => {
    await g.keyboard.down('Alt');
    for (const k of t) {
      await g.keyboard.press(k);
    }
    await g.keyboard.up('Alt');
    await g.waitForTimeout(250);
  };
  const N = (n) => [...n].map((c) => 'Numpad' + c);
  const D = (n) => [...n].map((c) => 'Digit' + c);
  const A = await pg();
  await alt(A, N('585'));
  console.log('accueil, sans effet :', (await A.evaluate(() => __t.Net.testeur)) === false);
  await A.fill('#nom', 'InfinityFaster');
  await A.click('#creer');
  await A.waitForTimeout(400);
  const code = await A.textContent('#lecode');
  const B = await pg();
  await B.fill('#nom', 'Bob');
  await B.fill('#code', code);
  await B.click('#rejoindre');
  await A.waitForTimeout(900);
  const vu = (g) => g.isVisible('#testeur');
  await alt(A, N('58'));
  await alt(A, N('5'));
  console.log('58 puis 5 en deux fois : ', await vu(A));
  for (const k of N('585')) {
    await A.keyboard.press(k);
  }
  console.log('sans Alt :', await vu(A));
  await alt(A, N('585'));
  console.log('Alt+585 pavé :', await vu(A));
  await alt(A, D('585'));
  console.log('refait = coupé :', await vu(A));
  await alt(A, D('585'));
  console.log('chiffres du haut :', await vu(A));
  await B.waitForTimeout(400);
  console.log('Bob voit', await B.$$eval('#places li', (l) => l.map((x) => x.textContent)));
  await A.screenshot({ path: capture('s1') });
  await A.click('#lancer');
  await A.waitForTimeout(700);
  await A.mouse.click(...(await at(A, 3.6, 48.6)));
  await A.waitForTimeout(200);
  await B.mouse.click(...(await at(B, -4, 39.5)));
  await A.waitForTimeout(6800);
  const or = () => __t.Net.partie.pays.slice(1, 3).map((p) => p.or);
  console.log(
    'or vu par A',
    await A.evaluate(or),
    'par B',
    await B.evaluate(or),
    '| affiché A',
    await A.textContent('#orT'),
    'B',
    await B.textContent('#orT'),
  );
  await A.click('#cases button >> nth=1');
  await A.waitForTimeout(300);
  await A.click('#cases button >> nth=1');
  await A.waitForTimeout(300);
  await A.click('#cases button >> nth=1');
  await A.waitForTimeout(400);
  console.log(
    'mine niveau',
    await A.evaluate(() => __t.partie.pays[1].mine + 1),
    'or',
    await A.textContent('#orT'),
  );
  {
    // compte les minages de chacun
    await A.evaluate(() => {
      window.__n = [0, 0];
      const N = __t.Net;
      const ev = N.evts;
      N.evts = (l) => {
        for (const e of l) {
          if (e.t === 'action' && e.x === 0) {
            __n[e.p - 1]++;
          }
        }
        ev(l);
      };
    });
    for (let k = 0; k < 8; k++) {
      for (const g of [A, B]) {
        await g.click('#cases button >> nth=0', { timeout: 300 }).catch(() => 0);
      }
      await A.waitForTimeout(180);
    }
    await A.waitForTimeout(400);
    console.log(
      '8 clics sur Miner : testeur',
      await A.evaluate(() => __n[0]),
      'fois, Bob',
      await A.evaluate(() => __n[1]),
      'fois | état testeur :',
      await A.textContent('#aetat'),
      '| Bob :',
      await B.textContent('#aetat'),
    );
  }
  {
    const mg = (g) => g.textContent('#res button >> nth=4');
    const v = [await A.textContent('#cases button >> nth=3'), await mg(A)];
    for (let k = 0; k < 3; k++) {
      await A.click('#cases button >> nth=3');
      await A.waitForTimeout(250);
      v.push((await mg(A)) + ' (' + (await A.textContent('#annonce')) + ')');
    }
    console.log('magie', v, '| vu par Bob', await B.evaluate(() => __t.Net.partie.pays[1].ressources[4]));
    await A.screenshot({ path: capture('s5') });
    await A.click('#res button >> nth=4');
    console.log('clic sur la magie :', await A.textContent('#annonce'));
    const cs = '#magies button >> nth=0';
    const lit = async (g) =>
      (await g.textContent(cs)) +
      ((await g.$eval(cs, (b) => b.classList.contains('cher'))) ? ' (trop cher)' : '') +
      ' | fiole ' +
      (await mg(g));
    for (const g of [A, B]) {
      await g.evaluate(() => {
        __t.Net.partie.pays[1].ressources[4] = 5;
      });
    }
    await A.waitForTimeout(250);
    console.log('étage :', await lit(A));
    await A.click(cs);
    console.log('clic trop cher :', await A.textContent('#annonce'));
    for (const g of [A, B]) {
      await g.evaluate(() => {
        __t.Net.partie.pays[1].ressources[4] = 25;
      });
    }
    await A.waitForTimeout(250);
    await A.click(cs);
    await A.waitForTimeout(400);
    console.log(
      'acheté :',
      await A.textContent('#annonce'),
      '|',
      await lit(A),
      '| case Magie :',
      await A.textContent('#cases button >> nth=3'),
    );
    await A.screenshot({ path: capture('s6') });
    console.log(
      'vu par Bob ×',
      await B.evaluate(() => __t.Net.partie.pays[1].multi),
      '| infobulle :',
      await A.getAttribute(cs, 'title'),
    );
    const m0 = +(await mg(A));
    await A.click('#cases button >> nth=3');
    await A.waitForTimeout(300);
    console.log('gain après achat :', +(await mg(A)) - m0);
  }
  console.log('tchat de Bob', await B.$$eval('#tlignes div', (l) => l.map((x) => x.textContent)));
  await A.screenshot({ path: capture('s2') });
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
  await B.click('#quitter');
  await B.click('#quitter');
  await B.waitForTimeout(300);
  await B.click('#solo');
  await alt(B, N('585'));
  console.log('solo :', await vu(B));
  await B.click('#lancer');
  await B.waitForTimeout(400);
  console.log('solo testeur', await B.evaluate(() => __t.Net.partie.pays[1].testeur));
});
