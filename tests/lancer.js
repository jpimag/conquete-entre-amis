// Lance les tests d'un dossier, plusieurs à la fois : node tests/lancer.js moteur|navigateur [nom…]
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';

const [groupe, ...choix] = process.argv.slice(2);
const dossier = join(import.meta.dirname, groupe);
const noms = readdirSync(dossier)
  .filter((f) => f.endsWith('.js'))
  .map((f) => f.slice(0, -3))
  .filter((n) => !choix.length || choix.includes(n));
// Les plus longs partent en premier
const LONGS = [
  'parties',
  'or',
  'minerai',
  'combat',
  'tempete',
  'telephone',
  'pub',
  'veille',
  'pair',
  'salon',
];
noms.sort((a, b) => LONGS.includes(b) - LONGS.includes(a));
// Trois navigateurs au plus : certains tests mesurent des durées, une machine surchargée les fausserait
const places = Math.max(1, Math.min(groupe === 'navigateur' ? 3 : 4, availableParallelism()));
const DELAI = 180_000;

function lancer(nom) {
  return new Promise((fin) => {
    const debut = Date.now();
    const p = spawn(process.execPath, [join(dossier, nom + '.js')], { timeout: DELAI });
    let sortie = '';
    p.stdout.on('data', (d) => (sortie += d));
    p.stderr.on('data', (d) => (sortie += d));
    p.on('close', (code) => {
      const ok = code === 0;
      console.log(`${ok ? 'ok   ' : 'RATÉ '} ${nom} (${((Date.now() - debut) / 1000).toFixed(0)} s)`);
      if (!ok || choix.length) {
        console.log(sortie.replace(/^/gm, '      '));
      }
      fin(ok);
    });
  });
}

const file = [...noms];
let rates = 0;
await Promise.all(
  Array.from({ length: places }, async () => {
    while (file.length) {
      if (!(await lancer(file.shift()))) {
        rates++;
      }
    }
  }),
);
console.log(`${noms.length - rates} tests réussis sur ${noms.length}`);
process.exitCode = rates || !noms.length ? 1 : 0;
