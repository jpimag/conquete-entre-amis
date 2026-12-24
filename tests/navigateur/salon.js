// Un salon à quatre : même partie partout, un joueur revient, l'hôte s'en va
import { capture, jouer } from '../outils/page.js';
import { verif } from '../outils/verif.js';

await jouer(async ({ pg, at, etat }) => {
  const A = await pg();
  await A.fill('#nom', 'Alice');
  await A.click('#creer');
  await A.waitForTimeout(400);
  const code = await A.textContent('#lecode');
  const L = [A];
  for (const n of ['Bob', 'Chloé', 'David']) {
    const g = await pg();
    await g.fill('#nom', n);
    await g.fill('#code', code.toLowerCase());
    await g.click('#rejoindre');
    L.push(g);
  }
  await A.waitForTimeout(1200);
  await A.screenshot({ path: capture('b1') });
  await A.click('#lancer');
  await A.waitForTimeout(1500);
  const dep = [
    [3, 47.5],
    [-4, 39],
    [20, 53.6],
    [36, 51.5],
  ];
  for (let i = 0; i < 4; i++) {
    await L[i].mouse.click(...(await at(L[i], ...dep[i])));
  }
  await A.waitForTimeout(6500);
  for (let k = 0; k < 10; k++) {
    for (const g of L) {
      await g.evaluate(() => {
        const S = __t.Net.partie;
        const m = __t.Net.siege;
        for (const i of S.pays[m].bord) {
          for (const n of [i - 1, i + 1, i - 1000, i + 1000]) {
            if (Moteur.terre[n] && S.proprio[n] !== m) {
              return __t.Net.ordre(1, S.proprio[n], 25, n);
            }
          }
        }
      });
    }
    await A.waitForTimeout(700);
  }
  const pareil = async (l) => {
    await Promise.all(
      l.map((g) =>
        g.evaluate(() => {
          window.__h = {};
          const n = __t.Net;
          if (!window.__p) {
            window.__p = 1;
            const f = () => {
              const S = n.partie;
              if (S && !S.__w) {
                S.__w = 1;
                const o = S.pas;
                S.pas = (x) => {
                  o(x);
                  if (S.tour % 10 === 0) {
                    window.__h[S.tour] = S.empreinte();
                  }
                };
              }
            };
            setInterval(f, 20);
          }
        }),
      ),
    );
    await l[0].waitForTimeout(3000);
    const H = await Promise.all(l.map((g) => g.evaluate(() => window.__h)));
    const c = Object.keys(H[0]).filter((k) => H.every((h) => k in h));
    const n = c.filter((k) => H.every((h) => h[k] === H[0][k])).length;
    verif(
      'même partie chez tout le monde',
      c.length > 0 && n === c.length,
      `${n} tours identiques sur ${c.length} comparés`,
    );
  };
  await pareil(L);
  for (const g of L) {
    console.log(JSON.stringify(await etat(g)));
  }
  {
    const m = await A.evaluate(() => __max);
    verif('messages sous la limite de 4 Ko', m <= 4096, m + ' octets');
  }
  await L[2].reload();
  await L[2].waitForSelector('#reprendre:not([hidden]):not([disabled])');
  await L[2].click('#reprendre');
  await L[2].waitForTimeout(3000);
  {
    const e = await etat(L[2]);
    verif('Chloé revient dans la partie', e.mode === 'jeu' && e.tour > 0, JSON.stringify(e));
  }
  await A.close();
  await L[1].waitForTimeout(5500);
  console.log('hôte parti');
  await pareil(L.slice(1));
  for (const g of L.slice(1)) {
    console.log(JSON.stringify(await etat(g)));
  }
});
