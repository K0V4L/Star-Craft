// Wczytany układ gwiezdny: dane ciał, orbity i ukształtowanie terenu (skala 1:1, metry i sekundy).
import {add,sub,mul,dot,norm,len,clamp,lerp,smooth,rotY,fbm,ridge,craters,noise} from './math.js';
import {systems,sysById,allPlaces,nameAll} from './galaxy.js';
import {depositsOf} from './mining.js';
import {earthRaw,earthLand,mare} from './earth.js';
const D=Math.PI/180;
export const TAU=Math.PI*2;
// Zawartość tych tablic i słownika zmienia loadSystem()
export const bodies=[],ports=[],massive=[],places=[],mines=[],byId={},current={sys:null};
const seen={};
export function setNames(seed){nameAll(seed);for(const k in seen)delete seen[k];for(const p of places)p.name=allPlaces[p.id].name}
// gwiazda, wokół której krąży ciało
export const sunOf=b=>{while(b.kind!=='star')b=b.par;return b};
export function loadSystem(id){
  if(current.sys&&current.sys.id===id)return;const S=sysById[id]||systems[0];current.sys=S;
  bodies.length=ports.length=massive.length=places.length=mines.length=0;for(const k in byId)delete byId[k];
  fill(S,{bodies,ports,massive,places,mines,byId})}
// podgląd innego układu na mapie: osobny zestaw ciał, bieżący układ zostaje nietknięty
export function peek(id){if(!sysById[id]||id===current.sys.id)return{bodies,ports,massive,places,mines,byId};
  if(!seen[id])fill(sysById[id],seen[id]={bodies:[],ports:[],massive:[],places:[],mines:[],byId:{}});return seen[id]}
function fill(S,{bodies,ports,massive,places,mines,byId}){
  for(const d of S.bodies){const b={...d};bodies.push(b);byId[b.id]=b;b.ports=[];b.ph=(b.ph||0)*D;b.inc=(b.inc||0)*D;b.e=b.e||0;b.pe=(b.pe||0)*D;b.nd=(b.nd||0)*D;b.T=NaN;if(b.kind==='station')b.name=allPlaces[b.id].name;
    if(b.par){b.par=byId[b.par];if(b.mu===undefined)b.mu=b.g*b.R*b.R;b.n=Math.sqrt((b.par.mu+b.mu)/b.a**3);b.soi=b.mu?b.a*(1-b.e)*Math.min(.45,(b.mu/b.par.mu)**.4):0;b.cn=Math.cos(b.nd);b.sn=Math.sin(b.nd);b.ci=Math.cos(b.inc);b.si=Math.sin(b.inc)}
    b.av=b.kind==='star'?Math.max(b.R*2,Math.sqrt(b.mu/45)):b.kind==='gas'?Math.max(b.R*1.12,Math.sqrt(b.mu/45)):b.R*1.12;
    const back=b.inc>Math.PI/2?-1:1;b.w=b.lock?b.n*back:b.P?TAU/b.P:0;b.th0=b.lock?b.ph*back+Math.PI:b.earth?b.ph+Math.PI/2:0;b.solid=!['star','gas','station','roj'].includes(b.kind);if(b.mu>0)massive.push(b)}
  for(const d of S.ports){const p={...d,name:allPlaces[d.id].name};ports.push(p);byId[p.id]=p;p.isPort=true;p.body=byId[p.body];
    // miejsce na lądzie, nie w morzu i nie na szczycie
    for(let i=0;i<60;i++){p.dir=portDir(p);const h=raw(p.body,p.dir,30);if(p.body.earth||p.body.kind!=='terra'||(h>80&&h<1800))break;p.lon=(p.lon+23.7)%360;p.lat=((p.lat+45+11.3)%90)-45}
    p.h=Math.max(60,raw(p.body,p.dir,30));p.body.ports.push(p);p.r=p.body.R+p.h;p.info='port na powierzchni: '+p.body.name}
  // złoża: miejsca do lądowania i wiercenia, bez portu i rynku
  for(const b of bodies)if(b.solid)for(const d of depositsOf(b,S.zone)){const p={...d,isPort:true,mine:true,body:b};p.dir=portDir(p);for(let i=0;i<20&&ports.some(q=>q.body===b&&dot(q.dir,p.dir)>.9);i++){p.lon=(p.lon+41)%360;p.dir=portDir(p)}p.h=raw(b,p.dir,30);p.r=b.R+p.h;byId[p.id]=p;b.ports.push(p);mines.push(p)}
  places.push(...ports,...bodies.filter(b=>b.kind==='station'))}

