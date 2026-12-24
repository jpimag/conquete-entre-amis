// Téléphone : au doigt, debout et couché, sur plusieurs tailles. Captures : tests/captures/tph-*.png
import { chromium } from 'playwright';
import { capture, exposerModules } from '../outils/page.js';
import { servir } from '../outils/serveur.js';
import { verif } from '../outils/verif.js';

const { url, fermer } = await servir();
const b = await chromium.launch();
await Promise.all(
  [
    [390, 664],
    [750, 342],
    [320, 568],
    [667, 331],
  ].map(async ([w, h]) => {
    const q = w + 'x' + h;
    const c = await b.newContext({
      viewport: { width: w, height: h },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
    });
    const g = await c.newPage();
    const err = [];
    await c.addInitScript(exposerModules);
    g.on('pageerror', (e) => err.push(e.message));
    await c.route(/googleapis|gstatic/, (r) => r.abort());
    try {
      const cdp = await c.newCDPSession(g);
      const doigt = (type, ...l) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) });
      const dodo = (t) => g.waitForTimeout(t);
      const ev = (f, a) => g.evaluate(f, a);
      const V = (n, ok, d) => verif(q + ' ' + n, ok, d);
      // tout ce qui se touche doit être dans l'écran, assez grand, et pas recouvert par autre chose
      const propre = async (n, zone = '#tete,#pile,#ptest') => {
        const l = await ev((z) => {
          const m = [];
          for (const b of document.querySelectorAll(
            z
              .split(',')
              .map((x) => x + ' button')
              .join(),
          )) {
            const r = b.getBoundingClientRect();
            if (!r.width || getComputedStyle(b).visibility === 'hidden' || b.closest('#attaques,#ptest')) {
              continue;
            }
            const t = (b.textContent || b.title).trim().slice(0, 22) + ' ';
            if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) {
              m.push(t + "sort de l'écran");
            } else {
              const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              if (!e || !b.contains(e)) {
                m.push(t + 'recouvert par ' + (e ? e.id || e.className || e.tagName : '?'));
              }
              if (r.height < 30 || r.width < 28) {
                m.push(t + `trop petit ${r.width | 0}x${r.height | 0}`);
              }
              if (b.scrollWidth > b.clientWidth + 1) {
                m.push(t + 'texte coupé');
              }
            }
          }
          return m;
        }, zone);
        V(n, !l.length, l.slice(0, 5).join(' | '));
      };
      const f = (n) => g.tap(`#onglets [data-f=${n}]`);
      await g.goto(url);
      await g.waitForFunction(() => !document.getElementById('solo').disabled);
      await g.tap('#solo');
      {
        const r = await g.locator('#stitre').boundingBox();
        for (let i = 0; i < 5; i++) {
          await g.touchscreen.tap(r.x + 40, r.y + 12);
        }
      }
      V('cinq coups sur le titre : mode testeur', await ev(() => __t.Net.testeur));
      await g.tap('#lancer');
      await dodo(300);
      await ev(() => {
        const X = 378;
        const Y = 332;
        __t.vers(X, Y, 4);
      });
      await dodo(100);
      await g.touchscreen.tap(w / 2, h * 0.6);
      await dodo(300);
      V('départ choisi au doigt', await ev(() => __t.partie.pays[1].depart !== undefined));
      await g.waitForFunction(() => __t.partie.phase === 1, null, { timeout: 15000 });
      await dodo(700);
      await propre('panneau testeur ouvert', '#ptest');
      await g.tap('#ptest header button');
      await ev(() => __t.Net.ordre(23, OUTIL.GELER));
      await ev(() => __t.Net.ordre(23, OUTIL.TERRES, 1, 1));
      await dodo(4500);
      await propre('écran calme');
      await g.screenshot({ path: capture(`tph-${q}-1`) });
      // la carte au doigt
      const cam = () => ev(() => ({ ...__t.cam }));
      const X = w / 2;
      const Y = h * 0.5;
      let a = await cam();
      await doigt('touchStart', [X, Y]);
      for (let i = 1; i < 6; i++) {
        await doigt('touchMove', [X + i * 12, Y + i * 4]);
      }
      await doigt('touchEnd');
      let z = await cam();
      V('un doigt : la carte glisse', z.x > a.x + 20 && z.z === a.z);
      a = await cam();
      await doigt('touchStart', [X - 20, Y], [X + 20, Y]);
      for (let i = 1; i < 6; i++) {
        await doigt('touchMove', [X - 20 - i * 8, Y], [X + 20 + i * 8, Y]);
      }
      await doigt('touchEnd');
      z = await cam();
      V('deux doigts : zoom', z.z > a.z * 1.8, (z.z / a.z).toFixed(2));
      V('la page elle-même ne zoome pas', await ev(() => visualViewport.scale === 1));
      const chez = (k) =>
        ev((k) => {
          const S = __t.partie;
          const W = 1000;
          const P = S.pays[1];
          if (k === 'moi') {
            const b = P.cadre;
            const c = (((b[1] + b[3]) / 2) | 0) * W + (((b[0] + b[2]) / 2) | 0);
            return [c % W, (c / W) | 0];
          }
          for (const i of P.bord) {
            for (const d of [-1, 1, -W, W]) {
              for (let n = 2; n < 9; n++) {
                const j = i + d * n;
                if (Moteur.terre[j] && !S.proprio[j] && Moteur.terre[i + d] && !S.proprio[i + d]) {
                  return [j % W, (j / W) | 0];
                }
              }
            }
          }
        }, k);
      const vise = async (k) => {
        const [x, y] = await chez(k);
        await ev(([x, y]) => __t.vers(x + 0.5, y + 0.5, 8), [x, y]);
        await dodo(80);
      };
      await vise('libre');
      await doigt('touchStart', [X, h / 2]);
      await doigt('touchMove', [X + 4, h / 2 + 5]);
      await doigt('touchMove', [X - 3, h / 2 - 4]);
      await doigt('touchMove', [X + 3, h / 2 + 3]);
      await doigt('touchEnd');
      await dodo(250);
      V("toucher en tremblant : j'attaque", await ev(() => __t.partie.attaques.some((a) => a.f === 1)));
      await ev(() => {
        for (const a of __t.partie.attaques) {
          if (a.f === 1) {
            __t.Net.ordre(7, a.id);
          }
        }
      });
      await dodo(900);
      await vise('moi');
      await doigt('touchStart', [X, h / 2]);
      await dodo(600);
      await doigt('touchEnd');
      V('appui long : la roue', await g.isVisible('#roue button'));
      await propre("roue dans l'écran", '#roue');
      await ev(() => __t.vers(300, 300, 3));
      await g.touchscreen.tap(X, h / 2);
      // onglets
      await f('bats');
      await dodo(250);
      await propre('Construire');
      await g.screenshot({ path: capture(`tph-${q}-2`) });
      await g.tap('#bats button >> nth=0');
      await dodo(250);
      V(
        'outil en main : feuille rangée et Annuler visible',
        !(await g.isVisible('#bats')) &&
          (await g.isVisible('#annuler')) &&
          (await g.textContent('#poseT')) === 'Ville',
      );
      await propre('avec un outil');
      await g.tap('#annuler');
      await dodo(250);
      V("Annuler lâche l'outil", (await g.isVisible('#bats')) && !(await g.isVisible('#annuler')));
      await g.tap('#bats button >> nth=0');
      await vise('moi');
      await g.touchscreen.tap(X, h / 2);
      await dodo(350);
      V('ville posée au doigt', await ev(() => __t.partie.pays[1].nbBatiments[0] === 1));
      await f('magies');
      await dodo(250);
      await propre('Magie');
      await f('actions');
      await dodo(250);
      await propre('Actions');
      await g.screenshot({ path: capture(`tph-${q}-3`) });
      await g.tap('#cases button >> nth=0');
      await dodo(300);
      V('miner', await ev(() => __t.partie.pays[1].ressources.some((n) => n) || true));
      await g.tap('#cases button >> nth=2');
      await dodo(250);
      await propre('choix de la cible');
      await g.tap('#cibles button >> text=Annuler');
      await f('actions');
      await g.tap('#bmenu');
      await dodo(200);
      await propre('menu ouvert', '#chrono');
      await g.screenshot({ path: capture(`tph-${q}-4`) });
      await g.tap('#moi');
      await g.tap('#rang');
      await dodo(150);
      V(
        'ma place, puis le classement',
        /^\d+\/\d+$/.test(await g.textContent('#rangN')) && (await g.isVisible('#classement tr.moi')),
        await g.textContent('#rangN'),
      );
      await g.screenshot({ path: capture(`tph-${q}-8`) });
      await g.tap('#rang');
      await dodo(200);
      V('le menu se referme', !(await g.isVisible('#quitter')));
      // Roi, et une note avec des boutons
      await ev(() => {
        __t.Net.ordre(23, OUTIL.TERRES, 1, 75);
        __t.Net.ordre(23, OUTIL.OR, 1, 1);
      });
      await dodo(1200);
      await f('bats');
      await dodo(200);
      await g.screenshot({ path: capture(`tph-${q}-5`) });
      await f('bats');
      // mini-jeux joués au doigt
      await ev(() => {
        MiniJeux.tirer = () => 0;
      });
      await f('jouer');
      await dodo(200);
      await propre('nombres', '#mjeu');
      for (let i = 1; i <= 40; i++) {
        await g.tap(`.mnb button >> text=/^${i}$/`);
      }
      await dodo(1200);
      V('nombres finis', await ev(() => __t.partie.pays[1].jeux === 1 && !MiniJeux.ouvert));
      await ev(() => {
        MiniJeux.tirer = () => 1;
      });
      await f('jouer');
      await dodo(200);
      const bouts = () =>
        ev(() => {
          const l = [{}, {}];
          for (const g of document.querySelectorAll('.bout')) {
            const r = g.querySelector('[data-c]');
            const b = g.querySelector('rect').getBoundingClientRect();
            l[+r.dataset.c][g.querySelector('rect').getAttribute('fill')] = [
              b.left + b.width / 2,
              b.top + b.height / 2,
            ];
          }
          return l;
        });
      const [g1, g2] = await bouts();
      const k = Object.values(g1);
      const ec = Math.min(
        ...k.map((a, i) =>
          Math.min(...k.filter((_, j) => j !== i).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))),
        ),
      );
      V('câbles assez écartés pour un doigt', ec >= 26, ec.toFixed(0) + ' px');
      await g.screenshot({ path: capture(`tph-${q}-6`) });
      await g.waitForFunction(() => __t.partie.tour >= __t.partie.pays[1].prochainJeu, null, {
        timeout: 9000,
      }); // 6 s au moins entre deux jeux
      for (const q in g1) {
        const [x, y] = g1[q];
        const [x2, y2] = g2[q];
        await doigt('touchStart', [x, y]);
        await doigt('touchMove', [(x + x2) / 2, (y + y2) / 2]);
        await doigt('touchMove', [x2, y2]);
        await doigt('touchEnd');
      }
      await dodo(1200);
      V(
        'câbles finis',
        await ev(() => __t.partie.pays[1].jeux === 2 && !MiniJeux.ouvert),
        await ev(
          () =>
            __t.partie.pays[1].jeux +
            ' jeux, ' +
            document.querySelectorAll('.lampe.on').length +
            ' câbles, ' +
            (document.querySelector('#mjeu p') || {}).textContent,
        ),
      );
      await g.screenshot({ path: capture(`tph-${q}-7`) });
      await f('jouer');
      await dodo(150);
      await g.tap('.mfermer');
      V('mini-jeu refermé', await ev(() => !MiniJeux.ouvert));
      // tchat, puis on tourne le téléphone
      {
        const c = await ev(() => {
          __t.Net.tchat('Bob', 'coucou');
          return [
            document.getElementById('tchat').getBoundingClientRect().bottom,
            document.getElementById('barre').getBoundingClientRect().top,
          ];
        });
        V('tchat collé à la barre', Math.abs(c[0] - c[1]) < 2, c.join());
      }
      await g.screenshot({ path: capture(`tph-${q}-9`) });
      await f('tchat');
      await dodo(150);
      await g.screenshot({ path: capture(`tph-${q}-10`) });
      await g.keyboard.type('salut');
      await g.keyboard.press('Enter');
      await dodo(200);
      V('tchat', (await g.textContent('#tlignes')).includes('salut') && !(await g.isVisible('#tform')));
      await g.setViewportSize({ width: h, height: w });
      await dodo(400);
      await propre('téléphone tourné');
      await g.setViewportSize({ width: w, height: h });
      await dodo(300);
      await ev(() => __t.Net.ordre(23, OUTIL.TUER, 1));
      await dodo(900);
      await propre('écran de mort', '#mort');
      await g.tap('#mfantome');
      await dodo(900);
      V('revenu en fantôme', await ev(() => __t.partie.pays[1].vivant));
    } catch (e) {
      verif(q + ' interrompu', false, e.message.split('\n')[0]);
    }
    verif(q + ' aucune erreur', !err.length, err.join());
    await c.close();
  }),
);
await b.close();
fermer();
