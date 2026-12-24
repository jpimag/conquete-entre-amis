// Affiche « ok » ou « RATÉ ». Un seul raté fait échouer tout le test
export function verif(nom, ok, detail = '') {
  console.log(ok ? 'ok   ' : 'RATÉ ', nom, detail);
  if (!ok) {
    process.exitCode = 1;
  }
}
