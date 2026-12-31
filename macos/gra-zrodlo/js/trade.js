// Gospodarka: towary, ceny portów, zapasy, paliwo i ulepszenia. Bez grafiki, działa też w Node.
import {clamp} from './math.js';
import {places} from './world.js';
import {bagT} from './ships.js';
import {allPlaces,econName} from './galaxy.js';
// id, nazwa, cena bazowa za tonę, zwykły zapas w tonach
export const goods=[
 ['woda','Woda',18,90],['zywnosc','Żywność',44,80],['ruda','Ruda mieszana',32,90],['siarka','Siarka',58,70],['tkaniny','Tkaniny',82,50],
 ['metale','Metale',120,60],['szklo','Szkło wulkaniczne',165,40],['maszyny','Maszyny',270,34],['hel','Hel-3',390,30],['leki','Leki',480,24],
 ['elektronika','Elektronika',640,22],['optyka','Kryształy optyczne',820,16],['sztuka','Dzieła sztuki',1150,10],['zwierzeta','Zwierzęta hodowlane',540,16],
 ['rzadkie','Metale ziem rzadkich',520,16],['platyna','Platynowce',980,10],
 ['zelazo','Ruda żelaza',54,100],['miedz','Ruda miedzi',130,60],['tytan','Ruda tytanu',260,36],['uran','Ruda uranu',640,14],['zloto','Ruda złota',1150,9],
 ['wodor','Wodór',48,90],['metan','Metan',96,60],['amoniak','Amoniak',150,44],['ksenon','Ksenon',760,12],
 ['kobalt','Ruda kobaltu',210,44],['lit','Ruda litu',175,50],['srebro','Ruda srebra',780,14],['iryd','Ruda irydu',1400,8],['diamenty','Diamenty',1900,6],['neon','Neon',260,34],['krypton','Krypton',900,11],['tryt','Tryt',1300,8]].map(([id,name,base,stock],i)=>({id,name,base,stock,i}));
// kolejność na liście targu: rudy i metale razem, potem gazy; numery ikon zostają
export const shelf=['woda','zywnosc','ruda','zelazo','miedz','lit','kobalt','tytan','uran','srebro','zloto','iryd','diamenty','rzadkie','platyna','metale','siarka','szklo','wodor','metan','amoniak','neon','hel','ksenon','krypton','tryt'].map(k=>goods.find(g=>g.id===k)).concat(goods.filter(g=>['tkaniny','maszyny','leki','elektronika','optyka','sztuka','zwierzeta'].includes(g.id)));
export const NEED={zwierzeta:'zycie'}; // towar, który wymaga wyposażenia
export const carries=(S,g)=>!NEED[g]||!!(S.eq&&S.eq[NEED[g]]);
export const good=Object.fromEntries(goods.map(g=>[g.id,g]));
export {places};
// Mnożnik ceny: poniżej 1 port produkuje, powyżej 1 potrzebuje
export const mult=(p,g)=>allPlaces[p].econ[g]||1;
export const exportsOf=p=>goods.filter(g=>mult(p,g.id)<.8).sort((a,b)=>mult(p,a.id)-mult(p,b.id));
export const importsOf=p=>goods.filter(g=>mult(p,g.id)>=1.3).sort((a,b)=>mult(p,b.id)-mult(p,a.id));
const DEEP=2.2;
const DAY=86400,RELAX=5*DAY,SPREAD=.94;
export const newTrade=()=>({kr:1000,hold:20,cargo:{},paid:{},d:{},seen:{},profit:0});
export const DV=7.6e7; // zapas prędkości pełnego zwykłego zbiornika, m/s
export const used=S=>goods.reduce((a,g)=>a+(S.eco.cargo[g.id]||0),0)+(S.missions||[]).reduce((a,m)=>a+(m.k==='ladunek'?m.n:0),0)+bagT(S);

const phase=p=>{let h=0;for(const c of p)h=(h*31+c.charCodeAt(0))%997;return h};
const wave=(p,g,t)=>{const s=g.i*2.7+phase(p)*1.9,d=t/DAY;return 1+.07*Math.sin(d/3.1+s)+.05*Math.sin(d/1.3+s*2.3)};
// nadwyżka zapasu (tony) po transakcjach gracza, wraca do zera w kilka dni
function surplus(S,p,g){const x=S.eco.d[p+'/'+g.id];return x?x[0]*Math.exp(-(S.t-x[1])/RELAX):0}
const cap=(p,g)=>g.stock*(mult(p,g.id)<.8?1.5:mult(p,g.id)<1.2?.6:.25);
const unit=(p,g,t,s)=>g.base*mult(p,g.id)*wave(p,g,t)*Math.exp(-.45*s/g.stock);
// Głębokość rynku: ile razy większe zapasy i wolniejszy spadek ceny, żeby duży transportowiec miał co wozić
for(const g of goods)g.stock=Math.round(g.stock*DEEP);
// szacowany zysk ze sprzedaży n ton naraz przy znanej cenie skupu pr pierwszej tony i średniej cenie zakupu c
export const lotGain=(g,n,pr,c)=>{let s=0;for(let i=0;i<n;i++)s+=pr*Math.exp(-.45*i/g.stock);return s-n*c};
export const stock=(S,p,g)=>Math.max(0,Math.floor(cap(p,g)+surplus(S,p,g)+1e-6));
export const buyPrice=(S,p,g)=>unit(p,g,S.t,surplus(S,p,g)-.5);
export const sellPrice=(S,p,g)=>unit(p,g,S.t,surplus(S,p,g)+.5)*SPREAD;
// towarami handluje się tylko na stacjach handlowych
export const sells=p=>!!(allPlaces[p]&&allPlaces[p].trade);
export function buy(S,id,n=1){const p=S.at,g=good[id],e=S.eco;let k=0;if(!sells(p)||!carries(S,id))return 0;
  for(;k<n;k++){const c=buyPrice(S,p,g);if(c>e.kr||used(S)>=e.hold||stock(S,p,g)<1)break;
    const h=e.cargo[id]||0;e.paid[id]=((e.paid[id]||0)*h+c)/(h+1);e.kr-=c;e.cargo[id]=h+1;if(!e.here||e.here.p!==p)e.here={p,g:{}};e.here.g[id]=(e.here.g[id]||0)+1;e.d[p+'/'+id]=[surplus(S,p,g)-1,S.t]}
  look(S);return k}
