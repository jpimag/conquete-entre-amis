// Mélange une liste sur place. Hasard libre : à ne pas utiliser dans le moteur
export function melange(l) {
  for (let i = l.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
