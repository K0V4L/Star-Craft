// Prawo: kategorie bezpieczeństwa układów i reputacja pilota, osobna w każdym układzie. Bez grafiki.
import {sysById} from './galaxy.js';
import {clamp} from './math.js';
// hit, kill: zmiana reputacji za atak na niewinnego i za jego zniszczenie, gdy nie widzi tego policja; pay: mnożnik nagród
export const ZONE={
 HS:{name:'wysokie bezpieczeństwo',police:'Policja patroluje cały układ.',col:'#4fe070',dim:'#2f8a4c',pay:1,hit:-15,kill:-30},
 LS:{name:'niskie bezpieczeństwo',police:'Policja pilnuje tylko stacji.',col:'#5a9cff',dim:'#3a62a8',pay:1.4,hit:-5,kill:-10},
 NS:{name:'zerowe bezpieczeństwo',police:'Policji nie ma, wolna amerykanka.',col:'#c8432b',dim:'#7c3222',pay:1.9,hit:0,kill:0}};
export const OUTLAW=-50; // poniżej tej wartości każdy może atakować pilota, a policja nie pomaga
export const zoneOf=id=>sysById[id].zone;
export const repOf=(S,id=S.sys)=>(S.law&&S.law[id])||0;
export const outlaw=(S,id=S.sys)=>zoneOf(id)!=='NS'&&repOf(S,id)<OUTLAW;
const ST=[[50,'szanowany pilot'],[15,'dobra opinia'],[-14,'czysta karta'],[OUTLAW,'przestępca'],[-1e9,'wyjęty spod prawa']];
export const status=v=>ST.find(x=>v>=x[0])[1];
export const signed=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
export function shift(S,d,id=S.sys){const v=clamp(Math.round(repOf(S,id)+d),-100,100);S.law={...S.law};if(v)S.law[id]=v;else delete S.law[id];return v}
// czy policja przyleci na pomoc albo po napastnika; near: spotkanie tuż przy stacji
export const policed=(id,near)=>zoneOf(id)==='HS'||zoneOf(id)==='LS'&&!!near;
// ile reputacji kosztuje atak (k: hit albo kill) w tym miejscu
export const cost=(id,near,k)=>zoneOf(id)==='LS'&&near?ZONE.HS[k]:ZONE[zoneOf(id)][k];
// wypłata zleceń: strefa portu albo celu, ta groźniejsza, i opinia u zlecającego
export const reward=(S,a,b)=>Math.max(ZONE[zoneOf(a)].pay,ZONE[zoneOf(b)].pay)*(1+repOf(S,a)*.002);
// zapis: tylko znane układy i liczby w zakresie
export function repairLaw(S){const o=S.law&&typeof S.law==='object'?S.law:{};S.law={};for(const k in o)if(sysById[k]&&Number.isFinite(o[k])&&o[k])S.law[k]=clamp(Math.round(o[k]),-100,100)}
