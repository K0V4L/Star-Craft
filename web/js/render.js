// Grafika 3D: planety jako drzewa czwórkowe, port, stacje, statek; obraz liczony w niskiej rozdzielczości.
/* global THREE */
import {add,sub,mul,dot,cross,norm,len,clamp,smooth,fbm,anyPerp,qAxis,qMul,qRot,qLook} from './math.js';
import {bodies,byId,ports,current,relPos,absPos,spin,toLocal,toWorld,height,color,flat,sunOf} from './world.js';
import {SKY} from './realdata.js';
import {systems} from './galaxy.js';
import {ORE,fieldRocks,rockTurn} from './mining.js';
import {fwd,GEAR,BAY} from './flight.js';
import {classes,SLOTS,WPN,drills} from './ships.js';
import {paintOf,COL,FLAME,lum} from './paint.js';
import {PAL} from './palette.js';
import * as SH from './shaders.js';
import * as St from './stations.js';
const T=THREE;T.ColorManagement.enabled=false;const FAR=5e13;
const v3=a=>new T.Vector3(a[0],a[1],a[2]);
const lib={};let portG,parts,lines,shipK='';const foeM=new Map();
// silniki: x, y, z, skala płomienia
const SK={skala:'skala',metal:'skala_m',wegiel:'skala',lod:'skala_l'};
// skała z żyłą rudy: ta sama bryła, a ściany w pasmach szumu dostają barwę rudy; bez żyły zostaje model podstawowy
function rockKey(rock,v){const k=SK[rock];if(!v)return k;const n=k+'_'+v;if(lib[n])return n;const L=lib[k],P=L.attributes.position.array,a=L.attributes.acol.array.slice(),c=ORE[v],s=v.charCodeAt(0)*.37,th={zelazo:-.02,miedz:.05,tytan:.04,uran:.09,zloto:.11}[v];
  for(let t=0;t<P.length/9;t++){let m=[0,0,0];for(let i=0;i<3;i++)for(let q=0;q<3;q++)m[q]+=P[t*9+i*3+q]/3;const w=Math.abs(fbm(m,1.15,s,1))<.085-th*.25||fbm(m,1.5,s+7,1)>th+.3;for(let i=0;i<3;i++){const j=(t*3+i)*4,l=(a[j]*.3+a[j+1]*.59+a[j+2]*.11)/255,k=w?Math.min(1.15,.45+l*1.15):.16;for(let q=0;q<3;q++)a[j+q]=Math.min(255,w?c[q]*k:a[j+q]*(1-k)+c[q]*l*1.6*k)}}
  const g=new T.BufferGeometry();g.setAttribute('position',L.attributes.position);g.setAttribute('normal',L.attributes.normal);g.setAttribute('acol',new T.BufferAttribute(a,4,true));lib[n]=g;return n}
// kłąb gazu: miękka plama z szumem, zawsze przodem do patrzącego
let puffTex=null;
function gasTex(){if(puffTex)return puffTex;const N=64;puffTex=[0,1,2].map(v=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),I=x.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=(i+.5)/N*2-1,Y=(j+.5)/N*2-1,d=Math.hypot(X,Y),n=fbm([X,Y,v*3.1],1.9,v*5+2,4),q=clamp(1-d*(1.05-n*.5),0,1)*smooth(1,.72,d),k=(j*N+i)*4,h=.78+n*.45;I.data[k]=I.data[k+1]=I.data[k+2]=clamp(h,0.4,1)*255;I.data[k+3]=clamp(q*q*(3-2*q)*(1+n*.6),0,1)*255}x.putImageData(I,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;return t});return puffTex}
function gasPuff(col,i,o,k=1){const s=new T.Sprite(new T.SpriteMaterial({map:gasTex()[i%3],color:new T.Color(...col.map(c=>Math.min(1,c/255*k))),transparent:true,depthWrite:false,opacity:o,rotation:i*2.4}));s.userData.o=o;return s}
const ENG={rakieta:[[0,0,1.6,.25]]},REF={};
function addFlames(M,k,hex=0x9ff0ff){const out=[];for(const[x0,y,z,s]of ENG[k]||[])for(const x of[x0]){const g=new T.ConeGeometry(.85*s,1,8,1,true);g.rotateX(Math.PI/2);g.translate(0,0,.5);
  const f=new T.Mesh(g,new T.MeshBasicMaterial({color:hex})),h=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff}));h.scale.set(.5,.5,.6);f.add(h);f.position.set(x,y,z);f.userData.s=s;M.add(f);out.push(f)}return out}
// dysze pod kadłubem: start, zawis i lądowanie idą na odrzucie od spodu
function addJets(M,k){const p=lib[k].attributes.position.array,b=shipBox(k),x=b.w*.2,z=b.l*.27,mz=(lib[k].boundingBox.max.z+lib[k].boundingBox.min.z)/2,r=Math.min(1.5,b.w*.075),out=[];
  for(const[X,Z]of[[-x,mz-z],[x,mz-z],[-x,mz+z],[x,mz+z]]){let y=9;for(let i=0;i<p.length;i+=3)if(Math.hypot(p[i]-X,p[i+2]-Z)<r*2.4&&p[i+1]<y)y=p[i+1];if(y>0)y=lib[k].boundingBox.min.y;
    const g=new T.ConeGeometry(r,1,8,1,true);g.rotateX(Math.PI);g.translate(0,-.5,0);const f=new T.Mesh(g,new T.MeshBasicMaterial({color:0x58b8f0})),h=new T.Mesh(g,new T.MeshBasicMaterial({color:0xf2fcff}));h.scale.set(.52,.62,.52);f.add(h);f.position.set(X,y+.15,Z);f.visible=false;M.add(f);out.push(f)}return out}
// broń w gniazdach: siatki podpięte do kadłuba, przebudowywane tylko po zmianie
const NPCGUN={osa:['laser','laser'],krogulec:['laser',null],jaskolka:['laser'],wol:['laser',null],szerszen:['laser','rakiety',null,'rakiety','laser'],tabor:['laser2',null,'laser2'],bizon:['laser',null,'laser'],wedrowiec:[null,'laser'],kret:['gornik'],walen:['gornik',null,null,null,'gornik'],nornik:['gornik'],rosomak:['laser',null,'laser'],szczur:['laser',null,'laser'],hiena:['laser','rakiety',null,'laser'],warg:['laser2',null,'laser','rakiety',null,'laser2'],sroka:['laser'],kuna:['laser','rakiety',null,'laser'],szakal:['laser2',null,'laser','rakiety',null,'laser2'],kornik:[null,'gornik'],borsuk:['gornik','laser','rakiety'],dzik:['gornik',null,'rakiety',null,null,'gornik']};
function setGuns(M,k,l,m){const key=k+l;if(M.userData.gk===key)return;M.userData.gk=key;for(const g of M.userData.guns||[])M.remove(g);M.userData.guns=l.flatMap((w,i)=>{if(!w)return[];const[x,y,z,s]=SLOTS[k][i],g=new T.Mesh(lib['w_'+w],m);g.position.set(x,y,z);g.scale.setScalar(s);g.renderOrder=M.renderOrder;M.add(g);return[g]})}
const npc=(k,m,g)=>{const M=new T.Mesh(lib[k],m);if(NPCGUN[k])setGuns(M,k,NPCGUN[k],m);if(g&&lib[k+'_g'])M.add(new T.Mesh(lib[k+'_g'],m));return M};
let R,scene,cam,rt,post,postScene,postCam,W=0,H=0,GW=0,GH=0,FQ=1,ship,gear,flames,jets,jetK=0,shipSh,gearSh,nullU,cur,stars,gal,glow,dots;
const views=[],thick=[];export let ready=false;
const base=()=>({uC:{value:new T.Vector3()},uR:{value:1},uAlt:{value:0},uH:{value:1},uTau:{value:0},uCol:{value:new T.Vector3(1,1,1)},uLow:{value:new T.Vector3(1,1,1)},uSun:{value:new T.Vector3(1,0,0)},
  uVis:{value:1},uTerr:{value:0},uTime:{value:0},uLight:{value:new T.Vector3(1.06,1,.9)},uAmb:{value:new T.Vector3(.075,.08,.13)},uPat:{value:0},uPM:{value:1},uK:{value:1},uHas:{value:0},uTex:{value:null},uInv:{value:new T.Matrix3()},uP2:{value:new T.Vector3()}});
const mat=u=>new T.ShaderMaterial({vertexShader:SH.worldV,fragmentShader:SH.worldF,uniforms:u,side:T.DoubleSide});

