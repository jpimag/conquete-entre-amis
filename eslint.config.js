import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['node_modules/', 'outils/', 'tests/captures/', 'peerjs.min.js', 'src/donnees/carte-europe.js'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'tests/**/*.js', '*.js'],
    rules: {
      curly: 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'one-var': ['error', 'never'],
      'prefer-const': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['*.js', 'tests/*.js', 'tests/{moteur,outils}/*.js'], languageOptions: { globals: globals.node } },
  {
    // Le code entre g.evaluate(() => …) tourne dans la page : il voit les modules exposés par outils/page.js
    files: ['tests/{navigateur,outils}/*.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
        ...Object.fromEntries(
          '__t __max __an __dit __yt __v __s __n MAPGEO MiniJeux Moteur OUTIL Pub REGLES RESSOURCES SORTS Aspirateur Net Screamer Testeur'
            .split(' ')
            .map((nom) => [nom, 'writable']),
        ),
      },
    },
  },
  {
    // Le moteur doit donner la même partie chez tout le monde : rien qui dépende de l'ordinateur ou de l'heure
    files: ['src/moteur/**/*.js', 'src/regles/**/*.js'],
    languageOptions: { globals: { ...globals.browser, window: 'off', document: 'off' } },
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Utiliser tirer(n) : la partie doit être la même chez tous.',
        },
      ],
      'no-restricted-globals': ['error', 'Date', 'performance', 'window', 'document', 'setTimeout'],
    },
  },
];
