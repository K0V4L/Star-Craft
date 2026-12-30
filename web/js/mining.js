// Wydobycie: skład złóż i skał, wiercenie po wylądowaniu, roje planetoid. Bez grafiki.
import {goods,used} from './trade.js';
import {duty} from './energy.js';
import {qAxis,qMul} from './math.js';
import {drills,drillRate,on} from './ships.js';
const DAY=86400,hash=t=>{let x=7;for(const c of t)x=(x*131+c.charCodeAt(0))%2147483629;return x+1},rng=s=>()=>(s=(s*48271)%2147483647)/2147483647;
// udział towarów w urobku, zależnie od rodzaju ciała
export const GROUND={rock:{ruda:.4,metale:.35,rzadkie:.17,platyna:.08},desert:{ruda:.38,metale:.27,szklo:.22,rzadkie:.09,platyna:.04},lava:{siarka:.5,szklo:.34,ruda:.1,rzadkie:.06},ice:{woda:.74,hel:.15,optyka:.09,ruda:.02}};
export const ROCK={skala:{ruda:.35,metale:.36,szklo:.12,rzadkie:.12,platyna:.05},metal:{metale:.55,ruda:.15,rzadkie:.17,platyna:.13},wegiel:{woda:.32,ruda:.2,rzadkie:.32,metale:.16},lod:{woda:.5,hel:.31,optyka:.19}};
// żyły rud: waga występowania w skałach roju i w złożach; pusty klucz to skała bez żyły
export const ORE={kobalt:[84,120,240],lit:[250,196,214],srebro:[226,234,246],iryd:[190,126,248],diamenty:[206,246,255],zelazo:[196,92,54],miedz:[70,176,134],tytan:[142,166,222],uran:[158,226,66],zloto:[248,202,74]};
const VEIN={skala:{zelazo:5,miedz:3,tytan:2,lit:1.2,kobalt:1.2,zloto:.4,'':2.5},metal:{kobalt:1.8,zelazo:3.5,tytan:3,miedz:2,zloto:1.2,uran:.8,'':1.5},wegiel:{lit:1.4,miedz:2,zelazo:1.5,uran:1.3,'':4},lod:{tytan:.6,uran:.4,'':8},
 rock:{kobalt:1,lit:.8,zelazo:3.5,tytan:3,miedz:3,uran:.35,zloto:.6},desert:{lit:1.6,zelazo:5,miedz:3,uran:1.1,zloto:.9,tytan:1},lava:{kobalt:1.2,miedz:3,zelazo:2,zloto:1.3},ice:{zelazo:2,uran:.2,tytan:.8,'':5}};
