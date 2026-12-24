'use strict';
// ===== PUB ===== de vraies pubs YouTube passent devant l'écran au hasard, chacun les siennes. Plusieurs peuvent se superposer.
// Les vidéos restent chez YouTube (lecteur officiel, rien n'est copié). Que de l'affichage : la partie n'est pas touchée, Math.random est donc permis.
const Pub=(()=>{
// chaîne officielle @vendezvotrevoiturefr. La première passe une fois sur deux
const VIDEOS=['aXJ5eTk_FcE','HBBkhMRmjaQ','1DVs7YZQt0M','GrxHwjjaHIM','3__Ai8xUHp0'],
 CHANCE=150, // chaque seconde de jeu, une chance sur 150
 MAX=8;      // garde-fou : jamais plus de lecteurs en même temps
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let J=null,seconde=0,tirages=0,api=null;const pubs=new Set();
const charger=()=>api=api||new Promise((ok,non)=>{const s=h('script'),t=setTimeout(()=>non(new Error('YouTube ne répond pas')),10000),rate=()=>{clearTimeout(t);non(new Error('YouTube bloqué'))};
 window.onYouTubeIframeAPIReady=()=>{clearTimeout(t);ok(window.YT)};s.src='https://www.youtube.com/iframe_api';s.onerror=rate;document.head.append(s)}).catch(e=>{api=null;throw e});
async function lancer(dire){if(pubs.size>=MAX)return;
 const b=h('section','pan pub'),tete=h('header'),son=h('button','','Activer le son'),non=h('button','','Fermer'),place=h('div'),minuteurs=[],plusTard=(f,ms)=>minuteurs.push(setTimeout(f,ms));let L=null,marche=null,vu=false;
 const P={fermer(){if(!pubs.delete(P))return;for(const t of minuteurs)clearTimeout(t);if(marche)marche.cancel();if(L)try{L.destroy()}catch{}b.remove()}};pubs.add(P);const la=()=>pubs.has(P);
 const film=Math.random()<.5?VIDEOS[0]:VIDEOS[1+Math.random()*(VIDEOS.length-1)|0];
 // YouTube bloqué (bloqueur de pub, réseau, version Claude du jeu) : une pub maison passe à la place
 const rate=()=>{if(!la()||vu)return;vu=true;if(L)try{L.destroy()}catch{}L=null;const m=h('div','maison'),a=h('a','','Voir la vraie pub sur YouTube');a.href='https://www.youtube.com/watch?v='+film;a.target='_blank';a.rel='noopener';
  m.innerHTML='<svg viewBox="0 0 120 56" aria-hidden="true"><path d="M8 38V28l16-4 14-15h38l18 15 18 5v9z" fill="#1d3f78"/><path d="M34 24l9-10h15v10zM63 14h11l11 10H63z" fill="#cfe6ff"/><circle cx="31" cy="40" r="10" fill="#16181d"/><circle cx="31" cy="40" r="4" fill="#c9ced6"/><circle cx="91" cy="40" r="10" fill="#16181d"/><circle cx="91" cy="40" r="4" fill="#c9ced6"/></svg>';
  m.append(h('b','','Ton tank t\'encombre ? vendezvotrevoiture.fr'),a);v.replaceChildren(m);son.hidden=true;passer(12000);plusTard(sortir,12000);if(dire)dire('YouTube est bloqué ici : voici la pub maison',4000)};
 // entre à gauche, traverse lentement pendant toute la vidéo, puis sort à droite
 const passer=duree=>{const l=innerWidth,w=b.offsetWidth,m=b.offsetHeight,haut=innerWidth<innerHeight?.1:.02;b.style.top=Math.max(8,Math.min(innerHeight-m-8,innerHeight*(haut+Math.random()*.38)))+'px';b.style.visibility='visible';
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){b.style.left=(l-w)/2+'px';return}
  const x=v=>({transform:`translateX(${v}px)`}),a=Math.min(.1,900/duree);marche=b.animate([{...x(-w-20),offset:0,easing:'ease-out'},{...x(8),offset:a},{...x(Math.max(8,l-w-8)),offset:1}],{duration:duree,fill:'forwards'})};
 const sortir=()=>{if(!la())return;b.animate([{transform:getComputedStyle(b).transform},{transform:`translateX(${innerWidth+20}px)`}],{duration:500,easing:'ease-in',fill:'forwards'}).onfinish=P.fermer};
 b.setAttribute('aria-label','Publicité');son.type=non.type='button';son.hidden=true;non.onclick=P.fermer;tete.append(h('span','','Publicité'),son,non);const v=h('div','video');v.append(place);b.append(tete,v);document.body.append(b);
 try{const YT=await charger();if(!la())return;
  L=new YT.Player(place,{host:'https://www.youtube-nocookie.com',videoId:film,width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,origin:location.origin},events:{
   onReady(){if(!la())return;L.setVolume(60);L.playVideo();plusTard(()=>{if(!vu){L.mute();L.playVideo()}},2500)}, // son refusé par le navigateur : on démarre en muet
   onStateChange(e){if(!la())return;if(e.data===1&&!vu){vu=true;son.hidden=!L.isMuted();const d=(L.getDuration()||20)*1000;passer(d);plusTard(sortir,d+4000)}else if(e.data===0)sortir()},
   onError:rate}});
  son.onclick=()=>{L.unMute();L.setVolume(60);son.hidden=true};plusTard(rate,12000)}
 catch(e){console.info('pub',e.message);rate()}}
const fermer=()=>{for(const p of[...pubs])p.fermer()};
return{
// J.libre() : vrai si le joueur peut voir une pub maintenant (en partie, pas dans un mini-jeu ni dans la deuxième dimension)
init(j){J=j},
suivre(enJeu){if(!enJeu||!J.libre())return fermer();const s=Math.floor(performance.now()/1000);if(s===seconde||document.hidden||navigator.webdriver&&!window.__pub)return; // pas de hasard dans les tests automatiques : ils feraient de fausses vues
 seconde=s;tirages++;if(Math.random()*CHANCE<1)lancer()},
lancer,fermer,CHANCE,get nombre(){return pubs.size},get tirages(){return tirages}}})();