async function meshGeo(m){const z=new Blob([Uint8Array.from(atob(m.d),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')),b=new Uint8Array(await new Response(z).arrayBuffer()),n=m.n,dv=new DataView(b.buffer),p=new Float32Array(n*3),nr=new Float32Array(n*3),c=new Uint8Array(n*4);
  for(let i=0;i<n;i++){const o=i*16;for(let k=0;k<3;k++){p[i*3+k]=dv.getInt16(o+k*2,true)*m.s;nr[i*3+k]=dv.getInt8(o+8+k)/127}for(let k=0;k<4;k++)c[i*4+k]=b[o+12+k];if(!m.keep&&b[o+11]&&b[o+11]<4)c[i*4+3]=b[o+11]+3}
  const g=geo(p,nr,c);g.userData.slot=Uint8Array.from({length:n},(_,i)=>b[i*16+11]);return g}
// lakier: kopia modelu z podmienionymi kolorami warstw; wypieczone cienie zostają jako jasność
export const factory=k=>REF[k];
function painted(k,p){const L=lib[k],s=L.userData.slot,a=L.attributes.acol.array.slice(),fl=FLAME[p.f],own=p.c.map((id,i)=>id?COL[id].rgb:null);
  for(let i=0;i<s.length;i++){const t=s[i],j=i*4;if(t===4){for(let q=0;q<3;q++)a[j+q]=fl.rgb[q];continue}if(!t||t>3)continue;const c=own[t-1];if(c){const m=Math.min(1.15,lum([a[j],a[j+1],a[j+2]])/lum(REF[k][t-1]));for(let q=0;q<3;q++)a[j+q]=Math.min(255,c[q]*m)}a[j+3]=t}
  const g=new T.BufferGeometry();g.setAttribute('position',L.attributes.position);g.setAttribute('normal',L.attributes.normal);g.setAttribute('acol',new T.BufferAttribute(a,4,true));g.boundingSphere=L.boundingSphere;return g}
function setPattern(u,k,p){const q=i=>p.c[i]?COL[p.c[i]].rgb:REF[k][i];u.uPat.value=p.p;u.uK.value=26/shipBox(k).l;u.uPM.value=lum(q(0))/255;u.uP2.value.set(...q(1).map(x=>x/255))}
const pkey=(k,p)=>k+JSON.stringify(p);
export function shipBox(k){const g=lib[k];if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;return{w:b.max.x-b.min.x,h:b.max.y-b.min.y,l:b.max.z-b.min.z}}
function geo(p,n,c){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('acol',new T.BufferAttribute(c,4,true));return g}
const shadowMat=(y0=-99)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp,uniforms:{k:{value:.5},y0:{value:y0}},
  vertexShader:SH.passV,fragmentShader:`uniform float k,y0;varying vec3 vL;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
if(vL.y<y0)discard;gl_FragColor=vec4(.05,.04,.14,k);}`});

export async function init(canvas,onP){
  R=new T.WebGLRenderer({canvas,antialias:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=false;R.setPixelRatio(1);
  scene=new T.Scene();scene.matrixWorldAutoUpdate=true;cam=new T.PerspectiveCamera(60,1,.4,FAR);
  onP('Wczytywanie modeli z Blendera');
  const[m,sh,st]=await Promise.all(['data/models.json','data/ships.json','data/stations.json'].map(async u=>(await fetch(u)).json()));
  await Promise.all(Object.keys(sh).map(async k=>{lib[k]=await meshGeo(sh[k]);if(sh[k].e)ENG[k]=sh[k].e;if(sh[k].p)REF[k]=sh[k].p}));portG=await meshGeo(m.port);await St.load(st,meshGeo,{npc,shipBox,shadowMat,shadowMatrix});
  cur=base();
  ship=new T.Mesh(lib.krogulec,mat(cur));gear=new T.Mesh(lib.krogulec_g,mat(cur));scene.add(ship,gear);
  shipSh=new T.Mesh(ship.geometry,shadowMat());gearSh=new T.Mesh(gear.geometry,shipSh.material);for(const s of[shipSh,gearSh]){s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=.5;scene.add(s)}
  // tło: galaktyka i gwiazdy
  gal=new T.Mesh(new T.SphereGeometry(100,24,16),new T.ShaderMaterial({depthWrite:false,vertexShader:SH.farV,fragmentShader:SH.galaxyF,uniforms:{uDim:{value:1},uD:{value:4e13}},side:T.BackSide}));scene.add(gal);
  {const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(NS*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(NS*3),3));
    stars=new T.Points(g,new T.ShaderMaterial({defines:{STARS:1},uniforms:{uD:{value:3.5e13},k:{value:1},uQ:{value:1}},vertexShader:SH.farV,fragmentShader:`uniform float k;varying vec3 vK;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(vK*k,1.);}`,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));stars.frustumCulled=false;stars.renderOrder=.1;scene.add(stars)}
  // blask gwiazdy
  glow=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:1},uD:{value:1},gc:{value:new T.Vector3(1,.8,.52)}},vertexShader:SH.farV,fragmentShader:`varying vec3 vL;uniform float k;uniform vec3 gc;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
float r=length(vL.xy);if(r>1.)discard;float s=max(0.,1.-r);vec2 a=abs(vL.xy);float sp=max(0.,1.-min(a.x,a.y)*34.)*s*s;float v=pow(s,5.)*1.5+pow(s,2.)*.16+sp*.7;gl_FragColor=vec4(gc*v*k,1.);}`}));glow.renderOrder=5;glow.frustumCulled=false;gal.frustumCulled=false;gal.renderOrder=-1;scene.add(glow);
  {const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(40*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(40*3),3));
    dots=new T.Points(g,new T.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,depthWrite:false}));dots.frustumCulled=false;scene.add(dots)}
  // cząstki (wybuchy, pył) i wiązki
  {const g=new T.BufferGeometry(),n=2600;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('size',new T.BufferAttribute(new Float32Array(n),1));
    parts=new T.Points(g,new T.ShaderMaterial({uniforms:{uQ:{value:1}},vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uQ;attribute vec3 color;attribute float size;varying vec3 vK;void main(){vK=color;gl_PointSize=max(1.,floor(size*uQ+.5));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`varying vec3 vK;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(vK,1.);}`}));parts.frustumCulled=false;scene.add(parts);
    const l=new T.BufferGeometry();l.setAttribute('position',new T.BufferAttribute(new Float32Array(600*3),3));l.setAttribute('color',new T.BufferAttribute(new Float32Array(600*3),3));lines=new T.LineSegments(l,new T.LineBasicMaterial({vertexColors:true}));lines.frustumCulled=false;scene.add(lines);
    // WebGL rysuje linie grubości 1 piksela; kopie przesunięte o piksel trzymają grubość wiązek przy drobnym obrazie
    for(const[a,b]of[[1,0],[0,1]]){const m=new T.LineBasicMaterial({vertexColors:true}),o={value:new T.Vector2()};m.onBeforeCompile=s=>{s.uniforms.uO=o;s.vertexShader='uniform vec2 uO;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.xy+=uO*gl_Position.w;')};m.customProgramCacheKey=()=>'wiazka';const L=new T.LineSegments(l,m);L.frustumCulled=false;L.visible=false;scene.add(L);thick.push([L,o.value,a,b])}}
  buildSystem();
  const n=PAL.length;post=new T.ShaderMaterial({vertexShader:SH.postV,fragmentShader:SH.postF(n),depthTest:false,uniforms:{tC:{value:null},tD:{value:null},px:{value:new T.Vector2()},pal:{value:PAL.map(c=>new T.Vector3(c[0]/255,c[1]/255,c[2]/255))},uFar:{value:FAR},uOut:{value:1},uSky:{value:0},uQ:{value:1}}});
  postScene=new T.Scene();postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),post));postScene.children[0].frustumCulled=false;postCam=new T.Camera();ready=true}

const seedOf=t=>{let h=5;for(const c of t)h=(h*33+c.charCodeAt(0))%9973;return h};
const CIV=['jaskolka','wol','krogulec','gzik','szerszen','wedrowiec','bizon','kret','nornik','rosomak'];
// ruch w porcie: dwa statki na płytach i kilka w powietrzu
function portTraffic(o,P,m){const h=seedOf(o.id);[[62,168],[-66,172]].forEach(([x,z],i)=>{const k=CIV[(h+i*3)%8],M=npc(k,m,true);M.position.set(x,3,z);M.rotation.y=h*.7+i*2;P.add(M);const s=new T.Mesh(lib[k],shadowMat(-9));s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=.4;s.userData.M=M;P.add(s);o.view.sh.push(s)});
  o.view.air=[0,1,2,3].map(i=>{const k=i===3?'tabor':CIV[(h+i*2+1)%8],M=npc(k,m);addFlames(M,k).forEach(f=>f.scale.set(1,1,f.userData.s*5));P.add(M);return{M,a:h+i*1.9,per:38+i*13,y:230+i*150,off:180+i*260*(i%2?1:-1)}})}
function stationTraffic(V){const h=seedOf(V.b.id),d=current.sys.danger;V.air=[];const put=(k,o)=>{const M=npc(k,V.mesh.material);V.g.add(M);V.air.push({M,...o});return M};
  put(['tabor','wol','walen'][h%3],{p:[760,210,1100],q:.6});put('fregata',{p:[-980,-190,1500],q:-.4});if(d>.4||h%3===0||current.sys.id==='sol')put('krazownik',{p:[-1500,520,-1300],q:.9});
  for(let i=0;i<4;i++){const k=CIV[(h+i)%8],M=put(k,{r:820+i*210,y:(i%2?1:-1)*(230+i*60),w:(i%2?1:-1)*.055/(1+i*.3),a:i*1.7+h});addFlames(M,k).forEach(f=>f.scale.set(1,1,f.userData.s*6))}}
