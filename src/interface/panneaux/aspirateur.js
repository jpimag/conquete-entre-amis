// ===== BRUIT DE LA TEMPÊTE ===== un aspirateur en boucle : plus on est zoomé et proche, plus il est fort
import { Screamer } from './screamer.js';

let src = null;
let gain = null;
let etat = 0; // 0 : rien, 1 : se charge, 2 : prêt, 3 : son absent
async function preparer(ctx) {
  etat = 1;
  try {
    const r = await fetch('sons/aspirateur.mp3');
    if (!r.ok) {
      throw Error(r.status);
    }
    const b = await ctx.decodeAudioData(await r.arrayBuffer());
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.loopStart = 0.3;
    src.loopEnd = 5.3;
    src.connect(gain);
    src.start(0, 0.3);
    etat = 2;
  } catch (e) {
    console.warn('aspirateur', e.message);
    etat = 3;
  }
}
export const Aspirateur = {
  volume: 0,
  regler(v) {
    this.volume = v;
    const ctx = Screamer.audio();
    if (!ctx) {
      return;
    }
    if (!etat && v > 0) {
      preparer(ctx);
    }
    if (etat === 2) {
      gain.gain.setTargetAtTime(v, ctx.currentTime, 0.12);
    }
  },
};
// onglet caché : plus d'images, donc plus de réglage
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    Aspirateur.regler(0);
  }
});
