// Une partie en solo : commencer, bâtir, s'allier, trahir, reprendre après un rechargement
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ pg, at, etat }) => {
  const g = await pg();
  await g.screenshot({ path: capture('a1') });
  await g.fill('#nom', 'InfinityFaster');
  await g.click('#solo');
  await g.click('#lancer');
  await g.waitForTimeout(400);
  await g.screenshot({ path: capture('a2') });
  await g.mouse.click(...(await at(g, 3.6, 48.6)));
  await g.waitForTimeout(3200);
  console.log(JSON.stringify(await etat(g)));
  await g.click('#vit');
  await g.click('#vit');
  for (let k = 0; k < 9; k++) {
    const q = await g.evaluate(() => {
      const S = __t.partie;
      const m = S.pays[1];
      for (const i of m.bord) {
        for (const n of [i - 1, i + 1, i - 1000, i + 1000]) {
          if (Moteur.terre[n] && !S.proprio[n]) {
            __t.vers(n % 1000, (n / 1000) | 0, 7);
            return [__t.ex(n), __t.ey(n)];
          }
        }
      }
    });
    if (q) {
      await g.mouse.click(...q);
    }
    await g.waitForTimeout(700);
  }
  await g.keyboard.press('Space');
  await g.waitForTimeout(200);
  await g.screenshot({ path: capture('a3') });
  await g.evaluate(() => {
    const p = __t.partie.pays[1];
    p.or = 6e6;
    p.troupes = 300000;
  });
  const fait = [];
  for (const t of [0, 3, 4, 5]) {
    const q = await g.evaluate((t) => {
      const S = __t.partie;
      const p = S.pays[1];
      for (let k = 0; k < 4000; k++) {
        const i = p.bord[(k * 37) % p.bord.length] + ((k % 9) - 4) * 3 + ((k % 7) - 3) * 3000;
        if (S.proprio[i] === 1 && !S.placer(p, t, i).non) {
          __t.vers(i % 1000, (i / 1000) | 0, 7);
          return [__t.ex(i), __t.ey(i)];
        }
      }
    }, t);
    if (!q) {
      continue;
    }
    await g.keyboard.press(String(t + 1));
    await g.mouse.move(q[0] + 3, q[1]);
    await g.mouse.click(...q);
    await g.waitForTimeout(250);
    fait.push(t);
  }
  console.log('bati', fait, await g.evaluate(() => __t.partie.pays[1].nbBatiments + ''));
  const v = await g.evaluate(() => {
    const S = __t.partie;
    for (const i of S.pays[1].bord) {
      for (const n of [i - 1, i + 1, i - 1000, i + 1000]) {
        if (S.proprio[n] > 1) {
          __t.vers(n % 1000, (n / 1000) | 0, 7);
          S.pays[S.proprio[n]].relations[1] = 50;
          return [__t.ex(n), __t.ey(n), S.proprio[n], S.pays[S.proprio[n]].nom];
        }
      }
    }
  });
  await g.mouse.click(v[0], v[1], { button: 'right' });
  await g.waitForTimeout(150);
  await g.screenshot({ path: capture('a4') });
  await g.click('#roue button:has-text("Alliance")');
  await g.waitForTimeout(2500);
  verif('alliance acceptée', await g.evaluate((i) => __t.partie.pays[1].allies.has(i), v[2]), v[3]);
  await g.evaluate((i) => {
    const n = __t.partie.pays[i].bord[0];
    __t.vers(n % 1000, (n / 1000) | 0, 7);
  }, v[2]);
  await g.waitForTimeout(100);
  await g.mouse.click(640, 380, { button: 'right' });
  await g.waitForTimeout(150);
  const tb = g.locator('#roue button:has-text("Trahir")');
  if (await tb.count()) {
    await tb.click();
    await g.click('#roue button:has-text("Confirmer")');
    await g.waitForTimeout(500);
    verif(
      'trahison',
      await g.evaluate(() => __t.partie.pays[1].trahisons === 1 && __t.partie.estTraitre(__t.partie.pays[1])),
    );
  } else {
    verif('bouton Trahir', false);
  }
  await g.screenshot({ path: capture('a5') });
  await g.setViewportSize({ width: 390, height: 800 });
  await g.waitForTimeout(400);
  await g.screenshot({ path: capture('a6') });
  await g.setViewportSize({ width: 1280, height: 760 });
  await g.waitForTimeout(4500);
  await g.reload();
  await g.waitForSelector('#reprendre:not([hidden]):not([disabled])');
  await g.click('#reprendre');
  await g.waitForTimeout(2500);
  {
    const e = await etat(g);
    verif('la partie reprend après un rechargement', e.mode === 'jeu' && e.tour > 0, JSON.stringify(e));
  }
});