// prawdziwe niebo: jasne gwiazdy z katalogu HYG widziane z obecnego układu, razem ze Słońcem i sąsiadami
const NS=SKY.length/5+systems.length*2,MAG={A:1.4,F:2.7,G:4.8,K:6.6,M:11.5,L:20,T:22,Y:25,D:13};
function sky(){const p=stars.geometry.attributes.position,c=stars.geometry.attributes.color,o=current.sys;let n=0;
  const put=(x,y,z,M,bv)=>{x-=o.x;y-=o.y;z-=o.z;const d=Math.hypot(x,y,z);if(d<.05)return;const m=M+5*Math.log10(d/32.6156),b=Math.min(1.35,1.18-.17*m);if(m>5.8)return;const k=Math.max(.2,b),t=bv<.05?[.76,.88,1]:bv<.45?[.94,.97,1]:bv<.9?[1,.97,.86]:bv<1.3?[1,.88,.68]:[1,.7,.5];
    const e=m<.9?[[0,0],[1,0],[0,1],[-1,0],[0,-1]]:[[0,0]];for(const[a,q]of e){if(n>=NS)return;const u=[x/d,z/d,-y/d],s=norm(cross(u,[.13,.97,.2])),v=cross(u,s),w=.13;p.setXYZ(n,90*u[0]+s[0]*a*w+v[0]*q*w,90*u[1]+s[1]*a*w+v[1]*q*w,90*u[2]+s[2]*a*w+v[2]*q*w);const f=a||q?.6:1;c.setXYZ(n,k*t[0]*f,k*t[1]*f,k*t[2]*f);n++}};
  for(const s of systems){const g=s.bodies[0].info.match(/typu (.)/);if(s!==o)put(s.x,s.y,s.z,s.id==='procjon'?2.66:s.id==='syriusz'?1.42:s.id==='alfa'?4.1:MAG[g?g[1]:'G'],({A:0,F:.4,G:.65,K:1.1})[g[1]]??1.5)}
  for(let i=0;i<SKY.length;i+=5)put(SKY[i],SKY[i+1],SKY[i+2],SKY[i+3],SKY[i+4]);
  for(let i=n;i<NS;i++){p.setXYZ(i,0,90,0);c.setXYZ(i,0,0,0)}p.needsUpdate=c.needsUpdate=true}
let root=null;
export function buildSystem(){if(root){scene.remove(root);const keep=new Set([...Object.values(lib),portG,...St.kept()]);root.traverse(x=>{if(x.geometry&&!keep.has(x.geometry))x.geometry.dispose();if(x.material&&x.material.dispose){if(x.material.map)x.material.map.dispose();x.material.dispose()}})}
  root=new T.Group();scene.add(root);views.length=0;chunks=0;sky();dots.geometry.attributes.position.array.fill(1e9);const L=current.sys.light;
  for(const b of bodies){const u=base(),g=new T.Group(),V={b,g,u,root:null,m:mat(u)};root.add(g);views.push(V);b.view=V;u.uR.value=b.R;
    if(b.kind==='station'){St.build(V,mat,base);stationTraffic(V);continue}
    if(b.gas){let s=seedOf(b.id)+5;const r=()=>(s=(s*16807)%2147483647)/2147483647;r();V.air=[];for(let i=0;i<44;i++){const a=r()*6.283,q=5000*r()**.65,k=.45+r()*.75,m=gasPuff(i%5===0?b.col.map((c,j)=>c*.5+[120,130,190][j]*.5):b.col,i,.1+.13*r(),k),z=1500+2600*r();m.position.set(Math.cos(a)*q,(r()-.5)*2300,Math.sin(a)*q);m.scale.set(z,z,1);m.userData.w=(r()-.5)*.03;g.add(m);V.air.push(m)}continue}
    if(b.kind==='roj'){const M=mat(u);V.air=[];for(const[i,x]of fieldRocks(b).entries()){const m=new T.Mesh(lib[rockKey(b.rock,x.vein)],M);m.position.set(...x.p);m.scale.set(x.r,x.r*x.k[1],x.r*x.k[2]);m.userData.x=x;m.userData.i=i;g.add(m);V.air.push(m)}continue}
    if(b.kind==='star'){g.add(new T.Mesh(new T.SphereGeometry(b.R,40,24),new T.MeshBasicMaterial({color:new T.Color(...b.col.map(c=>Math.min(1,c/255*.35+.68)))})));continue}
    u.uTerr.value=1;
    if(b.atm){u.uH.value=b.atm.H/b.R;u.uTau.value=b.atm.tau;u.uCol.value=v3(b.atm.col);u.uLow.value=v3(b.atm.low);
      const s=new T.Mesh(new T.SphereGeometry(b.R*(1+7.2*b.atm.H/b.R)*1.004,64,40),new T.ShaderMaterial({vertexShader:SH.passV,fragmentShader:SH.shellF,uniforms:u,side:T.BackSide,transparent:true,depthWrite:false}));s.renderOrder=1;s.frustumCulled=false;V.shell=s;root.add(s)}
    if(b.kind==='terra'){const c=new T.Mesh(new T.SphereGeometry(b.R+6500,160,100),new T.ShaderMaterial({vertexShader:SH.passV,fragmentShader:SH.cloudF,uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false}));c.renderOrder=2;c.frustumCulled=false;g.add(c)}
    if(b.ring){const N=64,p=[],nr=[],c=[];const[r0,r1]=b.ring,B=22;for(let j=0;j<B;j++){if(j===13||j===5)continue;const cr=j>5&&j<13||j>17;const a=b.R*(r0+(r1-r0)*j/B),e=b.R*(r0+(r1-r0)*(j+1.002)/B),q=cr?[250,238,208,0]:j<5?[116,116,140,0]:[168,166,186,0];
        for(let i=0;i<N*2;i++){const A=i/N*Math.PI,C=(i+1)/N*Math.PI,P=(r,t)=>[r*Math.cos(t),0,r*Math.sin(t)];for(const x of[P(a,A),P(e,A),P(e,C),P(a,A),P(e,C),P(a,C)]){p.push(...x);nr.push(0,1,0);c.push(...q)}}}
      const u2=base();V.ringU=u2;const M=new T.Mesh(geo(new Float32Array(p),new Float32Array(nr),new Uint8Array(c)),mat(u2));M.frustumCulled=false;g.add(M)}
    for(const o of b.ports)if(o.mine)mineSite(o,u,g);else{const P=new T.Group(),q=qLook(norm(sub([0,1,0],mul(o.dir,o.dir[1]))),o.dir);P.position.set(...mul(o.dir,o.r));P.quaternion.set(...q);
      const pu=Object.assign({},u,{uTerr:{value:0}}),pm=mat(pu),mm=new T.Mesh(portG,pm);P.add(mm);const sc=new T.Mesh(scatter(o),pm);P.add(sc);
      const sh=[mm,sc].map(x=>{const s=new T.Mesh(x.geometry,shadowMat(x===mm?.5:-99));s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=.4;P.add(s);return s});o.view={P,sh,q};P.visible=false;portTraffic(o,P,pm);g.add(P)}}
  for(const V of views){V.u.uLight.value.set(...L);if(V.ringU)V.ringU.uLight.value.set(...L)}cur.uLight.value.set(...L);const c=bodies[0].col;glow.material.uniforms.gc.value.set(c[0]/255,(c[1]/255)**1.6,(c[2]/255)**1.7)}

// złoże: maszty, hałdy i głazy zamiast zabudowy portu
function mineSite(o,u,g){const P=new T.Group(),q=qLook(norm(sub([0,1,0],mul(o.dir,o.dir[1]))),o.dir);P.position.set(...mul(o.dir,o.r));P.quaternion.set(...q);const pm=mat(Object.assign({},u,{uTerr:{value:0}})),k=mul(o.body.col,1/190),sg=lib.zloze.clone(),a=sg.attributes.acol.array;
  for(let i=0;i<a.length;i+=4)if(a[i]>70&&a[i]<175&&a[i]-a[i+2]>20&&a[i]-a[i+2]<75)for(let j=0;j<3;j++)a[i+j]=Math.min(255,(a[i]*.3+a[i+1]*.59+a[i+2]*.11)*1.5*(o.vein?ORE[o.vein][j]/170:k[j])); // hałdy w barwie gruntu, a z żyłą w barwie rudy
  const sh=[new T.Mesh(sg,pm),new T.Mesh(scatter(o),pm)].map(x=>{P.add(x);const s=new T.Mesh(x.geometry,shadowMat(-99));s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=.4;P.add(s);return s});o.view={P,sh,q};P.visible=false;g.add(P)}
