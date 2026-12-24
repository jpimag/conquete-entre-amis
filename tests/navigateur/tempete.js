// La tempête dans la vraie page : dessin, malus affiché, casse
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ c, pg, at }) => {
  await c.addInitScript(() => {
    const f = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const n = f.call(this);
      if (!window.__an) {
        window.__an = this.createAnalyser();
        window.__an.fftSize = 2048;
      }
      n.connect(window.__an);
      return n;
    };
  });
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
  for (let k = 0; k < 12; k++) {
    for (const g of [A, B]) {
      await g.evaluate(() => __t.Net.ordre(1, 0, 30));
    }
    await A.waitForTimeout(700);
  }
  await A.evaluate(() => {
    const t = __t.Net.partie.tempete;
    __t.vers(t.x / 100, t.y / 100, 5);
  });
  await A.waitForTimeout(250);
  await A.screenshot({ path: capture('t1') });
  console.log('début, force', await A.evaluate(() => __t.Net.partie.tempete.f));
  // au même tour chez les deux : force maximale, posée sur la frontière de A
  const T0 = (await A.evaluate(() => __t.Net.partie.tour)) + 8;
  for (const g of [A, B]) {
    await g.evaluate((T) => {
      const S = __t.Net.partie;
      const pas = S.pas;
      S.pas = (o) => {
        pas(o);
        if (S.tour === T) {
          S.debut -= 1200;
          const p = S.pays[1];
          const c = p.bord[p.bord.length >> 1];
          Object.assign(S.tempete, { x: (c % 1000) * 100, y: ((c / 1000) | 0) * 100, vx: 0, vy: 0, but: c });
        }
      };
    }, T0);
  }
  await A.waitForTimeout(1500);
  await A.evaluate(() => {
    const t = __t.Net.partie.tempete;
    __t.vers(t.x / 100, t.y / 100, 9);
  });
  await A.waitForTimeout(1300);
  console.log(
    'force',
    await A.evaluate(() => [__t.Net.partie.tempete.f, __t.Net.partie.tempete.v]),
    '| malus chez A :',
    (await A.isVisible('#effetT')) && (await A.innerText('#effetT')).split(/\\s+/).join(' '),
    '| chez B :',
    await B.isVisible('#effetT'),
  );
  await A.screenshot({ path: capture('t2') });
  await A.waitForTimeout(3000);
  await A.screenshot({ path: capture('t3') });
  const vol = async (z) => {
    await A.evaluate((z) => {
      const t = __t.Net.partie.tempete;
      __t.vers(t.x / 100, t.y / 100, z);
    }, z);
    await A.waitForTimeout(200);
    return (await A.evaluate(() => Aspirateur.volume)).toFixed(3);
  };
  console.log(
    'volume : zoom 2',
    await vol(2),
    '| zoom 6',
    await vol(6),
    '| zoom 12',
    await vol(12),
    '| zoom 20',
    await vol(20),
    '| loin',
    await A.evaluate(async () => {
      const t = __t.Net.partie.tempete;
      __t.vers(t.x / 100 + (t.x > 5e4 ? -300 : 300), t.y / 100, 20);
      await new Promise((r) => setTimeout(r, 200));
      return Aspirateur.volume;
    }),
  );
  // niveau réel qui sort des haut-parleurs, mesuré sur 1,5 s
  const niveau = async (z) => {
    if (z) {
      await vol(z);
    }
    await A.waitForTimeout(700);
    return A.evaluate(async () => {
      const a = window.__an;
      if (!a) {
        return 'pas de son';
      }
      const d = new Float32Array(a.fftSize);
      const l = [];
      for (let i = 0; i < 30; i++) {
        a.getFloatTimeDomainData(d);
        l.push(Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length));
        await new Promise((r) => setTimeout(r, 50));
      }
      return Math.min(...l).toFixed(3) + ' à ' + Math.max(...l).toFixed(3);
    });
  };
  console.log('son réel : zoom 20', await niveau(20), '| zoom 6', await niveau(6));
  const gk = '#magies button >> nth=4';
  for (const g of [A, B]) {
    await g.evaluate(() => {
      __t.Net.partie.pays[1].ressources[4] = 25;
    });
  }
  await A.waitForTimeout(300);
  await A.click(gk);
  await A.waitForTimeout(300);
  await A.evaluate(() => {
    const t = __t.Net.partie.tempete;
    __t.vers(t.x / 100, t.y / 100, 2.6);
  });
  await A.waitForTimeout(1500);
  console.log(
    'géante, rayon',
    await A.evaluate(() => __t.Net.partie.tempete.r),
    '| case',
    await A.textContent(gk),
    '|',
    await B.$$eval('#tlignes div', (l) => l.at(-1).textContent),
  );
  await A.screenshot({ path: capture('t4') });
  await A.waitForTimeout(7000);
  const cl = await A.evaluate(() => {
    const S = __t.Net.partie;
    const l = S.traces(1);
    if (!l.length) {
      return null;
    }
    const i = l[0];
    __t.vers(i % 1000, (i / 1000) | 0, 7);
    return [i, l.length];
  });
  if (cl) {
    await A.waitForTimeout(150);
    await A.screenshot({ path: capture('t5') });
    cl[0] = await A.evaluate(() =>
      __t.Net.partie.traces(1).find((i) => {
        const x = __t.ex(i);
        const y = __t.ey(i);
        return __t.Net.partie.radio[i] === 2 && x > 350 && x < 900 && y > 230 && y < 430;
      }),
    );
    const v = () => A.evaluate(() => [__t.Net.partie.pays[1].cases, __t.Net.partie.traces(1).length]);
    const a = await v();
    await A.mouse.click(...(await A.evaluate((i) => [__t.ex(i), __t.ey(i)], cl[0])));
    const m = await A.textContent('#annonce');
    await A.waitForTimeout(2500);
    console.log('nettoyage [cases, traces] :', a, '→', await v(), '|', m);
    await A.screenshot({ path: capture('t6') });
  } else {
    console.log('pas de trace à portée');
  }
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
  console.log('après Quitter, malus visible :', await A.isVisible('#effetT'));
});
