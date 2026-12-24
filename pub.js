'use strict';
// ===== PUB ===== une vraie pub YouTube passe devant l'écran à un moment au hasard, différent chez chaque joueur.
// La vidéo reste chez YouTube (lecteur officiel, rien n'est copié). Que de l'affichage : la partie n'est pas touchée, Math.random est donc permis.
const Pub=(()=>{
// chaîne officielle @vendezvotrevoiturefr. La première passe une fois sur deux
const VIDEOS=['aXJ5eTk_FcE','HBBkhMRmjaQ','1DVs7YZQt0M','GrxHwjjaHIM','3__Ai8xUHp0'],ATTENTE=[120,300]; // secondes entre deux pubs
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let J=null,prochaine=0,boite=null,lecteur=null,api=null,minuteurs=[],marche=null;
const plusTard=(f,ms)=>minuteurs.push(setTimeout(f,ms)),tirer=()=>prochaine=performance.now()+(ATTENTE[0]+Math.random()*(ATTENTE[1]-ATTENTE[0]))*1000;
const charger=()=>api=api||new Promise((ok,non)=>{const s=h('script'),t=setTimeout(()=>non(new Error('YouTube ne répond pas')),10000),rate=()=>{clearTimeout(t);non(new Error('YouTube bloqué'))};
 window.onYouTubeIframeAPIReady=()=>{clearTimeout(t);ok(window.YT)};s.src='https://www.youtube.com/iframe_api';s.onerror=rate;document.head.append(s)}).catch(e=>{api=null;throw e});
function fermer(){for(const t of minuteurs)clearTimeout(t);minuteurs=[];if(marche)marche.cancel();marche=null;if(lecteur)try{lecteur.destroy()}catch{}lecteur=null;if(boite)boite.remove();boite=null;if(J)tirer()}
// entre à gauche, traverse lentement pendant toute la vidéo, puis sort à droite
function passer(duree){const l=innerWidth,w=boite.offsetWidth,b=boite.offsetHeight,haut=innerWidth<innerHeight?.24:.13,y=Math.max(8,Math.min(innerHeight-b-8,innerHeight*(haut+Math.random()*.12)));boite.style.top=y+'px';boite.style.visibility='visible';
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){boite.style.left=(l-w)/2+'px';return}
 const x=v=>({transform:`translateX(${v}px)`}),a=Math.min(.1,900/duree);marche=boite.animate([{...x(-w-20),offset:0,easing:'ease-out'},{...x(8),offset:a},{...x(Math.max(8,l-w-8)),offset:1}],{duration:duree,fill:'forwards'})}
function sortir(){if(!boite)return;const b=boite;if(marche)try{marche.commitStyles()}catch{}const o=b.animate([{transform:getComputedStyle(b).transform},{transform:`translateX(${innerWidth+20}px)`}],{duration:500,easing:'ease-in',fill:'forwards'});o.onfinish=()=>{if(boite===b)fermer()}}
async function lancer(dire){if(boite)return;const b=boite=h('section','pan');b.id='pub';b.setAttribute('aria-label','Publicité');const tete=h('header'),son=h('button','','Activer le son'),non=h('button','','Fermer'),place=h('div');son.type=non.type='button';son.hidden=true;non.onclick=fermer;
 tete.append(h('span','','Publicité'),son,non);b.append(tete,h('div','video'));b.lastChild.append(place);document.body.append(b);
 try{const YT=await charger();if(boite!==b)return;let vu=false;const rate=()=>{if(boite===b&&!vu){fermer();if(dire)dire('La pub n\'a pas pu se charger')}};
  const v=Math.random()<.5?VIDEOS[0]:VIDEOS[1+Math.random()*(VIDEOS.length-1)|0];
  const L=lecteur=new YT.Player(place,{host:'https://www.youtube-nocookie.com',videoId:v,width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,origin:location.origin},events:{
   onReady(){if(boite!==b)return;L.setVolume(60);L.playVideo();plusTard(()=>{if(!vu){L.mute();L.playVideo()}},2500)}, // son refusé par le navigateur : on démarre en muet
   onStateChange(e){if(boite!==b)return;if(e.data===1&&!vu){vu=true;son.hidden=!L.isMuted();const d=(L.getDuration()||20)*1000;passer(d);plusTard(sortir,d+4000)}else if(e.data===0)sortir()},
   onError:rate}});
  son.onclick=()=>{L.unMute();L.setVolume(60);son.hidden=true};plusTard(rate,12000)}
 catch(e){console.info('pub',e.message);if(boite===b)fermer();if(dire)dire('La pub n\'a pas pu se charger')}}
return{
// J.libre() : vrai si le joueur peut voir une pub maintenant (en partie, pas dans un mini-jeu ni dans la deuxième dimension)
init(j){J=j;tirer()},
suivre(enJeu){if(!enJeu){if(boite)fermer();tirer();return}if(boite){if(!J.libre())fermer();return}if(performance.now()>prochaine&&!document.hidden){if(J.libre())lancer();else prochaine=performance.now()+8000}},
lancer,fermer,get ouverte(){return!!boite}}})();