// drzewa (Mokosz) lub głazy wokół portu
function scatter(o){const b=o.body,p=[],n=[],c=[];let s=17+o.id.length*77;const r=()=>(s=(s*16807)%2147483647)/2147483647;const E=anyPerp([0,1,0]);
  const q=qLook(norm(sub([0,1,0],mul(o.dir,o.dir[1]))),o.dir);
  const tri=(a,d,e,col)=>{let m=norm(cross(sub(d,a),sub(e,a)));for(const x of[a,d,e]){p.push(...x);n.push(...m);c.push(col[0],col[1],col[2],0)}};
  const terra=b.kind==='terra',N=terra?1500:420;
  for(let i=0;i<N;i++){const a=r()*6.283,R=440+2600*r()**1.7,x=R*Math.cos(a),z=R*Math.sin(a);if(Math.abs(x)<22||Math.abs(z)<22)continue;
    const d=norm(add(mul(o.dir,o.r),qRot(q,[x,0,z]))),y=height(b,d,29)-o.h;
    if(terra){if(y+o.h<5)continue;const h=9+r()*11,w=h*.27,k=.75+r()*.4,rot=r()*6;
      for(let t=0;t<3;t++){const y0=y+h*(.12+t*.25),y1=y+h*(.55+t*.225),ww=w*(1-t*.26);for(let j=0;j<6;j++){const A=rot+j*1.0472,B=A+1.0472;tri([x+Math.cos(B)*ww,y0,z+Math.sin(B)*ww],[x+Math.cos(A)*ww,y0,z+Math.sin(A)*ww],[x,y1,z],[40*k+t*10,(84+t*17)*k,44*k])}}
      for(let j=0;j<3;j++){const A=j*2.09,B=A+2.09,W2=.5;tri([x+Math.cos(B)*W2,y-1,z+Math.sin(B)*W2],[x+Math.cos(A)*W2,y-1,z+Math.sin(A)*W2],[x,y+h*.4,z],[84,60,46])}}
    else{const w=1+7*r()**4+r(),pt=[...Array(6)].map((_,j)=>{const A=j*1.047,k=w*(.7+r()*.6);return[x+Math.cos(A)*k,y-.4,z+Math.sin(A)*k]}),tp=[...Array(3)].map((_,j)=>{const A=j*2.09+.4,k=w*(.3+r()*.4);return[x+Math.cos(A)*k,y+w*(.6+r()*.5),z+Math.sin(A)*k]});const cc=o.vein&&i%3===0?mul(ORE[o.vein],.6+r()*.3):mul(b.col,.7+r()*.35);
      for(let j=0;j<6;j++){const J=(j+1)%6,g=tp[Math.floor(j/2)];tri(pt[J],pt[j],g,cc);if(j%2)tri(pt[J],g,tp[(Math.floor(j/2)+1)%3],cc)}tri(tp[2],tp[1],tp[0],cc)}}
  return geo(new Float32Array(p),new Float32Array(n),new Uint8Array(c))}

// ---- barwy planet z kosmosu: mapa 6 x GN x GN punktów, liczona po kawałku ----
const GN=192;
function paintGlobes(ms){const t0=performance.now(),L=views.filter(V=>V.px>2.5&&V.b.kind!=='star'&&V.b.kind!=='station'&&V.b.kind!=='roj'&&!V.u.uHas.value).sort((a,b)=>b.px-a.px);
  for(const V of L){const G=V.gm||(V.gm={i:0,a:new Uint8Array(GN*GN*24)});while(G.i<GN*GN*6){if(!(G.i&31)&&performance.now()-t0>ms*.7)return;const i=G.i++,x=i%(GN*6),y=i/(GN*6)|0,f=x/GN|0,c=flat(V.b,cdir(FACES[f],((x%GN)+.5)/GN*2-1,(y+.5)/GN*2-1));for(let k=0;k<3;k++)G.a[i*4+k]=Math.min(255,c[k]);G.a[i*4+3]=255}
    const t=new T.DataTexture(G.a,GN*6,GN);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;V.u.uTex.value=t;V.u.uHas.value=1}}
// ---- drzewo czwórkowe terenu ----
const N=24,FACES=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
const cdir=(f,u,v)=>{const[n,a,b]=f;return norm([n[0]+a[0]*u+b[0]*v,n[1]+a[1]*u+b[1]*v,n[2]+a[2]*u+b[2]*v])};
function node(V,f,u,v,s,L){const b=V.b,d=cdir(f,u+s/2,v+s/2),h=b.solid?height(b,d,L+3):0;return{V,f,u,v,s,L,d,c:mul(d,b.R+h),size:b.R*s*.8,mesh:null,kids:null}}
let budget=0,chunks=0;
function build(n){const{V,f,u,v,s,L}=n,b=V.b,M=N+1,P=new Array(M*M),D=new Array(M*M),Hh=new Float64Array(M*M),q=s/N;
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const d=cdir(f,u+i*q,v+j*q),h=height(b,d,L);D[j*M+i]=d;Hh[j*M+i]=h;P[j*M+i]=sub(mul(d,b.R+h),n.c)}
  const nt=N*N*2+N*8,p=new Float32Array(nt*9),nr=new Float32Array(nt*9),c=new Uint8Array(nt*12);let o=0;
  const put=(a,e,g,m,col,w)=>{for(const x of[a,e,g]){p.set(x,o*3);nr.set(m,o*3);c[o*4]=col[0];c[o*4+1]=col[1];c[o*4+2]=col[2];c[o*4+3]=w;o++}};
  const face=(a,e,g)=>{const m=norm(cross(sub(P[e],P[a]),sub(P[g],P[a]))),h=(Hh[a]+Hh[e]+Hh[g])/3,d=D[a],water=b.kind==='terra'&&h<=0;put(P[a],P[e],P[g],m,color(b,d,h,Math.abs(dot(m,d)),L),water?5:0);return m};
  const edge=[];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*M+i,e=a+1,g=a+M,h=g+1;if((i+j)&1){face(a,e,h);face(a,h,g)}else{face(a,e,g);face(e,h,g)}}
  const sk=b.R*s*.035;const skirt=(a,e)=>{const lo=x=>sub(P[x],mul(D[x],sk)),m=D[a],col=color(b,D[a],Hh[a],1,L),w=b.kind==='terra'&&Hh[a]<=0?5:0;put(P[a],P[e],lo(e),m,col,w);put(P[a],lo(e),lo(a),m,col,w)};
  for(let i=0;i<N;i++){skirt(i,i+1);skirt(N*M+i,N*M+i+1);skirt(i*M,i*M+M);skirt(i*M+N,i*M+M+N)}
  const g=geo(p,nr,c);let r=0;for(const x of P)r=Math.max(r,len(x));g.boundingSphere=new T.Sphere(new T.Vector3(),r+sk);
  n.mesh=new T.Mesh(g,V.m);n.mesh.position.set(...n.c);n.mesh.visible=false;V.g.add(n.mesh);chunks++}
function drop(n){if(n.mesh){n.mesh.geometry.dispose();n.V.g.remove(n.mesh);n.mesh=null;chunks--}if(n.kids){n.kids.forEach(drop);n.kids=null}}
const hide=n=>{if(n.mesh)n.mesh.visible=false;if(n.kids)n.kids.forEach(hide)};
function walk(n,cl,maxL,hor,q){const d=len(sub(n.c,cl)),near=Math.max(d-n.size*.75,1),want=n.L<maxL&&near<n.size*(n.kids?1.9:1.6)&&d-n.size<hor;
  if(want){if(!n.kids)split(n);
    let ok=true;for(const k of n.kids)if(!k.mesh){ok=false;q.push([d/n.size,k])}
    if(ok){if(n.mesh)n.mesh.visible=false;for(const k of n.kids)walk(k,cl,maxL,hor,q);return}}
  else if(n.kids&&(near>n.size*2.2||d-n.size>=hor)){n.kids.forEach(drop);n.kids=null}
  if(n.kids)n.kids.forEach(hide);if(n.mesh)n.mesh.visible=d-n.size<hor}

// zaraz po wczytaniu gry teren pod kamerą byłby jeszcze zgrubny i mógłby leżeć nad nią, więc nisko nad ziemią kolejne poziomy pod kamerą liczą się od razu
const split=n=>{const h=n.s/2;n.kids=[[0,0],[h,0],[0,h],[h,h]].map(([a,b])=>node(n.V,n.f,n.u+a,n.v+b,h,n.L+1))};
function dive(V,cl,maxL){const d=norm(cl);let n=V.root.reduce((a,x)=>dot(x.f[0],d)>dot(a.f[0],d)?x:a);const k=dot(n.f[0],d),u=dot(n.f[1],d)/k,v=dot(n.f[2],d)/k,at=n=>n.kids[(u>=n.u+n.s/2?1:0)+(v>=n.v+n.s/2?2:0)];
  let m=n;while(m.mesh&&m.kids&&m.kids.every(x=>x.mesh))m=at(m);if(m.mesh&&m.L>=maxL-3)return;
  if(!n.mesh)build(n);while(n.L<maxL){if(!n.kids)split(n);for(const x of n.kids)if(!x.mesh)build(x);n=at(n)}}
