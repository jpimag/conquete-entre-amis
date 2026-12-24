// Petit serveur de fichiers local, pour ouvrir le jeu dans un vrai navigateur
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const RACINE = join(import.meta.dirname, '..', '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

export async function servir(port = 0) {
  const serveur = createServer(async (demande, reponse) => {
    const chemin = decodeURIComponent(demande.url.split(/[?#]/)[0]);
    try {
      const fichier = chemin === '/' ? '/index.html' : chemin;
      const contenu = await readFile(join(RACINE, fichier));
      reponse.writeHead(200, { 'content-type': TYPES[extname(fichier)] || 'application/octet-stream' });
      reponse.end(contenu);
    } catch {
      reponse.writeHead(404).end();
    }
  });
  await new Promise((pret) => serveur.listen(port, pret));
  return { url: `http://localhost:${serveur.address().port}/`, fermer: () => serveur.close() };
}
