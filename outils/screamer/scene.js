// Rendu d'un screamer : node scene.js foxy [apercu]
const fs=require('fs'),n=process.argv[2]||'foxy',ap=process.argv[3]==='apercu',fichier=n==='foxy'?'gen_1_foxy_1987_-_fnaf_rewritten_87.glb':n+'.glb'; // modèle à la racine du dépôt
(async()=>{const{p,fin}=await require('./serveur').ouvrir();await p.evaluate(f=>ouvrir('/glb/'+f).then(()=>corriger()),fichier);
const parts=await p.evaluate(async([ap])=>{
 const r=window.RD,L=960,H=540,N=36,IPS=24,SOUS=ap?1:4,pas=ap?3:1;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;G.l.castShadow=true;G.l.shadow.mapSize.set(1024,1024);G.l.shadow.bias=-.002;G.l.shadow.normalBias=.02;
 G.g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(/Eye/.test(o.material.name)){o.material.emissive=new T.Color(0xffd9a0);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=2.2}}});
 const os=k=>G.g.scene.getObjectByName(k),pts=(l,t)=>{let i=1;while(i<l.length-1&&t>l[i][0])i++;const[a,b]=[l[i-1],l[i]],u=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))),e=u*u*(3-2*u);return a[1]+(b[1]-a[1])*e};
 const temps=[[0,.05],[.28,.17],[.5,.2],[1.5,.212]],dist=[[0,4.4],[.28,3.2],[.5,.92],[.9,1.02],[1.25,.86],[1.5,.5]],fort=[[0,0],[.36,0],[.54,1],[1.5,1]],lum=[[0,.12],[.3,.45],[.55,1],[1.5,1]];
 const image=t=>{poser(2,pts(temps,t));const k=pts(fort,t),w=t*2*Math.PI,H=os('Head_018');
  H.rotateX(.42*pts([[0,0],[.2,0],[.45,1],[1.5,1]],t)+k*.07*Math.sin(w*5.2));H.rotateY(k*(.17+.13*Math.sin(w*4.3)));H.rotateZ(k*.12*Math.sin(w*6.1+.6));
  for(const j of['Jaw_020','EndoJaw_019'])os(j).rotateX(k*(.02+.17*Math.sin(w*6.7)));
  G.g.scene.updateMatrixWorld(true);const h=ou('Head_018'),d=pts(dist,t),e=1-k;
  voir([h[0]+.05*d,h[1]+.06-.22*e*d*.4,h[2]+d+.15],[h[0]+.02,h[1]+.1-.32*e,h[2]+.2],k*.08*Math.sin(w*3.1),60,pts(lum,t))};
 const c=document.createElement('canvas');c.width=ap?1920:5760;c.height=ap?810:3240;const g=c.getContext('2d'),s=document.createElement('canvas');s.width=L;s.height=H;const q=s.getContext('2d'),cv=r.domElement;
 for(let i=0,k=0;i<N;i+=pas,k++){for(let m=0;m<SOUS;m++){image((i+m/SOUS*.3)/IPS);q.globalAlpha=1/(m+1);q.drawImage(cv,0,0)}q.globalAlpha=1;if(ap)g.drawImage(s,k%4*480,(k/4|0)*270,480,270);else g.drawImage(s,k%6*L,(k/6|0)*H)}
 return c.toDataURL(ap?'image/jpeg':'image/webp',ap?.88:.62).split(',')[1]},[ap]);
const f=ap?`apercu-${n}.jpg`:`${n}.webp`;fs.writeFileSync(f,Buffer.from(parts,'base64'));console.log(f,fs.statSync(f).size>>10,'Ko');await fin()})()