// W, H: piksele przyrządów (układ współrzędnych kamery i project), GW, GH: piksele obrazu 3D, FQ: ile razy drobniejsze
export function size(lw,lh,w,h,q){W=lw;H=lh;FQ=q;dots.material.size=2*q;stars.material.uniforms.uQ.value=q;parts.material.uniforms.uQ.value=q;post.uniforms.uQ.value=q;if(w===GW&&h===GH)return;GW=w;GH=h;R.setSize(w,h,false);if(rt){rt.depthTexture.dispose();rt.dispose()}
  rt=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,stencilBuffer:true,depthBuffer:true});rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedInt248Type);rt.depthTexture.format=T.DepthStencilFormat;
  post.uniforms.tC.value=rt.texture;post.uniforms.tD.value=rt.depthTexture;post.uniforms.px.value.set(1/w,1/h)}

// statek w hangarze stacji albo tuż przed wlotem: położenie względem stacji
const {x:BX,y0:BY0,y1:BY1,z0:BZ0,z1:BZ1}=BAY;
function bayPos(S){if(S.fight)return;const F=byId[S.F];for(const b of bodies)if(b.kind==='station'&&b.par===F){const d=sub(S.r,relPos(b,F,S.t));if(Math.abs(d[0])<BX&&d[1]>BY0-1&&d[1]<BY1&&d[2]>BZ0&&d[2]<BZ1+160)return d}}
function inBay(S,off){ // kamera nie wychodzi poza ściany hangaru i patrzy przez wlot
  const d=bayPos(S);if(!d)return;const c=add(d,off),o=c.slice(),w=smooth(BZ1-8,BZ1-24,c[2]),lx=v=>clamp(v,-BX+3-14*w,BX-3+14*w),ly=v=>clamp(v,BY0+1.5,BY1-4+10*w),Z=BZ1+8;
  if(d[2]<Z){c[2]=Math.max(c[2],BZ0+26);if(c[2]<=Z){c[0]=lx(c[0]);c[1]=ly(c[1])}else{const f=(Z-d[2])/(c[2]-d[2]);c[0]=d[0]+(lx(d[0]+(c[0]-d[0])*f)-d[0])/f;c[1]=d[1]+(ly(d[1]+(c[1]-d[1])*f)-d[1])/f}}
  else if(c[2]<Z&&Math.hypot(c[0],c[1])<158)c[2]=Z;
  if(len(sub(c,o))>.01)return sub(c,d)}
export let closed=false; // statek w hangarze: ściany zasłaniają ciała niebieskie
export let view={q:[0,0,0,1],off:[0,0,0]};
let camLow=null,camT=0,camA=null,camB=null; // łagodne przejście kamery między lotem a przyziemieniem
const qUnit=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)};
function camera(S,C,dash){
  const F=byId[S.F],alt=S.alt??1e9,up=norm(S.r),zf=classes[S.ship].size/13;let q,off;
  if(C.mode==='cockpit'){q=C.ly||C.lp?qMul(qMul(S.q,qAxis([0,1,0],C.ly)),qAxis([1,0,0],C.lp)):S.q;off=qRot(S.q,classes[S.ship].cam)}
  else{const low=F.solid&&alt<4e4&&!S.fight;let bq=S.q;const nowT=performance.now();if(low!==camLow){camLow=low;camT=camB?nowT:0;camA=camB}if(low){let f=fwd(S);f=sub(f,mul(up,dot(f,up)));bq=qLook(len(f)<.05?anyPerp(up):norm(f),up)}
    if(camA&&nowT-camT<1600){const h=smooth(0,1600,nowT-camT),s=camA.reduce((v,x,i)=>v+x*bq[i],0)<0?-1:1;bq=qUnit(camA.map((x,i)=>x*(1-h)+bq[i]*s*h))}camB=bq;
    q=qMul(qMul(bq,qAxis([0,1,0],C.yaw)),qAxis([1,0,0],C.pitch));off=add(qRot(q,[0,0,C.dist*zf]),qRot(bq,[0,C.dist*zf*.08,0]));
    if(F.solid&&alt<2e4){const p=add(S.r,off),l=norm(toLocal(F,p,S.t)),h=len(p)-F.R-height(F,l);if(h<2.2)off=add(off,mul(up,2.2-h))}}
  if(C.mode!=='cockpit'){const c=inBay(S,off);if(c)off=c,q=qLook(norm(sub([0,2,0],off)),[0,1,0])}
  view={q,off};cam.quaternion.set(...q);cam.position.set(0,0,0);cam.fov=C.fov||60;const vh=H-dash;cam.aspect=W/vh;cam.setViewOffset(W,vh,0,0,GW/FQ,GH/FQ);cam.updateMatrixWorld()}
export const px60=()=>cam.projectionMatrix.elements[5]*GH/FQ/2;
export function project(p){ // punkt względem statku -> piksele
  const v=v3(sub(p,view.off)).applyMatrix4(cam.matrixWorldInverse),z=-v.z;const e=cam.projectionMatrix.elements;
  return{z,x:(e[0]*v.x/Math.abs(z)-(z>0?e[8]:-e[8])+1)*GW/FQ/2,y:(1-(e[5]*v.y/Math.abs(z)-(z>0?e[9]:-e[9])))*GH/FQ/2,dx:v.x,dy:v.y}}

function shadowMatrix(sunL,y){ // rzut na płaszczyznę y=const w układzie lokalnym
  const s=sunL,m=new T.Matrix4(),k=1/Math.max(s[1],.09);m.set(1,-s[0]*k,0,y*s[0]*k, 0,0,0,y, 0,-s[2]*k,1,y*s[2]*k, 0,0,0,1);return m}