// orbita eliptyczna: średnia anomalia ze średniej długości, równanie Keplera, potem obrót o węzeł i nachylenie. Wynik zapamiętany dla ostatniego czasu.
function kep(b,t){if(b.T===t)return;b.T=t;let x,y,vx,vy;
  if(b.e){const w=b.pe-b.nd,M=(b.ph+b.n*t-b.pe)%TAU;let E=M+b.e*Math.sin(M);for(let i=0;i<6;i++){const q=(E-b.e*Math.sin(E)-M)/(1-b.e*Math.cos(E));E-=q;if(Math.abs(q)<1e-13)break}
    const c=Math.cos(E),s=Math.sin(E),k=Math.sqrt(1-b.e*b.e),X=b.a*(c-b.e),Y=b.a*k*s,q=b.a*b.n/(1-b.e*c),U=-q*s,V=q*k*c,cw=Math.cos(w),sw=Math.sin(w);x=X*cw-Y*sw;y=X*sw+Y*cw;vx=U*cw-V*sw;vy=U*sw+V*cw}
  else{const p=b.ph-b.nd+b.n*t,c=Math.cos(p),s=Math.sin(p),q=b.a*b.n;x=b.a*c;y=b.a*s;vx=-q*s;vy=q*c}
  const f=(x,y)=>[b.cn*x-b.sn*y*b.ci,y*b.si,-(b.sn*x+b.cn*y*b.ci)];b.pos=f(x,y);b.vel=f(vx,vy)}
export const orbit=(b,t)=>{kep(b,t);return b.pos},orbitV=(b,t)=>{kep(b,t);return b.vel};
export function absPos(b,t){let r=[0,0,0];for(;b.par;b=b.par)r=add(r,orbit(b,t));return r}
export function absVel(b,t){let r=[0,0,0];for(;b.par;b=b.par)r=add(r,orbitV(b,t));return r}
export const relPos=(b,F,t)=>b===F?[0,0,0]:sub(absPos(b,t),absPos(F,t));
export const relVel=(b,F,t)=>b===F?[0,0,0]:sub(absVel(b,t),absVel(F,t));
export const spin=(b,t)=>(b.th0+b.w*t)%TAU;
export const toLocal=(b,v,t)=>rotY(v,-spin(b,t));
export const toWorld=(b,v,t)=>rotY(v,spin(b,t));

// ---- teren ----
const oc=(L,f,max)=>clamp(Math.ceil(L+Math.log2(16/f)),1,max);
function raw(b,d,L){const s=b.seed;
  switch(b.kind){
  case'terra':{if(b.earth)return earthRaw(d,L,s,oc);
    const c=fbm(d,1.6,s,oc(L,1.6,9),.52)*1.7+.04;if(c<=0)return c*4000;
    const m=smooth(-.05,.35,fbm(d,5,s+9,3))*smooth(0,.12,c);
    return c*1300+m*ridge(d,95,s,oc(L,95,12),.5)*6200+smooth(0,.02,c)*(fbm(d,900,s,oc(L,900,8),.5)*70+40)}
  case'rock':{let h=fbm(d,3,s,oc(L,3,6))*2600+fbm(d,300,s,oc(L,300,11),.52)*260;
    for(const[f,a]of[[5,.22],[17,.4],[60,.6],[240,.8],[1100,.8],[6000,.8]])if(L>Math.log2(f)-2.5)h+=craters(d,f,s)*b.R/f*.13*a;return h}
  case'desert':{const m=fbm(d,4,s,oc(L,4,7)),mesa=smooth(.02,.08,fbm(d,60,s+4,oc(L,60,9)));
    let h=m*5200+mesa*1100+ridge(d,140,s,oc(L,140,11),.48)*1500*smooth(0,.4,m+.1)+fbm(d,2500,s,oc(L,2500,8))*45;
    for(const f of[14,90])if(L>Math.log2(f)-2.5)h+=craters(d,f,s)*b.R/f*.07;return h}
  case'lava':{const m=fbm(d,4,s,oc(L,4,7));const v=craters(d,9,s);return m*2600-v*b.R/9*.05+ridge(d,80,s,oc(L,80,12),.52)*2600*smooth(-.1,.3,m)+fbm(d,1500,s,oc(L,1500,8))*50}
  case'ice':{const c=ridge(d,9,s,oc(L,9,5),.5);return c*700+fbm(d,70,s,oc(L,70,12),.52)*420+craters(d,22,s)*b.R/22*.03}
  }return 0}
