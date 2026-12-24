// Juste après une mise à jour : un ancien fichier resté dans la mémoire du navigateur ne doit pas bloquer le jeu
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { verif } from '../outils/verif.js';

const RACINE = join(import.meta.dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const FICHIER = '/src/commun/nombres.js';

// Comme GitHub Pages : chaque fichier est gardé 10 minutes. `perimes` : combien de fois servir l'ancienne version
async function essayer(perimes) {
  let reste = perimes;
  const serveur = createServer(async (demande, reponse) => {
    const chemin = demande.url === '/' ? '/index.html' : demande.url;
    try {
      let contenu = await readFile(join(RACINE, chemin));
      if (chemin === FICHIER && reste-- > 0) {
        contenu = 'export const ancien = 1;';
      }
      reponse.writeHead(200, {
        'content-type': TYPES[extname(chemin)] || 'application/octet-stream',
        'cache-control': 'max-age=600',
      });
      reponse.end(contenu);
    } catch {
      reponse.writeHead(404).end();
    }
  });
  await new Promise((pret) => serveur.listen(0, pret));
  const nav = await chromium.launch();
  const page = await nav.newPage();
  // une extension du navigateur qui plante avant le jeu
  await page.addInitScript(() => {
    const s = document.createElement('script');
    s.textContent = "throw new Error('extension')";
    document.documentElement.append(s);
  });
  await page.goto(`http://localhost:${serveur.address().port}/`);
  const resultat = await page
    .waitForFunction(() => {
      const texte = document.getElementById('etat').textContent;
      return window.__t || texte.includes('Ctrl+F5') ? texte : null;
    })
    .then((h) => h.jsonValue());
  // une erreur pendant le jeu ne doit pas recharger la page
  await page.evaluate(() => setTimeout(() => window.__t && window.fonctionInconnue()));
  await page.waitForTimeout(500);
  const demarre = await page.evaluate(() => !!window.__t);
  const compteur = await page.evaluate(() => sessionStorage.getItem('secours'));
  await nav.close();
  serveur.close();
  return { demarre, compteur, resultat };
}

const [normal, perime, casse] = await Promise.all([essayer(0), essayer(1), essayer(99)]);
verif('démarrage normal, sans rechargement', normal.demarre && normal.compteur === null, normal);
verif('fichier périmé : la page se répare seule', perime.demarre && perime.compteur === null, perime);
verif('fichier vraiment cassé : message, pas de boucle', !casse.demarre && casse.compteur === '3', casse);
