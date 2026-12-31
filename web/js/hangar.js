// Hangary w stoczniach (życzenie użytkownika 2026-12-31): stary statek zostaje tam z bronią, wyposażeniem i stanem.
// S.hangar to lista {id, ship, eq, guns, ..., paint, at: port, due: czas dostawy albo 0}. W drodze: S.t < due, at to już port docelowy.
import * as Sh from './ships.js';
import {used,good,carries} from './trade.js';
import {allPlaces,starDist} from './galaxy.js';
import {clean,cleanName} from './paint.js';
export const MAX=20;
const KEEP=['ship','eq','guns','sets','fg','spent','hull','armor','naped','kond','heatN','heatC','rockets','shells','fuel','name'];
export const all=S=>Array.isArray(S.hangar)?S.hangar:[];
export const moving=(S,h)=>h.due>S.t;
export const here=(S,h)=>h.at===S.at&&!moving(S,h);
export const find=(S,id)=>all(S).find(h=>h.id===+id);
const nextId=S=>all(S).reduce((a,h)=>Math.max(a,h.id),0)+1;
// ---- ładunek: może leżeć w hangarze portu (S.depot[port], odbiór tylko na miejscu) albo na zaparkowanym statku i wtedy jedzie z nim (życzenia użytkownika 2026-12-31)
// skład: {cargo, paid, bag, bagi, loc}; loc[port][towar]: ile ton kupiono w tym porcie, żeby zlecenie na dowóz nie liczyło towaru stąd
const none=()=>({cargo:{},paid:{},bag:{},bagi:{},loc:{}});
const copy=x=>{const o=none();for(const k in o)if(x&&x[k])o[k]={...x[k]};for(const p in o.loc)o.loc[p]={...o.loc[p]};for(const k in o.bagi)o.bagi[k]=[...o.bagi[k]];return o};
const mine=S=>{const e=S.eco,o=copy({cargo:e.cargo,paid:e.paid,bag:S.bag,bagi:S.bagi});if(e.here&&e.here.p===S.at){o.loc[S.at]={};for(const k in e.here.g){const n=Math.min(e.here.g[k],o.cargo[k]||0);if(n>0)o.loc[S.at][k]=n}}return o};
const load=(S,o)=>{S.eco={...S.eco,cargo:o.cargo,paid:o.paid,here:o.loc[S.at]?{p:S.at,g:o.loc[S.at]}:null};S.bag=o.bag;S.bagi=o.bagi};
export const tons=o=>Object.values(o.cargo||{}).reduce((a,n)=>a+n,0)+Object.values(o.bagi||{}).reduce((a,x)=>a+x[1],0);
const empty=o=>!Object.keys(o.cargo).length&&!Object.keys(o.bag).length;
export const loaded=S=>!empty(mine(S));
// k: towar albo 'x:' i klucz sprzętu; przenosi n ton albo sztuk
function move(a,b,k,n){if(k.startsWith('x:')){k=k.slice(2);const q=a.bag[k],[c,t]=a.bagi[k],[c1,t1]=b.bagi[k]||[0,0];b.bag[k]=(b.bag[k]||0)+n;b.bagi[k]=[c1+c*n/q,t1+t*n/q];if(q-n<1){delete a.bag[k];delete a.bagi[k]}else{a.bag[k]=q-n;a.bagi[k]=[c-c*n/q,t-t*n/q]}return}
  const h=b.cargo[k]||0;b.paid[k]=((b.paid[k]||0)*h+(a.paid[k]||0)*n)/(h+n);b.cargo[k]=h+n;for(const p in a.loc){const m=Math.min(n,a.loc[p][k]||0);if(m>0){a.loc[p][k]-=m;(b.loc[p]=b.loc[p]||{})[k]=(b.loc[p][k]||0)+m}}
  a.cargo[k]-=n;if(a.cargo[k]<=0){delete a.cargo[k];delete a.paid[k];for(const p in a.loc)delete a.loc[p][k]}}