export function draw(S,C,dash,dt,ms=5){
  const t=S.t,F=byId[S.F];camera(S,C,dash);const camF=add(S.r,view.off),time=performance.now()/1000;const queue=[];let near=null,nd=1e99;
  const near0=sunOf(F),sunF=relPos(near0,F,t);
  for(const V of views){const b=V.b,p=sub(relPos(b,F,t),camF),d=len(p);V.d=d;V.g.position.set(...p);const sun=b.kind==='star'?[0,1,0]:norm(relPos(sunOf(b),b,t)),u=V.u;
    u.uC.value.set(p[0]/b.R,p[1]/b.R,p[2]/b.R);u.uSun.value.set(...sun);u.uTime.value=time;u.uAlt.value=(d-b.R)/b.R;const pxs=b.R/d*px60();
    const A=dots.geometry.attributes,i=views.indexOf(V);const vis=pxs<1.2&&b.kind!=='station'&&b.kind!=='roj';A.position.setXYZ(i,...(vis?p:[0,0,1e9]));if(vis){const k=1/255;A.color.setXYZ(i,Math.min(1,b.col[0]*k+.2),Math.min(1,b.col[1]*k+.2),Math.min(1,b.col[2]*k+.2))}
    if(b.kind==='station'){V.g.visible=pxs>.3;V.mesh.rotation.z=t*.05%6.2832;for(const a of V.air||[]){a.M.visible=pxs>4;if(a.p){a.M.position.set(...a.p);a.M.rotation.y=a.q}else{const A=a.a+time*a.w;a.M.position.set(Math.cos(A)*a.r,a.y,Math.sin(A)*a.r);a.M.rotation.y=Math.atan2(Math.sin(A)*a.w,-Math.cos(A)*a.w)}}const par=relPos(b.par,F,t),q=sub(add(relPos(b,F,t),[0,0,0]),par);u.uVis.value=shade(q,b.par.R,sun);u.uC.value.set(0,0,0);u.uTau.value=0;u.uR.value=1;u.uAmb.value.set(.24,.25,.37);St.frame(V,d,p,time);continue}
    if(b.gas){const near=pxs>1.5;V.g.visible=near;if(near){if(S.fight&&S.fight.field===b.id)V.g.position.set(...sub(p,S.fight.me.p));const G=V.g.position;for(const m of V.air){const q=m.position,D=len([G.x+q.x,G.y+q.y,G.z+q.z]);m.material.rotation+=m.userData.w*dt;m.material.opacity=m.userData.o*smooth(.12,.75,D/m.scale.x);m.visible=m.material.opacity>.01}}continue}
    if(b.kind==='roj'){const near=pxs>1.5;V.g.visible=near;if(near){if(S.fight&&S.fight.field===b.id)V.g.position.set(...sub(p,S.fight.me.p));for(const m of V.air){m.quaternion.set(...rockTurn(m.userData.x,S.t));if(S.fight){const q=m.position,z=S.fight.field===b.id&&len([V.g.position.x+q.x,V.g.position.y+q.y,V.g.position.z+q.z])<2600;m.visible=!z&&!(S.fight.took||[]).includes(m.userData.i)}else m.visible=true}}u.uVis.value=1;u.uC.value.set(0,0,0);u.uTau.value=0;u.uR.value=1;u.uAmb.value.set(.2,.21,.32);continue}
    if(b.kind==='star')continue;
    V.g.quaternion.set(...qAxis([0,1,0],spin(b,t)));V.g.visible=pxs>.5;if(V.shell){V.shell.position.copy(V.g.position);V.shell.visible=pxs>3}
    if(V.ringU){const r=V.ringU;r.uSun.value.set(...sun);r.uAmb.value.set(.95,.95,.95);r.uVis.value=0}
    {const q=qAxis([0,1,0],-spin(b,t)),m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...q));u.uInv.value.setFromMatrix4(m);V.px=pxs}
    if(d/b.R<nd){nd=d/b.R;near=V}
    if(pxs>.5){if(!V.root)V.root=FACES.map(f=>node(V,f,-1,-1,2,0));const cl=toLocal(b,mul(p,-1),t),alt=Math.max(d-b.R,2),hor=Math.sqrt(2*b.R*alt+alt*alt)*1.05+Math.sqrt(2*b.R*(b.hmax+100))+2000;
      const maxL=b.solid?Math.round(Math.log2(b.R*1.6/N/4)):5;
      if(b===F&&b.solid&&S.alt<300)dive(V,cl,maxL);
      for(const n of V.root){if(!n.mesh)queue.push([pxs>40?0:3,n]);else walk(n,cl,maxL,hor,queue)}
      for(const o of b.ports){const P=len(sub(mul(o.dir,o.r),cl));const v=o.view;v.P.visible=P<3e4;if(v.P.visible){const qi=[-v.q[0],-v.q[1],-v.q[2],v.q[3]],sl=qRot(qi,toLocal(b,sun,t));for(const a of v.air||[]){const f=((time+a.a*20)%a.per)/a.per,X=(f-.5)*9000,c=Math.cos(a.a),q=Math.sin(a.a);a.M.position.set(X*c-a.off*q,a.y+Math.abs(f-.5)*500,X*q+a.off*c);a.M.rotation.y=Math.atan2(-c,-q);}
        for(const s of v.sh){s.visible=sl[1]>.02&&P<9e3;s.matrix.copy(shadowMatrix(sl,.09));if(s.userData.M){s.userData.M.updateMatrix();s.matrix.multiply(s.userData.M.matrix)}s.material.uniforms.k.value=.5*smooth(.02,.12,sl[1])}}}}
    else if(V.root&&d>b.R*4000){V.root.forEach(drop);V.root=null}}
  queue.sort((a,b)=>a[0]-b[0]);const t0=performance.now();for(const[,n]of queue){if(performance.now()-t0>ms)break;if(!n.mesh)build(n)}
  if(!queue.length||nd>1.1)paintGlobes(Math.max(1,ms-(performance.now()-t0)));
  A_upd();
  // statek
  {const pt=paintOf(S,S.ship),key=pkey(S.ship,pt);if(shipK!==key){shipK=key;if(ship.userData.own)ship.geometry.dispose();ship.userData.own=1;ship.geometry=shipSh.geometry=painted(S.ship,pt);setPattern(cur,S.ship,pt);gear.geometry=gearSh.geometry=lib[S.ship+'_g'];for(const f of flames||[]){ship.remove(f);f.geometry.dispose()}flames=addFlames(ship,S.ship,FLAME[pt.f].hex);for(const f of jets||[]){ship.remove(f);f.geometry.dispose()}jets=addJets(ship,S.ship)}}
  setGuns(ship,S.ship,S.guns,ship.material);setGuns(shipSh,S.ship,S.guns,shipSh.material);
  setDrill(S,time);effects(S,dt);
  const lit=near&&near.b.atm&&nd<1.2?near:null,FV=F.view;for(const k in cur){if(k==='uTerr'||k==='uVis'||k==='uHas'||k==='uTex'||k==='uInv')continue;const src=(lit||FV).u[k];if(k==='uC'||k==='uSun'||k==='uCol'||k==='uLow'||k==='uLight')cur[k].value.copy(src.value);else if(k!=='uAmb')cur[k].value=src.value}
  if(!lit){cur.uTau.value=0;cur.uAmb.value.set(.25,.26,.38)}else cur.uAmb.value.set(.1,.105,.16);if(S.fight)cur.uAmb.value.set(.42,.43,.56);
  if(F.kind==='star'){cur.uSun.value.set(...norm(mul(S.r,-1)));cur.uR.value=1e12}
  const sun=[cur.uSun.value.x,cur.uSun.value.y,cur.uSun.value.z];cur.uVis.value=F.kind==='star'?1:shade(S.r,F.R,sun);const bay=bayPos(S),deep=bay?smooth(BZ1+25,BZ1-35,bay[2]):0;closed=!!bay&&bay[2]<BZ1;if(deep){cur.uVis.value*=1-.65*deep;cur.uAmb.value.lerp(new T.Vector3(.5,.5,.54),deep)}
  const ext=C.mode!=='cockpit',up=norm(S.r);ship.visible=ext&&S.mode!=='dead';gear.visible=ship.visible&&S.gear;for(const m of[ship,gear]){m.position.set(...mul(view.off,-1));m.quaternion.set(...S.q)}
  // przy hamowaniu silniki główne tylko się żarzą: odrzut nigdy nie wychodzi z dziobu (życzenie użytkownika)
  const a=len(S.thr)/196,on=S.mode==='fly'&&a>.02;const th=dot(S.thr,fwd(S));const low=S.lift>0||S.alt<2e4,TH=len(S.thr)||1,uq=dot(S.thr,qRot(S.q,[0,1,0]))/TH;for(const f of flames){const br=!low&&!S.fight&&th<=TH*.2;f.visible=on&&(br||th>TH*(low?.4:.2));const L=(br?1.4:1.5+12*Math.min(1,a)**.6)*(.85+Math.random()*.3);f.scale.set(1,1,L*f.userData.s)}
  jetK=ext&&on&&low&&!S.fight&&uq>.35?Math.min(1,.3+a*uq*1.6):0;for(const f of jets){f.visible=jetK>0;f.scale.set(.8+jetK*.35,Math.min((1.6+jetK*5.5)*(.8+Math.random()*.35),Math.max(.8,S.lift>0&&S.from==='docked'?2.2:S.alt+f.position.y+.2)),.8+jetK*.35)}
  // cień statku na gruncie
  const sh=ship.visible&&F.solid&&S.alt<400&&dot(up,sun)>.03;shipSh.visible=sh;gearSh.visible=sh&&S.gear;
  if(sh){const q=qLook(anyPerp(up),up),qi=[-q[0],-q[1],-q[2],q[3]],B=new T.Matrix4().compose(v3(mul(view.off,-1)),new T.Quaternion(...q),new T.Vector3(1,1,1));
    const P=shadowMatrix(qRot(qi,sun),-S.alt+.12),Q=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...qMul(qi,S.q)));shipSh.matrix.copy(B).multiply(P).multiply(Q);gearSh.matrix.copy(shipSh.matrix);shipSh.material.uniforms.k.value=.5*smooth(400,100,S.alt)*cur.uVis.value||.0}
  if(bay&&bay[2]<BZ1&&ship.visible){shipSh.visible=true;gearSh.visible=S.gear;shipSh.matrix.makeTranslation(...mul(view.off,-1)).multiply(shadowMatrix([.12,1,.08],BY0-bay[1]+.1)).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...S.q)));gearSh.matrix.copy(shipSh.matrix);shipSh.material.uniforms.k.value=.5}
  // niebo: gwiazdy gasną w dziennym świetle
  let day=0;if(lit){const h=(lit.d-lit.b.R)/lit.b.atm.H;day=smooth(-.2,.05,dot(norm(sub(camF,relPos(lit.b,F,t))),sun))*Math.exp(-Math.max(0,h)*.45)*Math.min(1,lit.b.atm.tau*5)}
  stars.material.uniforms.k.value=1-day;gal.material.uniforms.uDim.value=1-day;post.uniforms.uSky.value=lit&&day>.1&&nd-1<lit.b.atm.H*5/lit.b.R?1:0;
  const sp=sub(sunF,camF);const sd=len(sp);glow.position.set(...mul(sp,100/sd));glow.material.uniforms.uD.value=sd*.98;glow.quaternion.copy(cam.quaternion);glow.scale.setScalar(Math.max(36,near0.R*300/sd));
  R.setRenderTarget(rt);R.setClearColor(0x010204,1);R.clear();R.render(scene,cam);const tris=R.info.render.triangles,calls=R.info.render.calls;R.setRenderTarget(null);R.render(postScene,postCam);
  return{queue:queue.length,chunks,tris,calls}}
const tmp=new T.Vector3();
// wiertnice wysunięte przy burtach, gdy statek wierci
let rigs=[],rigK='';
function setDrill(S,time){const n=S.mode==='landed'&&S.drill?Math.min(2,drills(S)):0,key=n+S.ship;if(key!==rigK){rigK=key;for(const r of rigs)ship.remove(r);rigs=[];const w=shipBox(S.ship).w*(S.ship==='walen'?.36:S.ship==='kret'||S.ship==='nornik'?.3:.24);for(let i=0;i<n;i++){const s=i?-1:1,r=new T.Mesh(lib.wiertlo,ship.material),d=new T.Mesh(lib.swider,ship.material);r.position.set(s*w,0,S.ship==='kret'?1.9:0);r.rotation.y=i?Math.PI:0;d.position.set(2.2,0,0);r.add(d);r.userData.d=d;ship.add(r);rigs.push(r)}}
  for(const r of rigs){r.userData.d.rotation.y=time*7;r.userData.d.position.y=Math.sin(time*1.7+r.position.x)*.35-.35}}
