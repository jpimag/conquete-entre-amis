// La pub YouTube, avec un faux lecteur (aucun accès à Internet).
import { chromium } from 'playwright';
import { capture, exposerModules } from '../outils/page.js';
import { servir } from '../outils/serveur.js';
import { verif } from '../outils/verif.js';

const FAUX = `window.YT={Player:function(place,o){const f=document.createElement('iframe');place.replaceWith(f);let muet=false,joue=false;const y={o,fini:()=>o.events.onStateChange({data:0})};(window.__yt=window.__yt||[]).push(y);
 Object.assign(this,{setVolume(){},mute(){muet=true},unMute(){muet=false},isMuted:()=>muet,getDuration:()=>12,destroy(){f.remove();y.detruit=true},playVideo(){if(window.__sonInterdit&&!muet||joue)return;joue=true;setTimeout(()=>o.events.onStateChange({data:1}),50)}});setTimeout(()=>o.events.onReady(),50)}};window.onYouTubeIframeAPIReady()`;
const { url, fermer } = await servir();
const b = await chromium.launch();
await Promise.all(
  [
    ['pc', { width: 1280, height: 760 }],
    ['debout', { width: 390, height: 664 }],
    ['couché', { width: 750, height: 342 }],
  ].map(async ([q, viewport]) => {
    const c = await b.newContext({ viewport, hasTouch: q !== 'pc' });
    const g = await c.newPage();
    const err = [];
    let bloque = false;
    g.on('pageerror', (e) => err.push(e.message));
    await c.addInitScript(exposerModules);
    await c.addInitScript(() => {
      window.__pub = 1;
    });
    await c.route(/googleapis|gstatic/, (r) => r.abort());
    await c.route(/youtube/, (r) =>
      bloque ? r.abort() : r.fulfill({ contentType: 'text/javascript', body: FAUX }),
    );
    const ev = (f, a) => g.evaluate(f, a);
    const dodo = (t) => g.waitForTimeout(t);
    const V = (n, ok, d) => verif(q + ' ' + n, ok, d);
    const nb = () => g.locator('.pub').count();
    const hasard = (v) =>
      ev((v) => {
        window.__mr = window.__mr || Math.random;
        Math.random = v === null ? window.__mr : () => v;
      }, v);
    try {
      await g.goto(url);
      await g.waitForFunction(() => !document.getElementById('solo').disabled);
      await hasard(0);
      await dodo(1300);
      V("pas de pub à l'accueil", !(await nb()));
      await hasard(0.5);
      await g.click('#solo');
      await g.click('#lancer');
      await dodo(300);
      await ev(() => __t.Net.ordre(0, 332 * 1000 + 378));
      await g.waitForFunction(() => __t.partie.phase === 1, null, { timeout: 15000 });
      await hasard(0.0068);
      V('une chance sur 150', await ev(() => Pub.CHANCE === 150));
      const t0 = await ev(() => Pub.tirages);
      await dodo(4000);
      const n = (await ev(() => Pub.tirages)) - t0;
      V('un tirage par seconde', n >= 3 && n <= 5, n + ' en 4 s');
      V('0,0068 > 1/150 : rien', !(await nb()));
      await hasard(0.0066);
      await g.waitForSelector('.pub', { state: 'visible', timeout: 3000 });
      const x = async () => await g.locator('.pub').first().boundingBox();
      await dodo(600);
      const a = await x();
      await dodo(1000);
      const z = await x();
      V('0,0066 < 1/150 : une pub', true);
      V('elle avance vers la droite', z.x > a.x, `${a.x | 0} → ${z.x | 0}`);
      V(
        "dans l'écran, au moins 200 × 200",
        z.x >= 0 &&
          z.y >= 0 &&
          z.x + z.width <= viewport.width &&
          z.y + z.height <= viewport.height &&
          z.width >= 200 &&
          z.height >= 200,
        `${z.width | 0}×${z.height | 0}`,
      );
      await dodo(1500);
      await hasard(0.5);
      const k = await nb();
      V('plusieurs en même temps', k >= 2, k + ' pubs');
      await g.screenshot({ path: capture(`pub-essai-${q}`) });
      const T = await ev(() => __t.partie.tour);
      await dodo(500);
      V('la partie continue', (await ev(() => __t.partie.tour)) > T);
      const fb = g.locator('.pub').last().locator('button >> nth=1');
      const tape = async () => {
        const r = await fb.boundingBox();
        await g.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      };
      await tape();
      await dodo(60);
      V(
        'impossible de fermer avant 7 s',
        (await nb()) === k && /^Fermer dans [1-7] s$/.test(await fb.textContent()) && (await fb.isDisabled()),
        await fb.textContent(),
      );
      await ev(() => document.getElementById('jouer').click());
      V('un mini-jeu ne fait pas sauter la pub', await ev(() => !MiniJeux.ouvert && Pub.attente > 0));
      await g.evaluate(() => {
        __t.Net.pause = true;
      });
      await dodo(700);
      V('la pause non plus', (await nb()) === k);
      await g.evaluate(() => {
        __t.Net.pause = false;
      });
      {
        const t = Date.now();
        await g.waitForFunction(
          () => ![...document.querySelectorAll('.pub')].pop().querySelectorAll('button')[1].disabled,
          null,
          { timeout: 9000 },
        );
        V(
          'puis Fermer se débloque',
          (await fb.textContent()) === 'Fermer',
          ((Date.now() - t) / 1000).toFixed(1) + ' s plus tard',
        );
      }
      {
        const r = await fb.boundingBox();
        await g.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      }
      await g
        .waitForFunction((k) => document.querySelectorAll('.pub').length < k, k, { timeout: 2000 })
        .catch(() => {});
      await dodo(300);
      V("Fermer n'en ferme qu'une", (await nb()) === k - 1);
      await ev(() => {
        for (const y of __yt) {
          y.fini();
        }
      });
      await dodo(1000);
      V(
        'elles sortent à la fin',
        !(await nb()) && (await ev(() => Pub.nombre === 0 && __yt.every((y) => y.detruit))),
      );
      await ev(() => {
        window.__sonInterdit = 1;
        Pub.lancer();
      });
      await g.waitForSelector('.pub', { state: 'visible', timeout: 8000 });
      V('son refusé : muette, avec un bouton', await g.isVisible('.pub button >> text=Activer le son'));
      await ev(() => {
        window.__sonInterdit = 0;
        MiniJeux.ouvrir(document.getElementById('mjeu'), 0, () => {});
      });
      await hasard(0);
      await dodo(1500);
      V('pas pendant un mini-jeu', !(await nb()));
      await hasard(null);
      await ev(() => MiniJeux.fermer());
      await ev(() => {
        for (let i = 0; i < 20; i++) {
          Pub.lancer();
        }
      });
      await dodo(500);
      V('jamais plus de 8', (await nb()) === 8);
      V(
        'vidéos officielles',
        await ev(() =>
          __yt.every((y) => /^[\w-]{11}$/.test(y.o.videoId) && /youtube-nocookie/.test(y.o.host)),
        ),
      );
      await ev(() => __t.Net.sortir());
      await dodo(500);
      V('elles disparaissent quand on quitte', !(await nb()));
      bloque = true;
      await g.reload();
      await g.waitForFunction(() => !document.getElementById('solo').disabled);
      await g.click('#solo');
      await g.click('#lancer');
      await dodo(300);
      await ev(() => __t.Net.ordre(0, 332 * 1000 + 378));
      await g.waitForFunction(() => __t.partie.phase === 1, null, { timeout: 15000 });
      await ev(() => {
        window.__dit = '';
        Pub.lancer((t) => (window.__dit = t));
      });
      await dodo(500);
      V(
        'YouTube bloqué : la pub maison passe',
        (await g.isVisible('.pub .maison b')) && (await ev(() => /bloqué/.test(__dit))),
      );
      await dodo(1500);
      await g.screenshot({ path: capture(`pub-maison-${q}`) });
      V('elle aussi : 7 s', await g.isDisabled('.pub header button >> nth=1'));
      await ev(() => {
        Pub.fermer();
        window.claude = { use: async () => null };
        Pub.lancer((t) => (window.__dit = t));
      });
      await dodo(1600);
      V(
        'version Claude : renvoie vers le site',
        await ev(
          () => /Claude/.test(__dit) && /jpimag\.github\.io/.test(document.querySelector('.maison a').href),
        ),
      );
      V(
        'le texte tient dans la pub',
        await ev(() => {
          const m = document.querySelector('.maison');
          const v = m.parentNode;
          return m.scrollHeight <= v.clientHeight + 1 && m.scrollWidth <= v.clientWidth + 1;
        }),
      );
      await g.screenshot({ path: capture(`pub-claude-${q}`) });
    } catch (e) {
      V('interrompu', false, e.message.split('\n')[0]);
    }
    V('aucune erreur', !err.length, err.join());
    await c.close();
  }),
);
await b.close();
fermer();
