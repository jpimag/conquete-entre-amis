// npm start : ouvre le jeu sur cet ordinateur, sans rien mettre en ligne
import { servir } from '../tests/outils/serveur.js';

const { url } = await servir(8080);
console.log('Le jeu tourne ici :', url);
