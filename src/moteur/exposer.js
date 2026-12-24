// Ajoute des fonctions au contexte partagé `jeu`, en refusant d'en remplacer une : deux modules qui choisissent
// le même nom changeraient le jeu sans qu'on s'en rende compte
export function exposer(jeu, fonctions) {
  for (const nom of Object.keys(fonctions)) {
    if (Object.hasOwn(jeu, nom)) {
      throw new Error(`Moteur : « ${nom} » existe déjà`);
    }
  }
  Object.assign(jeu, fonctions);
}