export const amount=(o,k)=>k.startsWith('x:')?(o.bag||{})[k.slice(2)]||0:(o.cargo||{})[k]||0;
export const keys=o=>[...Object.keys(o.cargo||{}),...Object.keys(o.bag||{}).map(k=>'x:'+k)];
const merge=(a,b)=>{a=copy(a);b=copy(b);for(const k of keys(a))move(a,b,k,amount(a,k));return b};
// to: 'port' albo numer statku stojącego tutaj
export const store=(S,to)=>to==='port'?(S.depot||{})[S.at]||none():find(S,to)||none();
export const aboard=mine;
// ile można przenieść; put: z mojego statku, inaczej na mój statek
export function room(S,to,k,put){const T=put?to==='port'?null:view(S,find(S,to)):S,one=k.startsWith('x:')?(o=>o.bagi[k.slice(2)][1]/o.bag[k.slice(2)])(put?mine(S):store(S,to)):1;if(!T)return Infinity;if(k==='zwierzeta'&&!carries(T,k))return 0;return Math.max(0,Math.floor((Sh.room(T)+1e-6)/Math.max(one,1e-6)))}
export function shift(S,to,k,put,n){if(to!=='port'){const h=find(S,to);if(!h||!here(S,h))return 0}const a=copy(put?mine(S):store(S,to)),b=copy(put?store(S,to):mine(S));n=Math.min(n,amount(a,k),amount(a,k)?room(S,to,k,put):0);if(!(n>0))return 0;move(a,b,k,n);const o=put?b:a;load(S,put?a:b);
  if(to==='port'){S.depot={...S.depot,[S.at]:o};if(empty(o))delete S.depot[S.at]}else S.hangar=all(S).map(h=>h.id===+to?{...h,...o}:h);Sh.apply(S);return n}
// zaparkowany statek w postaci stanu gry, żeby działały na nim funkcje z ships.js
export const view=(S,h)=>({...h,eq:{...h.eq},guns:[...h.guns],pilot:S.pilot,t:S.t,sys:S.sys,at:h.at,bag:h.bag||{},bagi:h.bagi||{},sk:1,en:1,missions:[],eco:{kr:S.eco.kr,cargo:h.cargo||{},paid:h.paid||{}}});
const freeze=(S,at,o)=>{const h={...copy(o),id:nextId(S),at,due:0,paint:clean(S.paints&&S.paints[S.ship])};for(const k of KEEP)h[k]=S[k];h.eq={...S.eq};h.guns=[...S.guns];h.sets=[0,1].map(i=>({...(S.sets||[])[i]}));h.name=cleanName(S.name);return h};
export const full=S=>all(S).length>=MAX?'W hangarach stoi już '+MAX+' statków. Sprzedaj któryś.':'';
// nowy statek ze stoczni za pełną cenę, stary zostaje w hangarze tego portu
// leave: ładunek zostaje na starym statku; zlecenia i pasażerowie zawsze idą z pilotem
const light=S=>({...S,eco:{...S.eco,cargo:{},paid:{}},bag:{},bagi:{}});
export function noKeep(S,id,leave){const L=leave?light(S):S;return full(S)||Sh.noShip(L,id,used(L),1)}
export function buyKeep(S,id,leave){const n=noKeep(S,id,leave);if(n)return n;const h=freeze(S,S.at,leave?mine(S):null);if(leave)load(S,none());Sh.buyShip(S,id,used(S),1);S.hangar=[...all(S),h];S.name='';return''}
// przesiadka: próba na kopii, bo ładunek (jeśli nie zostaje), pasażerowie i towar ze zleceń idą z pilotem
function board(S,h,leave){const T={...S};for(const k of KEEP)T[k]=h[k];T.eq={...h.eq};T.guns=[...h.guns];load(T,leave?copy(h):merge(mine(S),h));T.heatN=T.heatC=0;T.pay=S.t;const out=Sh.settle(T);Sh.apply(T);return{T,out}}
export function noBoard(S,id,leave){const h=find(S,id);if(!h||!here(S,h))return'Tego statku tutaj brakuje.';if(Sh.banned(S,h.ship))return Sh.NOPIR;const{T}=board(S,h,leave),r=Sh.room(T);
  return r<-1e-6?'Ładunek nie zmieści się w tym statku, brakuje '+Math.ceil(-r)+' t.':Sh.seatsFree(T)<0?'Pasażerowie nie zmieszczą się w tym statku.':T.eco.cargo.zwierzeta&&!Sh.has(T,'zycie')?'Ten statek nie ma podtrzymywania życia dla zwierząt.':''}