function effects(S,dt){const f=S.fight,o=add(f?f.me.p:[0,0,0],view.off),alive=new Set();
  if(f)for(const[l,k]of[[f.ships,x=>x.c],[f.rk,()=>'rakieta'],[f.pods,x=>x.ore?'bryla':'kontener'],[f.rocks||[],x=>rockKey(f.rock,x.vein)]])for(const x of l){alive.add(x);let M=foeM.get(x);if(!M){M=npc(k(x),ship.material);M.userData.f=addFlames(M,k(x));scene.add(M);foeM.set(x,M)}
    M.position.set(...sub(x.p,o));M.quaternion.set(...x.q);if(Array.isArray(x.k))M.scale.set(x.r*x.k[0],x.r*x.k[1],x.r*x.k[2]);else if(x.r)M.scale.set(x.r,x.r*(.82+x.s*.12),x.r*(1.06-x.s*.08));for(const g of M.userData.f)g.scale.set(1,1,g.userData.s*(5+Math.random()*3))}
  // skupiska gazu: im mniej zostało, tym bledsze
  for(const x of f&&f.puffs||[]){alive.add(x);let M=foeM.get(x);if(!M){const c=byId[f.field].col;M=new T.Group();M.userData.f=[];for(let i=0;i<6;i++){const s=gasPuff(i<2?c.map(v=>v*.45+140):c,i,i<2?.5:.36,1.15),a=i*2.4+x.s,d=i<2?.12:.5;s.position.set(Math.cos(a)*d*x.r,Math.sin(a*1.7)*d*.6*x.r,Math.sin(a)*d*x.r);const z=x.r*(i<2?1.2:1.7);s.scale.set(z,z,1);M.add(s)}scene.add(M);foeM.set(x,M)}
    M.position.set(...sub(x.p,o));const q=.25+.75*x.t/x.t0;for(const s of M.children){const D=len([M.position.x+s.position.x,M.position.y+s.position.y,M.position.z+s.position.z]);s.material.rotation+=dt*.06;s.material.opacity=s.userData.o*q*smooth(.1,.7,D/s.scale.x)}}
  for(const[x,M]of foeM)if(!alive.has(x)){scene.remove(M);if(x.t0)for(const s of M.children)s.material.dispose();for(const g of M.userData.f)g.geometry.dispose();foeM.delete(x)}
  // wiązki
  {const P=lines.geometry.attributes.position,K=lines.geometry.attributes.color;let n=0;const C=[[1,.55,.16],[.5,.75,1],[1,.26,.2],[1,.8,.3],[.66,.36,1],[.25,.75,1],[1,.24,.42],[.3,1,.55],[1,.62,.16]];for(const b of f?f.beams:[])for(const j of b.side===3?[0,.12]:b.side===4?[0,.2,-.2,.45,-.45]:b.side===7?[0,.25,-.25,.5,-.5,.8,-.8]:[0,.16,-.16,.3,-.3]){if(n>=596)break;let a=sub(b.a,o),e=sub(b.b,o);const c=j?C[b.side]:b.side===4?[.94,.86,1]:b.side===5?[.86,.97,1]:b.side===7?[.9,1,.92]:[1,.86,.6];if(b.side===3){const q=(1-b.t/.09)*.55,d=sub(e,a);e=add(a,mul(d,q+.38));a=add(a,mul(d,q))}const vf=qRot(view.q,[0,0,-1]),za=dot(a,vf),ze=dot(e,vf);if(ze<1.5)continue;if(za<1.5)a=add(a,mul(sub(e,a),(1.5-za)/(ze-za)));const jk=Math.min(1,len(a)/25);P.setXYZ(n,a[0],a[1]+j*jk,a[2]);P.setXYZ(n+1,e[0],e[1]+j*3,e[2]);K.setXYZ(n,...c);K.setXYZ(n+1,...c);n+=2}
    lines.geometry.setDrawRange(0,n);lines.visible=n>0;for(const[L,o,a,b]of thick){L.visible=n>0&&FQ>=1.5;o.set(a*2/GW,b*2/GH)}P.needsUpdate=K.needsUpdate=true}
  // wybuchy i pył
  const P=parts.geometry.attributes.position,K=parts.geometry.attributes.color,Z=parts.geometry.attributes.size;let n=0;const px=px60();const B=f?f.booms:S.booms||[];if(!f)for(const b of B)b.t+=dt;
  // wybuch: rozchodzące się pierścienie z kresek, zawsze przodem do patrzącego
  const rx=qRot(view.q,[1,0,0]),ry=qRot(view.q,[0,1,0]);
  for(const b of B){const life=b.spark?.3:1.9,k=b.t/life;if(k>1)continue;const p=sub(b.p,o),D=Math.max(1,len(p));
    if(b.spark){for(let i=0;i<8&&n<2590;i++){const a=i*.785+b.p[0],d=b.r*2.4*k;P.setXYZ(n,...add(p,add(mul(rx,Math.cos(a)*d),mul(ry,Math.sin(a)*d))));K.setXYZ(n,...(b.spark===2?[.8,.55,1]:[1,.85,.45]));Z.setX(n,k<.5?2:1);n++}continue}
    const R0=b.r*2.5*(1-Math.exp(-3.2*k)),J=Math.max(2,Math.min(7,Math.round(R0*px/D/5)));
    for(let j=1;j<=J;j++){const q=j/J,r=R0*q,h=k*1.25+q*.35;if(q<k*1.15-.25||h>1.42)continue;const M=8+j*4,c=h<.25?[1,1,.85]:h<.6?[1,.86,.42]:h<.95?[.96,.6,.2]:h<1.2?[.62,.36,.14]:[.32,.2,.12],sz=Math.max(1,Math.min(9,R0/J*px/D*.52));
      for(let i=0;i<M;i++)for(let t=0;t<3;t++){if(n>=2590)break;const a=(i+(j&1)*.5+t*.2)/M*6.2832+j*.4+k*(j&1?.5:-.5);P.setXYZ(n,...add(p,add(mul(rx,Math.cos(a)*r),mul(ry,Math.sin(a)*r))));K.setXYZ(n,...c);Z.setX(n,sz);n++}}}
  if(f){const L=170;for(let i=0;i<90;i++){const q=[i*.618034%1,i*.7548777%1,i*.5698403%1].map((v,j)=>((v*L*2-f.me.p[j])%(L*2)+L*2)%(L*2)-L);P.setXYZ(n,q[0]-view.off[0],q[1]-view.off[1],q[2]-view.off[2]);const c=.35+.3*(i%3)/2;if(f.gas){const g=byId[f.field].col,h=(f.sip?1.5:1)*c/200;K.setXYZ(n,g[0]*h,g[1]*h,g[2]*h);Z.setX(n,f.sip?2:1)}else{K.setXYZ(n,c,c,c*1.1);Z.setX(n,1)}n++}}
  for(const r of rigs){const u=norm(S.r),e=anyPerp(u),g=cross(u,e),c0=add(mul(view.off,-1),add(qRot(S.q,[r.position.x+(r.rotation.y?-2.2:2.2),0,r.position.z]),mul(u,-GEAR+.2))),tm=performance.now()/1000,q=byId[S.F].col;for(let i=0;i<46;i++){const l=(tm*(.7+i%5*.12)+i*.618034)%1,a=i*2.39996,d=.4+l*(2.6+i%4),y=l*(3.4+i%3*1.6)*(1.15-l)*1.7,w=(.55+i%3*.2)*(1-l*.5)/255;P.setXYZ(n,...add(c0,add(add(mul(e,Math.cos(a)*d),mul(g,Math.sin(a)*d)),mul(u,y))));K.setXYZ(n,q[0]*w+.1,q[1]*w+.1,q[2]*w+.1);Z.setX(n,l<.6?2:1);n++}}
  if(jetK>0&&current&&byId[S.F].solid&&S.alt<60){ // kurz rozwiewany przez dysze
    const u=norm(S.r),e=anyPerp(u),g=cross(u,e),c0=add(mul(view.off,-1),mul(u,-(S.alt-.4))),tm=performance.now()/1000,q=1-S.alt/60,bl=byId[S.F].par&&byId[S.F].kind!=='terra';for(let i=0;i<150;i++){const l=(tm*(.55+i%5*.09)+i*.618034)%1;if(i/150>q*(.4+jetK))break;const a=i*2.39996,r=4+l*(20+i%7*4),y=l*l*(2+i%4*1.3),w=(1-l)*(.5+.5*q);
      P.setXYZ(n,...add(c0,add(add(mul(e,Math.cos(a)*r),mul(g,Math.sin(a)*r)),mul(u,y))));K.setXYZ(n,...(bl?[.62*w+.12,.6*w+.12,.58*w+.12]:[.78*w+.12,.7*w+.11,.58*w+.1]));Z.setX(n,l<.5?3:2);n++}}
  parts.geometry.setDrawRange(0,n);parts.visible=n>0;P.needsUpdate=K.needsUpdate=Z.needsUpdate=true}
