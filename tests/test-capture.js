// Vérifie qu'un bâtiment capturé compte dans ce qu'on possède, mais pas dans le prix du suivant
const z=require('zlib');globalThis.MAPGEO=require('../carte.js');const M=require('../moteur.js');M.charger(z.inflateRawSync(Buffer.from(MAPGEO.data,'base64')),MAPGEO.W,MAPGEO.H);
const S=M.creer({graine:14,niveau:2,tribus:100,joueurs:[]});let faux=0,pris=0,ex='';for(let t=1;t<=6000&&S.phase<2;t++){S.pas([]);S.ev=[];S.sale.length=0;if(t%50)continue;
 for(const p of S.P){if(!p||!p.vivant)continue;for(let k=0;k<6;k++){const l=S.bat.filter(b=>b.o===p.id&&b.type===k),n=l.reduce((a,b)=>a+b.niv,0),f=l.reduce((a,b)=>a+(b.paye[p.id]||0),0);if(n!==p.nb[k]||f!==p.faits[k])faux++;if(k===0&&n>f){pris++;if(f<3)ex=`${p.nom} possède ${n} villes dont ${f} construites : la prochaine coûte ${S.cout(p,0)/1000}K`}}}}
console.log('comptes faux',faux,'| cas de villes capturées',pris,'|',ex);