export function swap(S,id,leave){const n=noBoard(S,id,leave);if(n)return{e:n};const h=find(S,id),old=freeze(S,S.at,leave?mine(S):null),{T,out}=board(S,h,leave);for(const k of[...KEEP,'bag','bagi','eco','pay','tank','gun'])S[k]=T[k];S.en=1;S.paints={...S.paints,[h.ship]:clean(h.paint)};S.hangar=[...all(S).filter(x=>x!==h),old];return{e:'',out}}
export const worth=(S,h)=>Sh.tradeIn(view(S,h));
export function sell(S,id){const h=find(S,id);if(!h||!here(S,h))return'Tego statku tutaj brakuje.';if(!empty(copy(h)))return'Najpierw zabierz z niego ładunek.';S.eco.kr+=worth(S,h);S.hangar=all(S).filter(x=>x!==h);return''}
// przywołanie za opłatą, im dalej, tym dłużej (życzenie użytkownika 2026-12-31). W układzie 200 kr + 0,5% ceny i 4 godziny,
// między układami jeszcze 25 kr + 0,1% ceny i 3 godziny za rok świetlny, a czas zaczyna się od 12 godzin
export function offer(S,h){const a=allPlaces[h.at].sys,b=allPlaces[S.at].sys,ly=a===b?0:starDist(a,b),p=Sh.classes[h.ship].price;return{ly,kr:Math.round(200+p*.005+ly*(25+p*.001)),s:Math.round((ly?12+3*ly:4)*3600)}}
export function call(S,id){const h=find(S,id);if(!h||!S.at)return'Tego statku brakuje w hangarach.';if(moving(S,h))return'Ten statek jest już w drodze.';if(h.at===S.at)return'Ten statek już tu stoi.';const o=offer(S,h);if(S.eco.kr<o.kr)return'Za mało pieniędzy na dostawę.';
  S.eco.kr-=o.kr;S.hangar=all(S).map(x=>x===h?{...h,at:S.at,due:S.t+o.s}:x);return''}
// dostawy zakończone od ostatniego sprawdzenia, każda zgłaszana raz
export function arrivals(S){const l=all(S).filter(h=>h.due&&h.due<=S.t);for(const h of l)h.due=0;return l}
// zapis: nieznane statki i porty odpadają albo wracają do ostatniego portu, a pola naprawia ta sama funkcja co przy statku pilota
const clear=(o,q)=>{const r=none();r.bag=q.bag;r.bagi=q.bagi;for(const k in o.cargo&&typeof o.cargo==='object'?o.cargo:{}){const n=Math.floor(+o.cargo[k]||0);if(good[k]&&n>0){r.cargo[k]=Math.min(n,99999);r.paid[k]=o.paid&&Number.isFinite(o.paid[k])?o.paid[k]:0}}
  if(o.loc&&typeof o.loc==='object')for(const p in o.loc)if(allPlaces[p]&&o.loc[p]&&typeof o.loc[p]==='object'){r.loc[p]={};for(const k in o.loc[p])if(r.cargo[k]&&o.loc[p][k]>0)r.loc[p][k]=Math.min(r.cargo[k],Math.floor(o.loc[p][k]))}return r};
export function repair(S,home){{const d={},D=S.depot&&typeof S.depot==='object'?S.depot:{};for(const p in D)if(allPlaces[p]&&D[p]&&typeof D[p]==='object'){const q={ship:'krogulec',eq:{...Sh.STOCK.krogulec},guns:[null,null],t:S.t,pilot:S.pilot,parked:1,sk:1,bag:D[p].bag,bagi:D[p].bagi,missions:[],systems:[],eco:{kr:0,cargo:{},paid:{}}};Sh.repairSave(q);const o=clear(D[p],q);if(!empty(o))d[p]=o}S.depot=d}
  const out=[],ids=new Set();for(const h of all(S).slice(0,MAX)){if(!h||typeof h!=='object'||!Sh.forSale.includes(h.ship))continue;const q={...h,t:S.t,pilot:S.pilot,parked:1,sk:1,bag:h.bag,bagi:h.bagi,missions:[],systems:[],done:{},taken:[],eco:{kr:0,cargo:{},paid:{}}};if(!Number.isFinite(q.fuel))q.fuel=.5;q.fuel=Math.max(0,q.fuel);if(!q.eq||typeof q.eq!=='object'||!Sh.DRIVE[q.eq.n])q.eq={...Sh.STOCK[q.ship]};
  Sh.repairSave(q);const x={id:Number.isInteger(h.id)&&h.id>0&&!ids.has(h.id)?h.id:Math.max(0,...ids,...all(S).map(y=>y&&Number.isInteger(y.id)?y.id:0))+1,at:allPlaces[h.at]?h.at:home,due:Number.isFinite(h.due)?h.due:0,paint:clean(h.paint),...clear(h,q)};ids.add(x.id);for(const k of KEEP)x[k]=q[k];x.name=cleanName(x.name);out.push(x)}S.hangar=out}
