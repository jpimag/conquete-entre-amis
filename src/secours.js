// Chargé avant le jeu, et volontairement hors des modules : il doit marcher même quand eux ne démarrent pas.
// Juste après une mise à jour, le navigateur peut garder quelques minutes un ancien fichier à côté des nouveaux.
// Les modules refusent ce mélange et rien ne démarre. On redemande alors tous les fichiers, puis on recharge la page.
(() => {
  const CLE = 'secours';
  const ESSAIS = 3;
  let enCours = false;

  function essaisFaits() {
    try {
      return Number(sessionStorage.getItem(CLE)) || 0;
    } catch {
      return ESSAIS; // pas de mémoire : impossible de compter, donc pas de rechargement en boucle
    }
  }

  async function secourir(erreur) {
    // window.__t existe quand le jeu a démarré (fin de main.js). Une extension du navigateur peut aussi planter :
    // seules les erreurs des fichiers du jeu comptent
    const source = erreur.filename || erreur.target.src || '';
    if (window.__t || enCours || !source.startsWith(new URL('src/', document.baseURI).href)) {
      return;
    }
    enCours = true;
    const essais = essaisFaits();
    if (essais >= ESSAIS) {
      document.getElementById('etat').textContent =
        "Le jeu n'a pas pu démarrer. Recharge la page avec Ctrl+F5 (sur téléphone : ferme l'onglet et rouvre-le).";
      return;
    }
    sessionStorage.setItem(CLE, essais + 1);
    const fichiers = performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((u) => u.startsWith(location.origin) && /\.(js|css)$/.test(u));
    await Promise.allSettled(fichiers.map((u) => fetch(u, { cache: 'reload' }).then((r) => r.blob())));
    location.reload();
  }

  // en capture : attrape aussi les fichiers introuvables, dont l'erreur ne remonte pas
  addEventListener('error', secourir, true);
  addEventListener('load', () => {
    if (window.__t && essaisFaits() < ESSAIS) {
      sessionStorage.removeItem(CLE);
    }
  });
})();
