// Kondensator: zapas energii, z którego żyją wszystkie układy statku (życzenie użytkownika 2026-12-27, zasady jak w EVE Online, liczby własne). S.en to naładowanie 0..1.
// Ładuje się sam: najszybciej przy 25%, coraz wolniej, gdy jest prawie pełny albo prawie pusty.
import {clamp,len} from './math.js';
import {capNom,shape,broken,capT,room,GEAR,gearP,WPN,cls,plate,maxShield,on,has,isOff,live,count,capOf,capTime} from './ships.js';
const LOW=.003,BACK=.15,REGEN=.25; // BACK: od tego poziomu wracają układy odcięte z braku energii; REGEN: MJ na punkt tarczy
export const charge=S=>Number.isFinite(S.en)?S.en:1;
export const peak=S=>2.5*capOf(S)/capTime(S);
// napęd: pobór przy pełnym ciągu, MW
export const engine=S=>.4+cls(S).mass*.004;
// ładowanie przez dt sekund przy stałym poborze D (MW)
// soft: poniżej 25% odbiorniki biorą najwyżej 60% ładowania, żeby pusty kondensator w podróży zawsze się podniósł
function charged(x,C,T,D,dt,soft){const n=Math.max(1,Math.ceil(Math.min(dt,1.5*T)/(T/50))),h=Math.min(dt,1.5*T)/n;for(let i=0;i<n;i++){x=Math.max(LOW,x);const up=10/T*(Math.sqrt(x)-x);x=clamp(x+(up-(soft&&x<.25?Math.min(D/C,.6*up):D/C))*h,0,1)}return x}
// to, co pobiera moc zawsze, gdy jest włączone
const idle=(S,war)=>Object.keys(GEAR).reduce((a,k)=>{const g=GEAR[k];return a+(g.p&&(!g.work||war&&g.war)?on(S,k)*gearP(S,k):0)},0);
const sum=(S,re)=>Object.keys(GEAR).reduce((a,k)=>a+(re.test(k)?on(S,k)*gearP(S,k):0),0);
export const drillPower=S=>sum(S,/^(wiertnica|rafineria)/);
// ---- podróż: długie prace nie gasną, tylko zwalniają, gdy pobór przewyższa ładowanie ----
// job: 'drill' liczy wiercenie, zanim się zacznie; scoop: czerpanie paliwa
export function travel(S,job,scoop){const D=idle(S)+(S.mode==='fly'?engine(S)*clamp(len(S.thr||[0,0,0])/196,0,1):0)+(S.drill||job==='drill'?drillPower(S):0)+(scoop?sum(S,/^(czerpak|kolektor)/):0)+(S.mode==='fly'&&broken(S)?sum(S,/^naprawa/):0);return D}
export const duty=(S,job,scoop)=>Math.min(1,.98*peak(S)/Math.max(1e-6,travel(S,job,scoop)));
export function cruise(S,dt,scoop){S.heatN=Math.max(0,(S.heatN||0)-dt*COOL);S.heatC=Math.max(0,(S.heatC||0)-dt/600);S.en=S.mode==='docked'||S.at&&S.mode==='landed'?1:charged(charge(S),capOf(S),capTime(S),Math.min(travel(S,'',scoop),.98*peak(S)),dt,1)}
// skok bierze dużą porcję: od 35% do 70% pojemności seryjnego kondensatora, zależnie od odległości
// nigdy nie wymaga więcej, niż statek zdoła naładować przy włączonym sprzęcie: inaczej skok czekałby bez końca
const still=S=>idle(S)+(broken(S)?sum(S,/^naprawa/):0),top=S=>{const k=still(S)*capTime(S)/(10*capOf(S));return k>=.25?.25:((1+Math.sqrt(1-4*k))/2)**2};
export const jumpNeed=(S,part)=>Math.min(.95,top(S)-.03,(.35+.35*clamp(part,0,1))*capNom(S,'brak')/capOf(S));
// ile sekund potrzeba do poziomu x przy obecnym sprzęcie
export const wait=(S,x)=>{let q=charge(S),t=0;const C=capOf(S),T=capTime(S),D=Math.min(still(S),.98*peak(S)),h=T/50;while(q<x&&t<20*T){q=charged(q,C,T,D,h,1);t+=h}return t};
// ---- walka: każdy cykl trzeba opłacić; układ bez energii gaśnie i wraca po naładowaniu do BACK ----
export const cut=(S,k)=>!!(S.fight&&S.fight.me.nop&&S.fight.me.nop[k.replace(/^tarcza\d/,'tarcza')]);
export function use(S,k,mj){const m=S.fight.me;if(cut(S,k))return false;const C=capOf(S);if(charge(S)*C<mj+LOW*C){m.nop={...m.nop,[k]:1};S.fight.ev.push('nopow:'+k);return false}S.en=charge(S)-mj/C;m.mj=(m.mj||0)+mj;return true}
export const run=(S,k,dt)=>use(S,k,gearP(S,k)*on(S,k)*dt);
// przy pustym kondensatorze napęd i drobny sprzęt biorą najwyżej 40% ładowania, żeby statek zawsze doszedł do siebie
export function battle(S,dt,thr){const C=capOf(S),x=Math.max(LOW,charge(S)),D=idle(S,1)+engine(S)*thr;S.en=charged(x,C,capTime(S),x<BACK?Math.min(D,.4*10*C/capTime(S)*(Math.sqrt(x)-x)):D,dt);const m=S.fight.me;if(m.nop&&S.en>=BACK)m.nop=null}
// ---- przegrzanie (życzenie użytkownika 2026-12-27) ----
// S.heatN i S.heatC: 0 zimny, od 0,75 ostrzeżenie, od 1 część traci pół procent stanu na sekundę. Zwykły lot, autopilot i praca wiertnic nie grzeją
const COOL=.5/86400,BURN=.005;
function heat(S,h,k,up,dt){const m=S.fight.me,o=S[h]||0,n=S[h]=clamp(o+up*dt,0,1);if(o<.75&&n>=.75)S.fight.ev.push('warm:'+k);if(n>=1){if(o<1)S.fight.ev.push('burn:'+k);S[k]=Math.max(0,shape(S,k)-BURN*dt)}}
// napęd: długi pełny ciąg; kondensator: pobór ponad ładowanie albo praca z energią poniżej 15%
export function strain(S,dt,thr){const m=S.fight.me,load=(idle(S,1)+engine(S)*thr+(m.mj||0)/dt)/peak(S);m.mj=0;m.ld=(m.ld||0)+(load-(m.ld||0))*Math.min(1,dt/5);m.th=(m.th||0)+(thr-(m.th||0))*Math.min(1,dt/3);
  heat(S,'heatN','naped',m.th>.85?1/70:-1/40,dt);heat(S,'heatC','kond',charge(S)<.15?1/35:m.ld>1?(Math.min(m.ld,2.5)-1)/30:-1/40,dt)}