export const portDir=p=>{const a=p.lat*D,o=p.lon*D;return[Math.cos(a)*Math.cos(o),Math.sin(a),-Math.cos(a)*Math.sin(o)]};
// Wysokość nad promieniem odniesienia; port wyrównuje teren wokół siebie. L = poziom szczegółów.
export function height(b,d,L=30){
  if(!b.solid)return 0;let h=raw(b,d,L);if(b.kind==='terra'&&h<0)h=0;
  for(const p of b.ports){const c=dot(d,p.dir);if(c<.99)continue;
    const s=len(sub(d,p.dir))*b.R;if(s<9000)h=lerp(p.mine||L>=30&&s<78?p.h:p.h-1.4,h,smooth(1500,9000,s))} // siatka terenu leży 1,4 m pod płytą portu
  return h}

const SEA=[[40,84,170],[22,40,122]],VEG=[[78,112,46],[200,166,110],[44,72,32]];
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
// Kolor ściany terenu: h wysokość, up = cos nachylenia, d kierunek
// Płaskie barwy planety widzianej z kosmosu: kilka klas z ostrą granicą, bez przejść
export function flat(b,d){const s=b.seed,n=fbm(d,7,s+2,5),m=fbm(d,2.1,s+6,6);
  switch(b.kind){
  case'terra':{if(b.earth){const h=raw(b,d,8),E=earthLand(d),la=Math.abs(d[1])+n*.03;if(la>.985&&d[1]>0||h>0&&(E.ice>.5||la>.955))return[236,240,246];if(h<=0)return h>-160?mix(SEA[0],SEA[1],.55):SEA[1];
      if(h>3000+n*1800)return[232,236,242];if(h>1500+n*1500)return[128,110,84];return E.dry+n*.9>.5?VEG[1]:la>.9?[96,104,74]:n>-.05?VEG[0]:VEG[2]}
    const h=raw(b,d,8),sea=b.sea||SEA,veg=b.veg||VEG,lat=Math.abs(d[1])+n*.16;if(lat>.94||(h>0&&lat>.86))return[236,240,246];
    if(h<=0)return h>-130?mix(sea[0],sea[1],.55):sea[1];
    const dry=fbm(d,3.2,s+20,4)+.12-Math.abs(lat-.4)*1.2;if(h>3300+n*2500)return[232,236,242];if(h>2100+n*2500)return[122,106,84];return dry>.05?veg[1]:n>.0?veg[0]:veg[2]}
  case'rock':if(b.mare){const q=mare(d)+n*.3;if(q>.5)return mul(b.col,.62);return mul(b.col,n<-.24?.95:n>.26?1.2:1.1)}return mul(b.col,m<-.09?.5:n<-.16?.74:n>.24?1.22:1.04);
  case'desert':{const T=b.tint||[[132,58,32],[206,110,62]];if(!b.nocap&&Math.abs(d[1])>.93+n*.12)return[238,230,222];return m<-.1?T[0]:n<-.12?mix(T[0],T[1],.55):n>.25?mix(T[1],[255,240,215],.28):T[1]}
  case'lava':return m<-.14?[92,44,18]:n<-.14?[176,108,30]:n>.22?[250,232,150]:[226,184,66];
  case'ice':return m<-.12?[148,146,190]:n>.16?[240,240,252]:n<-.2?[176,172,214]:[212,208,236];
  case'gas':{const y=d[1]+fbm(d,5,s,5)*.028,w=Math.sin(y*21+s)*.5+Math.sin(y*47+1)*.32+Math.sin(y*9)*.3,T=b.tint||[[168,118,78],[240,220,180],[196,104,60]];
    if(Math.hypot((y+.34)*1.9,d[0]-.5,d[2]-.75)<.15)return T[2];return w>.42?mix(T[1],[255,250,238],.45):w>-.05?T[1]:w>-.45?mix(T[0],T[1],.5):T[0]}
  }return b.col}
