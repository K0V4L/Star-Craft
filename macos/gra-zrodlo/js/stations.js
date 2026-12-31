// Stacje orbitalne: cztery typy z art/stations.py (0 handlowa, 1 stocznia, 2 cywilna, 3 przemysłowa),
// barwa i napisy każdej stacji oraz statki stojące na stanowiskach w hali.
import {allPlaces} from './galaxy.js';
import {BAY} from './flight.js';
import {text,width,getFace,setFace} from './hud.js';
const T=window.THREE;
const geos={},own=new Map();let K=null;
// barwa wiodąca: podmieniana w warstwie 1 modelu, wypieczone cienie zostają
const ACC=[186,62,40],TINT=[[186,62,40],[38,122,150],[198,134,34],[52,132,84],[112,82,168],[44,92,176],[176,58,104]];
const NEON=['#ffd23e','#7ff0ff','#ffb060','#9dffc0','#d9b8ff','#a9d0ff','#ff9ec4'];
export async function load(js,meshGeo,kit){K=kit;await Promise.all(Object.keys(js).map(async k=>{geos[k]=await meshGeo({...js[k],keep:1})}))}
export const hash=t=>{let h=7;for(const c of t)h=(h*131+c.charCodeAt(0))%1000003;return h};
const ECON={rafineria:3,huta:3,gornik:3,wulkan:3,lodowy:3,nauka:2,rolny:2,stolica:0};
export function kindOf(b){const n=b.name.split(' ')[0],p=allPlaces[b.id];if(p&&p.trade)return 0;if(n==='Stocznia')return 1;if(n==='Przystań')return 2;if(n==='Dok'||n==='Węzeł')return 3;return p&&ECON[p.kind]||1+hash(b.id)%3}
const tintOf=b=>hash(b.id+'/'+b.name)%TINT.length;
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
function geo(k,t){const id=k+t;if(own.has(id))return own.get(id);const L=geos[k],s=L.userData.slot,a=L.attributes.acol.array.slice(),c=TINT[t],l=lum(ACC),e=l/lum(c)*.55+.45;
  for(let i=0;i<s.length;i++)if(s[i]===1){const j=i*4,m=lum([a[j],a[j+1],a[j+2]])/l*e;for(let q=0;q<3;q++)a[j+q]=Math.min(255,c[q]*m)}
  const g=new T.BufferGeometry();g.setAttribute('position',L.attributes.position);g.setAttribute('normal',L.attributes.normal);g.setAttribute('acol',new T.BufferAttribute(a,4,true));own.set(id,g);return g}
// siatki, których nie wolno zwalniać przy zmianie układu
export const kept=()=>[...Object.values(geos),...own.values()];

const free={0:[[1,2]],1:[[1,1],[1,2]],2:[[-1,2]],3:[[-1,1],[-1,2]]}; // zabudowane stanowiska, jak BUSY w art/stations.py
const SHIPS=['krogulec','jaskolka','gzik','wedrowiec','kret','szerszen','osa','wol','bizon','nornik','rosomak'],BERTH=[58,102,146],FL=BAY.y0-.2;
// tablica z napisem: płótno ma dwa piksele na piksel dawnej czcionki, bez wygładzania; litery zostają tej samej wielkości, tylko gęstsze
function sign(w,h,k,draw){const c=document.createElement('canvas');const W=Math.round(w*k),H=Math.round(h*k),o=getFace();c.width=W*2;c.height=H*2;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.scale(2,2);setFace({n:2,j:16,t:12});try{draw(x,W,H)}finally{setFace(o)}const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}))}
const big=(x,s,W,y,c,max=4)=>{const w=width(s,'j'),k=Math.max(1,Math.min(max,Math.floor((W-6)/w*2)/2));x.save();x.scale(k,k);for(const[a,b]of[[1,0],[0,1],[-1,0],[0,-1]])text(x,s,W/2/k+a,y/k+5+b,'#1a2030','j',.5);text(x,s,W/2/k,y/k+5,c,'j',.5);x.restore();return k};
const TYPE=['STACJA HANDLOWA','STOCZNIA ORBITALNA','PORT PASAŻERSKI','PORT PRZEMYSŁOWY'];

export function build(V,mat,base){const b=V.b,k=kindOf(b),t=tintOf(b);V.kind=k;V.tint=t;V.mesh=new T.Mesh(geo('rot'+k,t),mat(V.u));V.g.add(V.mesh,new T.Mesh(geo('hub'+k,t),V.mesh.material));
  V.ui=base();V.im=mat(V.ui);V.hall=new T.Group();V.g.add(V.hall);V.hall.visible=false;V.ready=false;
  if(k===1){const M=K.npc('fregata',V.mesh.material);M.position.set(0,2,-320);V.g.add(M)}}
