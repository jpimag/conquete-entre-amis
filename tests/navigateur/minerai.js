// Minerais et émeraude à la souris, à deux joueurs, puis nuances sur plusieurs pays
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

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
  await A.waitForTimeout(6500);
  for (let k = 0; k < 6; k++) {
    for (const g of [A, B]) {
      await g.evaluate(() => {
        const n = __t.Net;
        n.ordre(1, 0, 40, n.partie.pays[n.siege].bord[0]);
      });
    }
    await A.waitForTimeout(700);
  }
  // même réserve chez les deux, au même tour
  const T = (await A.evaluate(() => __t.Net.partie.tour)) + 8;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      S.pas = (o) => {
        if (S.tour === T) {
          for (const i of [1, 2]) {
            S.pays[i].ressources = [4, 2, 2, 1];
          }
        }
        pas(o);
      };
    }, T);
  }
  await A.waitForTimeout(1500);
  await A.evaluate(() => {
    const S = __t.partie;
    let x = 0;
    let y = 0;
    let n = 0;
    S.proprio.forEach((q, i) => {
      if (q === 1) {
        x += i % 1000;
        y += (i / 1000) | 0;
        n++;
      }
    });
    __t.vers(x / n, y / n, 12);
  });
  await A.waitForTimeout(300);
  const ou = () =>
    A.evaluate(() => {
      const S = __t.partie;
      let b = -1;
      let m = 1e9;
      S.proprio.forEach((q, i) => {
        if (q !== 1) {
          return;
        }
        const d = Math.hypot(
          640 - (__t.cam.x + ((i % 1000) + 0.5) * __t.cam.z),
          300 - (__t.cam.y + (((i / 1000) | 0) + 0.5) * __t.cam.z),
        );
        if (d < m) {
          m = d;
          b = i;
        }
      });
      return [__t.cam.x + ((b % 1000) + 0.5) * __t.cam.z, __t.cam.y + (((b / 1000) | 0) + 0.5) * __t.cam.z];
    });
  const vu = () => {
    const S = __t.Net.partie;
    const c = [0, 0, 0, 0];
    S.minerais.forEach((r) => c[r]++);
    return JSON.stringify([c.slice(1), S.pays[1].ressources, S.empreinte() && 0]);
  };
  await A.click('#res button >> nth=0');
  console.log('choisi :', await A.textContent('#annonce'));
  const q = await ou();
  for (let k = 0; k < 3; k++) {
    await A.mouse.click(q[0], q[1]);
    await A.waitForTimeout(250);
  }
  await A.waitForTimeout(1200);
  console.log('3 clics de fer, A', await A.evaluate(vu), 'B', await B.evaluate(vu));
  await A.mouse.move(q[0] + 60, q[1] - 60);
  await A.waitForTimeout(200);
  await A.screenshot({ path: capture('n1') });
  await A.click('#res button >> nth=1');
  await A.mouse.click(q[0], q[1]);
  await A.waitForTimeout(1200);
  await A.waitForTimeout(300);
  console.log('1 diamant, A', await A.evaluate(vu), 'B', await B.evaluate(vu));
  await A.mouse.click(q[0], q[1], { button: 'right' });
  await A.waitForTimeout(100);
  console.log('clic droit : minerai lâché', (await A.$$eval('#res .pris', (l) => l.length)) === 0);
  // émeraude sur Bob par la roue
  await A.evaluate(() => {
    const b = __t.partie.pays[2].bord[0];
    __t.vers(b % 1000, (b / 1000) | 0, 12);
  });
  await A.waitForTimeout(300);
  const pb = await A.evaluate(() => {
    const S = __t.partie;
    const i = S.proprio.findIndex((q) => q === 2);
    return [__t.cam.x + ((i % 1000) + 0.5) * __t.cam.z, __t.cam.y + (((i / 1000) | 0) + 0.5) * __t.cam.z];
  });
  await A.mouse.click(pb[0], pb[1], { button: 'right' });
  await A.waitForTimeout(300);
  await A.screenshot({ path: capture('n2') });
  await A.click('#roue button:has-text("Forcer")');
  await B.waitForTimeout(900);
  console.log(
    'alliés',
    await A.evaluate(() => __t.partie.allies(1, 2)),
    await B.evaluate(() => __t.partie.allies(1, 2)),
    '| tchat de Bob :',
    await B.$eval('#tlignes div:last-child', (x) => x.textContent),
    '| alerte :',
    await B.textContent('#journal'),
  );
  await B.evaluate(() => __t.Net.ordre(6, 1));
  await A.waitForTimeout(700);
  console.log(
    'Bob trahit :',
    await A.evaluate(() => [__t.partie.allies(1, 2), __t.partie.estTraitre(__t.partie.pays[2])].join()),
  );
  await A.click('#res button >> nth=2');
  await A.mouse.click(pb[0], pb[1]);
  await A.waitForTimeout(700);
  console.log(
    'émeraude puis clic : alliés',
    await A.evaluate(() => __t.partie.allies(1, 2)),
    'reste',
    await A.evaluate(() => __t.partie.pays[1].ressources[2]),
  );
  await A.click('#res button >> nth=2');
  console.log('plus rien :', await A.textContent('#annonce'));
  await A.waitForTimeout(400);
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
  // nuances : trois taches sur chaque pays, en local
  await A.evaluate(() => {
    const S = __t.partie;
    for (const p of S.pays) {
      if (p && p.vivant && p.sorte === 1) {
        const v = [];
        S.proprio.forEach((q, i) => {
          if (q === p.id) {
            v.push(i);
          }
        });
        let x0 = 1e9;
        let x1 = 0;
        for (const i of v) {
          x0 = Math.min(x0, i % 1000);
          x1 = Math.max(x1, i % 1000);
        }
        for (const i of v) {
          const f = ((i % 1000) - x0) / (x1 - x0 + 1);
          S.minerais[i] = f < 0.25 ? 1 : f < 0.5 ? 2 : f < 0.75 ? 3 : 0;
          S.casesModifiees.push(i);
        }
      }
    }
    __t.vers(430, 290, 5.5);
  });
  await A.waitForTimeout(500);
  await A.screenshot({ path: capture('n3') });
});