function A_upd(){dots.geometry.attributes.position.needsUpdate=true;dots.geometry.attributes.color.needsUpdate=true}
const shade=(r,Rb,sun)=>{const d=dot(r,sun);if(d>0)return 1;const q=len(sub(r,mul(sun,d)));return smooth(Rb*.985,Rb*1.01,q)};

// ---- stocznia: statek na obrotowej platformie, rysowany tym samym potokiem do osobnego płótna ----
let yd=null;
function yardInit(){const sc=new T.Scene(),u=base(),m=mat(u),hull=new T.Mesh(lib.krogulec,m),gr=new T.Mesh(lib.krogulec_g,m),pv=new T.Group();u.uSun.value.set(...norm([-.55,.72,-.42]));u.uAmb.value.set(.42,.43,.55);u.uC.value.set(0,0,0);u.uTau.value=0;
  const p=[],n=[],c=[],quad=(a,b,d,e,col,gl=0)=>{for(const v of[a,b,d,a,d,e]){p.push(...v);n.push(0,1,0);c.push(...col,gl)}},N=48,ring=(r0,r1,y,f)=>{for(let i=0;i<N;i++){const A=i/N*6.28319,B=(i+1)/N*6.28319,q=(r,a)=>[Math.cos(a)*r,y,Math.sin(a)*r],[col,gl]=f(i);quad(q(r0,A),q(r1,A),q(r1,B),q(r0,B),col,gl)}};
  ring(0,.9,-3,i=>[i%8<4?[78,76,92]:[70,68,84],0]);ring(.9,.95,-3,i=>[i%4<2?[226,176,56]:[40,38,50],0]);ring(.95,1,-3,()=>[[104,102,118],0]);ring(1.03,1.05,-3.2,i=>[[120,255,200],i%3?0:255]);ring(1,2.6,-3.4,i=>[i%2?[34,33,48]:[38,37,53],0]);
  const fl=new T.Mesh(geo(new Float32Array(p),new Float32Array(n),new Uint8Array(c)),m);fl.frustumCulled=false;
  const sm=shadowMat(),sh=new T.Mesh(hull.geometry,sm),gs=new T.Mesh(gr.geometry,sm);for(const s of[sh,gs]){s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=.5;sc.add(s)}sm.uniforms.k.value=.55;
  pv.add(hull,gr);sc.add(fl,pv);yd={sc,u,hull,gr,pv,fl,sh,gs,cam:new T.PerspectiveCamera(34,1,cam.near,FAR),key:'',fl2:[],rt:null}}
// zwraca położenie gniazd na płótnie: [x, y, odległość]
export function yard(k,p,v,ctx,w,h,guns){if(!yd)yardInit();const y=yd,key=pkey(k,p);w=Math.min(w,GW);h=Math.min(h,GH);
  if(y.key!==key){if(y.key)y.hull.geometry.dispose();y.key=key;y.hull.geometry=y.sh.geometry=painted(k,p);y.gr.geometry=y.gs.geometry=lib[k+'_g'];setPattern(y.u,k,p);for(const f of y.fl2){y.hull.remove(f);f.geometry.dispose()}y.fl2=addFlames(y.hull,k,FLAME[p.f].hex)}
  if(!y.rt||y.rt.width!==w||y.rt.height!==h){if(y.rt){y.rt.depthTexture.dispose();y.rt.dispose()}y.rt=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,stencilBuffer:true,depthBuffer:true});y.rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedInt248Type);y.rt.depthTexture.format=T.DepthStencilFormat}
  setGuns(y.hull,k,guns,y.hull.material);setGuns(y.sh,k,guns,y.sh.material);const b=shipBox(k),R0=Math.hypot(b.w,b.h,b.l)/2,mid=(lib[k].boundingBox.max.y+lib[k].boundingBox.min.y)/2-.4;y.fl.scale.set(R0*1.12,1,R0*1.12);
  for(const f of y.fl2){const s=f.userData.s;f.scale.set(1,1,s*(2.2+Math.random()*.9))}
  const c=y.cam;c.aspect=w/h;const t=Math.tan(c.fov*Math.PI/360),d=R0/Math.min(t*1.5,t*c.aspect*1.02)*v.zoom*(v.fz||1)+R0*.3,q=qMul(qAxis([0,1,0],v.yaw),qAxis([1,0,0],v.pitch)),o=qRot(q,[0,0,d]);c.quaternion.set(...q);c.position.set(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld();
  const at=sub([-o[0],-o[1]-mid,-o[2]],v.f||[0,0,0]),sx=qRot(q,[1,0,0]);y.fl.position.set(...at);const sl=mul(sx,v.slide*R0*2.6);y.pv.position.set(...add(at,sl));
  const S0=norm(qRot(qAxis([0,1,0],v.yaw),[-.62,.78,.5]));y.u.uSun.value.set(...S0);const M=new T.Matrix4().makeTranslation(...add(at,sl)).multiply(shadowMatrix(S0,-2.94));y.sh.matrix.copy(M);y.gs.matrix.copy(M);y.fl.visible=true;
  R.setRenderTarget(y.rt);R.setClearColor(0x0b0a14,1);R.clear();R.render(y.sc,c);R.setRenderTarget(null);
  const U=post.uniforms,o1=U.tC.value,o2=U.tD.value,o3=U.px.value.clone();U.tC.value=y.rt.texture;U.tD.value=y.rt.depthTexture;U.px.value.set(1/w,1/h);R.setViewport(0,0,w,h);R.render(postScene,postCam);R.setViewport(0,0,GW,GH);U.tC.value=o1;U.tD.value=o2;U.px.value.copy(o3);
  ctx.drawImage(R.domElement,0,GH-h,w,h,0,0,w,h);const qi=[-q[0],-q[1],-q[2],q[3]];return SLOTS[k].map(([x,Y,z])=>{const P=qRot(qi,add(add(at,sl),[x,Y+.3,z-.6]));return[(P[0]/-P[2]/t/c.aspect*.5+.5)*w,(.5-P[1]/-P[2]/t*.5)*h,-P[2]]})}

// ---- skok: tunel nadświetlny, z zewnątrz statek widziany z tyłu; k biegnie od 0 do 1 ----
let tn=null;
function tunnelInit(){const sc=new T.Scene(),u=base(),m=mat(u),hull=new T.Mesh(lib.krogulec,m),q=new T.ShaderMaterial({vertexShader:SH.postV,fragmentShader:SH.tunnelF,depthTest:false,depthWrite:false,uniforms:{uRes:{value:new T.Vector2()},uT:{value:0},uIn:{value:0},uCalm:{value:0}}}),bg=new T.Mesh(new T.PlaneGeometry(2,2),q);
  bg.frustumCulled=false;bg.renderOrder=-10;u.uC.value.set(0,0,0);u.uTau.value=0;sc.add(bg,hull);tn={sc,u,hull,q,cam:new T.PerspectiveCamera(52,1,cam.near,FAR),fl:[],key:''}}
export function tunnel(S,k,t,calm,ext){if(!tn)tunnelInit();const N=tn;setGuns(N.hull,S.ship,S.guns,N.hull.material);N.hull.visible=ext;const pt=paintOf(S,S.ship),key=pkey(S.ship,pt);
  if(N.key!==key){N.key=key;if(N.own)N.own.dispose();N.own=N.hull.geometry=painted(S.ship,pt);setPattern(N.u,S.ship,pt);
    // skok to osobny napęd: silniki są wygaszone, bez płomieni i bez żaru w dyszach
    const s=lib[S.ship].userData.slot,a=N.own.attributes.acol;for(let i=0;i<s.length;i++)if(s[i]===4)a.setXYZW(i,.09,.1,.15,0)}
  const b=shipBox(S.ship),R0=Math.hypot(b.w,b.h,b.l)/2,c=N.cam,w=calm?.25:1;c.aspect=W/H;c.updateProjectionMatrix();c.updateMatrixWorld();
  const z=R0*(3.4-(1-smooth(0,.16,k))*1.1);N.hull.position.set(Math.sin(t*1.3)*R0*.16*w,-R0*.62+Math.sin(t*1.9)*R0*.07*w,-z);
  N.hull.quaternion.set(...qMul(qAxis([1,0,0],-.13+Math.sin(t*1.7)*.03*w),qAxis([0,0,1],Math.sin(t*1.3+.9)*.2*w)));
  const p=smooth(.1,.25,k);N.u.uSun.value.set(...norm([Math.sin(t*2.2)*.5*w,.8,.5]));N.u.uLight.value.set(.9-.25*p,.92,1+.3*p);N.u.uAmb.value.set(.4,.36,.62);
  const Q=N.q.uniforms;Q.uRes.value.set(GW,GH);Q.uT.value=t;Q.uIn.value=k;Q.uCalm.value=calm?1:0;const sk=post.uniforms.uSky.value;post.uniforms.uSky.value=1;
  R.setRenderTarget(rt);R.setClearColor(0x010204,1);R.clear();R.render(N.sc,c);R.setRenderTarget(null);R.render(postScene,postCam);post.uniforms.uSky.value=sk}