// wnętrze powstaje dopiero, gdy kamera podleci: napisy wymagają wczytanej czcionki
function fit(V){V.ready=true;const b=V.b,k=V.kind,t=V.tint,H=V.hall,neon=NEON[t],N=b.name.toUpperCase();let s=hash(b.id+b.name);const r=()=>(s=(s*48271+11)%2147483647)/2147483647;r();
  const inn=new T.Mesh(geo('in'+k,t),V.im);H.add(inn);V.crane=new T.Mesh(geos.crane,V.im);H.add(V.crane);
  const add=(m,x,y,z,ry=0,to=H)=>{m.position.set(x,y,z);m.rotation.y=ry;to.add(m);return m};
  // nazwa: nad wlotem, na ścianie w głębi i nad wyjazdem
  add(sign(150,24,1.6,(x,W,h)=>{big(x,N,W,h*.36,neon,2);text(x,TYPE[k]+'  WLOT',W/2,h-4,'#dfe8ff','t',.5)}),0,63,186.2,0,V.g);
  add(sign(122,15,1.6,(x,W,h)=>big(x,N,W,h/2,neon,2)),0,38.5,37.6);
  add(sign(124,11,1.6,(x,W,h)=>{x.fillStyle='#1a1e2e';x.fillRect(0,0,W,h);x.fillStyle=neon;x.fillRect(0,0,W,1);x.fillRect(0,h-1,W,1);const q=big(x,N,W,h/2,neon,1),e=width(N,'j')*q/2+8;for(const d of[-1,1])for(let i=0;i<4;i++){const X=W/2+d*(e+i*9);x.fillStyle='#7cffc8';for(let j=0;j<5;j++)x.fillRect(X-1,h/2-2+j,Math.max(1,3-Math.abs(2-j))+1,1)}}),0,42.5,167.4,Math.PI);
  // numery stanowisk na krawędzi galerii i na podłodze
  for(const d of[1,-1])BERTH.forEach((z,n)=>{const id=(d>0?'B':'A')+(n+1),taken=free[k].some(([a,c])=>a===d&&c===n);if(!(k===1&&d>0&&n>0))add(sign(13,8,3.2,(x,W,h)=>{x.fillStyle=taken?'#5a2a1a':'#16324a';x.fillRect(0,0,W,h);x.fillStyle='#ffffff';x.fillRect(0,0,W,1);x.fillRect(0,h-1,W,1);x.save();x.scale(2,2);text(x,id,W/4,h/4+5,'#ffffff','j',.5);x.restore()}),d*78.4,8,z,-d*Math.PI/2);
    if(taken)return;const f=sign(9,9,2.8,(x,W,h)=>{x.save();x.scale(2,2);text(x,id,W/4,h/4+5,'#ffd23e','j',.5);x.restore()});f.rotation.set(-Math.PI/2,0,d*Math.PI/2);f.position.set(d*63,FL+.3,z+ (d>0?-10:10));H.add(f);
    if(r()<.22)return;let q;for(let i=0;i<9;i++){q=SHIPS[Math.floor(r()*SHIPS.length)];const B=K.shipBox(q);if(B.l<34&&B.w<27)break}
    const M=K.npc(q,V.im,true);M.position.set(d*86,FL+3.55,z);M.rotation.y=d*Math.PI/2;M.updateMatrix();H.add(M);const S=new T.Mesh(M.geometry,K.shadowMat(-99));S.matrixAutoUpdate=false;S.renderOrder=.4;S.frustumCulled=false;S.material.uniforms.k.value=.5;S.matrix.copy(K.shadowMatrix([.12,1,.08],FL+.62)).multiply(M.matrix);H.add(S)});
  // iskry spawania w stoczni, hologram planety w porcie pasażerskim
  V.sparks=[];if(k===1)for(let i=0;i<5;i++){const m=new T.Mesh(new T.BoxGeometry(1.3,1.3,1.3),new T.MeshBasicMaterial({color:i%2?0xbfeaff:0xffffff}));add(m,88+(r()-.5)*24,-2+(r()-.5)*20,96+i*13);V.sparks.push(m)}
  if(k===2){V.holo=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(4.2,2)),new T.LineBasicMaterial({color:0x7fe8ff}));add(V.holo,-80,-6,146)}}
export function frame(V,d,p,time){ // p: stacja względem kamery
  const near=d<5000&&-p[2]>-60;V.hall.visible=near;if(d<9000&&!V.ready)fit(V);if(!near)return;
  const u=V.ui;u.uVis.value=0;u.uC.value.set(0,0,0);u.uTau.value=0;u.uR.value=1;u.uTime.value=time;u.uAmb.value.set(1.12,1.12,1.15);u.uSun.value.set(.2,.9,.3);
  const w=time*.12;V.crane.position.z=102+Math.sin(w)*44;for(const m of V.sparks){m.visible=Math.random()<.22&&Math.sin(time*.9+m.position.z)>-.2}if(V.holo)V.holo.rotation.y=time*.4}
