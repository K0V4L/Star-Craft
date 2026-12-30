// Wyciąga z gry przeglądarkowej barwy planet i gwiazdy. Użycie: node swiat.mjs <folder gry z js/> <wynik.json>
import {pathToFileURL} from 'url';import fs from 'fs';
const [,,src,out]=process.argv,imp=f=>import(pathToFileURL(src+'/js/'+f).href);
const W=await imp('world.js'),{SKY}=await imp('realdata.js');
// ściany sześcianu w tym samym układzie co globe() w shaders.js
const dir=(f,u,v)=>{const d=[[1,v,-u],[-1,v,u],[u,1,-v],[u,-1,v],[u,v,1],[-u,v,-1]][f],l=Math.hypot(...d);return d.map(x=>x/l)};
const tex=(id,N)=>{const b=W.byId[id],a=[];for(let f=0;f<6;f++)for(let y=0;y<N;y++)for(let x=0;x<N;x++)a.push(...W.flat(b,dir(f,(x+.5)/N*2-1,(y+.5)/N*2-1)).map(c=>Math.max(0,Math.min(255,Math.round(c)))));return{N,R:b.R,a}};
const sky=[],G=await imp('galaxy.js'),MAG={A:1.4,F:2.7,G:4.8,K:6.6,M:11.5,L:20,T:22,Y:25,D:13};
// niebo widziane ze Słońca: gwiazdy gry leżą w układzie ekliptyki, w scenie y to północ
const put=(x,y,z,M,bv)=>{const d=Math.hypot(x,y,z);if(d<.05)return;const m=M+5*Math.log10(d/32.6156);if(m<=5.8)sky.push([x/d,z/d,-y/d,m,bv])};
for(const s of G.systems){const g=s.bodies[0].info.match(/typu (.)/),k=g?g[1]:'G';put(s.x,s.y,s.z,s.id==='procjon'?2.66:s.id==='syriusz'?1.42:s.id==='alfa'?4.1:MAG[k],({A:0,F:.4,G:.65,K:1.1})[k]??1.5)}
for(let i=0;i<SKY.length;i+=5)put(...SKY.slice(i,i+5));
fs.writeFileSync(out,JSON.stringify({ziemia:tex('ziemia',512),ksiezyc:tex('ksiezyc',64),sky}));
console.log('gwiazdy',sky.length,'najjaśniejsza',Math.min(...sky.map(s=>s[3])));