const SHARE={lava:.35,ice:.3};
// im słabsza policja w układzie, tym częstsze najcenniejsze żyły: udział w sumie wag, reszta traci na częstości
const ZONED={LS:{srebro:.16,zloto:.08,iryd:.05},NS:{srebro:.14,iryd:.14,diamenty:.12,zloto:.1}},NOGEM={lod:1,ice:1};
const VZ={};for(const z of['HS','LS','NS']){VZ[z]={};for(const k in VEIN){const v={...VEIN[k]},s=Object.values(v).reduce((a,b)=>a+b,0);for(const g in ZONED[z]||{})if(g!=='diamenty'||!NOGEM[k])v[g]=(v[g]||0)+s*ZONED[z][g]*(z==='NS'?1.5:1.2);VZ[z][k]=v}}
// czysty udział żyły w urobku: najcenniejsze występują w śladach
const PURE={srebro:.32,iryd:.22,diamenty:.18,zloto:.24,uran:.34};
// losuje żyłę dla rodzaju skały albo ciała; r to liczba od 0 do 1, z to strefa bezpieczeństwa układu
export function veinOf(k,r,z='HS'){const v=VZ[z][k];let q=r*Object.values(v).reduce((a,b)=>a+b,0);for(const g in v)if((q-=v[g])<=0)return g;return''}
export const veinMix=(m,v,w=.5)=>{if(!v)return m;w=Math.min(w,PURE[v]||1);const o={};for(const g in m)o[g]=m[g]*(1-w);o[v]=(o[v]||0)+w;return o};
// obłoki gazowe
export const GAS={wodorowy:{wodor:.78,hel:.22},metanowy:{metan:.7,wodor:.2,amoniak:.1},amoniakalny:{amoniak:.62,metan:.2,woda:.18},szlachetny:{wodor:.44,hel:.28,neon:.12,ksenon:.16},neonowy:{wodor:.48,hel:.2,neon:.32},kryptonowy:{wodor:.34,metan:.24,neon:.2,krypton:.22},trytowy:{wodor:.44,hel:.26,tryt:.3}};
export const FUELT=.03; // tona wodoru to 3% zwykłego zbiornika
export const ROCKNAME={skala:'skalne',metal:'metaliczne',wegiel:'węglowe',lod:'lodowe'};
const RARE={rzadkie:1,platyna:1,optyka:1,hel:1,uran:1,zloto:1,ksenon:1,srebro:1,iryd:1,diamenty:1,krypton:1,tryt:1};
const even=o=>{const s=Object.values(o).reduce((a,b)=>a+b,0);for(const k in o)o[k]/=s;return o};
// złoża na ciele: dwa, na małych jedno; pod gęstą atmosferą i na planetach z oceanem ich nie ma
// pierwsze złoże na ciele: w NS zawsze cenne, w LS co drugie
const best=(b,z,i,r)=>{const l=z==='NS'?['srebro','iryd','zloto','diamenty']:z==='LS'?['srebro','zloto','iryd','','','']:[];if(b.kind==='ice')l.splice(l.indexOf('diamenty')>>>0,1);return i===1&&l[Math.floor(r*l.length)]};
export function depositsOf(b,z){if(!GROUND[b.kind]||b.atm&&b.atm.rho>20)return[];const r=rng(hash('zloze/'+b.id)),out=[];r();r();
  for(let i=1;i<=(b.R>1e6?2:1);i++){const mix={};for(const g in GROUND[b.kind])mix[g]=GROUND[b.kind][g]*(.55+r()*.9);
    const q=rng(hash('ruda/'+b.id+i));q();const v=i===1&&b.mare?'tytan':i===1&&b.id==='mars'?'zelazo':best(b,z,i,q())||veinOf(b.kind,q(),z);out.push({vein:v,id:'zl_'+b.id+'_'+i,name:'Złoże '+(b.short||b.name)+(b.short?'':' ')+i,info:'złoże do wiercenia: '+b.name,lat:-50+r()*100,lon:r()*360,mix:veinMix(even(mix),v,SHARE[b.kind]||.48),size:Math.round((140+r()*260)/10)*10})}return out}
// skaner złóż pozwala wybierać bogatsze żyły
export const mixOf=(S,m)=>{const o={};for(const g in m)o[g]=m[g]*(on(S,'sonda')&&RARE[g]?1.25:1);return even(o)};
export const RATE=1.2; // ton na godzinę z jednej podstawowej wiertnicy
export const oreLeft=(S,p)=>{const x=S.ore&&S.ore[p.id];return Math.max(0,p.size-(x?x[0]*Math.exp(-(S.t-x[1])/(30*DAY)):0))};
const free=S=>Math.max(0,Math.floor(S.eco.hold-used(S)+1e-6));
// dolicz urobek; pełne tony trafiają do ładowni, ułamki czekają w S.mined. Zwraca, ile ton weszło
// rafineria przerabia zwykłe rudy na metale
export const refined=(S,g)=>(g==='ruda'||g==='zelazo')&&on(S,'rafineria')?'metale':g;
export function stow(S,g,t){if(refined(S,g)!==g){g='metale';t*=.5}S.mined=S.mined||{};let q=(S.mined[g]||0)+t,n=Math.min(Math.floor(q+1e-9),free(S));q=Math.min(q-n,1);S.mined[g]=q;
  if(n>0){const h=S.eco.cargo[g]||0;S.eco.paid[g]=(S.eco.paid[g]||0)*h/(h+n);S.eco.cargo[g]=h+n}return n}
