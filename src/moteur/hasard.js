// Hasard à graine : tous les joueurs tirent les mêmes nombres dans le même ordre
export function creerHasard(graine) {
  let etat = graine | 0;
  // nombre entre 0 et 1 (algorithme mulberry32)
  function alea() {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    alea,
    // entier entre 0 et n - 1
    tirer: (n) => Math.floor(alea() * n),
    etat: () => etat,
  };
}
