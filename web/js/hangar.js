// Hangary w stoczniach (życzenie użytkownika 2026-12-31): stary statek zostaje tam z bronią, wyposażeniem i stanem.
// S.hangar to lista {id, ship, eq, guns, ..., paint, at: port, due: czas dostawy albo 0}. W drodze: S.t < due, at to już port docelowy.
import * as Sh from './ships.js';
import {used} from './trade.js';
import {allPlaces,starDist} from './galaxy.js';
import {clean,cleanName} from './paint.js';
export const MAX=20;
const KEEP=['ship','eq','guns','sets','fg','spent','hull','armor','naped','kond','heatN','heatC','rockets','shells','fuel','name'];
export const all=S=>Array.isArray(S.hangar)?S.hangar:[];
export const moving=(S,h)=>h.due>S.t;
export const here=(S,h)=>h.at===S.at&&!moving(S,h);
export const find=(S,id)=>all(S).find(h=>h.id===+id);
const nextId=S=>all(S).reduce((a,h)=>Math.max(a,h.id),0)+1;
// zaparkowany statek w postaci stanu gry, żeby działały na nim funkcje z ships.js; ładunek i zlecenia dopiero przy przesiadce
export const view=(S,h)=>({...h,eq:{...h.eq},guns:[...h.guns],pilot:S.pilot,t:S.t,sys:S.sys,at:h.at,bag:{},bagi:{},sk:1,en:1,missions:[],eco:{kr:S.eco.kr,cargo:{},paid:{}}});
const freeze=(S,at)=>{const h={id:nextId(S),at,due:0,paint:clean(S.paints&&S.paints[S.ship])};for(const k of KEEP)h[k]=S[k];h.eq={...S.eq};h.guns=[...S.guns];h.sets=[0,1].map(i=>({...(S.sets||[])[i]}));h.name=cleanName(S.name);return h};
export const full=S=>all(S).length>=MAX?'W hangarach stoi już '+MAX+' statków. Sprzedaj któryś.':'';
// nowy statek ze stoczni za pełną cenę, stary zostaje w hangarze tego portu
export function noKeep(S,id){return full(S)||Sh.noShip(S,id,used(S),1)}
export function buyKeep(S,id){const n=noKeep(S,id);if(n)return n;const h=freeze(S,S.at);Sh.buyShip(S,id,used(S),1);S.hangar=[...all(S),h];S.name='';return''}
// przesiadka: próba na kopii, bo ładunek, pasażerowie i sprzęt z ładowni idą z pilotem
function board(S,h){const T={...S};for(const k of KEEP)T[k]=h[k];T.eq={...h.eq};T.guns=[...h.guns];T.eco={...S.eco};T.bag={...S.bag};T.bagi={...S.bagi};T.heatN=T.heatC=0;T.pay=S.t;const out=Sh.settle(T);Sh.apply(T);return{T,out}}
export function noBoard(S,id){const h=find(S,id);if(!h||!here(S,h))return'Tego statku tutaj brakuje.';if(Sh.banned(S,h.ship))return Sh.NOPIR;const{T}=board(S,h),r=Sh.room(T);
  return r<-1e-6?'Ładunek nie zmieści się w tym statku, brakuje '+Math.ceil(-r)+' t.':Sh.seatsFree(T)<0?'Pasażerowie nie zmieszczą się w tym statku.':S.eco.cargo.zwierzeta&&!Sh.has(T,'zycie')?'Ten statek nie ma podtrzymywania życia dla zwierząt.':''}
export function swap(S,id){const n=noBoard(S,id);if(n)return{e:n};const h=find(S,id),old=freeze(S,S.at),{T,out}=board(S,h);for(const k of[...KEEP,'bag','bagi','eco','pay','tank','gun'])S[k]=T[k];S.en=1;S.paints={...S.paints,[h.ship]:clean(h.paint)};S.hangar=[...all(S).filter(x=>x!==h),old];return{e:'',out}}
export const worth=(S,h)=>Sh.tradeIn(view(S,h));
export function sell(S,id){const h=find(S,id);if(!h||!here(S,h))return'Tego statku tutaj brakuje.';S.eco.kr+=worth(S,h);S.hangar=all(S).filter(x=>x!==h);return''}
// przywołanie za opłatą, im dalej, tym dłużej (życzenie użytkownika 2026-12-31). W układzie 200 kr + 0,5% ceny i 4 godziny,
// między układami jeszcze 25 kr + 0,1% ceny i 3 godziny za rok świetlny, a czas zaczyna się od 12 godzin
export function offer(S,h){const a=allPlaces[h.at].sys,b=allPlaces[S.at].sys,ly=a===b?0:starDist(a,b),p=Sh.classes[h.ship].price;return{ly,kr:Math.round(200+p*.005+ly*(25+p*.001)),s:Math.round((ly?12+3*ly:4)*3600)}}
export function call(S,id){const h=find(S,id);if(!h||!S.at)return'Tego statku brakuje w hangarach.';if(moving(S,h))return'Ten statek jest już w drodze.';if(h.at===S.at)return'Ten statek już tu stoi.';const o=offer(S,h);if(S.eco.kr<o.kr)return'Za mało pieniędzy na dostawę.';
  S.eco.kr-=o.kr;S.hangar=all(S).map(x=>x===h?{...h,at:S.at,due:S.t+o.s,told:0}:x);return''}
// dostawy zakończone od ostatniego sprawdzenia, każda zgłaszana raz
export function arrivals(S){const l=all(S).filter(h=>h.due&&h.due<=S.t);for(const h of l)h.due=0;return l}
// zapis: nieznane statki i porty odpadają albo wracają do ostatniego portu, a pola naprawia ta sama funkcja co przy statku pilota
export function repair(S,home){const out=[],ids=new Set();for(const h of all(S).slice(0,MAX)){if(!h||typeof h!=='object'||!Sh.forSale.includes(h.ship))continue;const q={...h,t:S.t,pilot:S.pilot,parked:1,sk:1,bag:{},bagi:{},missions:[],systems:[],done:{},taken:[],eco:{kr:0,cargo:{},paid:{}}};if(!Number.isFinite(q.fuel))q.fuel=.5;q.fuel=Math.max(0,q.fuel);if(!q.eq||typeof q.eq!=='object'||!Sh.DRIVE[q.eq.n])q.eq={...Sh.STOCK[q.ship]};
  Sh.repairSave(q);const x={id:Number.isInteger(h.id)&&h.id>0&&!ids.has(h.id)?h.id:Math.max(0,...ids,...all(S).map(y=>y&&Number.isInteger(y.id)?y.id:0))+1,at:allPlaces[h.at]?h.at:home,due:Number.isFinite(h.due)?h.due:0,paint:clean(h.paint)};ids.add(x.id);for(const k of KEEP)x[k]=q[k];x.name=cleanName(x.name);out.push(x)}S.hangar=out}