// dlaczego nie da się wiercić; pusty napis: można
export function noDrill(S,p){return!drills(S)?'Do wiercenia potrzebna jest wiertnica ze stoczni.':!drillRate(S)?'Wiertnica jest wyłączona. Włącz ją ikoną.':!p||!p.mine?'Tu nie ma złoża. Złoża są na mapie układu przy księżycach i planetach.':free(S)<1?'Ładownia jest pełna.':oreLeft(S,p)<1?'Złoże jest wyczerpane. Odnowi się w kilka tygodni.':''}
// wiercenie przez dt sekund; zwraca 'full' albo 'empty', gdy trzeba przerwać
export function drill(S,p,dt){const left=oreLeft(S,p),n=Math.min(left,RATE*drillRate(S)*duty(S,'drill')*dt/3600),m=mixOf(S,p.mix);let k=n;
  while(k>1e-9){const q=Math.min(k,.5);k-=q;for(const g in m)S.dug=(S.dug||0)+stow(S,g,q*m[g]);if(free(S)<1){end(S,p,left,n-k);return'full'}}
  end(S,p,left,n);return left-n<1?'empty':''}
const end=(S,p,left,n)=>{S.ore={...S.ore,[p.id]:[p.size-left+n,S.t]}};
// zapis: usuń stare wpisy, złoża i roje i tak się już odnowiły
export function tidy(S){for(const k of['ore','fields'])for(const id in S[k]||{})if(!Array.isArray(S[k][id])||S.t-S[k][id][1]>200*DAY)delete S[k][id]}
// ---- roje planetoid ----
export const ROCKS=20;
// skały roju widoczne z daleka: stałe miejsca względem środka; q0 i w to obrót, k to proporcje bryły. Gdy statek wchodzi do roju, bliskie stają się prawdziwymi skałami
const FR={};
export function fieldRocks(b){if(FR[b.id])return FR[b.id];let h=5;for(const c of b.id)h=(h*33+c.charCodeAt(0))%9973;let s=h+3;const r=()=>(s=(s*16807)%2147483647)/2147483647,out=[];r();
  for(let i=0;i<70;i++){const a=r()*6.283,q=1500+5200*r()**.6,sc=(26+230*r()**4)*(i<4?2.2:1),p=[Math.cos(a)*q,(r()-.5)*2600,Math.sin(a)*q],k=[1,.7+r()*.5,.8+r()*.5],e=[r()*6,r()*6,r()*6];out.push({p,r:sc,k,e,w:(r()-.5)*.12,vein:veinOf(b.rock,(i*.618034+.3)%1)})}
  return FR[b.id]=out}
// obrót skały w chwili t: przechył, wirowanie i drugi przechył
export const rockTurn=(x,t)=>qMul(qMul(qAxis([1,0,0],x.e[0]),qAxis([0,1,0],(x.e[1]+x.w*t)%(2*Math.PI))),qAxis([0,0,1],x.e[2]));
export const rocksLeft=(S,id)=>{const x=S.fields&&S.fields[id];return Math.max(0,Math.round(ROCKS-(x?x[0]*Math.exp(-(S.t-x[1])/(5*DAY)):0)))};
export function rockBroken(S,id){S.fields={...S.fields,[id]:[ROCKS-rocksLeft(S,id)+1,S.t]}}
export const oreName=g=>goods.find(x=>x.id===g).name.toLowerCase();
export const mixText=(m,n=9)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([g,q])=>oreName(g)+' '+Math.round(q*100)+'%').join(', ');