// skok grzeje napęd; stygnie o połowę skali na dobę. Kolejny zbyt szybki skok go uszkadza
const jumpUp=part=>.35+.3*clamp(part,0,1);
export const jumpWear=(S,part)=>Math.max(0,(S.heatN||0)+jumpUp(part)-1)*.3,jumpCool=(S,part)=>Math.max(0,(S.heatN||0)+jumpUp(part)-1)/COOL;
export function jumpHeat(S,part){S.naped=Math.max(0,shape(S,'naped')-jumpWear(S,part));S.heatN=Math.min(1,(S.heatN||0)+jumpUp(part))}
export const weak=S=>charge(S)<.01;
export const shieldCost=n=>n*REGEN;
// ---- bilans dla stoczni ----
const gunDraw=(S,w)=>{const W=WPN[w],h=W.heat*(on(S,'chlodzenie')?.66:1)/W.cool;return W.e*(w==='rakiety'?1:count(S,w))/W.cool*Math.min(1,24/Math.max(1,h))};
export const gunPower=w=>WPN[w].e/WPN[w].cool;
// bilans walki liczy zestaw bojowy, a wiercenia górniczy, bez względu na wybrany
export function balance(S){const B={...S,fg:0},M={...S,fg:1},C=capOf(S),T=capTime(S),P=peak(S),calm=idle(S)+engine(S)*.15,sh=maxShield(S),war=idle(B,1)+engine(S)*.7+live(B).reduce((a,w)=>a+gunDraw(S,w),0)+sh*(on(S,'wzmacniacz')?.125:.05)*REGEN;
  const level=D=>{const k=D*T/(10*C);return k>.25?0:((1+Math.sqrt(1-4*k))/2)**2};let last=0;if(war>P){let x=1;while(x>.02&&last<3600){x=charged(x,C,T,war,1);last++}}
  const dig=drillPower(M);return{C,P,calm,war,level:level(war),rest:level(calm),last,dig,duty:dig?Math.min(1,.98*P/(dig+idle(M))):1}}
// stary zapis bez kondensatora: najlżejszy, który wystarcza na zamontowany sprzęt i mieści się w wolnych tonach
const enough=S=>{const b=balance(S);return(b.level||b.last>=90)&&b.duty>.95};
export function grant(S){if(Number.isFinite(S.en)){S.en=clamp(S.en,0,1);return}S.en=1;const w={...S,mode:'landed',eq:{...S.eq}};if(enough(w))return;for(const k of['szybki','zapas','polowy','hutniczy']){w.eq={...S.eq};if(room(w)<capT(S,k))continue;w.eq.c=k;if(enough(w)){S.eq=w.eq;return}}if(room(S)>=capT(S,'polowy'))S.eq={...S.eq,c:'polowy'}}