// ile towaru na pokładzie przyjechało z innego miejsca, a nie zostało kupione w tym porcie
export const brought=(S,id)=>{const e=S.eco,h=e.cargo[id]||0;return h-Math.min(h,e.here&&e.here.p===S.at&&e.here.g[id]||0)};
export function sell(S,id,n=1){const p=S.at,g=good[id],e=S.eco;let k=0;if(!sells(p))return 0;
  for(;k<n&&e.cargo[id]>0;k++){const c=sellPrice(S,p,g);e.kr+=c;e.profit+=c-(e.paid[id]||0);e.d[p+'/'+id]=[surplus(S,p,g)+1,S.t];if(--e.cargo[id]<=0){delete e.cargo[id];delete e.paid[id]}}
  look(S);return k}
// zapamiętaj ceny skupu odwiedzonego portu
export function look(S){if(sells(S.at))S.eco.seen[S.at]={t:S.t,p:Object.fromEntries(goods.map(g=>[g.id,sellPrice(S,S.at,g)]))}}
export const fuelPrice=p=>9*(allPlaces[p].kind==='rafineria'?.6:allPlaces[p].kind==='gornik'?1.2:1); // kr za 1% zwykłego zbiornika
export const fuelCost=S=>fuelPrice(S.at)*(S.eq&&S.eq.n[0]==='w'?2:1); // napęd wojskowy pali droższe paliwo
export function refuel(S){const need=(S.tank-S.fuel)*100,c=fuelCost(S),n=Math.min(need,S.eco.kr/c);if(n<=.01)return 0;S.eco.kr=Math.max(0,S.eco.kr-n*c);S.fuel=Math.min(S.tank,S.fuel+n/100);return n}
export const canBorrow=S=>S.fuel<.25&&S.eco.kr<(.25-S.fuel)*100*fuelCost(S);
export function borrow(S){if(canBorrow(S))S.fuel=.25}
// strata statku: ładunek przepada, ubezpieczenie potrąca udział własny
export function wreck(S,share=0){S.eco.cargo={};S.eco.paid={};S.bag={};S.bagi={};if(!(S.eq&&S.eq.kapsula))S.eco.kr=Math.max(300,S.eco.kr-share);S.fuel=Math.max(S.fuel,.4);S.hull=S.armor=S.naped=S.kond=1;S.heatN=S.heatC=0}
export const towCost=S=>Math.min(S.eco.kr,400);
export function tow(S){S.eco.kr-=towCost(S);S.fuel=Math.max(S.fuel,.25)}
// zużycie na trasie autopilota o długości d, jako część zwykłego zbiornika
export const tripFuel=d=>(2*Math.sqrt(142.5*d)*1.2+1.2e5)/DV;
const num=(x,d)=>Number.isFinite(x)?x:d,pos=(x,d)=>Math.max(0,num(x,d));
// starszy lub uszkodzony zapis: uzupełnij brakujące pola
export function repair(S){const n=newTrade(),o=S.eco&&typeof S.eco==='object'?S.eco:{},e={...n};if(o.here&&o.here.g&&typeof o.here.g==='object')e.here=o.here;for(const k of['cargo','paid','d','seen'])if(o[k]&&typeof o[k]==='object')e[k]=o[k];
  e.kr=pos(o.kr,n.kr);e.profit=num(o.profit,0);e.hold=pos(o.hold,20);for(const k in e.cargo)if(!good[k]||!(e.cargo[k]>0))delete e.cargo[k];
  for(const k in e.d)if(!Array.isArray(e.d[k])||!e.d[k].every(Number.isFinite))delete e.d[k];for(const k in e.seen)if(!sells(k)||!e.seen[k].p)delete e.seen[k];
  S.eco=e;S.tank=clamp(num(S.tank,1),.5,3);S.fuel=clamp(num(S.fuel,1),0,S.tank);return S}
