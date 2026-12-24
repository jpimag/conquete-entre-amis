// Charge le lecteur officiel de YouTube, une seule fois. Échoue s'il est bloqué ou muet pendant 10 s
import { el } from '../dom.js';

let api = null;
export function charger() {
  return (api =
    api ||
    new Promise((ok, non) => {
      const s = el('script');
      const t = setTimeout(() => non(new Error('YouTube ne répond pas')), 10000);
      const rate = () => {
        clearTimeout(t);
        non(new Error('YouTube bloqué'));
      };
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(t);
        ok(window.YT);
      };
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = rate;
      document.head.append(s);
    }).catch((e) => {
      api = null;
      throw e;
    }));
}