export function color(b,d,h,up,L){const s=b.seed,n=fbm(d,22,s,3)*.5+fbm(d,9000,s,L>11?3:0)*.35;let c;
  switch(b.kind){
  case'terra':{const sea=b.sea||SEA,veg=b.veg||VEG,lat=Math.abs(d[1])+n*.12;
    if(h<=0){const dp=clamp(-raw(b,d,6)/1200,0,1);c=mix(sea[0],sea[1],dp);if(lat>.93)c=[222,232,238];break}
    const EL=b.earth?earthLand(d):null,dry=EL?smooth(.35,.65,EL.dry+n*.35):smooth(.02,.1,fbm(d,3.2,s+20,3)+.25-Math.abs(lat-.42)*1.3);
    c=mix(veg[0],veg[1],dry);c=mix(c,veg[2],smooth(.0,.05,n));
    if(h<70&&L>9)c=[206,190,140];
    c=mix(c,[118,104,90],smooth(1900,2150,h+n*900));c=mix(c,[104,96,88],1-smooth(.76,.82,up));
    const snow=EL?(EL.ice>.5?0:4600*(1-smooth(.4,.98,lat))):4300*(1-smooth(.35,.95,lat));c=mix(c,[238,242,246],smooth(snow-250,snow+350,h+n*700)*smooth(.55,.75,up));break}
  case'rock':{const k=smooth(-1800,2200,h+n*2500)*(b.mare?1-.75*smooth(.4,.6,mare(d)+n*.3):1);c=mix(mul(b.col,.62),mul(b.col,1.18),k);break}
  case'desert':c=mix(b.tint?b.tint[0]:[140,66,40],b.tint?b.tint[1]:[222,152,94],smooth(-2500,2800,h+n*2600));c=mix(c,b.tint?mul(b.tint[0],.8):[112,58,42],1-smooth(.7,.88,up));if(!b.nocap&&Math.abs(d[1])>.955+n*.03)c=[236,226,216];break;
  case'lava':{c=mix([92,70,48],[222,196,98],smooth(-1500,1800,h+n*2400));c=mix(c,[232,226,190],smooth(.2,.4,n));if(h<-900+n*900)c=[150,54,28];break}
  case'ice':{const k=ridge(d,9,s,oc(L,9,5),.5);c=mix([204,224,232],[140,122,112],smooth(.5,.75,k));c=mix(c,[238,246,250],smooth(-.1,.3,n));break}
  case'gas':{const y=d[1]+fbm(d,3,s,4)*.035,w=Math.sin(y*34)*.5+Math.sin(y*13+1)*.4+fbm([d[0]*.4,y*9,d[2]*.4],2,s,4)*.8;
    const T=b.tint||[[168,112,76],[240,214,172],[196,84,52]];c=mix(T[0],T[1],smooth(-.8,.9,w));c=mix(c,T[2],smooth(.16,.05,Math.hypot((d[1]+.34)*1.8,d[0]-.5,d[2]-.75)));break}
  default:c=b.col}
  const j=1+n*.16;return[clamp(c[0]*j,0,255),clamp(c[1]*j,0,255),clamp(c[2]*j,0,255)]}

loadSystem('sol');
