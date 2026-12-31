// Pętla gry, sterowanie, mapa, zapis.
import {sub,len,clamp} from './math.js';
import {bodies,ports,byId,relPos,mines} from './world.js';
import * as Fl from './flight.js';
import * as Rn from './render.js';
import * as Hud from './hud.js';
import * as Tr from './trade.js';
import * as Sh from './ships.js';
import * as Ms from './missions.js';
import * as En from './energy.js';
import * as Fight from './combat.js';
import * as Mi from './mining.js';
import * as Yd from './yard.js';
import * as Hg from './hangar.js';
import * as Law from './law.js';
import * as Sv from './saves.js';
import * as Pi from './pilot.js';
import {cleanName} from './paint.js';
import * as Au from './audio.js';
import {systems,sysById,allPlaces,econName,starDist} from './galaxy.js';
import {loadSystem,current,setNames,peek,orbit,absPos} from './world.js';
const $=i=>document.getElementById(i),KEY='pogranicze-1',hot=window.claude&&window.claude.hot;
const HOME='ziemia1';let S=Fl.newState();setNames(S.seed);Fl.place(S,HOME);
const C={mode:'ext',yaw:2.55,pitch:-.12,dist:36,ly:0,lp:0,labels:true,top:0,fov:60},keys={},touch={main:0,vert:0,fire:0},drag={on:false,x:0,y:0,rx:0,ry:0};let msg={s:'',t:0},paused=true,last=0,W=0,H=0,Sc=1,err='';
const say=(s,c,t=6)=>{msg={s,c,t};$('live').textContent=Hud.hint(s)};

let slowPix=false; // komputer nie nadąża z drobnym obrazem
function resize(){const r=$('view').getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,3),dw=r.width*dpr,dh=r.height*dpr;
  Sc=Math.max(1,Math.min(Math.max(1,Math.floor(dw/376)),Math.max(Math.floor(dw/480),Math.round(dh/300),1)));if(dw>dh&&Sc>1&&dw/Sc<480&&dw/(Sc-1)<=800&&dh/(Sc-1)<=460)Sc--;while(dw>dh&&dh/Sc<230&&(Sc-1)/dpr>=1.2)Sc--;if(Au.opt.big&&dw/(Sc+1)>=376)Sc++;W=Math.ceil(dw/Sc);H=Math.ceil(dh/Sc);
  // obraz 3D ma drobniejsze piksele niż przyrządy (życzenie użytkownika 2026-12-30): około połowy boku, zawsze całe piksele ekranu; przy „Większe piksele” i tam, gdzie wyszłyby za małe, zostaje pełny
  let gs=Math.max(1,Math.round(Sc/2));if(Au.opt.big||slowPix||gs/dpr<.6)gs=Sc;const gw=Math.ceil(W*Sc/gs),gh=Math.ceil(H*Sc/gs),h=$('hud'),gl=$('gl');Rn.size(W,H,gw,gh,Sc/gs);C.gs=gs;
  h.style.width=W*Sc/dpr+'px';h.style.height=H*Sc/dpr+'px';gl.style.width=gw*gs/dpr+'px';gl.style.height=gh*gs/dpr+'px';const px=Sc/dpr,v=$('view');C.ui=Au.opt.pit?'pit':W>=470&&px>=1.2?'wf':'mini';C.hk=1;if(C.ui==='mini')while(W/(C.hk+.5)>=250&&(C.hk+.5)*px<=1.6)C.hk+=.5;{const L=C.ui==='mini';C.rows=L?1:2;C.cell=L?Math.min((W/C.hk-14)/12,66.5/px/C.hk,H/C.hk*.19/3):0;C.eb=L?Math.ceil(C.rows*C.cell+3):0}C.tc=matchMedia('(pointer:coarse)').matches;Hud.touchHints(C.tc);C.sm=C.ui==='wf'&&!C.tc;C.dash=C.ui==='wf'?C.sm?86:98:C.ui==='mini'?Math.ceil((Hud.MP+2+C.eb)*C.hk):45;C.hr=Hud.face(Sc,dpr,C.tc,C.ui==='mini'?C.hk:1,C.ui==='pit');C.face=Hud.getFace();h.style.imageRendering=C.ui==='pit'&&C.hr>Sc?'auto':'';h.width=W*C.hr;h.height=H*C.hr;h.getContext('2d').setTransform(C.hr,0,0,C.hr,0,0);v.classList.toggle('wf',C.ui==='wf');v.classList.toggle('sm',C.sm);v.classList.toggle('mini',C.ui==='mini');C.px=px;C.w=W;v.style.setProperty('--px',px+'px');v.style.setProperty('--cx',W>>1);v.style.setProperty('--dash',C.dash*px+'px');C.fov=W/(H-C.dash)<1?80:60;padBox();topBar()}
// miejsce przycisków dotykowych w pikselach gry: góra, lewa krawędź prawej kolumny, prawa krawędź lewej
function padBox(){const p=$('pad'),r=$('view').getBoundingClientRect(),k=Math.min(window.devicePixelRatio||1,3)/Sc;C.padY=getComputedStyle(p).display==='none'?0:(p.getBoundingClientRect().top-r.top)*k;C.padB=(p.getBoundingClientRect().bottom-r.top)*k;C.padX=(p.lastElementChild.getBoundingClientRect().left-r.left)*k;C.padL=(p.firstElementChild.getBoundingClientRect().right-r.left)*k}
const topBar=()=>{const h=Math.ceil($('bar').getBoundingClientRect().height*Math.min(window.devicePixelRatio||1,3)/Sc);C.bar=C.ui==='wf'?0:h;C.top=C.ui==='wf'?42:C.ui==='mini'?h+Math.ceil(4*C.hk):h}

function save(){try{localStorage.setItem(KEY,JSON.stringify(snap()))}catch{}}
const snap=()=>({v:1,S:{...S,ref:null,face:null,event:null,fight:Fight.freeze(S.fight),meet:null,booms:null,ap:S.fight?null:S.ap&&{id:S.ap.id,phase:'lot',eta:0}},C:{mode:C.mode,yaw:C.yaw,pitch:C.pitch,dist:C.dist},started:!paused||$('title').hidden});
function restore(d){try{if(!d||d.v!==1||!d.S)return false;const fr=Fl.newState(),s={...fr,...d.S};if(!d.S.eq)s.eq=null;s.fields=s.fields||{};if(!Number.isFinite(s.hold))s.hold=null;{const d=s.dest;s.dest=d&&typeof d==='object'&&sysById[d.sys]&&d.sys!==s.sys?{sys:d.sys,id:typeof d.id==='string'&&peek(d.sys).byId[d.id]?d.id:null}:null}Mi.tidy(s);tidyGrid(s);if(!d.S.pay)s.pay=s.t;if(!d.S.guns)s.guns=null;if(!d.S.sk)s.sk=0;Tr.repair(s);Law.repairLaw(s);Sh.repairSave(s);Hg.repair(s,allPlaces[s.last]?s.last:HOME);En.grant(s);s.name=cleanName(s.name);s.pilot=d.S.pilot?Pi.pilotOf(d.S):null;if(!s.paints||typeof s.paints!=='object')s.paints={};setNames(s.seed);const old=!sysById[d.S.sys];if(old)migrate(s);const at=s.mode!=='fly'&&allPlaces[s.at],lost=at&&at.sys!==s.sys;if(lost)s.sys=at.sys;if(allPlaces[s.last])s.lastSys=allPlaces[s.last].sys;loadSystem(s.sys);if(lost)Fl.place(s,s.at);if(s.mode==='dead'||!byId[s.F]||(s.ap&&!byId[s.ap.id])||![...s.r,...s.v,...s.q,s.t].every(Number.isFinite)){loadSystem(S.sys);setNames(S.seed);return false}if(!byId[s.target])s.target=Tr.places[0].id;S=s;s.fight=s.mode==='fly'?Fight.thaw(s.fight):null;if(!s.fight&&s.ap)Fl.joinPlan(s);if(s.conv){C.conv=s.conv;delete s.conv}Object.assign(C,d.C);if(old){Fl.place(S,HOME);Object.assign(C,VIEW0);C.moved=1}Rn.buildSystem();if(S.mode!=='fly')Fl.pin(S);return true}catch{loadSystem(S.sys);setNames(S.seed);return false}}
// zapis z dawnej, zmyślonej galaktyki: zostaje pilot, statek, pieniądze i ładunek, zmienia się miejsce
function migrate(s){Object.assign(s,{t:Math.ceil(s.t/86400)*86400+14400,sys:'sol',systems:['sol'],visited:[HOME],at:HOME,mode:'landed',F:'ziemia',target:'ksiezyc1',missions:[],taken:[],last:HOME,lastSys:'sol',ap:null,fight:null,dead:null,r:[0,0,0],v:[0,0,0],q:[0,0,0,1],dir:null,fuel:Math.max(s.fuel,.6)});s.eco.d={};s.eco.seen={}}
const VIEW0={mode:'ext',yaw:2.55,pitch:-.12,dist:36};
function fresh(){loadSystem('sol');S=Fl.newState();setNames(S.seed);Sh.apply(S);Rn.buildSystem();Fl.place(S,HOME);Object.assign(C,VIEW0);intro();card()}
const MOVED='Galaktyka jest teraz prawdziwa. Statek, pieniądze i ładunek zostały, zaczynasz na Ziemi.';
const intro=()=>{$('how').textContent=(C.moved?MOVED+' Zlecenia z dawnych układów przepadły bez kary. ':'')+'Nad Ziemią krąży stacja handlowa '+allPlaces.ziemia2.name+'. Kup tam '+(C.tc?'':'(B) ')+'żywność lub tkaniny i sprzedaj drożej na stacji '+allPlaces.wenus2.name+' przy Wenus. Zlecenia i wyposażenie są w każdym porcie, także tu, na Ziemi.'};
const where=o=>o.isPort?o.body.name:o.kind==='station'?o.par.name:'';
// opis złoża albo roju na mapę
// co można załatwić w porcie
const offers=o=>allPlaces[o.id].trade?'<b class="tr">Stacja handlowa</b>: handel, zlecenia, wyposażenie i statki. Tanio: '+names(Tr.exportsOf(o.id))+'. Szukają: '+names(Tr.importsOf(o.id))+'.':'Zlecenia, wyposażenie i statki. Bez handlu.';
const zone=(id,long)=>{const z=Law.zoneOf(id),r=Law.repOf(S,id);return`<b class="z${z}">${z}</b>, ${Law.ZONE[z].name}. ${long?Law.ZONE[z].police+' '+(Law.ZONE[z].pay>1?'Nagrody wyższe o '+Math.round(Law.ZONE[z].pay*100-100)+'%, cenniejsze minerały i gazy. ':''):''}${z==='NS'&&!r?'':`Reputacja: ${Law.signed(r)}, ${Law.status(r)}.`}`};
const zoneSay=()=>{const z=Law.zoneOf(S.sys),r=Law.repOf(S);return z+', '+Law.ZONE[z].name+'. '+Law.ZONE[z].police+(r?' Reputacja: '+Law.signed(r)+'.':'')};
const about=o=>{const sc=Sh.on(S,'sonda');if(o.mine){const l=Math.floor(Mi.oreLeft(S,o));return'Do wiercenia'+(o.vein?', główny urobek: '+Mi.oreName(o.vein):'')+'. '+(sc?'Zasoby '+l+' t: '+Mi.mixText(Mi.mixOf(S,o.mix),4)+'.':'Dokładny skład pokaże skaner złóż.')}if(o.gas)return cap(o.info)+'. '+cap(Mi.mixText(Mi.mixOf(S,Mi.GAS[o.gas]),4))+'. Skupiska: '+Mi.rocksLeft(S,o.id)+(Sh.scoopRate(S)?'.':'. Potrzebny czerpak gazu.');if(o.kind==='roj')return cap(o.info)+'. Skały: '+Mi.rocksLeft(S,o.id)+(sc?'. '+cap(Mi.mixText(Mi.mixOf(S,Mi.ROCK[o.rock]),4))+'.':'.');return allPlaces[o.id]?offers(o):cap(o.info)};
const reach=id=>{const T=Math.floor(S.t/172800)*172800,b=q=>{const o=byId[q];return absPos(o.isPort?o.body:o,T)};return Tr.tripFuel(len(sub(b(id),b(S.at))))};

const act={
  t0:()=>{if(S.warp){warp0=S.warp;warp(0)}else warp(S.fight?1:warp0)},t1:()=>warp(1),t2:()=>warp(2),t3:()=>warp(3),t4:()=>warp(4),t5:()=>warp(5),
  start(){if(S.mode==='landed'||S.mode==='docked'){if(S.at&&S.fuel<=0)return say('Zbiornik jest pusty. Najpierw zatankuj w porcie.',Hud.INK.r,6);Fl.launch(S);say('Start. W i S ustawiają prędkość, R i F zmieniają wysokość.')}},
  auto(){if(climb){climb=0;S.hold=null;return say('Lot do innego układu odwołany.')}if(S.fight){if(S.fight.crime&&S.fight.cops&&!S.fight.cops.n)say('Za późno, policja już tu leci.',Hud.INK.r,3);else if(Fight.foes(S.fight).length)say('Autopilot nie działa w walce. Pokonaj wrogów, ucieknij'+(Fight.greedy(S).length?' albo oddaj ładunek (K).':'.')+'',Hud.INK.y);else Fl.endFight(S);return}if(S.ap){S.ap=null;S.set=0;S.ctl='newton';say('Autopilot wyłączony. Lecisz bezwładnie, ciąg ręczny.');return}
    if(S.dest&&S.dest.id&&S.eq.autopilot)return farTrip();const r=Fl.engage(S);if(r==='brak'){say('Nie masz autopilota. Kupisz go w stoczni, a start i lądowanie ręczne opisuje Pomoc.',Hud.INK.y,8);return}if(r==='fuel'){say('Za mało paliwa na ten lot: trzeba ok. '+Math.ceil(Fl.needFuel(S)*100)+'%, masz '+Math.floor(S.fuel*100)+'%.'+(S.mode==='fly'?'':' Zatankuj w porcie (B).'),Hud.INK.r,9);sound.beep(180,.2);return}
    if(r===false)say('Już tu jesteś. Wybierz inny cel na mapie.',Hud.INK.y);else say('Autopilot: '+byId[S.target].name+'. Przyspiesz czas klawiszami 2 do 5.')},
  gear(){if(S.mode==='fly'&&!S.fight){S.gear=!S.gear;say(S.gear?'Podwozie wysunięte.':'Podwozie schowane.')}},
  mine(){if(S.mode!=='landed')return say('Wiertnica pracuje po wylądowaniu na złożu.',Hud.INK.y);if(S.drill){S.drill=false;S.warp=1;return say('Wiercenie przerwane.')}let sw='';if(useful(1)&&!Sh.drillRate(S)){useSet(1,true);sw=Sh.SETS[1]+' włączony. '}const e=Mi.noDrill(S,byId[S.site]);if(e){sound.beep(180,.12);return say(e,Hud.INK.y,7)}S.drill=true;S.warp=4;say(sw+'Wiercenie. Czas przyspieszony 1000 razy, samo stanie po zapełnieniu ładowni.',Hud.INK.g,7);sound.beep(520,.1)},
  mode(){if(S.fight)return;if(S.ap)return act.auto();S.ctl=S.ctl==='assist'?'newton':'assist';if(S.ctl==='assist'&&S.ref){const f=Fl.fwd(S),v=sub(S.v,S.ref.v);S.set=Math.max(0,f[0]*v[0]+f[1]*v[1]+f[2]*v[2])}say(S.ctl==='assist'?'Silnik: komputer trzyma zadaną prędkość.':'Silnik: czysty ciąg newtonowski, bez hamowania.')},
  stop(){if(S.mode!=='fly')return;if(Fl.stopped(S)&&S.hold==null)return say('Statek jest zatrzymany. '+(C.tc?'Gaz':'W')+' rusza dalej.',Hud.INK.w,3);const v=S.fight?0:len(sub(S.v,S.ref?S.ref.v:S.v)),t=v/Fl.AMAX;Fl.stop(S);sound.beep(420,.06);say('Zatrzymuję statek'+(S.fight&&S.fight.me.at?' względem zaznaczonej skały':'')+(t>20?', potrwa ok. '+(t<120?Math.round(t)+' s':t<7200?Math.round(t/60)+' min':Math.round(t/3600)+' godz.')+'. Możesz przyspieszyć czas.':'. '+(C.tc?'Gaz':'W')+' rusza dalej.'),Hud.INK.g,5)},
  fine(){if(S.fight)return act.ecm();S.fine=!S.fine;say(S.fine?'Ciąg ręczny ograniczony do ok. 1 g.':'Ciąg ręczny: pełne 20 g.')},
  // spotkany statek: podlot, a przy nim atak w dwóch krokach
  meet(){if(Fl.meet(S))return;const f=S.fight;if(!f||Fight.foes(f).length||!Fight.neutral(f))return;if(!C.ask){C.ask=1;sound.beep(300,.12);return}C.ask=0;const x=Fight.neutral(f),r=Fight.strike(S,x);sound.beep(180,.25);say('Atak: '+x.name+'. '+(r.d?'Reputacja '+Law.signed(r.d)+', teraz '+Law.signed(Law.repOf(S))+'. ':'')+(r.police?'Policja już leci!':'Policji tu nie ma.'),Hud.INK.r,7)},skip(){if(S.meet)S.meet=null;C.ask=0},
  view(){C.mode=C.mode==='ext'?'cockpit':'ext'},
  follow(){const f=S.fight;if(!f||!Fight.foes(f).length&&!f.puffs&&!Fight.neutral(f))return;f.track=!f.track;sound.beep(f.track?700:420,.05);say(f.track?(Fight.foes(f).length?'Śledzenie: '+Fight.selected(f).name:Fight.neutral(f)?'Śledzenie: '+Fight.neutral(f).name:'Statek celuje w skupisko gazu')+'. Obrót ręczny je wyłącza.':'Śledzenie wyłączone.',Hud.INK.w,2.5)},next(){if(S.fight){const x=Fight.nextFoe(S.fight);if(x){sound.beep(620,.05);say('Cel: '+x.name+'.',Hud.INK.w,2)}else if(S.fight.rocks||S.fight.puffs){const k=Fight.nextRock(S);if(k){sound.beep(620,.05);pickSay(k)}}return}const l=Tr.places,i=l.findIndex(x=>x.id===S.target);setTarget(l[(i+1)%l.length].id)},
  map(){show('map',$('map').hidden)},rocket(){if(S.fight&&Sh.count(S,'rakiety')&&Sh.isOff(S,'rakiety'))return say('Wyrzutnia rakiet jest wyłączona. Włącz ją ikoną.',Hud.INK.y,3);if(S.fight&&!Fight.fireRocket(S)&&!(S.rockets&&S.fight.me.g.rakiety.cool>0))say(!Sh.count(S,'rakiety')?'Nie masz wyrzutni. Zamontujesz ją w stoczni.':S.rockets?'Brak celu dla rakiety.':'Nie masz rakiet. Kupisz je w stoczni.',Hud.INK.y,3)},w1:()=>arm(0),w2:()=>arm(1),w3:()=>arm(2),w4:()=>arm(3),
  ecm(){if(!S.fight)return;if(!Sh.on(S,'ecm'))return say(Sh.has(S,'ecm')?'Zakłócacz jest wyłączony. Włącz go ikoną.':'Nie masz zakłócacza rakiet. Kupisz go w stoczni.',Hud.INK.y,3);if(!Fight.ecm(S))say('Zakłócacz jeszcze się ładuje.',Hud.INK.y,2)},
  drop(){const f=S.fight;if(!f||!Fight.foes(f).length)return;if(!Fight.greedy(S).length)return say(f.paid?'Ładunek już oddany, piraci odlatują.':'Ci przeciwnicy nie chcą ładunku.',Hud.INK.y,3);const n=Fight.jettison(S);say(n?'Wyrzucono '+n+' t. Piraci zabierają łup i odlatują.':'Nie masz nic, co by ich skusiło.',Hud.INK.y)},
  jump(){if(climb){climb=0;S.hold=null;return say('Skok odwołany.')}if(S.dest)return farTrip(false);mapTab='stars';show('map',true);say('');$('seen').textContent=Hud.hint('Kliknij gwiazdę, do której chcesz skoczyć.')},
  set(){if(!S.fg&&!Sh.canMine(S)){sound.beep(180,.1);return say('Zestaw górniczy wymaga lasera górniczego albo wiertnicy. Kupisz je w stoczni.',Hud.INK.y,5)}useSet(S.fg?0:1)},market(){if(!$('market').hidden)return show('market',false);if(S.site)return act.mine();if(!S.at)return say('Usługi działają tylko w porcie lub na stacji.',Hud.INK.y);Tr.look(S);Yd.look(S.ship);if(Tr.sells(S.at))mkTab='market';show('market',true)},tow(){doTow()},help(){show('title',$('title').hidden)},pilot(){openPilot()},saves(){$('saves').hidden?openSaves():closeSaves()}};
// włącznik broni albo wyposażenia (życzenie użytkownika 2026-12-27)
function flip(k){const w=Sh.WPN[k],g=w||Sh.GEAR[k]||{name:CORE[k],info:k==='naped'?'Rozpędza statek i skacze do innych układów.':'Zasila wszystkie układy. Łuk na ikonie pokazuje zapas energii.'};if(fixed(k)){const t=modState(k)[2];sound.beep(300,.05);return say(g.name+(t?': '+t:'')+'. '+g.info+' Działa zawsze, nie ma włącznika.',Hud.INK.w,5)}
  const on=Sh.toggle(S,k);sound.beep(on?740:360,.05);if(!on&&S.drill&&!Sh.drillRate(S)){S.drill=false;S.warp=1}
  say(Sh.SETS[S.fg?1:0]+', '+(on?'włączono: ':'wyłączono: ')+g.name+(w&&w.ammo?', amunicja: '+Sh.ammo(S,k):'')+'.'+(on?' '+g.info:w&&!Sh.live(S).length?' Cała broń jest wyłączona.':''),on?Hud.INK.g:Hud.INK.y,4);save()}
// grupy ognia: jeden przycisk przełącza zestaw bojowy i górniczy, a kliknięte ikony zmieniają wybrany zestaw
const setHint=g=>' '+(C.tc?'Przycisk '+(C.ui==='wf'?'przy żyrokompasie':'u góry'):'Klawisz 6')+' włącza zestaw '+(g?'górniczy':'bojowy')+'.';
const useful=g=>(S.fg?1:0)!==g&&Sh.swOwn(S).some(k=>g?/^(gornik|wiertnica)/.test(k)&&Sh.isOff(S,k)&&Sh.isOn(S,1,k):Sh.WPN[k]&&!Sh.WPN[k].rock&&Sh.isOff(S,k)&&Sh.isOn(S,0,k));
function useSet(g,quiet){S.fg=g;if(S.drill&&!Sh.drillRate(S)){S.drill=false;S.warp=1}sound.beep(g?520:740,.07);save();if(quiet)return;const o=Sh.swOwn(S),n=o.filter(k=>Sh.isOn(S,g,k)).map(k=>(Sh.WPN[k]||Sh.GEAR[k]).name),eq=o.every(k=>Sh.isOn(S,0,k)===Sh.isOn(S,1,k));
  say(Sh.SETS[g]+': '+(n.length?n.map(t=>t[0].toLowerCase()+t.slice(1)).join(', '):'nic nie jest włączone')+'.'+(eq?' Oba zestawy są teraz takie same, kliknięcie ikony zmienia tylko wybrany.':''),g?Hud.INK.g:Hud.INK.w,4)}
function arm(i){const w=Sh.arms(S)[i];if(w)flip(w)}
let warp0=1;
function warp(i){if(S.fight&&i>1)return say('W walce czas płynie normalnie.',Hud.INK.y,3);S.warp=i}
// cel lotu w tym układzie; ostatni wybór na mapie wygrywa, więc odwołuje port w innym układzie
function goal(id){S.target=id;climb=0;if(S.dest)S.dest={...S.dest,id:null}}
// nowy cel przy włączonym autopilocie: statek od razu zmienia kurs
function setTarget(id){if(!byId[id])return;const run=S.ap&&S.ap.phase==='lot'&&S.ap.id!==id&&!S.fight;goal(id);if(S.ap&&S.ap.id!==id)S.ap=null,S.set=0,S.ctl='newton';if(run)act.auto();else say('Cel: '+byId[id].name)}
// wybór na mapie gwiazd: układ, do którego skacze ikona skoku, i port, do którego potem leci autopilot
let climb=0;
function aim(sys,id=null){climb=0;if(sys===S.sys)S.dest=null;else S.dest={sys,id:id||(S.dest&&S.dest.sys===sys?S.dest.id:null)};barS=''}
let hotGo=null;
function doJump(id){{const q=starDist(S.sys,id)/Math.max(.1,Sh.jumpRange(S)),w=En.jumpWear(S,q);if(w>=.005&&!Fl.jumpBlock(S,id)&&!(hotGo&&hotGo.id===id&&performance.now()-hotGo.at<2e4)){hotGo={id,at:performance.now()};sound.beep(300,.15);say('Napęd jest gorący po ostatnim skoku. Ten skok uszkodzi go o '+Math.ceil(w*100)+'%. Ostygnie za '+Math.ceil(En.jumpCool(S,q)/3600)+' godz. Naciśnij jeszcze raz, żeby mimo to skoczyć.',Hud.INK.y,12);return false}hotGo=null}const ly=starDist(S.sys,id),d=S.dest&&S.dest.sys===id&&S.dest.id||(S.missions.find(m=>allPlaces[m.to].sys===id)||{}).to,r=Fl.jump(S,id);if(r){sound.beep(180,.15);say(sysName(sysById[id])+': '+r[0].toLowerCase()+r.slice(1),Hud.INK.r,6);return false}
  climb=0;S.dest=null;barS='';if(d&&byId[d])S.target=d;show('map',false);starSel=look=null;mapTab='sys';Rn.buildSystem();flash=1;hop={name:sysName(current.sys),ly,t:0};Au.fx('jump');save();return true}
// powód, dla którego skok się nie uda nawet po wzniesieniu statku; pusty = ikona i przycisk Skocz działają
const rise=id=>S.mode!=='dead'&&!S.fight&&Sh.DRIVE[S.eq.n].j&&id!==S.sys&&starDist(S.sys,id)<=Sh.jumpRange(S)&&S.fuel>=Fl.jumpFuel(S,starDist(S.sys,id)),noJump=id=>rise(id)?'':Fl.jumpBlock(S,id);
// skok z ikony (go=false) albo autopilot do portu w innym układzie (go=true): z ziemi i z niskiej orbity statek najpierw sam wznosi się ponad 1000 km
function farTrip(go=true){const d=S.dest,n=go&&peek(d.sys).byId[d.id],q=(n?n.name+', ':'')+sysName(sysById[d.sys]),r=Fl.jumpBlock(S,d.sys);if(!r){if(doJump(d.sys)&&go)act.auto();return}
  if(rise(d.sys)){const w=Fl.jumpCharge(S,d.sys);if(w){climb={go,on:true};return say(q+'. Kondensator ładuje się do skoku, jeszcze ok. '+w+' s.',Hud.INK.y,Math.min(12,w))}if(S.mode!=='fly')act.start();if(S.mode==='fly'){S.ap=null;S.set=0;climb={go,on:false};return say((go?'Autopilot: ':'Skok: ')+q+'. Najpierw wznoszenie na 1000 km, potem skok. Możesz przyspieszyć czas.',Hud.INK.g,8)}return}
  sound.beep(180,.15);say(q+': '+r[0].toLowerCase()+r.slice(1),Hud.INK.r,8)}
function climbing(){const c=climb;if(!c)return;if(S.mode!=='fly'||S.fight||S.ap||!S.dest){climb=0;return}if(S.lift>0)return;if(!Fl.jumpBlock(S,S.dest.sys)){climb=0;S.hold=null;return farTrip(c.go)}
  if(Fl.jumpCharge(S,S.dest.sys))return;
  if(S.hold==null){if(c.on||!Fl.setHold(S,1.05e6)){climb=0;return}c.on=true}}
function show(id,on){if(on&&id==='map'&&$('map').hidden&&mapTab==='sys')look=null;for(const i of['map','title','market','saves','pilot'])$(i).hidden=!(on&&i===id);if(!on&&Sh.banned(S)){$('title').hidden=false;on=true;id='title'}paused=on;if(on&&id==='title'){lockPilot();gridBtn()}if(on&&id==='map')drawMap();if(on&&id==='market')drawMarket();if(on)$(id).querySelector('button').focus({preventScroll:true});else document.activeElement.blur()}

const KEYS={Digit0:'t0',KeyP:'t0',Digit1:'t1',Digit2:'t2',Digit3:'t3',Digit4:'t4',Digit5:'t5',KeyL:'start',KeyT:'auto',KeyG:'gear',KeyZ:'mode',KeyX:'fine',KeyV:'view',KeyN:'next',KeyU:'follow',KeyM:'map',KeyH:'help',KeyB:'market',KeyC:'rocket',KeyK:'drop',KeyJ:'jump',KeyO:'saves',KeyY:'meet',KeyI:'stop',Digit6:'set'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(!$('pilot').hidden){if(e.code==='Escape')closePilot();return}if(!$('saves').hidden){if(e.code==='Escape'||e.code==='KeyO'&&!e.repeat)closeSaves();return}if(e.code==='Escape'){if(!$('title').hidden||!$('map').hidden||!$('market').hidden)show('map',false);return}if(mapKey(e))return;
  if(!$('dead').hidden||!$('empty').hidden||!$('fin').hidden)return;const over=!$('title').hidden||!$('map').hidden||!$('market').hidden;if(over&&!['KeyM','KeyH','KeyB','KeyO'].includes(e.code)||e.target.closest('select,input'))return;
  if(/^Bracket/.test(e.code)){if(Fl.canHold(S))holdTo((S.hold??Math.max(10,S.alt-Fl.GEAR))*(e.code==='BracketRight'?1.15:1/1.15));return}
  if(/^Arrow|Space/.test(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat){sound.start();farFire()}keys[e.code]=true;const A=S.fight&&/^Digit[1-4]$/.test(e.code)?'w'+e.code[5]:KEYS[e.code];if(!e.repeat&&A){sound.start();act[A]()}});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;touch.main=touch.vert=touch.fire=drag.rx=drag.ry=0;drag.on=false});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){sound.start();act[b.dataset.a]();b.blur()}const m=e.target.closest('[data-m]');if(m)deal(m.dataset.m,m.dataset.g,+m.dataset.n||0);const t=e.target.closest('[data-t]');if(t){setTarget(t.dataset.t);if(e.target.closest('[data-go]')){show('map',false);act.auto()}else drawMap()}});
for(const b of document.querySelectorAll('[data-hold]')){const[k,v]=b.dataset.hold.split(':');b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[k]=+v;if(S.mode==='landed'||S.mode==='docked'){if(v>0)act.start()}});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{touch[k]=0})}
const hud=$('hud');
// docelowa wysokość: przycisk nad skalą, kliknięcie lub przeciąganie na skali, etykieta celu kasuje
function holdTo(h){const n=S.hold==null;if(!Fl.setHold(S,h))return;if(n)sound.beep(620,.05);say('Docelowa wysokość: '+Hud.dist(S.hold)+'. Statek sam ją osiągnie i utrzyma.',Hud.INK.g,4)}
const holdOff=()=>{S.hold=null;sound.beep(420,.05);say('Docelowa wysokość wyłączona.',Hud.INK.w,3)};
const spot=e=>{const r=hud.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H,(e.pointerType==='touch'?22:4)*W/r.width]};
hud.addEventListener('pointerdown',e=>{hud.setPointerCapture(e.pointerId);sound.start();if(!paused){const[X,Y,q]=spot(e),a=Hud.altAt(S,C,W,H,X,Y,q);if(a!==null){drag.alt={flag:a==='flag',y:e.clientY};if(a==='set')holdTo(S.alt-Fl.GEAR);else if(a!=='flag')holdTo(a);return}}Object.assign(drag,{on:true,x:e.clientX,y:e.clientY,rx:0,ry:0,x0:e.clientX,y0:e.clientY,t0:e.timeStamp,far:false});sound.start()});
hud.addEventListener('pointermove',e=>{if(drag.alt){if(drag.alt.go||Math.abs(e.clientY-drag.alt.y)>6){drag.alt.go=1;const h=Hud.altDrag(S,C,W,H,spot(e)[1]);if(h)holdTo(h)}return}if(!drag.on){if(e.pointerType==='mouse'&&!paused){const[X,Y,q]=spot(e);hud.style.cursor=Hud.altAt(S,C,W,H,X,Y,q)!==null?'pointer':''}return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>(e.pointerType==='touch'?12:6))drag.far=true;if(C.mode==='ext'&&!S.fight||looking()){if(!paused||C.mode==='ext')turnView(-dx*.006,-dy*.005);drag.rx=drag.ry=0;drag.x=e.clientX;drag.y=e.clientY}else{drag.rx=clamp(-dy/110,-1,1);drag.ry=clamp(-dx/110,-1,1)}});
for(const n of['pointerup','pointercancel'])hud.addEventListener(n,e=>{if(drag.alt){if(n==='pointerup'&&drag.alt.flag&&!drag.alt.go&&S.hold!=null)holdOff();drag.alt=null;return}if(n==='pointerup'&&drag.on&&!drag.far&&e.timeStamp-drag.t0<600&&!vitalsAt(e)){pickAt(e);const p=drag.tap;drag.tap=null;if(looking()&&p&&e.timeStamp-p.t<400&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<30){C.back=1;if(C.mode==='ext')glide=1}else drag.tap={t:e.timeStamp,x:e.clientX,y:e.clientY}}drag.on=false;drag.rx=drag.ry=0});
// kliknięcie lub dotknięcie wroga, skały albo skupiska gazu zaznacza cel; dla skały i gazu ponowne kliknięcie albo puste miejsce wraca do wyboru dziobem
function vitalsAt(e){if(paused)return false;const[X,Y]=spot(e);if(!Hud.stripAt(C,X,Y))return false;const v=Hud.vitals(S).map(q=>Math.round(q*100)+'%');say('Energia '+Math.round(En.charge(S)*100)+'% z '+Sh.capOf(S)+' MJ, paliwo '+Math.round(S.fuel/S.tank*100)+'%, tarcze '+(Sh.maxShield(S)?v[0]:Sh.owned(S,'tarcza')?'wyłączone':'brak')+', pancerz '+(Sh.maxArmor(S)?v[1]:'brak')+', kadłub '+v[2]+'.',Hud.INK.w,4);return true}
const pickSay=k=>{const d=Math.max(0,len(sub(k.p,S.fight.me.p))-k.r);say((S.fight.puffs?'Skupisko gazu':'Skała'+(k.vein?': '+Mi.oreName(k.vein):''))+', '+Hud.dist(d)+'.'+(!S.fight.puffs&&d>1100?' Podleć bliżej, laser sięga 1,1 km.':''),Hud.INK.w,3)};
// kliknięcie skały, gdy statek jest przy roju, ale nie w trybie roju (np. po odlocie): wejście bez autopilota
function pickFar(e){const b=Fl.nearField(S);if(!b||b.gas)return;const r=hud.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*W,Y=(e.clientY-r.top)/r.height*H,tol=(e.pointerType==='touch'?20:7)*W/r.width,L=Fl.seenRocks(S,b),k=Hud.rockHit(L.map(o=>({...o,r:o.x.r})),[0,0,0],C,H,X,Y,tol);if(!k)return;
  if(!Mi.rocksLeft(S,b.id))return say(cap(b.name)+': wszystkie skały rozbite. Nowe nadlecą za kilka dni.',Hud.INK.y,5);if(k.d>2600)return say('Ta skała jest za daleko: '+Hud.dist(k.d)+'. Podleć na 2,6 km.',Hud.INK.y,4);if(Fl.drift(S,b)>400)return say('Zwolnij do 400 m/s, żeby zaznaczyć skałę.',Hud.INK.y,4);
  Fl.enterField(S,b);const i=S.fight?S.fight.took.indexOf(k.i):-1;if(i>=0)S.fight.pick=S.fight.rocks[i];sound.beep(620,.05)}
// ogień poza walką: przy skałach włącza tryb roju, gdzie indziej gra mówi, dlaczego broń milczy
function farFire(){if(S.fight||S.mode!=='fly'||S.ap||paused||hop)return;const b=Fl.nearField(S);if(b&&!b.gas&&Mi.rocksLeft(S,b.id)&&Fl.drift(S,b)<400&&Fl.seenRocks(S,b)[0].d<2600)return Fl.enterField(S,b);say('Broń działa w walce i w roju planetoid.',Hud.INK.w,3)}
function pickAt(e){const f=S.fight;if(paused)return;if(!f)return pickFar(e);const r=hud.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*W,Y=(e.clientY-r.top)/r.height*H,tol=(e.pointerType==='touch'?30:10)*W/r.width,x=Hud.foeAt(S,C,W,H,X,Y,tol);
  if(x&&x.side===2){f.nt=x;sound.beep(620,.05);return}if(x){Fight.target(f,x);sound.beep(620,.05);return say('Cel: '+x.name+'.',Hud.INK.w,2)}if(!(f.puffs||f.rocks||[]).length)return;const k=Hud.rockAt(S,C,W,H,X,Y,tol*.7);if(k&&k!==f.pick){f.pick=k;sound.beep(620,.05);pickSay(k)}else if(f.pick){f.pick=null;sound.beep(420,.04)}}
hud.addEventListener('wheel',e=>{e.preventDefault();C.dist=clamp(C.dist*Math.exp(e.deltaY*.001),22,900)},{passive:false});

// autopilot trzyma kurs, a gracz rozgląda się przeciąganiem albo strzałkami (życzenie użytkownika 2026-12-27); C.ly i C.lp to obrót głowy w kokpicie
const looking=()=>!!S.ap&&!S.fight&&S.mode!=='dead';
function turnView(a,b){C.back=0;if(C.mode==='ext'){if(glide)glide=3;C.yaw+=a;C.pitch=clamp(C.pitch+b,-1.45,1.2)}else{C.ly=Math.atan2(Math.sin(C.ly+a),Math.cos(C.ly+a));C.lp=clamp(C.lp+b,-1.4,1.4)}}
function lookCam(dt){if(looking()){if(!paused){const a=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0),b=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);if(a||b)turnView(a*dt*1.4,b*dt*1.1)}}else C.back=1;
  if(C.back&&(C.ly||C.lp)){const k=Math.exp(-dt*4);C.ly*=k;C.lp*=k;if(Math.abs(C.ly)+Math.abs(C.lp)<.003)C.ly=C.lp=0}if(hop)C.ly=C.lp=0}
function input(){const k=(a,b)=>(keys[a]?1:0)-(keys[b]?1:0);
  return{main:clamp(k('KeyW','KeyS')+touch.main,-1,1),side:k('KeyD','KeyA'),vert:clamp(k('KeyR','KeyF')+touch.vert,-1,1),rot:[clamp((k('ArrowDown','ArrowUp')+drag.rx)*(Au.opt.invert?-1:1),-1,1),clamp(k('ArrowLeft','ArrowRight')+drag.ry,-1,1),k('KeyQ','KeyE')],fire:!!(keys.Space||touch.fire)}}

const sound={start:Au.start,beep:Au.beep,set:Au.engine};

// widok map: z zbliżenie, x i y środek widoku w pikselach mapy przy zbliżeniu 1 (0,0 to środek)
const MV={gal:{lv:0,f:0},sys:{z:1,x:0,y:0,min:.6,max:16,rx:260,ry:170,id:'',yaw:0,pit:.55,off:0},stars:{z:1,min:.5,max:8,c:[0,0,0],yaw:.45,pit:.52,off:0,k:8,goal:null}};
const mv=()=>MV[mapTab],setView=(v,z,x,y)=>{v.z=clamp(z,v.min,v.max);v.x=clamp(x,-v.rx,v.rx);v.y=clamp(y,-v.ry,v.ry)};
const mapOpt={lab:true,pan:false};let mvRaf=0;const redraw=()=>{if(!mvRaf)mvRaf=requestAnimationFrame(()=>{mvRaf=0;if($('map').hidden)return;if(mapTab==='sys')drawSys(true);else if(mapTab==='stars')drawStars(true);else if(mapTab==='gal')drawGal()})};
// zbliżenie tak, żeby punkt (X,Y) płótna, liczony od środka, został na miejscu
function zoomAt(k,X=0,Y=0){const v=mv();if(!v)return;if(v===MV.gal){v.f=clamp(v.f+Math.log(k)/.42,0,2.4);v.lv=Math.round(Math.min(2,v.f));return redraw()}if(v===MV.sys)X-=v.off;if(v===MV.stars){const z=clamp(v.z*k,v.min,v.max),q=z/v.z;v.goal=null;v.z=z;v.k*=q;return moveMap((X-v.off)*(1-q),Y*(1-q))}const z=clamp(v.z*k,v.min,v.max);setView(v,z,v.x+X/v.z-X/z,v.y+Y/v.z-Y/z);redraw()}
// mapa gwiazd: przesuwanie po płaszczyźnie siatki, obrót wokół środka widoku
const inMap=c=>c.map((x,i)=>clamp(x,-17,17));
function turnMap(dx,dy){const v=mv();if(!v||v===MV.gal)return;v.goal=null;v.yaw=(v.yaw-dx*.008)%6.2832;v.pit=clamp(v.pit+dy*.008,.1,1.5);redraw()}
const flyTo=(c,z)=>{const v=MV.stars;v.goal={c:inMap(c),z:clamp(z,v.min,v.max)};if(matchMedia('(prefers-reduced-motion:reduce)').matches){v.c=v.goal.c;v.z=v.goal.z;v.goal=null}redraw()},at3=s=>[s.x,s.y,s.z];
function moveMap(dx,dy){const v=mv();if(!v)return;if(v===MV.gal)return;if(v===MV.stars){v.goal=null;const a=-dx/v.k,b=dy/v.k/Math.max(.35,Math.sin(v.pit)),c=Math.cos(v.yaw),q=Math.sin(v.yaw);v.c=inMap([v.c[0]+a*c+b*q,v.c[1]-a*q+b*c,v.c[2]]);return redraw()}setView(v,v.z,v.x-dx/v.z,v.y-dy/v.z);redraw()}
const mapAct={in:()=>zoomAt(1.5),out:()=>zoomAt(1/1.5),all(){const v=mv();if(v!==MV.sys)return;setView(v,1,0,0);if(v===MV.sys)v.yaw=0,v.pit=$('orr').height>$('orr').width?.95:.55;redraw()},me(){if(mapTab==='sys'&&away()){look=null;return drawMap()}const v=mv(),z=Math.max(v.z,4),p=mePos();setView(v,z,p[0],p[1]);redraw()}};
Object.assign(mapAct,{
  info(){mapTab='info';drawMap()},tgt(){const t=away()?lookAt(look):byId[S.target],b=t.isPort?t.body:t,q=sysPos.find(p=>p[0]===b),v=MV.sys;if(q){setView(v,Math.max(v.z,3),v.x+(q[1]-v.off)/v.z,v.y+q[2]/v.z);redraw()}},
  sel(){flyTo(at3(sysById[starSel]),Math.max(MV.stars.z,1.6))},home(){Object.assign(MV.stars,{yaw:.45,pit:.52});starSel=S.sys;drawMap();flyTo(at3(sysById[S.sys]),1)},
  // cel skoku: w kadrze zostaje Twoja gwiazda i cel
  jump(){const a=at3(sysById[S.sys]),b=at3(sysById[starSel]);if(starSel===S.sys)return void($('seen').textContent=(C.tc?'Najpierw dotknij gwiazdy':'Najpierw kliknij gwiazdę')+', do której chcesz skoczyć.');flyTo(a.map((x,i)=>(x+b[i])/2),clamp(20/Math.max(5,len(sub(a,b))),.6,3))},
  labels(){mapOpt.lab=!mapOpt.lab;starBtns();redraw()},pan(){mapOpt.pan=!mapOpt.pan;starBtns()},
  find(){const q=$('starFind');q.hidden=!q.hidden;starBtns();if(!q.hidden){$('starQ').value='';findStar();$('starQ').focus()}}});
const starBtns=()=>{const b=k=>document.querySelector(`#mapBtns [data-mv=${k}]`);b('labels').setAttribute('aria-pressed',mapOpt.lab);b('pan').setAttribute('aria-pressed',mapOpt.pan);b('find').setAttribute('aria-pressed',!$('starFind').hidden)};
const plain=t=>t.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[^a-z0-9]/g,'');
function findStar(){const q=plain($('starQ').value),l=systems.filter(s=>plain(s.name+' '+(s.id==='sol'?'słońce sol':'')).includes(q)).sort((a,b)=>starDist(S.sys,a.id)-starDist(S.sys,b.id)).slice(0,5);
  $('starHits').innerHTML=l.length?l.map(s=>`<button data-star="${s.id}" data-found>${s.name}</button>`).join(''):'<p>Nie ma takiej gwiazdy na mapie.</p>'}
$('starQ').addEventListener('input',findStar);$('starQ').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){const b=$('starHits').querySelector('button');if(b)b.click()}if(e.key==='Escape'){$('starFind').hidden=true;starBtns();document.querySelector('[data-mv=find]').focus()}});
$('orr').addEventListener('contextmenu',e=>e.preventDefault());
let mePos=()=>[0,0];
{const c=$('orr'),pt=new Map();let moved=0,slide=false;const at=e=>{const b=c.getBoundingClientRect(),k=c.width/b.width,r=mv().r||1;return[((e.clientX-b.left)*k-c.width/2)/r,((e.clientY-b.top)*k-c.height/2)/r]};
  c.addEventListener('pointerdown',e=>{if(e.button&&e.button!==2)return;if(!pt.size)moved=0;slide=e.button===2||e.shiftKey;c.setPointerCapture(e.pointerId);pt.set(e.pointerId,at(e))});
  c.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const n=at(e);
    if(pt.size===1){moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(moved<4)return void pt.set(e.pointerId,n);c.classList.add('drag');(!mapOpt.pan&&!slide?turnMap:moveMap)(n[0]-o[0],n[1]-o[1])}
    else if(pt.size===2){moved=99;const q=[...pt].find(p=>p[0]!==e.pointerId)[1],d=p=>Math.hypot(p[0]-q[0],p[1]-q[1])||1;moveMap((n[0]-o[0])/2,(n[1]-o[1])/2);zoomAt(d(n)/d(o),(n[0]+q[0])/2,(n[1]+q[1])/2)}
    pt.set(e.pointerId,n)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,e=>{pt.delete(e.pointerId);if(!pt.size)c.classList.remove('drag')});
  c.addEventListener('wheel',e=>{e.preventDefault();const d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1)*(e.ctrlKey?6:1);zoomAt(Math.exp(-clamp(d,-240,240)*.0018),...at(e))},{passive:false});
  c.addEventListener('pointermove',e=>{if(pt.size||e.pointerType==='touch')return;const o=hitMap(...at(e));c.classList.toggle('hit',!!o);c.title=o?o.name:''});
  c.addEventListener('click',e=>{if(moved>=4)return;const o=hitMap(...at(e));if(o)pick(o)})}
// obiekt pod punktem (X,Y) liczonym od środka płótna
let sysPos=[];
function hitMap(X,Y){let best=null,bd=mapTab==='stars'?22:18;for(const[o,x,y]of mapTab==='gal'?[]:mapTab==='stars'?systems.map(s=>[s,...starPos(s)]):sysPos){const l=Math.hypot(x-X,y-Y);if(l<bd){bd=l;best=o}}return best}
// ciało z portami: najpierw porty, kolejne kliknięcie wybiera następny port albo samo ciało
function pick(o){if(mapTab==='stars'){starSel=o.id;aim(o.id)}else if(away()){const l=[...(o.ports||[]),o];lookSel[look]=l[(l.indexOf(lookAt(look))+1)%l.length].id;aim(look,lookSel[look])}else{const l=[...(o.ports||[]),o].filter(p=>p.id!==S.at),i=l.findIndex(p=>p.id===S.target),t=l[(i+1)%l.length];if(t&&t.id!==S.target)setTarget(t.id)}
  sound.beep(620,.05);drawMap()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-see]');if(b){lookSel[look]=b.dataset.see;aim(look,b.dataset.see);sound.beep(620,.05);drawMap()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(b)mapAct[b.dataset.mv]()});
function mapKey(e){if($('map').hidden||!mv()||e.target.closest('select,input'))return false;const k={'+':'in','=':'in','-':'out','0':'all'}[e.key],a={ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.code];
  if(k)mapAct[k]();else if(a&&!e.target.closest('#list'))moveMap(...a);else return false;e.preventDefault();return true}

function sizeMap(v){const c=$('orr'),k=devicePixelRatio>=1.75?1.5:2,W=Math.max(160,Math.round(c.parentNode.clientWidth/k)),H=Math.max(120,Math.round((c.parentNode.clientHeight-$('mapTabs').offsetHeight)/k));const d=Math.min(devicePixelRatio||1,3),r=Hud.face(Math.round(k*d),d,C.tc);if(c.width!==W*r||c.height!==H*r){c.width=W*r;c.height=H*r;c.style.width=W*k+'px';c.style.height=H*k+'px'}c.getContext('2d').setTransform(r,0,0,r,0,0);v.W=W;v.H=H;v.r=r;v.off=v===MV.stars&&innerWidth<=760?-Math.round($('mapBtns').offsetWidth/k/2):0;return c}
// nazwa w pierwszym wolnym miejscu obok punktu; box to zajęte prostokąty [x0,y0,x1,y1,właściciel]
function putName(x,box,o,X,Y,g,lines,must,W,H){const wd=Math.max(...lines.map(l=>Hud.width(l[0],'j'))),h=lines.length*12-3,L=[[X+g,Y-5],[X-g-wd,Y-5],[X-wd/2,Y+g],[X-wd/2,Y-g-h],[X+g,Y+2],[X-g-wd,Y+2],...(must?[14,-14,26,-26].flatMap(d=>[[X+g,Y-5+d],[X-g-wd,Y-5+d]]):[])].map(([a,b])=>[a,b,a+wd,b+h]),t=L.find(q=>q[0]>1&&q[2]<W&&q[1]>0&&q[3]<H&&!box.some(p=>p[4]!==o&&q[0]<p[2]+1&&q[2]>p[0]-1&&q[1]<p[3]&&q[3]>p[1]))||(must?L[0]:null);if(!t)return;box.push(t);lines.forEach((l,i)=>Hud.text(x,l[0],t[0],t[1]+9+i*12,l[1],'j',0))}
const disc=(x,X,Y,r,col)=>{x.fillStyle=col;for(let i=-r;i<=r;i++){const l=Math.round(Math.sqrt((r+.4)**2-i*i));x.fillRect(X-l,Y+i,l*2+1,1)}};
const corners=(x,X,Y,m,col)=>{x.fillStyle=col;for(const a of[-1,1])for(const b of[-1,1]){x.fillRect(X+a*m-(a>0?3:0),Y+b*m,4,1);x.fillRect(X+a*m,Y+b*m-(b>0?3:0),1,4)}};
const sky=(x,w,h,yaw,pit)=>{x.fillStyle='#050818';x.fillRect(0,0,w,h);let q=7;for(let i=0;i<w*h/900;i++){q=q*48271%2147483647;x.fillStyle=i%5?'#141f33':'#2c4458';x.fillRect(Math.round((((q%1999+yaw*300)%w)+w)%w),Math.round((((q>>9)%1997+pit*200)%h+h)%h),1,1)}};
const cap=t=>t[0].toUpperCase()+t.slice(1),num=v=>v.toFixed(1).replace('.',',');
function drawSys(only){const v=MV.sys,c=sizeMap(v),x=c.getContext('2d'),w=v.W,h=v.H,far=away(),id=far||S.sys,{bodies,byId,places}=peek(id);if(v.id!==id){if(!v.id&&h>w)v.pit=.95;v.id=id;setView(v,1,0,0)}
  const z=v.z,g=clamp(Math.sqrt(z),1,2.6),sp=Math.sin(v.pit),cx=w/2+v.off-v.x*z,cy=h/2-v.y*z,R=Math.min((w+v.off*2)*.46,h*.44/Math.max(.35,sp)),k=Math.min(1.5,R/150);sky(x,w,h,v.yaw,v.pit);
  const ring=(X,Y,r,col)=>{x.fillStyle=col;const n=Math.min(5200,Math.ceil(r*6.6));for(let i=0;i<n;i++){const a=Math.round(X+Math.cos(i/n*6.2832)*r),b=Math.round(Y+Math.sin(i/n*6.2832)*r*sp);if(a>=0&&b>=0&&a<w&&b<h)x.fillRect(a,b,1,1)}};
  const tops=bodies.filter(b=>b.par===bodies[0]).sort((p,q)=>p.a-q.a),lg=b=>Math.log(b.a/tops[0].a+.35),L0=lg(tops[0]),L1=Math.max(lg(tops[tops.length-1]),L0+.01),pos={[bodies[0].id]:[cx,cy]},rad={},box=[],F=far?null:byId[S.F],tg=far?lookAt(id):byId[S.target],tb=tg.isPort?tg.body:tg;
  const size=b=>b.kind==='station'?1:b.kind==='roj'?2:Math.max(1,Math.round((b.kind==='star'?b.par?4:5:b.kind==='gas'?4:b.par.kind==='star'?2:1.4)*g));
  for(const b of bodies){rad[b.id]=size(b);if(!b.par)continue;const O=orbit(b,S.t),a=Math.atan2(-O[2],O[0])+v.yaw,top=b.par===bodies[0];let r;if(top)r=(.14+.86*(.45*tops.indexOf(b)/Math.max(1,tops.length-1)+.55*(lg(b)-L0)/(L1-L0)))*R*z;else{const l=bodies.filter(q=>q.par===b.par).sort((p,q)=>p.a-q.a);r=(9+l.indexOf(b)*5)*z*k}
    const[X,Y]=pos[b.par.id];pos[b.id]=[X+Math.cos(a)*r,Y-Math.sin(a)*r*sp];if(top||z>=1.6)ring(X,Y,r,b===tb?'#4d6fd0':top?'#2b3f90':'#1f2c66')}
  // dalsze obiekty najpierw
  for(const b of[...bodies].sort((p,q)=>pos[p.id][1]-pos[q.id][1])){const X=Math.round(pos[b.id][0]),Y=Math.round(pos[b.id][1]),r=rad[b.id];if(b.kind==='station'){const t=allPlaces[b.id].trade,q=t?r+1:r;x.fillStyle=t?'#5ff0c0':'#ff8a4c';x.fillRect(X-q,Y-q,q*2+1,q*2+1)}else if(b.gas){x.fillStyle=`rgb(${b.col})`;for(let i=-4;i<5;i++)for(let j=-3;j<4;j++)if(i*i/16+j*j/9<=1&&(i+j&1)===0)x.fillRect(X+i,Y+j,1,1);x.fillRect(X-1,Y-1,3,2)}else if(b.kind==='roj'){x.fillStyle=`rgb(${b.col})`;for(const[a,q]of[[-3,-1],[-1,1],[0,-2],[2,0],[3,2],[-2,3],[1,3]])x.fillRect(X+a,Y+q,a%2?2:1,a%2?1:2)}else{disc(x,X,Y,r+1,'#050818');disc(x,X,Y,r,`rgb(${b.col})`);if(r>2){x.fillStyle='#ffffff80';x.fillRect(X-(r>>1),Y-(r>>1),r>4?2:1,1)}
      if(b.ring){x.fillStyle='#e6d9b0';for(let i=-r-3;i<=r+3;i++)if(Math.abs(i)>r)x.fillRect(X+i,Y-Math.round(i*.25),1,1)}}
    if(b.ports&&b.ports.length){b.ports.forEach((q,i)=>{x.fillStyle=q.mine?'#d8b04c':'#ff8a4c';if(q.mine){x.fillRect(X-r-3-i*4,Y-r-2,3,1);x.fillRect(X-r-2-i*4,Y-r-1,1,2)}else x.fillRect(X-r-3-i*4,Y-r-2,2,2)})}
    if(S.missions.some(m=>m.to===b.id||(b.ports||[]).some(q=>q.id===m.to))){x.fillStyle='#f8c050';x.fillRect(X+r+2,Y-r-3,3,3)}box.push([X-r-1,Y-r-1,X+r+2,Y+r+2,b]);const n=(b.ports||[]).length;if(n)box.push([X-r-4-n*4,Y-r-3,X-r,Y-r+2]);if(S.missions.some(m=>m.to===b.id||(b.ports||[]).some(q=>q.id===m.to)))box.push([X+r+1,Y-r-4,X+r+6,Y-r+1])}
  {const q=pos[tb.id];corners(x,Math.round(q[0]),Math.round(q[1]),rad[tb.id]+5,'#8cf08c')}
  const hot=b=>(b===tb)*4+(b===F)*3,top=b=>!b.par||b.par===bodies[0]&&b.kind!=='station',names=bodies.filter(b=>hot(b)||mapOpt.lab&&(top(b)||z>=2)).sort((a,b)=>hot(b)-hot(a)||top(b)-top(a));
  for(const b of names){const[X,Y]=pos[b.id];if(X<-20||Y<-9||X>w+20||Y>h+9)continue;const n=b.par&&b.short&&z<1.4&&!hot(b)?b.short:b.name,C=b===tb?'#8cf08c':b.kind==='station'?allPlaces[b.id].trade?'#5ff0c0':'#ff8a4c':b.gas?'#e8a0c8':b.kind==='roj'?'#d8b04c':top(b)?'#f0f4ff':'#9fb0dc';putName(x,box,b,X,Y,rad[b.id]+(b===tb?9:4),b===F?[[n,C],['tu jesteś','#ff8a4c']]:[[n,C]],!!hot(b),w+v.off*2,h)}
  mePos=()=>F?[(pos[F.id][0]-cx)/z,(pos[F.id][1]-cy)/z]:[0,0];sysPos=bodies.map(b=>[b,pos[b.id][0]-w/2,pos[b.id][1]-h/2]);if(only)return;
  const o=tg,near=[...places.filter(p=>p.isPort?p.body===tb:p===tb||p.par===tb&&tb.kind!=='star'),...(tb.ports||[]).filter(p=>p.mine)];
  if(far){const s=sysById[id],ly=starDist(S.sys,id),b=noJump(id),l=tb.kind==='star'||tb.kind==='station'||!near.length?places:near,port=places.includes(o);
    $('tgt').innerHTML=`<p>${S.dest&&S.dest.id===o.id?'Cel autopilota: ':''}<b>${o.name}</b><span>${where(o)?where(o)+'. ':''}${port?cap(econName[allPlaces[o.id].kind])+'. '+(innerHeight<=520?allPlaces[o.id].trade?'Stacja handlowa.':'Bez handlu.':offers(o)):cap(about(o))}</span>${S.missions.some(m=>m.to===o.id)?'<span class="lo">Tu prowadzi Twoje zlecenie.</span>':''}<span class="${b?'bad':'lo'}">${num(ly)} roku świetlnego stąd. ${b||'Skok: '+Math.ceil(Fl.jumpFuel(S,ly)*100)+'% paliwa, '+days(ly)}</span></p><div class="pl">${l.map(p=>`<button data-see="${p.id}"${p===o?' aria-pressed="true"':''}>${p.name}</button>`).join('')}</div><button class="go" data-jump="${id}"${b?' disabled':''}>Skocz</button>`;return}
  const l=near,here=S.at===o.id||S.site===o.id,d=len(sub(tb===F&&!o.isPort?[0,0,0]:o.isPort?Fl.targetPos(S,o.id):relPos(tb,F,S.t),S.r));
  $('tgt').innerHTML=`<p>Cel: <b>${o.name}</b><span>${here?'jesteś tutaj':(where(o)?where(o)+', ':'')+Hud.dist(d)}</span><span>${about(o)}</span></p>`+(l.length?'<div class="pl">'+l.map(p=>`<button data-t="${p.id}"${p===o?' aria-pressed="true"':''}>${p.name}</button>`).join('')+'</div>':'')+(here?'':`<button data-t="${o.id}" data-go class="go">Leć</button>`)}
// zakładka Dane: porty tego układu albo opis wybranej gwiazdy
function drawInfo(){const s=sysById[starSel||S.sys]||current.sys,F=byId[S.F],P=Tr.places;let t;
  if(s.id===S.sys){const row=o=>{const b=o.isPort?o.body:o,d=len(sub(relPos(b,F,S.t),S.r)),here=S.at===o.id||S.site===o.id,k=o.isPort&&b===F&&!here?len(sub(Fl.targetPos(S,o.id),S.r)):d;
    return`<li${S.target===o.id?' class="on"':''}><button data-t="${o.id}"><b>${o.name}${S.missions.some(m=>m.to===o.id)?' <em class="lo">zlecenie</em>':''}</b><span>${P.includes(o)?where(o)+'. '+offers(o):o.mine||o.kind==='roj'?about(o):o.info}</span><i>${here?'jesteś tutaj':Hud.dist(k)}</i></button>${here?'':`<button data-t="${o.id}" data-go class="go">Leć</button>`}</li>`};
    t=`<p>Tu jesteś. ${s.note?cap(s.note)+'. ':''}${zone(s.id,1)} Odwiedzone porty: ${P.filter(p=>S.visited.includes(p.id)).length} z ${P.length}. Odwiedzone układy: ${S.systems.length} z ${systems.length}.</p><h3>Porty i stacje</h3><ul>`+P.map(row).join('')+'</ul><h3>Złoża, roje planetoid i obłoki gazowe</h3><ul>'+[...bodies.filter(b=>b.kind==='roj'),...mines].map(row).join('')+'</ul><h3>Ciała niebieskie</h3><ul>'+bodies.filter(b=>b.kind!=='station'&&b.kind!=='roj').map(row).join('')+'</ul>'}
  else t=starInfo(s);
  $('list').innerHTML=t+'<h3>Wszystkie układy</h3><div class="chips">'+[...systems].sort((a,b)=>starDist(S.sys,a.id)-starDist(S.sys,b.id)).map(q=>`<button data-star="${q.id}"${q===s?' aria-pressed="true"':''}>${q.name}</button>`).join('')+'</div>'}
const sysName=s=>s.id==='sol'||s.name.startsWith('Gwiazda')?s.name:'Układ '+s.name;let mapTab='sys',starSel=null;
// układ oglądany w zakładce Układ (null: własny) i obiekt zaznaczony w podglądzie
let look=null,lookSel={};const away=()=>look&&look!==S.sys&&sysById[look]?look:null;
const lookAt=id=>{const V=peek(id);return V.byId[S.dest&&S.dest.sys===id&&S.dest.id||lookSel[id]]||V.places.find(p=>S.missions.some(m=>m.to===p.id))||V.bodies[0]};
// mapa gwiazd w 3D: punkt w latach świetlnych na piksele od środka płótna, d to głębia (dalej = więcej)
function proj(p){const v=MV.stars,x=p[0]-v.c[0],y=p[1]-v.c[1],z=p[2]-v.c[2],a=Math.cos(v.yaw),b=Math.sin(v.yaw),X=x*a-y*b,Y=x*b+y*a,cp=Math.cos(v.pit),sp=Math.sin(v.pit),d=Y*cp-z*sp,f=v.k/Math.max(.3,1+d/60);return[X*f+v.off,-(Y*sp+z*cp)*f,d,f/v.k]}
// obwódka gwiazdy w kolorze kategorii bezpieczeństwa
function zoneRing(x,X,Y,r,col){x.fillStyle=col;const n=r*8;for(let i=0;i<n;i++)x.fillRect(X+Math.round(Math.cos(i/n*6.2832)*r),Y+Math.round(Math.sin(i/n*6.2832)*r),1,1)}
const starPos=q=>proj(at3(q)).map(Math.round);
function drawStars(only){const v=MV.stars,c=sizeMap(v),x=c.getContext('2d'),w=v.W,h=v.H;
  if(!starSel)starSel=S.dest&&S.dest.sys||S.missions.map(m=>allPlaces[m.to].sys).find(q=>q!==S.sys)||S.sys;const sel=sysById[starSel],me=sysById[S.sys],M=at3(me);
  if(v.goal){const g=v.goal;let e=Math.abs(g.z-v.z)/g.z;v.z+=(g.z-v.z)*.24;v.c=v.c.map((q,i)=>{e=Math.max(e,Math.abs(g.c[i]-q)/8);return q+(g.c[i]-q)*.24});if(e<.008){v.c=g.c;v.z=g.z;v.goal=null}else redraw()}
  v.k=v.z*Math.min(w+v.off*2,h*1.3)/(w<280?31:38);if(v.sys!==S.sys){v.sys=S.sys;v.c=M;v.goal=null}
  if(!only&&!v.goal){const p=starPos(sel);if(Math.abs(p[0])>w/2-10||Math.abs(p[1])>h/2-10)flyTo(at3(sel),v.z)}
  sky(x,w,h,v.yaw,v.pit);const dot=(X,Y,s=1)=>x.fillRect(Math.round(X),Math.round(Y),s,s);
  const seg=(a,b,st=1,s=1)=>{const p=proj(a),r=proj(b),X=p[0]+w/2,Y=p[1]+h/2,dx=r[0]-p[0],dy=r[1]-p[1],n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/st);if(n>4000)return;for(let i=0;i<=n;i++)dot(X+dx*i/(n||1),Y+dy*i/(n||1),s)};
  // siatka co 5 lat świetlnych na wysokości Twojej gwiazdy
  x.fillStyle='#1c2c66';for(let i=-4;i<=4;i++){seg([M[0]+i*5,M[1]-20,M[2]],[M[0]+i*5,M[1]+20,M[2]],1);seg([M[0]-20,M[1]+i*5,M[2]],[M[0]+20,M[1]+i*5,M[2]],1)}
  // kula zasięgu skoku: okrąg na siatce i dwa pionowe
  const R=Sh.jumpRange(S),R0=Sh.rangeEmpty(S),ring=(f,col,s)=>{x.fillStyle=col;const n=120;let a=f(0);for(let i=1;i<=n;i++){const b=f(i/n*6.28319);seg(a,b,1,s);a=b}};
  ring(t=>[M[0]+Math.cos(t)*R,M[1],M[2]+Math.sin(t)*R],'#7a4fb0',1);ring(t=>[M[0],M[1]+Math.cos(t)*R,M[2]+Math.sin(t)*R],'#7a4fb0',1);ring(t=>[M[0]+Math.cos(t)*R,M[1]+Math.sin(t)*R,M[2]],'#b47cf0',v.z>1.5?2:1);if(R0>R*1.04){x.fillStyle='#5c4088';for(let i=0;i<90;i+=2){const t=i/90*6.28319;seg([M[0]+Math.cos(t)*R0,M[1],M[2]+Math.sin(t)*R0],[M[0]+Math.cos(t+.07)*R0,M[1],M[2]+Math.sin(t+.07)*R0],1,1)}}
  const big=v.z>=1.5?1:0,info=systems.map(s=>{const p=proj(at3(s)),f=proj([s.x,s.y,M[2]]);return{s,p:[Math.round(p[0]+w/2),Math.round(p[1]+h/2)],f:[Math.round(f[0]+w/2),Math.round(f[1]+h/2)],d:p[2],r:clamp(Math.round((2.6+big)*p[3]),2,6),ly:starDist(S.sys,s.id),mis:S.missions.some(m=>allPlaces[m.to].sys===s.id)}}).sort((a,b)=>b.d-a.d);
  // pionowe linie od gwiazd do siatki, poprzeczka na końcu
  for(const{s,p,f,ly}of info){if(s===me)continue;x.fillStyle=s===sel?'#c0c8dc':ly<=R?'#3a4fa8':'#24306c';const n=Math.max(1,Math.abs(f[1]-p[1]));for(let i=0;i<=n;i++)dot(p[0]+(f[0]-p[0])*i/n,p[1]+(f[1]-p[1])*i/n);x.fillRect(f[0]-1,f[1],3,1)}
  if(sel!==me){x.fillStyle=starDist(S.sys,sel.id)<=R?'#ffffff':'#ff6242';seg(M,at3(sel),4,big?2:1)}
  // w zasięgu skoku pełna gwiazda, poza zasięgiem pusty krążek; plus: znane planety, kwadracik: układ odwiedzony
  for(const{s,p:[X,Y],r,ly,mis}of info){disc(x,X,Y,r+1,'#050818');disc(x,X,Y,r,`rgb(${s.bodies[0].col})`);if(ly>R)disc(x,X,Y,r-1,'#050818');else if(r>2){x.fillStyle='#ffffffb0';x.fillRect(X-1,Y-r+1,r>3?2:1,1)}
    x.fillStyle='#f0f4ff';if(planets(s)){x.fillRect(X-r-6,Y-r-3,3,1);x.fillRect(X-r-5,Y-r-4,1,3)}if(S.systems.includes(s.id))x.fillRect(X-r-5,Y+r+2,2,2);zoneRing(x,X,Y,r+3,Law.ZONE[s.zone][ly>R?'dim':'col']);
    if(s===sel)corners(x,X,Y,r+7,'#ffffff');if(mis){x.fillStyle='#ff8ae0';x.fillRect(X+r+4,Y-r-5,3,3)}}
  const box=info.map(o=>[o.p[0]-o.r-3,o.p[1]-o.r-3,o.p[0]+o.r+4,o.p[1]+o.r+4,o.s]),hot=o=>(o.s===sel)*4+(o.s===me)*3+o.mis*2;info.sort((a,b)=>hot(b)-hot(a)||a.ly-b.ly);
  for(const{s,p:[X,Y],r,ly,mis}of info){const must=s===me||s===sel||mis,near=ly<=R;if(!must&&(!mapOpt.lab||!near&&v.z<1.35)||X<-9||Y<-9||X>w+9||Y>h+9)continue;const l=[[s.id==='sol'?'Słońce':s.name.replace('Gwiazda ',''),s===me?'#ff8a4c':s===sel?'#ffffff':Law.ZONE[s.zone][near?'col':'dim']]];if(s===sel||s===me){const q=Law.repOf(S,s.id);l.push([s.zone+(q?' '+Law.signed(q):''),Law.ZONE[s.zone].col])}if(v.z>=2.4&&s!==me)l.push([num(ly)+' lś','#6f86b8']);putName(x,box,s,X,Y,r+(s===sel?10:6),l,must,w+v.off*2,h)}
  if(only)return;const s=sel,ly=starDist(S.sys,s.id),b=noJump(s.id),n=planets(s);
  $('tgt').innerHTML=`<p>${s===me?'Tu jesteś':'Cel skoku'}: <b class="st">${s.name}</b><span>${cap(s.bodies[0].info)}${s===me?'':', '+num(ly)+' roku świetlnego'}</span><span>${s.id==='sol'?'Osiem planet':n?'Potwierdzone planety: '+n:'Bez potwierdzonych planet'}.</span><span>${zone(s.id)}</span>${s===me?'':`<span class="${b?'bad':'lo'}">${b||'W zasięgu, '+Math.ceil(Fl.jumpFuel(S,ly)*100)+'% paliwa, '+days(ly)}</span>`}</p>`+(s===me?'':`<button class="go" id="jumpGo" data-jump="${s.id}"${b?' disabled':''}>Skocz</button>`)}
const days=ly=>num(Fl.jumpDays(S,ly))+' dnia';
const planets=s=>s.bodies.filter(b=>!['star','station','roj'].includes(b.kind)).length;
const starInfo=s=>{const ly=starDist(S.sys,s.id),b=noJump(s.id),pl=Object.values(allPlaces).filter(p=>p.sys===s.id);
  return`<p>${cap(s.bodies[0].info)}, ${num(ly)} roku świetlnego stąd${s.id==='sol'?'':', od Słońca '+num(s.ly)}. ${s.note?cap(s.note)+'. ':''}</p><p>${zone(s.id,1)}</p><p class="row"><button class="go" data-jump="${s.id}"${b?' disabled':''}>Skocz${b?'':` (${Math.ceil(Fl.jumpFuel(S,ly)*100)}% paliwa, ${days(ly)})`}</button></p>${b?`<p class="bad">${b}</p>`:''}`+
    (s.id==='sol'?'':'<h3>Gwiazdy i potwierdzone planety</h3><p>'+s.bodies.filter(b=>b.kind==='star').map(b=>b.name+' ('+b.info+')').join(', ')+'.</p>'+(planets(s)?'<ul class="plain">'+s.bodies.filter(b=>!['star','station','roj'].includes(b.kind)).map(b=>`<li><div><b>${b.name}</b><span>${b.info}</span></div></li>`).join('')+'</ul>':'<p>Bez potwierdzonych planet. Porty są na stacjach.</p>'))+
    '<h3>Porty i stacje</h3><ul class="plain">'+pl.map(p=>`<li><div><b>${p.name}</b><span>${p.where}, ${econName[p.kind]}. ${offers(p)}</span></div></li>`).join('')+'</ul>'};
// Galaktyka: rysunek poglądowy z czterema ramionami, prawdziwe są skala i położenie Słońca oraz podpisanych obiektów
const GAL=[{ly:1.1e5,c:[0,0],t:'Droga Mleczna, 110 tysięcy lat świetlnych w pionie'},{ly:3e4,c:[0,-21500],t:'Nasza okolica Galaktyki, 30 tysięcy lat świetlnych w pionie'},{ly:4e3,c:[0,-26670],t:'Okolica Słońca, 4 tysiące lat świetlnych w pionie'}],SEE=[['Plejady',444,166.6],['Mgławica Oriona',1344,209],['Mgławica Krab',6500,184.6]];let galPic=null;
function galaxy(w,h,G){const k=G.lv+'/'+w+'/'+h;if(galPic&&galPic.k===k)return galPic.c;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),I=x.createImageData(w,h),D=I.data,P=['050818','0a1030','121d4a','1f3272','30509c','5f82c4','a9bfe8','f4f0e4'].map(q=>[0,2,4].map(i=>parseInt(q.slice(i,i+2),16))),B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],s=G.ly/h;let q=11;const rnd=()=>(q=q*48271%2147483647)/2147483647,T=1/Math.tan(12.5*Math.PI/180);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=G.c[0]+(i-w/2)*s,Y=G.c[1]-(j-h/2)*s,r=Math.hypot(X,Y)+1,a=Math.atan2(Y,X),wob=Math.sin(X/2900+Math.sin(Y/2100)*1.7)*.22+Math.sin(X/700+Y/900)*.12,ph=a-Math.log(r/9000)*T+wob,arm=Math.pow(.5+.5*Math.cos(2*ph),2.2)*.7+Math.pow(.5+.5*Math.cos(4*ph+1),3)*.45,u=X*.45+Y*.89,o=-X*.89+Y*.45,bar=Math.exp(-(u*u/7e7+o*o/1.6e7));
    let b=bar*1.1+Math.exp(-r*r/4.5e7)*.6+Math.exp(-r/29000)*(.17+arm*1.05)*(r<3500?r/3500:1);if(r>42000)b*=Math.max(0,1-(r-42000)/12000);const L=Math.round(clamp(b*6.4+(B[(j&3)*4+(i&3)]/16-.5)*.95,0,7));let m=P[L];if(rnd()<.004+b*.035)m=rnd()<.3?[242,246,255]:P[Math.min(7,L+2)];const n=(j*w+i)*4;D[n]=m[0];D[n+1]=m[1];D[n+2]=m[2];D[n+3]=255}
  x.putImageData(I,0,0);galPic={k,c};return c}
function drawGal(){const v=MV.gal,c=sizeMap(v),x=c.getContext('2d'),w=v.W,h=v.H,G={...GAL[v.lv],lv:v.lv},s=G.ly/h,P=(X,Y)=>[Math.round(w/2+(X-G.c[0])/s),Math.round(h/2-(Y-G.c[1])/s)];x.drawImage(galaxy(w,h,G),0,0);
  const[X,Y]=P(0,-26670),tag=(n,a,b,col)=>{x.fillStyle='#050818c0';x.fillRect(a-2,b-10,Hud.width(n,'j')+4,13);Hud.text(x,n,a,b,col,'j')},mark=(n,p,col)=>{if(p[0]<0||p[1]<0||p[0]>w||p[1]>h)return;x.fillStyle=col;x.fillRect(p[0]-1,p[1]-1,3,3);tag(n,p[0]+6,p[1]+4,col)};
  if(v.lv===2){x.fillStyle='#5ab4f0';for(let i=0;i<90;i++)x.fillRect(Math.round(X+Math.cos(i*.0698)*9),Math.round(Y+Math.sin(i*.0698)*9),1,1);tag('tu jest mapa gwiazd',X+14,Y-6,'#8cd0ff')}
  x.strokeStyle='#ff8a4c';x.strokeRect(X-3.5,Y-3.5,7,7);tag('Słońce',X-Hud.width('Słońce','j')-13,Y+4,'#ff8a4c');
  if(v.lv<2)mark('Centrum Galaktyki',P(0,0),'#f0f4ff');if(v.lv)for(const[n,d,l]of SEE)if(d/s>16){const a=l*Math.PI/180;mark(n,P(-d*Math.sin(a),-26670+d*Math.cos(a)),'#a8f0c0')}
  $('mvh').textContent=G.t;$('tgt').innerHTML=''}
const left=m=>{const d=m.end-S.t;return d<0?'po terminie':'zostało '+Hud.dur(d)};
const job=(m,own)=>{const[t,d]=Ms.text(m),here=allPlaces[m.to].sys===S.sys;return`<li class="job"><div><b>${t}</b><span>${d}</span>${m.up?`<span class="lo">Reputacja ${Law.signed(m.up)} (${sysById[m.us].name})</span>`:''}<span>${own?left(m):'termin: '+Hud.dur(m.end-S.t)}${m.dead?'. Wykonane, odbierz nagrodę w dowolnym porcie.':''}</span></div><strong>${m.kr.toLocaleString('pl-PL')} kr</strong><div class="bt">${own?`<button data-job="go" data-id="${m.id}">${here?'Ustaw cel':'Pokaż układ'}</button><button data-job="drop" data-id="${m.id}">Porzuć</button>`:`<button data-job="take" data-id="${m.id}">Przyjmij</button>`}</div></li>`};
const esc=t=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const mineJobs=t=>S.missions.length?'<ul>'+S.missions.map(m=>job(m,true)).join('')+'</ul>':'<p>'+t+'</p>';
function drawLog(){$('list').innerHTML='<h3>Moje zlecenia</h3>'+mineJobs('Nie masz zleceń. Szukaj ich w portach.');
  $('side').innerHTML=`<h3>Pilot</h3><div class="who"><canvas id="lPilot" role="img" aria-label="Portret pilota"></canvas><div><b>${esc(Pi.label(Pi.pilotOf(S)))}</b><button data-a="pilot">Zmień pilota</button></div></div><p>Ranga: ${Ms.title(Ms.RANK,S.rep)} (${S.rep})<br>W walce: ${Ms.title(Ms.COMBAT,S.kills)} (${S.kills})<br>Statek: ${S.name?`„${esc(S.name)}”, `:''}${Sh.cls(S).name}, ${Sh.cls(S).role}<br>Zysk z handlu: ${Hud.money(Math.max(0,S.eco.profit))}</p><h3>Reputacja w układach</h3><p>${[S.sys,...Object.keys(S.law||{}).filter(k=>k!==S.sys)].map(k=>`<b class="z${Law.zoneOf(k)}">${Law.zoneOf(k)}</b> ${sysById[k].name}: ${Law.signed(Law.repOf(S,k))}, ${Law.status(Law.repOf(S,k))}`).join('<br>')}</p><h3>Kronika</h3><ul class="plain goals">`+Ms.GOALS.map(g=>`<li class="${S.done['g_'+g[0]]?'ok':''}"><div><b>${g[1]}</b><span>${g[2]}</span></div></li>`).join('')+'</ul>';Pi.draw($('lPilot'),Pi.pilotOf(S));lockPilot()}
const HINT={sys:'Kliknij planetę, aby wybrać cel. Przeciągnij, aby obrócić.',stars:'Kliknij gwiazdę, aby wybrać cel. Przeciągnij, aby obrócić.'},LEG={sys:'<b class="tr">Zielony</b>: stacja handlowa. Pomarańczowy: port bez handlu. Żółty: złoże',stars:'<b class="zHS">HS</b> policja wszędzie, <b class="zLS">LS</b> przy stacjach, <b class="zNS">NS</b> bez policji. Pełne: w zasięgu skoku. Plus: planety. Różowy znak: cel zlecenia',gal:'Ramiona narysowane poglądowo'};
function mapView(){const pic=mapTab==='sys'||mapTab==='stars'||mapTab==='gal';for(const b of document.querySelectorAll('[data-maptab]'))b.setAttribute('aria-pressed',b.dataset.maptab===mapTab);for(const b of document.querySelectorAll('#mapBtns [data-on]'))b.hidden=!b.dataset.on.split(' ').includes(mapTab);
  if(mapTab!=='stars')$('starFind').hidden=true;$('orr').hidden=$('tgt').hidden=$('mapLeg').hidden=!pic;$('panel').hidden=pic;$('side').hidden=mapTab!=='log';$('panel').classList.toggle('two',mapTab==='log');$('seen').textContent='';$('mvh').textContent=mapTab==='sys'&&away()?`Podgląd. Dotknij obiektu, aby zobaczyć opis.`:Hud.hint(HINT[mapTab]||'');$('mZone').hidden=mapTab!=='stars';$('mapLeg').innerHTML=LEG[mapTab]||'';$('mDate').textContent=$('date').textContent;
  $('mapName').textContent=mapTab==='sys'?sysName(sysById[away()||S.sys]):mapTab==='stars'?'Mapa gwiazd':mapTab==='gal'?'Galaktyka':mapTab==='info'?sysName(sysById[starSel||S.sys]):'Zlecenia i kronika';starBtns();
  if(mapTab==='sys')drawSys();else if(mapTab==='stars')drawStars();else if(mapTab==='gal')drawGal();else if(mapTab==='info')drawInfo();else drawLog()}
function drawMap(){mapView()}

// ---- rynek ----
const pc=v=>Math.round(v*100)+'%',names=l=>l.slice(0,3).map(g=>g.name.toLowerCase()).join(', ');
const kr=v=>v>=100?Math.round(v).toLocaleString('pl-PL'):v.toFixed(1).replace('.',',');
const paid=k=>{const d=Math.round(S.eco.kr-k);return d>0?'Dostajesz '+Hud.money(d)+'.':d<0?'Zapłacono '+Hud.money(-d)+'.':''};
function deal(k,g,n){let r=0,s='';
  if(k==='buy'){const kr0=S.eco.kr;r=Tr.buy(S,g,n);if(r){const G=Tr.good[g],to=S.target,se=to!==S.at&&S.eco.seen[to],h=S.eco.cargo[g],z=se&&se.p[g]?Math.round(Tr.lotGain(G,h,se.p[g],S.eco.paid[g])):null;s=r>1?'Kupiono '+r+' t, średnio po '+Hud.money(Math.round((kr0-S.eco.kr)/r))+'.':'Kupiono 1 t.';if(z!==null)s+=' '+G.name+', '+h+' t: w celu ok. '+Hud.money(Math.abs(z))+(z<0?' straty.':' zysku.')}else s=!Tr.carries(S,g)?'Do zwierząt potrzebne jest podtrzymywanie życia ze stoczni.':Tr.used(S)>=S.eco.hold?'Ładownia jest pełna.':Tr.stock(S,S.at,Tr.good[g])<1?'Towar się skończył.':'Za mało pieniędzy.'}
  if(k==='sell')r=Tr.sell(S,g,n);
  if(k==='fuel'){r=Tr.refuel(S);if(!r)s='Nie ma za co tankować.'}
  if(k==='loan'){Tr.borrow(S);r=1}
  if(k==='fit'||k==='unfit'||k==='drive'||k==='armor'||k==='cap'||k==='trade'){const kr0=S.eco.kr,[ta,tb]=(g||'').split(':');s=k==='trade'?Sh.trade(S,ta,tb):k==='fit'?Sh.fit(S,g):k==='unfit'?Sh.unfit(S,g):k==='armor'?Sh.setArmor(S,g):k==='cap'?Sh.setCap(S,g):Sh.setDrive(S,g);r=s?0:1;if(r)s=k==='trade'?'Zamiana gotowa. Zamontowano: '+Sh.GEAR[tb].name.toLowerCase()+', oddano: '+Sh.GEAR[ta].name.toLowerCase()+'.':k==='armor'&&g==='brak'?'Sprzedano pancerz.':k==='cap'?g==='brak'?'Sprzedano kondensator, zostaje seryjny.':'Zamontowano: kondensator '+Sh.KOND[g].name.toLowerCase()+'.':(k==='unfit'?'Sprzedano: ':'Zamontowano: ')+(k==='armor'?'pancerz '+Sh.ARMOR[g].name.toLowerCase():k==='drive'?'napęd '+Sh.DRIVE[g].name.toLowerCase():Sh.GEAR[g].name.toLowerCase())+'.';if(r)s+=' '+paid(kr0)}
  if(k==='stow'||k==='strip'||k==='mount'||k==='dump'){const kr0=S.eco.kr,N=Sh.part(S,g).name.toLowerCase();s=Sh[k](S,g,n);r=s?0:1;if(r)s=({stow:'Kupiono do ładowni: ',strip:'Zdjęto do ładowni: ',mount:'Zamontowano z ładowni: ',dump:'Sprzedano z ładowni: '})[k]+N+'. '+paid(kr0)}
  if(k==='fix'){r=Sh.repairPart(S,g);s=r?({hull:'Kadłub',armor:'Pancerz',naped:'Napęd',kond:'Kondensator'})[g]+' naprawiony do '+pc(S[g])+'. Zapłacono '+Hud.money(Math.ceil(r))+'.':'Za mało pieniędzy.'}
  if(k==='gun'){const o=S.guns[n],kr0=S.eco.kr;s=Sh.setGun(S,n,g||null);r=s?0:1;if(r)s=g?'Gniazdo '+(n+1)+': '+Sh.WPN[g].name.toLowerCase()+(Sh.WPN[g].ammo?', z pełnym magazynkiem.':'.'):'Sprzedano: '+Sh.WPN[o].name.toLowerCase()+'.';if(r)s+=' '+paid(kr0)}
  if(k==='ammo'){r=Sh.buyAmmo(S,g)?1:0;if(!r)s='Nie można kupić amunicji.'}
  if(k==='ship'||k==='keep'){const kr0=S.eco.kr,o=Sh.cls(S).name;s=k==='keep'?Hg.buyKeep(S,g):Sh.buyShip(S,g,Tr.used(S));r=s?0:1;if(r){s='Nowy statek: '+Sh.cls(S).name+'. '+(k==='keep'?o+' czeka w hangarze. ':o+' oddany w rozliczeniu. ')+paid(kr0);Yd.look(S.ship)}}
  if(k==='board'){const x=Hg.swap(S,g);s=x.e;r=s?0:1;if(r){s='Przesiadka na statek '+Sh.cls(S).name+'. Poprzedni stoi w hangarze.'+(x.out.length?' Brakuje slotu, do ładowni trafia: '+x.out.join(', ')+'.':'');Yd.look(S.ship)}}
  if(k==='hsell'){const kr0=S.eco.kr,h=Hg.find(S,g);s=Hg.sell(S,g);r=s?0:1;if(r)s='Sprzedano statek '+Sh.classes[h.ship].name+'. '+paid(kr0)}
  if(k==='call'){const kr0=S.eco.kr;s=Hg.call(S,g);r=s?0:1;if(r){const h=Hg.find(S,g);s=Sh.classes[h.ship].name+' jest w drodze, dotrze za '+Hud.dur(h.due-S.t)+'. '+paid(kr0)}}
  if(k==='wait'){const h=Hg.find(S,g),d=h?h.due-S.t:0;if(d>0){S.t=h.due;En.cruise(S,d);S.ref=null;Tr.look(S);s=landed(Hg.arrivals(S));r=1}}
  hAsk='';
  $('mkMsg').textContent=s;$('mkMsg').className=r?'good':'bad';sound.beep(r?(k==='sell'?880:620):180,.06);drawMarket();save()}
function drawMarket(){const p=S.at;if(!p)return;const T=Tr.sells(p);if(!T&&mkTab==='market')mkTab='jobs';document.querySelector('[data-mktab=market]').hidden=!T;const e=S.eco,to=S.target,seen=e.seen[to],u=Tr.used(S),far=to!==p;
  $('mkName').textContent=byId[p].name;$('mkKr').textContent=Hud.money(e.kr);$('mkHold').textContent=u+' z '+e.hold+' t';$('mkHold').className=u>e.hold?'bad':'';$('mkFuel').textContent=pc(S.fuel)+(S.tank>1?' z '+pc(S.tank):'');
  const sel=$('mkTo');sel.replaceChildren(...Tr.places.filter(x=>x.id!==p).map(x=>new Option(x.name+' ('+where(x)+(allPlaces[x.id].trade?', handel':'')+')',x.id,false,x.id===to)));if(!Tr.places.some(x=>x.id===to&&x.id!==p)){sel.prepend(new Option('wybierz port','',true,true))}
  const need=far?Fl.needFuel(S,to):0;$('mkNeed').textContent=!far||!Tr.places.some(x=>x.id===to)?'Wybierz cel, żeby porównać ceny.':'Lot zużyje ok. '+(need<.01?'1%':pc(need))+' paliwa. '+(!Tr.sells(to)?'Tam nie ma handlu.':seen?'Ceny z '+Hud.dur(Math.max(60,S.t-seen.t))+' temu.':'Nie znasz tam cen. Szukają: '+names(Tr.importsOf(to))+'.');
  $('mkNeed').className=need>S.fuel?'bad':'';
  if(T)$('goods').innerHTML=Tr.shelf.map(g=>{const no=!Tr.carries(S,g.id),b=Tr.buyPrice(S,p,g),s=Tr.sellPrice(S,p,g),st=Tr.stock(S,p,g),h=e.cargo[g.id]||0,q=b/g.base,there=far&&seen&&seen.p[g.id],gain=there?there-b:0;
    const tag=q<.8?'<em class="lo">tanio</em>':q>1.25?'<em class="hi">drogo</em>':'';
    return`<li class="${h?'have':''}"><i class="ic" style="background-position:${-g.i*28*1.5}px 0"></i><div class="nm"><b>${g.name}</b><span>${no?'wymaga podtrzymywania życia':tag+'zapas '+st+' t'}</span></div><div class="pr"><b>${kr(b)}</b><span>skup ${kr(s)}</span></div><div class="to"><b class="${there?(gain>0?'lo':'hi'):''}">${there?(gain>0?'+':'−')+kr(Math.abs(gain)):'?'}</b><span>w celu</span></div><div class="ow"><b>${h?h+' t':'−'}</b><span>${h?'po '+kr(e.paid[g.id]||0):'masz'}</span></div><div class="bt"><button data-m="buy" data-g="${g.id}" data-n="1" aria-label="Kup 1 t: ${g.name}"${no||st<1||b>e.kr||u>=e.hold?' disabled':''}>Kup</button><button data-m="buy" data-g="${g.id}" data-n="999" aria-label="Kup ile się da: ${g.name}"${no||st<1||b>e.kr||u>=e.hold?' disabled':''}>Max</button><button data-m="sell" data-g="${g.id}" data-n="1" aria-label="Sprzedaj 1 t: ${g.name}"${h?'':' disabled'}>Sprzedaj</button><button data-m="sell" data-g="${g.id}" data-n="999" aria-label="Sprzedaj wszystko: ${g.name}"${h?'':' disabled'}>Całość</button></div></li>`}).join('');
  for(const b of document.querySelectorAll('[data-mktab]'))b.setAttribute('aria-pressed',b.dataset.mktab===mkTab);$('tMarket').hidden=mkTab!=='market';$('tJobs').hidden=mkTab!=='jobs';$('tMine').hidden=mkTab!=='mine';$('tYard').hidden=mkTab!=='yard';$('tHangar').hidden=mkTab!=='hangar';{const n=Hg.all(S).filter(h=>h.at===p).length;$('mkHangar').textContent='Hangar'+(n?' ('+n+')':'')}if(mkTab==='hangar')drawHangar();
  const f=(S.tank-S.fuel)*100*Tr.fuelCost(S);$('mkHull').textContent=pc(S.hull)+(S.armor<.995?', pancerz '+pc(S.armor):'')+(S.naped<.995?', napęd '+pc(S.naped):'')+(S.kond<.995?', kondensator '+pc(S.kond):'');
  $('service').innerHTML=(Tr.canBorrow(S)?'<button data-m="loan">Zatankuj do 25% na koszt portu</button>':'')+`<button data-m="fuel"${f<.5||e.kr<1?' disabled':''}>${f<.5?'Zbiornik pełny':'Tankuj: '+Hud.money(Math.ceil(Math.min(f,e.kr)))}</button>`+['hull','armor','naped','kond'].map(k=>{const c=Sh.fixCost(S,k),part=c>e.kr&&e.kr>=1;return c>0?`<button data-m="fix" data-g="${k}"${e.kr<1?' disabled':''}>Napraw ${({hull:'kadłub',armor:'pancerz',naped:'napęd',kond:'kondensator'})[k]}${part?' do '+pc(Sh.fixTo(S,k)):''}: ${Hud.money(part?Math.floor(e.kr):c)}${part?' (całość '+Hud.money(c)+')':''}</button>`:''}).join('');
  if(mkTab==='jobs'){const L=Ms.board(S,p,reach);$('tJobs').innerHTML='<h3>Do wzięcia w tym porcie</h3>'+shopHint()+(L.length?'<ul>'+L.map(m=>job(m,false)).join('')+'</ul>':'<p>Dziś brak nowych ofert. Zajrzyj za dwa dni.</p>')}if(mkTab==='mine')$('tMine').innerHTML='<h3>Moje zlecenia: '+S.missions.length+' z 8</h3>'+mineJobs('Nie masz przyjętych zleceń. Wybierz coś w zakładce Oferty.');$('mkMine').textContent='Moje zlecenia'+(S.missions.length?' ('+S.missions.length+')':'')
  $('market').classList.toggle('yard',mkTab==='yard');if(mkTab==='yard')Yd.draw($('tYard'),S)}
// skąd wziąć towar, skoro tu nie ma rynku: najbliższa stacja handlowa w układzie
const shopHint=()=>{if(Tr.sells(S.at))return'';const l=Tr.places.filter(p=>Tr.sells(p.id)).map(p=>[len(sub(Fl.targetPos(S,p.id),S.r)),p]).sort((a,b)=>a[0]-b[0]),p=l[0]&&l[0][1];return p?`<p class="shop">Towary kupisz i sprzedasz na stacji handlowej ${p.name} (${where(p)}, ${Hud.dist(l[0][0])}). <button data-shop="${p.id}">${S.target===p.id?'Cel ustawiony':'Ustaw cel'}</button></p>`:''};
document.addEventListener('click',e=>{const b=e.target.closest('[data-shop]');if(b){setTarget(b.dataset.shop);drawMarket()}});
// ---- hangar ----
let hAsk='';
const landed=l=>l.length?'Dostarczono: '+l.map(h=>Sh.classes[h.ship].name+' ('+allPlaces[h.at].name+')').join(', ')+'.':'';
const hBtn=(m,id,t,no,warn)=>{const q=m+id;return`<button ${warn&&hAsk!==q?`data-hq="${q}"`:`data-m="${m}" data-g="${id}"`} class="${warn&&hAsk===q?'sure':''}"${no?' disabled':''}>${warn&&hAsk===q?warn:t}</button>`};
function hRow(h,act,note,own){const V=own?S:Hg.view(S,h),c=Sh.classes[h.ship],hurt=[['hull','kadłub'],['armor','pancerz'],['naped','napęd'],['kond','kondensator']].filter(([k])=>Sh.shape(V,k)<.995).map(([k,n])=>n+' '+pc(V[k])),g=Object.entries(V.guns.filter(Boolean).reduce((a,w)=>(a[w]=(a[w]||0)+1,a),{})).map(([w,n])=>Sh.WPN[w].name.toLowerCase()+(n>1?' ×'+n:''));
  return`<li class="${own?'own':''}"><i class="shot" style="background-position:0 ${-Sh.forSale.indexOf(h.ship)*42}px"></i><div class="hn"><b>${c.name}${h.name?', „'+esc(h.name)+'”':''}</b><span>${c.role}, udźwig ${c.cap} t, ${V.eq.n==='i'?'bez skoków':'skok do '+Sh.rangeEmpty(V).toFixed(1).replace('.',',')+' lś'}, paliwo ${pc(V.fuel)}</span><span>${g.length?'Broń: '+g.join(', '):'Bez broni'}. ${hurt.length?'<em class="bad">Uszkodzenia: '+hurt.join(', ')+'</em>':'Bez uszkodzeń.'}</span>${note?`<span class="${note[1]}">${note[0]}</span>`:''}</div>${act?`<div class="ac">${act}</div>`:''}</li>`}
function drawHangar(){const L=Hg.all(S),at=L.filter(h=>Hg.here(S,h)),go=L.filter(h=>Hg.moving(S,h)),far=L.filter(h=>!at.includes(h)&&!go.includes(h)),ly=x=>x.toFixed(1).replace('.',','),spot=h=>{const p=allPlaces[h.at];return p.name+', '+(p.sys===S.sys?where(p):sysName(sysById[p.sys]))};let t='<h3>Lecisz teraz</h3><ul>'+hRow(S,'','',1)+'</ul><h3>W tym hangarze: '+at.length+'</h3>';
  t+=at.length?'<ul>'+at.map(h=>{const no=Hg.noBoard(S,h.id),v=Hud.money(Hg.worth(S,h));return hRow(h,hBtn('board',h.id,'Przesiądź się',no)+hBtn('hsell',h.id,'Sprzedaj: +'+v,'','Potwierdź: +'+v),no?[no,'bad']:null)}).join('')+'</ul>':'<p>Pusto. Gdy kupisz nowy statek w Stoczni, możesz zostawić tu obecny. Postój jest darmowy, a broń, wyposażenie i malowanie zostają na statku.</p>';
  if(go.length)t+='<h3>W drodze</h3><ul>'+go.map(h=>{const late=S.missions.some(m=>m.end>S.t&&m.end<h.due),here=h.at===S.at;return hRow(h,here?hBtn('wait',h.id,'Poczekaj na dostawę','',late?'Zlecenie przepadnie, czekam':''):'',[(here?'Dotrze tutaj za ':'Leci do: '+spot(h)+'. Dotrze za ')+Hud.dur(h.due-S.t)+'.'+(here&&late?' Termin jednego ze zleceń minie wcześniej.':''),'sun'])}).join('')+'</ul>';
  if(far.length)t+='<h3>W innych portach</h3><p>Dostawa jest płatna. Im dalej stoi statek, tym więcej kosztuje i dłużej trwa.</p><ul>'+far.map(h=>[h,Hg.offer(S,h)]).sort((a,b)=>a[1].ly-b[1].ly).map(([h,o])=>{const no=S.eco.kr<o.kr;return hRow(h,hBtn('call',h.id,'Przywołaj: '+Hud.money(o.kr),no,'Potwierdź: '+Hud.money(o.kr)),['Stoi: '+spot(h)+(o.ly?' ('+ly(o.ly)+' lś)':'')+'. Dostawa: '+Hud.dur(o.s)+'.'+(no?' Za mało pieniędzy.':''),no?'bad':'sun'])}).join('')+'</ul>';
  $('tHangar').innerHTML=t}
$('tHangar').addEventListener('click',e=>{const b=e.target.closest('[data-hq]');if(b){hAsk=b.dataset.hq;sound.beep(620,.05);drawMarket();const q=$('tHangar').querySelector('.sure');if(q)q.focus({preventScroll:true})}});
let mkTab='market';Yd.init({say:t=>{$('mkMsg').textContent=t;$('mkMsg').className='bad'},save:()=>save(),beep:Au.beep,market:()=>drawMarket()});
document.addEventListener('click',e=>{const q=e.target.closest('[data-mktab],[data-maptab],[data-star],[data-jump],[data-job],[data-opt]');if(!q)return;const d=q.dataset;
  if(d.mktab){hAsk='';if(d.mktab==='yard')Yd.look(S.ship);mkTab=d.mktab;$('mkMsg').textContent='';drawMarket()}if(d.maptab){if(d.maptab==='info'&&mapTab==='sys')starSel=away()||S.sys;if(d.maptab==='sys'&&mapTab!=='sys')look=starSel;mapTab=d.maptab;$('panel').scrollTop=0;drawMap()}if(d.star){starSel=d.star;aim(d.star);drawMap();if('found'in d){$('starFind').hidden=true;starBtns();mapAct.sel()}else if(mapTab==='info')$('panel').scrollTop=0}
  if(d.jump){aim(d.jump);show('map',false);farTrip(false)}
  if(d.opt){Au.opt[d.opt]=!Au.opt[d.opt];Au.saveOpt();opts();if(d.opt==='big'||d.opt==='pit')resize()}
  if(d.job){let r='',ok='';const m=S.missions.find(x=>x.id===d.id);if(d.job==='take'){const o=Ms.board(S,S.at,reach).find(x=>x.id===d.id);if(o){r=Ms.accept(S,o);if(!r&&o.k!=='popyt'&&allPlaces[o.to].sys===S.sys)goal(o.to);sound.beep(r?180:760,.07);if(!r){const q=Ms.ready(S,o)?Ms.settle(S,o):[];ok=q.length?q.join(' '):o.k==='popyt'&&S.eco.cargo[o.g]>=o.n?'Przyjęto. Towar kupiony tutaj się nie liczy, trzeba go przywieźć.':'Przyjęto. Znajdziesz je w zakładce Moje zlecenia.'}}}
    if(d.job==='drop'&&m)Ms.drop(S,m.id);if(d.job==='go'&&m){if(allPlaces[m.to].sys===S.sys){goal(m.to);r='Cel lotu: '+allPlaces[m.to].name+'.'}else{starSel=allPlaces[m.to].sys;aim(starSel,m.to);mapTab='stars';show('map',true);return}}
    save();if(!$('market').hidden){$('mkMsg').textContent=r||ok;$('mkMsg').className=ok?'good':'bad';drawMarket()}else{drawMap();if(r)$('seen').textContent=r}}});
const opts=()=>{for(const b of document.querySelectorAll('[data-opt]'))b.setAttribute('aria-pressed',!!Au.opt[b.dataset.opt])};opts();let flash=0,hop=null;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
$('mkTo').onchange=e=>{if(e.target.value){goal(e.target.value);drawMarket()}};
$('mkGo').onclick=()=>{show('market',false);act.auto()};
function doTow(){let best=null,bd=1/0;for(const p of Tr.places){const d=len(sub(Fl.targetPos(S,p.id),S.r));if(d<bd){bd=d;best=p}}const c=Tr.towCost(S);Tr.tow(S);S.ap=null;S.event=null;S.t+=Math.sqrt(bd/50)*2;Fl.place(S,best.id);$('empty').hidden=true;say('Holownik dostarczył Cię: '+best.name+'. Koszt '+Hud.money(c)+'.'+arrived(best.id),Hud.INK.y,9);save()}
// przybycie do portu, także na holu: zlecenia, pensje załogi i nowe oferty
function arrived(id){if(S.dep!==id)S.eco.here=null;if(!S.visited.includes(id))S.visited.push(id);S.last=id;S.lastSys=S.sys;const q=Ms.arrive(S),w=Sh.payCrew(S);if(w>0)q.push('Pensje załogi: '+Hud.money(w)+'.');Tr.look(S);if(q.length)sound.beep(990,.18);return q.length?' '+q.join(' '):''}

const LOST='Za wroga zniszczonego przez policję nagrody nie ma.';
function fightEvents(){const f=S.fight;if(!f||!f.ev)return;const E=f.ev;f.ev=[];for(const e of new Set(E)){Au.fx(e);if(e==='trackoff'){sound.beep(420,.04);say('Śledzenie wyłączone.',Hud.INK.w,1.5)}if(e==='boss')say('List gończy wykonany! Odbierz nagrodę w dowolnym porcie.',Hud.INK.y,8);if(e.startsWith('hot:'))say(Sh.WPN[e.slice(4)].name+': przegrzanie.',Hud.INK.r,2);if(e.startsWith('empty:'))say(Sh.WPN[e.slice(6)].name+': brak amunicji.',Hud.INK.r,3);{const[a,k]=e.split(':'),n=k==='naped'?'napęd':'kondensator',N=k==='naped'?'Napęd':'Kondensator';if(a==='part'){sound.beep(200,.08);say('Trafienie uszkodziło '+n+': '+pc(S[k])+'.',Hud.INK.r,3)}if(a==='warm'){sound.beep(300,.1);say(N+' się grzeje. '+(k==='naped'?'Zmniejsz ciąg albo leć prosto.':'Wyłącz część sprzętu albo przerwij ogień.'),Hud.INK.y,4)}if(a==='burn'){sound.beep(180,.2);say(N+' przegrzany i traci stan!',Hud.INK.r,4)}}if(e.startsWith('nopow:')){sound.beep(240,.08);const k=e.slice(6);say('Brak energii: '+(Sh.WPN[k]||Sh.GEAR[k]).name.toLowerCase()+'. Wróci, gdy kondensator naładuje się do 15%.',Hud.INK.r,3)}if(e==='gunsoff')say('Broń jest wyłączona. Włącz ją ikoną przy żyrokompasie.',Hud.INK.r,3);if(e==='full')say('Kontener się nie zmieści.',Hud.INK.y,3);if(e==='orefull')say('Ładownia pełna. T: odlatujemy.',Hud.INK.y,5);if(e==='noscoop')say('Do zbierania gazu trzeba czerpaka ze stoczni.',Hud.INK.y,6);if(e==='puff'){sound.beep(880,.06);if(!f.puffs.length)say('Obłok wybrany do czysta. T: odlatujemy.',Hud.INK.g,8)}if(e==='bump')say('Zderzenie ze skałą!',Hud.INK.r,2);if(e==='ore')sound.beep(760,.05);if(e.startsWith('raid:'))say((f.puffs?'Piraci czaili się w obłoku: ':'Piraci zwabieni urobkiem: ')+e.slice(5)+'!',Hud.INK.r,6);if(e==='raidwon')say('Piraci pokonani. '+(f.lost?LOST+' ':'')+(f.puffs?'Można dalej zbierać gaz.':'Można dalej kopać.'),Hud.INK.g,f.lost?9:6);if(e==='nohook')say(f.rocks?'Urobek zbiera chwytak ładunku ze stoczni.':'Kontenery zbiera chwytak ładunku ze stoczni.',Hud.INK.y,4);if(e.startsWith('ecm:'))say(e==='ecm:0'?'Zakłócacz: brak rakiet w pobliżu.':'Zakłócacz: zniszczone rakiety: '+e.slice(4)+'.',Hud.INK.g,3);if(e==='locked'){sound.beep(200,.08);say('Broń zabezpieczona: to statek cywilny. Atak wymaga potwierdzenia.',Hud.INK.y,4)}if(e==='trap'){Au.fx('warn');say('To pułapka! Rzekomy cywil otwiera ogień.',Hud.INK.r,6)}if(e.startsWith('cops:')){Au.fx('warn');say(f.crime?'Policja na miejscu, statki: '+e.slice(5)+'. Walcz albo ucieknij na 8 km.':'Policja przyleciała na pomoc.',f.crime?Hud.INK.r:Hud.INK.g,6)}if(e.startsWith('rep:'))say('Reputacja '+Law.signed(+e.slice(4))+', teraz '+Law.signed(Law.repOf(S))+(Law.outlaw(S)?'. Jesteś wyjęty spod prawa.':'.'),Hud.INK.r,6);if(e==='notmine'&&Fight.foes(f).length)say(LOST,Hud.INK.y,5);if(e==='won')say(f.crime?'Przestrzeń czysta. '+(f.pods.some(p=>p.n)?'Zbierz łup albo naciśnij T.':'T: lecimy dalej.'):'Przestrzeń czysta. '+(f.kr?'Nagroda: '+Hud.money(f.kr)+'. ':'')+(f.lost?LOST+' ':'')+(f.pods.some(p=>p.n)?'Zbierz kontenery albo naciśnij T.':'T: lecimy dalej.'),Hud.INK.g,9);if(e.startsWith('pod:')){const[,g,n]=e.split(':');say('Podjęto: '+Tr.good[g].name.toLowerCase()+', '+n+' t.',Hud.INK.g,4);sound.beep(900,.06)}}}
let scp=false;
function events(){climbing();fightEvents();{const q=Fl.scooping(S);if(q&&!scp)say((byId[S.F].kind==='star'?'Kolektor':'Czerpak')+' pracuje: paliwa przybywa.',Hud.INK.g,6);scp=q}for(const g of Ms.goals(S)){say(g,Hud.INK.y,8);sound.beep(1040,.2);if(!Ms.goalsLeft(S))C.fin=1}
  if(C.fin&&!S.fight&&!S.event&&S.mode!=='dead'&&msg.t<5&&$('empty').hidden){C.fin=0;paused=true;$('fin').hidden=false;$('finOk').focus()} // zakończenie kroniki czeka na koniec walki
  const e=S.event;if(!e)return;S.event=null;const n=e.id&&byId[e.id]?byId[e.id].name:'';
  if(e.k==='fight'){C.mode='cockpit';if(!$('market').hidden||!$('map').hidden)show('map',false);say(e.boss?e.boss+' czekał na Ciebie. Do walki!':(e.hunt?'Łowcy nagród: ':'Zasadzka! Piraci: ')+e.n+'. '+(e.help?'Policja leci na pomoc. ':'')+(Fight.greedy(S).length&&Tr.used(S)>1?'K: oddaj część ładunku.':'')+(!C.tc&&Sh.arms(S).length>1?' 1-4: włącz lub wyłącz broń.':'')+(useful(0)?setHint(0):''),Hud.INK.r,8);Au.fx('warn');save()}
  if(e.k==='level')say('Wysokość '+Hud.dist(S.hold)+' osiągnięta.',Hud.INK.g,4);if(e.k==='unhold')say('Sterujesz wysokością ręcznie, docelowa wysokość wyłączona.',Hud.INK.w,3);
  if(e.k==='near'){sound.beep(700,.12);C.ask=0;msg={s:'',t:0}}if(e.k==='meet'){C.mode='cockpit';C.ask=0;msg={s:'',t:0}}
  if(e.k==='field'){C.mode='cockpit';if(!$('market').hidden||!$('map').hidden)show('map',false);if(S.fight&&S.fight.gas)say(n+'. '+(Sh.scoopRate(S)?'Przelatuj przez jasne skupiska, czerpak zbiera gaz. „Śledź” naprowadza statek. T: odlatujemy.':''+(Sh.owned(S,'czerpak')?'Czerpak jest wyłączony, włącz go ikoną.':'Do zbierania gazu trzeba czerpaka ze stoczni.')+' T: odlatujemy.'),Hud.INK.g,12);else say(n+'. '+(useful(1)&&!Sh.miner(S)?'Laser górniczy jest wyłączony.'+setHint(1):Sh.miner(S)?'Krusz skały laserem górniczym'+(Sh.on(S,'chwytak')?' i podlatuj po urobek.':'. Do zbierania urobku trzeba chwytaka.'):'Bez lasera górniczego przepadnie większość urobku'+(Sh.on(S,'chwytak')?'. Resztę zbierzesz, podlatując do niej.':', a reszty nie zbierzesz bez chwytaka.'))+' '+(C.tc?'Dotknij skały albo przycisku Skała':'Kliknij skałę albo naciśnij N')+', aby ją zaznaczyć. T: odlatujemy.',Hud.INK.g,12);sound.beep(620,.1)}
  if(e.k==='fieldempty')say(n+(byId[e.id].gas?': gaz wybrany. Zagęści się znowu za kilka dni.':': wszystkie skały rozbite. Nowe nadlecą za kilka dni.'),Hud.INK.y,9);
  if(e.k==='drilled'){say(e.how==='full'?'Ładownia pełna. Wiertnica schowana.':'Złoże wyczerpane. Odnowi się w kilka tygodni.',Hud.INK.g,9);sound.beep(880,.15);save()}
  if(e.k==='fightend'&&e.field){say(e.how==='out'?cap(byId[e.field].name)+' został z tyłu.':'Odlot. Wybierz cel: M lub N.',Hud.INK.g,6);C.mode='ext';save()}
  else if(e.k==='fightend'){say((e.how==='fled'?(e.crime?'Udało się uciec przed pościgiem.':'Udało się uciec.')+' ':'')+'Autopilot wraca na kurs.',Hud.INK.g,5);save()}
  if(e.k==='jump'){say(sysName(current.sys)+'. '+zoneSay(),Hud.INK.w,8)}
  if(e.k==='bay')say('Wieża przejęła stery i wprowadza statek do hangaru: '+byId[e.id].name+'.',Hud.INK.g,7);
  if(e.k==='land'||e.k==='dock'){const extra=e.id?arrived(e.id):'';say((e.k==='dock'?'Zadokowano: '+n+'.':e.site?byId[e.site].name+'.':n?'Wylądowano: '+n+'.':'Wylądowano w terenie, '+byId[S.F].name+'.')+extra+(e.id?Tr.sells(e.id)?' B: handel, zlecenia i stocznia.':' B: zlecenia i stocznia.':e.site?Sh.drills(S)?' B: zacznij wiercić.':' Do wiercenia trzeba wiertnicy ze stoczni.':''),Hud.INK.g,9);sound.beep(880);save()}
  if(e.k==='scooped'){say('Zbiornik pełny.',Hud.INK.g,6);S.warp=1;sound.beep(880)}
  if(e.k==='orbit'){say('Orbita osiągnięta: '+n+'. '+(Fl.scooping(S)?(byId[S.F].kind==='star'?'Kolektor tankuje.':'Czerpak tankuje.'):'Silniki wyłączone.'),Hud.INK.g,8);S.warp=1;sound.beep(660)}
  if(e.k==='warpdown')say('Blisko powierzchni, czas zwalnia.',Hud.INK.y,3);
  if(e.k==='empty'){$('empty').hidden=false;$('tow').textContent='Wezwij holownik: '+Hud.money(Tr.towCost(S));$('tow').focus();sound.beep(160,.4)}
  if(e.k==='crash'){Au.fx('boom');$('why').textContent=e.why;setTimeout(()=>{if(S.mode==='dead'){$('dead').hidden=false;$('again').focus()}},1300)}}
$('again').onclick=()=>{const o=S;S=Fl.newState();for(const k of['eco','tank','fuel','ship','eq','bag','bagi','sk','pay','guns','gun','armor','spent','rep','law','kills','trips','done','missions','taken','sets','fg','systems','visited','t','paints','name','ore','fields','dug','pilot','grid','hangar'])S[k]=o[k];S.seed=o.seed;S.last=allPlaces[o.last]?o.last:HOME;S.lastSys=S.sys=allPlaces[S.last].sys;show('map',false);if(S.sys!==o.sys){loadSystem(S.sys);Rn.buildSystem()}
  const pod=!!S.eq.kapsula,rep=S.rep;Tr.wreck(S,Sh.lossShare(S));Ms.wreckMissions(S);if(pod){S.rep=rep;S.eq={...S.eq};delete S.eq.kapsula}Sh.apply(S);Fl.place(S,S.last);S.target=byId[o.target]&&o.target!==S.last?o.target:Tr.places.find(p=>p.id!==S.last).id;$('dead').hidden=true;say((pod?'Kapsuła ocaliła Cię bez strat na koncie. ':'')+'Nowy statek czeka: '+byId[S.last].name+'. Ładunek przepadł, konto: '+Hud.money(S.eco.kr)+'.');save()};
$('finOk').onclick=()=>{$('fin').hidden=true;paused=false;save()};
$('go').onclick=()=>{sound.start();if(Sh.banned(S)){openPilot();piGo=1;return}show('title',false);if(S.fight&&Fight.foes(S.fight).length)say('Walka trwa. Wrogowie: '+Fight.foes(S.fight).length+'.',Hud.INK.r,6);if(S.mode==='landed'&&S.at===HOME)say(C.moved?MOVED:'B: zlecenia i stocznia. T: autopilot leci na stację handlową nad Ziemią.',Hud.INK.w,12);C.moved=0;convNote()};
function convNote(){if(C.conv){const L=C.conv.lost;say(L?'Statki mają teraz sloty. '+(L.length?'Nie zmieściły się w slotach: '+L.slice(0,3).join(', ')+(L.length>3?' i inne ('+(L.length-3)+')':'')+'. Leżą w ładowni, zobaczysz je w stoczni. ':'')+(C.conv.kr?'Zwrot za to, co wymieniono albo czego statek nie uniesie: '+Hud.money(C.conv.kr)+'.':''):'Nowe zasady: napęd, broń, wyposażenie i ładunek dzielą jeden udźwig. Dawne ulepszenia zamienione na wyposażenie.'+(C.conv.kr?' Zwrot: '+Hud.money(C.conv.kr)+'.':''),Hud.INK.y,16);C.conv=null;save()}else if(Sh.disarmed(S)&&!S.fight)say('Statek jest nieuzbrojony, a broń leży w ładowni. '+(Sh.openSlots(S,'b')>0?'Zamontujesz ją w stoczni.':'Zwolnij slot w stoczni, żeby ją zamontować.'),Hud.INK.y,12)};
$('new').onclick=()=>{stash();fresh();$('tSaves').hidden=false;$('go').textContent='Start';drawBar();openPilot()};

// edytor pilota: zmiany idą na kopię roboczą, do gry trafiają po „Gotowe”
let piD=null,piBack=null;
const card=()=>{gridBtn();const p=Pi.pilotOf(S);Pi.draw($('tPilot'),p);$('tName').textContent=Pi.label(p);lockPilot()};
let piGo=0;
// pilota zmienia się tylko w porcie (decyzja użytkownika 2026-12-27); złoże to nie port. Wyjątek: zapis z pilotem, któremu nie wolno latać tym statkiem
const crewPort=()=>!!S.at&&!S.site&&(S.mode==='landed'||S.mode==='docked')||Sh.banned(S);
function lockPilot(){const ok=crewPort();for(const b of document.querySelectorAll('[data-a=pilot]')){b.disabled=!ok;b.textContent=ok?'Zmień pilota':'Pilota zmienisz w porcie'}}
function openPilot(){piGo=0;if(!crewPort())return say('Pilota zmienisz w porcie.',Hud.INK.y);piBack=!$('title').hidden||Sh.banned(S)?'title':!$('map').hidden?'map':'';piD=Pi.pilotOf(S);show('pilot',true);$('pilot').scrollTop=0;fillPilot()}
function closePilot(){show('pilot',false);if(piBack)show(piBack,true)}
const barred=img=>Sh.banned({ship:S.ship,pilot:{img}});
function fillPilot(){$('pOk').disabled=barred(piD.img);$('pName').value=piD.name;$('pNick').value=piD.nick;Pi.draw($('pFace'),piD);
  $('pWho').textContent=Pi.byImg[piD.img].name;
  const k=Pi.byImg[piD.img].k;$('pParts').innerHTML=`<div class="tabs" role="group" aria-label="Typ pilota">${Pi.KIND.map(([n],i)=>`<button data-pt="${i}" aria-pressed="${i===k}"${barred(Pi.KIND[i][1][0][0])?' disabled':''}>${n}</button>`).join('')}</div>${Sh.black(S.ship)?`<p class="rac${barred(piD.img)?' bad':''}">${Sh.NOPIR}${barred(piD.img)?' Wybierz innego pilota, statek i sprzęt zostają.':''}</p>`:''}<p class="rac"><b>${Pi.KIND[k][0]}:</b> ${Sh.RACE[Pi.base(piD.img)[0]].info}</p><div class="gal" role="group" aria-label="Portret">${Pi.KIND[k][1].map(([id,n])=>`<button data-pp="${id}" aria-pressed="${id===Pi.base(piD.img)}" aria-label="${n}" title="${n}"><canvas></canvas></button>`).join('')}</div>${Pi.styles(piD.img).length>1?`<b class="stl">Fryzura i strój</b><div class="gal sty" role="group" aria-label="Fryzura i strój">${Pi.styles(piD.img).map((id,i)=>`<button data-ps="${id}" aria-pressed="${id===piD.img}" aria-label="Wersja ${i+1}" title="Wersja ${i+1}"><canvas></canvas></button>`).join('')}</div>`:''}<div class="dye">${Pi.DYE.filter(([f])=>Pi.hasDye(piD.img,f)).map(([f,n,,l])=>{n=Pi.dyeName(piD.img,f,n);return`<div role="group" aria-label="${n}: kolor"><b>${n}<i>${piD[f]===undefined?'oryginalny kolor':l[piD[f]][0]}</i></b><p><button class="org" data-pf="${f}" data-pv="" aria-pressed="${piD[f]===undefined}" aria-label="Oryginalny" title="Oryginalny"></button>${l.map(([t,c],i)=>`<button data-pf="${f}" data-pv="${i}" style="background:${c}" aria-pressed="${piD[f]===i}" aria-label="${t}" title="${t}"></button>`).join('')}</p></div>`}).join('')}</div>`;
  for(const b of $('pParts').querySelectorAll('[data-pp]'))Pi.draw(b.firstChild,{img:b.dataset.pp});
  for(const b of $('pParts').querySelectorAll('[data-ps]'))Pi.draw(b.firstChild,{...piD,img:b.dataset.ps})}
const undye=()=>{for(const[f]of Pi.DYE)delete piD[f]};
const typed=()=>{piD.name=$('pName').value;piD.nick=$('pNick').value};
$('pilot').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sound.start();const a=b.dataset.pi;typed();
  const t=b.dataset.pt,g=b.dataset.pp;if(b.dataset.pf){const f=b.dataset.pf,v=b.dataset.pv;if(v==='')delete piD[f];else piD[f]=+v;fillPilot();$('pParts').querySelector(`[data-pf=${f}][data-pv="${v}"]`).focus({preventScroll:true})}
  if(b.dataset.ps){piD.img=b.dataset.ps;fillPilot();$('pParts').querySelector(`[data-ps="${b.dataset.ps}"]`).focus({preventScroll:true})}
  if(t||g){undye();piD.img=g||Pi.KIND[t][1][0][0];fillPilot();$('pParts').querySelector(g?`[data-pp=${g}]`:`[data-pt="${t}"]`).focus({preventScroll:true})}
  if(a==='rnd'){undye();do Object.assign(piD,Pi.look(piD.img));while(barred(piD.img));fillPilot()}
  if(a==='nam'){Object.assign(piD,Pi.names(piD.img));fillPilot()}
  if(a==='no'){piGo=0;closePilot()}
  if(a==='ok'){S.pilot=Pi.clean(piD,1);const out=Sh.settle(S);Sh.apply(S);if(out.length)say('Brakuje slotu, do ładowni trafia: '+out.join(', ')+'.',Hud.INK.y,8);card();save();closePilot();if(piGo){piGo=0;$('go').click()}}});
$('pilot').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('input')){e.preventDefault();$('pOk').click()}});

// okno zapisów: 5 slotów i kopia gry sprzed wczytania albo nowej gry
let svFrom='',svAsk=0;
const played=()=>S.mode!=='landed'||S.at!==HOME||S.eco.kr!==1000||S.trips>0||Object.keys(S.done).length>0;
const stash=()=>S.mode==='dead'||!played()||Sv.put(Sv.COPY,pack());
const place=()=>{const o=byId[S.at||S.site],b=o||byId[S.F];return(o?o.name+(where(o)?', '+where(o):''):'W locie: '+(b.kind==='roj'?cap(b.name):b.name))+(S.sys==='sol'?'':', układ '+sysById[S.sys].name)};
const pack=()=>({...snap(),started:true,at:Date.now(),m:{p:Pi.label(Pi.pilotOf(S)),w:place(),kr:S.eco.kr,ship:Sh.classes[S.ship].name,name:S.name||'',t:S.t}});
function openSaves(){svFrom=!$('title').hidden?'title':S.mode==='dead'?'dead':'';if(svFrom==='dead')$('dead').hidden=true;svAsk=0;svSay('');show('saves',true);drawSaves()}
function closeSaves(){show('saves',false);if(svFrom==='title')show('title',true);if(svFrom==='dead'){$('dead').hidden=false;$('again').focus()}}
const svSay=(t,bad)=>{$('svMsg').textContent=t;$('svMsg').className=bad?'bad':''};
function drawSaves(){const no=S.mode==='dead'||S.fight,row=(k,h)=>{const d=Sv.get(k),m=d&&d.m||{},c=k===Sv.COPY,ask=svAsk===k;if(c&&!d)return'';
    const when=d&&d.at?new Date(d.at).toLocaleString('pl-PL',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'',day=d?new Date(T0+(m.t||0)*1000).toLocaleDateString('pl-PL',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'';
    return`<li class="job${d?'':' free'}"><strong>${h}</strong>${d?`<canvas data-p="${k}" aria-hidden="true"></canvas>`:''}<div>${d?`<b>${esc(m.p?m.p+'. ':'')}${esc(m.w||'')}</b><span>${esc(m.name?`${m.ship} „${m.name}”`:m.ship||'')}, ${Hud.money(m.kr||0)}, ${day}</span><span>Zapisano: ${when}</span>`:'<b>Pusty slot</b>'}</div><div class="bt">${c?'':ask?`<button data-sv="put" data-k="${k}" class="hot">Zastąp</button><button data-sv="no" data-k="${k}">Anuluj</button>`:`<button data-sv="${d?'ask':'put'}" data-k="${k}"${no?' disabled':''}>Zapisz</button>`}${ask?'':`<button data-sv="get" data-k="${k}"${d?'':' disabled'}>Wczytaj</button>`}</div></li>`};
  $('slots').innerHTML=Sv.SLOTS.map((k,i)=>row(k,i+1)).join('')+row(Sv.COPY,'Poprzednia gra');for(const c of document.querySelectorAll('#slots canvas'))Pi.draw(c,Pi.pilotOf(Sv.get(c.dataset.p).S));if(no&&!$('svMsg').textContent)svSay(S.fight?'W walce można tylko wczytać grę.':'')}
$('slots').addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(!b)return;sound.start();const k=b.dataset.k,n=Sv.SLOTS.indexOf(k)+1,a=b.dataset.sv;svAsk=0;
  if(a==='ask'){svAsk=k;svSay('Slot '+n+' jest zajęty. Zastąpić go obecną grą?')}
  if(a==='no')svSay('');
  if(a==='put'){const ok=Sv.put(k,pack());svSay(ok?'Zapisano w slocie '+n+'.':'Nie udało się zapisać. Przeglądarka blokuje pamięć strony albo jest pełna.',!ok);if(ok)sound.beep(660,.08)}
  if(a==='get'){if(loadGame(k))return;svSay('Tego zapisu nie da się wczytać. Obecna gra została bez zmian.',true)}
  drawSaves();const f=$('slots').querySelector(`[data-k="${k}"]:not(:disabled)`);if(f)f.focus({preventScroll:true})});
function loadGame(k){const d=Sv.get(k),old=S.mode==='dead'||!played()?null:pack();if(!restore(d))return false;
  if(old)Sv.put(Sv.COPY,old);S.warp=Math.min(S.warp,1);hop=null;flash=0;C.fin=0;$('view').classList.remove('hop');for(const i of['dead','empty','fin'])$(i).hidden=true;svFrom='';camMode='';
  if(S.mode==='fly'&&S.fuel<=0)S.event={k:'empty'};intro();$('go').textContent='Kontynuuj lot';$('new').hidden=$('tSaves').hidden=false;card();C.moved=0;show('saves',false);barS='';say('Wczytano: '+place()+'.',Hud.INK.g,6);convNote();save();if(Sh.banned(S)){openPilot();piGo=1}return true}

const T0=Date.UTC(3247,2,1,6);let barS='';
const put=(e,t)=>{if(e.textContent===t)return false;e.textContent=t;return true};
// okrągłe znaczniki przy żyrokompasie: włączniki broni i zamontowanego wyposażenia. Kolejność ikon w data/modules.png
const MODS=['laser','laser2','laser3','gornik','gornik2','gornik3','dzialko','rakiety','jon','plazma','tarcza','wzmacniacz','chlodzenie','ecm','analizator','autopilot','zbiornik','czerpak','kolektor','wiertnica','sonda','rafineria','chwytak','kabina','zycie','naprawa','kapsula','sledzenie','naped','kondensator'];
// napęd i kondensator: ikony bez włącznika, widać je tylko jako ostrzeżenie, gdy są uszkodzone albo gorące
const CORE={naped:'Napęd',kondensator:'Kondensator'},DRV={k1:'I',k2:'II',k3:'III',k4:'IV',k5:'V',w1:'I',w2:'II',w3:'III'},fixed=k=>!Sh.sw(k),gname=k=>CORE[k]||Sh.GEAR[k].name;
const TIER={tarcza2:'II',tarcza3:'III',laser2:'II',laser3:'III',gornik2:'II',gornik3:'III',czerpak2:'II',czerpak3:'III',wiertnica2:'II',wiertnica3:'III'};
// stan części: [wypełnienie łuku 0..1, czy teraz pracuje, opis]
function modState(k){if(k==='naped'){const D=Sh.DRIVE[S.eq.n],ch=!!climb&&climb.on&&Fl.jumpCharge(S,S.dest&&S.dest.sys)>0;return[1,ch||S.mode==='fly'&&Math.hypot(...(S.thr||[0]))>4,D.name.toLowerCase()+(D.j?', skok do '+Sh.jumpRange(S).toFixed(1).replace('.',',')+' lś':'')+(ch?', ładuje się skok':'')+coreT(k)]}
  if(k==='kondensator'){const e=En.charge(S),c=Sh.capOf(S);return[e,0,Sh.KOND[Sh.capKind(S)].name.toLowerCase()+', '+Math.round(e*c)+' z '+c+' MJ'+coreT(k)]}
  if(Sh.isOff(S,k))return[0,0,'wyłączone'];if(En.cut(S,k))return[0,0,'brak energii'];const f=S.fight;
  if(k==='ecm'){const w=f?Math.max(0,(f.me.ecm||0)-f.t):0;return[1-w/6,0,w?'ładuje się':'gotowy']}
  if(k.startsWith('czerpak'))return[1,f?!!f.sip:Fl.scooping(S)&&byId[S.F].kind==='gas'];if(k==='kolektor')return[1,Fl.scooping(S)&&byId[S.F].kind==='star'];
  if(k.startsWith('wiertnica'))return[1,!!S.drill];return[1,0]}
const DIG=/^(wiertnica|czerpak|kolektor)/; // sprzęt wydobywczy, stoi z bronią
// stan napędu i kondensatora na ich ikonach: procent, gdy są uszkodzone, i pomarańczowy blask, gdy się przegrzewają
const coreK=k=>k==='naped'?['naped','heatN']:['kond','heatC'];
function worn(k,e){const[a,h]=coreK(k),q=Sh.shape(S,a);put(e.lastChild,q<.995?Math.floor(q*100+1e-6)+'%':'');return(q<.995?' dmg':'')+(q<.35?' bad':'')+((S[h]||0)>=.75?' hot':'')}
const coreT=k=>{const[a,h]=coreK(k),q=Sh.shape(S,a),t=S[h]||0;return(q<.995?', stan '+Math.floor(q*100+1e-6)+'%':'')+(t>=.75?', gorący':'')};
// siatki po 6 pól szerokości po obu stronach żyrokompasu (życzenie użytkownika 2026-12-27), od 2026-12-29 dwa rzędy, bo sprzęt działający sam zniknął z ekranu.
// Szeroki ekran: u góry broń i wydobycie (z lewej) oraz zakłócacz i ostrzeżenia (z prawej), na dole przyciski menu (z lewej) i lotu (z prawej). Wąski telefon: jeden rząd, przyciski zostają u góry, bo pola są za małe na palec
const MENU=['drop','market','saves','help','view','map'],PILOT=['auto','start','jump','gear','mode','follow'],row0=()=>3-C.rows;
// pole siatki to liczba 0–35: strona*18 + rząd*6 + kolumna; używane są rzędy od row0() do 2, dolne z dawnych trzech. Gracz układa ikony sam (życzenie użytkownika 2026-12-27);
// S.grid[statek].w (szeroki ekran) i .p (telefon w pionie) pamiętają pola po pierwszym przeniesieniu, bez wpisu działa układ domyślny
const GB={map:['[data-a=map]'],view:['#bView'],help:['[data-a=help]'],saves:['[data-a=saves]'],auto:['#bAuto'],start:['#bStart','#bStop'],drop:['#bDrop'],follow:['#bTrack'],mode:['#bMode'],gear:['#bGear'],market:['#bMarket'],jump:['#bJump'],set:['#bSet']},GK=Object.keys(GB).map(k=>'b:'+k);
const btnEls=k=>GB[k.slice(2)].map(q=>$('bar').querySelector('.btns '+q)),fam=k=>k.replace(/\d$/,''),gridK=()=>C.ui==='mini'?'p':'w',myGrid=()=>S.grid&&S.grid[S.ship]&&S.grid[S.ship][gridK()];
function layout(){const mini=C.ui==='mini',r0=row0(),gl=gearList(),L=Sh.arms(S).concat(gl.filter(k=>DIG.test(k))),R=gl.filter(k=>!DIG.test(k)),at={},own=new Set(),free=new Set(),pre={},keys=[...L,...R];
  const spot=(s,r,i)=>i>5?-1:s*18+r*6+(s?i:5-i),any=s=>{for(const q of[s,1-s])for(let r=r0;r<3;r++)for(let i=0;i<6;i++){const c=spot(q,r,i);if(!own.has(c)&&!free.has(c))return c}return-1};
  L.forEach((k,i)=>{pre[k]=L.length>6?-1:r0*6+6-L.length+i});R.forEach((k,i)=>{pre[k]=spot(1,r0,i+(mini?0:1))});if(!mini){keys.push('b:set');pre['b:set']=spot(1,r0,0)}
  // w walce „Śledź” wchodzi przy żyrokompasie na miejsce ukrytego autopilota
  if(!mini)[MENU,S.fight?PILOT.map(n=>n==='auto'?'follow':n==='follow'?'auto':n):PILOT].forEach((l,s)=>l.forEach((n,i)=>{keys.push('b:'+n);pre['b:'+n]=s*18+12+i}));
  const sv=myGrid(),ok=c=>Number.isInteger(c)&&c>=0&&c<36&&c%18>=r0*6&&!own.has(c),put=(k,c)=>{at[k]=c;own.add(c)};
  if(sv){for(const k of keys)if(ok(sv[k]))put(k,sv[k]);
    // wymieniona część (np. tarcza na tarcza2) przejmuje miejsce poprzedniej
    for(const k of keys)if(!(k in at)&&k[1]!==':'){const o=Object.keys(sv).find(q=>fam(q)===fam(k)&&!keys.includes(q)&&ok(sv[q]));if(o)put(k,sv[o])}}
  for(const k of keys)if(!(k in at)&&ok(pre[k]))put(k,pre[k]);
  for(const k of keys)if(!(k in at)){const c=any(pre[k]<18?0:1);if(c>=0)put(k,c)}
  if(sv&&keys.some(k=>sv[k]!==at[k])){for(const k in sv)if(own.has(sv[k]))delete sv[k];Object.assign(sv,at)}
  // blade okręgi: wolne sloty na broń i wydobycie, zaraz za tym rzędem
  for(let q=Sh.openSlots(S,'b');q>0;q--){let c=-1;for(let i=L.length;i<6&&c<0;i++){const x=spot(0,r0,i);if(!own.has(x)&&!free.has(x))c=x}if(c<0)c=any(0);if(c<0)break;free.add(c)}
  return{at,free}}
// zapis z pliku lub starszej wersji: zostają tylko poprawne pola
function tidyGrid(s){const o={};if(s.grid&&typeof s.grid==='object')for(const h in s.grid)if(Sh.classes[h])for(const m of['w','p']){const g=(s.grid[h]||{})[m];if(!g||typeof g!=='object')continue;const q={};for(const k in g)if(/^(b:)?[a-z0-9]{1,20}$/.test(k)&&Number.isInteger(g[k])&&g[k]>=0&&g[k]<36)q[k]=g[k];if(Object.keys(q).length)(o[h]=o[h]||{})[m]=q}s.grid=o}
// ostrzeżenie przy cieple od 75% gaśnie dopiero poniżej 60%, żeby ikona nie migotała
const warm=new Set(),warn=k=>{const[a,h]=coreK(k),t=S[h]||0;if(t>=.75)warm.add(k);else if(t<.6)warm.delete(k);return warm.has(k)||Sh.shape(S,a)<.995};
const gearList=()=>Object.keys(Sh.GEAR).filter(k=>Sh.sw(k)&&Sh.has(S,k)).concat(Object.keys(CORE).filter(warn));
let modK='',lift=null;const modEl=()=>[...$('mods').querySelectorAll('.md')];
function drawMods(){const A=Sh.arms(S),K=gearList(),f=S.fight,m=$('mods'),L=C.ui==='pit'?null:layout(),key=[L&&JSON.stringify([L.at,[...L.free]]),A.map(w=>w+Sh.count(S,w)),K.map(k=>k+Sh.has(S,k)),S.eq.n,C.ui,C.sm,W,H,Sc,!!f,C.padY,C.tc].join('|');
  if(key!==modK){modK=key;const b=(k,i,n,t)=>`<button class="md" data-md="${k}" aria-label="${t}" style="--i:${MODS.indexOf(MODS.includes(k)?k:k.replace(/\d$/,''))}"><i></i>${i&&!C.tc?'<b>'+i+'</b>':''}${TIER[k]||k==='naped'&&DRV[S.eq.n]?'<u>'+(TIER[k]||DRV[S.eq.n])+'</u>':''}<em>${n>1?'×'+n:''}</em></button>`,g=k=>b(k,0,Sh.has(S,k),gname(k));
    if(L){const r0=row0(),ga=c=>`grid-area:${(c%18/6|0)-r0+1}/${c%6+1}`,A0=Sh.arms(S),one=k=>(Sh.WPN[k]?b(k,A0.indexOf(k)+1,Sh.count(S,k),Sh.WPN[k].name):g(k)).replace('style="','style="'+ga(L.at[k])+';');
      m.innerHTML=[0,1].map(s=>`<div class="${s?'me':'mw'}">`+Array.from({length:C.rows*6},(_,i)=>{const c=s*18+r0*6+i,o=L.free.has(c);return`<span class="cel${o?' free':''}" data-c="${c}" style="${ga(c)}"${o?' title="Wolny slot"':''}></span>`}).join('')+Object.keys(L.at).filter(k=>k[1]!==':'&&(L.at[k]>17)==!!s).map(one).join('')+'</div>').join('');
      for(const k of GK)if(k in L.at)for(const e of btnEls(k)){const c=L.at[k];e.style.setProperty('--gx',c%6);e.style.setProperty('--gy',(c%18/6|0)-r0);e.style.setProperty('--gs',c>17?1:0)}}
    else m.innerHTML='<div class="mw">'+A.map((w,i)=>b(w,i+1,Sh.count(S,w),Sh.WPN[w].name)).join('')+'</div><div class="me">'+K.map(g).join('')+'</div>';m.classList.toggle('fgt',!!f);m.classList.toggle('grd',!!L);modBox()}
  for(const e of modEl()){const k=e.dataset.md,w=Sh.WPN[k];let v,on,t,cls='md';if(w){const q=f&&f.me.g[k],am=Sh.ammo(S,k);v=w.ammo?am/Sh.ammoCap(S,k):q?1-q.heat/100:1;on=!Sh.isOff(S,k);cls+=' gun'+(on?' on':'')+(q&&q.over?' over':'')+(am<1?' dry':'')+(En.cut(S,k)?' nop':'');t=w.name+(w.ammo?', amunicja '+am:'')+(q&&q.over?', przegrzana':'')+(En.cut(S,k)?', brak energii':'');if(w.ammo)put(e.lastChild,String(am));if(!on)t+=', wyłączone'}
    else{[v,on,t]=modState(k);cls+=(on?' run':'')+(k==='kondensator'&&v<.15?' over':'')+(CORE[k]?worn(k,e):'')+(En.cut(S,k)?' nop':'');t=gname(k)+(t?': '+t:on?': pracuje':'')}
    {const o=!Sh.isOff(S,k);if(!o)cls+=' off';if(lift&&lift.go&&lift.k===k)cls+=' lift';if(!fixed(k)){t+=o?'. Kliknij, aby wyłączyć':'. Kliknij, aby włączyć';if(e.getAttribute('aria-pressed')!==String(o))e.setAttribute('aria-pressed',o)}}v=Math.round(Math.max(0,Math.min(1,v))*40)/40;if(e.v!==v){e.v=v;e.style.setProperty('--v',v)}if(e.className!==cls)e.className=cls;if(e.title!==t)e.title=t}}
// miejsce znaczników: dwie siatki przy żyrokompasie (życzenie użytkownika 2026-12-27)
// w kokpicie z detalami oba rzędy zostają nad pulpitem, bo na dole są ekrany
function modBox(){const m=$('mods'),q=Math.min(window.devicePixelRatio||1,3)/Sc,r=$('view').getBoundingClientRect(),[mw,me]=m.children;C.arc=null;$('bar').querySelector('.tm').style.bottom='';
  if(C.ui==='pit'){const wide=()=>C.padY&&W>H&&mw.firstChild&&(mw.firstChild.getBoundingClientRect().left-r.left)*q<C.padL+8;if(wide())for(const e of[mw,me])e.style.setProperty('--d','19px');const top=W>H?H-78:Math.min(C.padY||1e9,H-78);m.style.bottom=(H-top+4)/q+'px';C.modY=(m.getBoundingClientRect().top-r.top)*q;C.modX=(Math.max(0,...[...m.children].map(e=>e.lastChild?e.lastChild.getBoundingClientRect().right:0))-r.left)*q;return}
  m.style.bottom='';C.modX=0;
  // u: piksel przyrządu w pikselach CSS; okręgi osłon sięgają 45 pikseli od środka żyrokompasu
  const mini=C.ui==='mini',u=C.px*C.hk,put=(e,x,y,c)=>{e.style.setProperty('--cell',c*u+'px');e.style.left=x*u+'px';e.style.top=y*u+'px'};C.modY=0;
  // wąski telefon: obie siatki obok siebie pod ekranami danych
  if(mini){const m2=W/C.hk/2,c=C.cell,y=H/C.hk-C.eb+1;put(mw,m2-3-6*c,y,c);put(me,m2+3,y,c);return}
  // szeroki ekran: między żyrokompasem a wskaźnikami, przyciskami dotykowymi i trójkątem czasu
  // pole ma 1,75 dawnego boku (życzenie użytkownika 2026-12-28: o 75% większe), mniej tylko tam, gdzie brakuje miejsca
  const cx=W>>1,base=H-4,tm=$('bar').querySelector('.tm');
  const tr=tm.getBoundingClientRect(),tl=(tr.left-r.left)*q-4,th=tr.height*q+3,pb=C.padY?($('pad').getBoundingClientRect().bottom-r.top)*q+3:0,cap=Math.min(1.75*Math.max(11,Math.min(C.sm?20:27,38/C.px)),H*.38/3),
    side=(l,rr,h)=>Math.max(11,Math.min(cap,(cx-48-l)/6,(rr-cx-48)/6,h/C.rows));
  // siatki obok trójkąta czasu albo szersze, z trójkątem nad nimi; przy przyciskach dotykowych pod nimi albo między nimi
  const E=C.padY?4:22,far=1e9,opt=[[side(E,Math.min(W-E,tl),C.padY?base-pb:far),0],[side(E,W-E,C.padY?base-pb-th:far),1]];if(C.padY)opt.push([side(C.padL+44,Math.min(C.padX-50,tl),far),0]);
  const[c,up]=opt.reduce((a,b)=>b[0]>a[0]+.5?b:a),y=base-C.rows*c;if(up)tm.style.bottom=(H-y+3)*u+'px';
  put(mw,cx-48-6*c,y,c);{const e=document.querySelector('.btns');put(e,cx-48-6*c,y,c);e.style.setProperty('--gap',(6*c+96)*u+'px')}put(me,cx+48,y,c);C.arc=[[cx-48-6*c-2,y-3,cx-46,H],[cx-47,H-93,cx+47,H],[cx+46,y-3,cx+48+6*c+2,H]]}
// przenoszenie ikon: mysz po kilku pikselach ruchu, palec po przytrzymaniu; upuszczenie na zajęte pole zamienia ikony, poza siatką cofa ruch
const liftEls=()=>!lift?[]:lift.k[1]===':'?btnEls(lift.k):modEl().filter(e=>e.dataset.md===lift.k);
const cellAt=(x,y)=>{for(const[s,e]of[...$('mods').children].entries()){const r=e.getBoundingClientRect(),d=r.width/6;if(d&&x>=r.left&&x<r.right&&y>=r.top&&y<r.top+C.rows*d)return s*18+(row0()+Math.floor((y-r.top)/d))*6+Math.floor((x-r.left)/d)}return-1};
function liftMove(){if(!lift||!lift.go)return;const{x,y,x0,y0,touch:t}=lift,c=cellAt(x,y);for(const e of liftEls()){e.classList.add('lift');e.style.transform=`translate(${x-x0}px,${y-y0-(t?30:0)}px) scale(1.2)`}if(c!==lift.c){lift.c=c;for(const e of $('mods').querySelectorAll('.cel'))e.classList.toggle('hit',+e.dataset.c===c)}}
function liftOn(){lift.go=true;lift.c=-2;$('view').classList.add('mov');getSelection()?.removeAllRanges();sound.beep(620,.04);if(lift.touch)navigator.vibrate?.(15);liftMove()}
function liftEnd(drop){const l=lift;if(!l)return;clearTimeout(l.w);if(l.go){for(const e of liftEls()){e.classList.remove('lift');e.style.transform=''}for(const e of $('mods').querySelectorAll('.hit'))e.classList.remove('hit');$('view').classList.remove('mov');ate=performance.now();
    const to=drop?cellAt(l.x,l.y):-1,at=layout().at;if(to>=0&&l.k in at&&at[l.k]!==to){const o=Object.keys(at).find(k=>at[k]===to),g=S.grid=S.grid||{},h=g[S.ship]=g[S.ship]||{},old=h[gridK()]||{},q={...at};if(o)q[o]=at[l.k];q[l.k]=to;const own=new Set(Object.values(q));for(const k in old)if(!(k in q)&&!own.has(old[k]))q[k]=old[k];h[gridK()]=q;sound.beep(820,.05);save();gridBtn()}}
  lift=null}
let ate=-1e9;
$('view').addEventListener('pointerdown',e=>{if(lift||e.button||!$('mods').classList.contains('grd'))return;const m=e.target.closest('.md'),b=!m&&C.ui==='wf'&&e.target.closest('.btns .rb'),k=m?m.dataset.md:b&&GK.find(k=>btnEls(k).includes(b));if(!k)return;const t=e.pointerType!=='mouse';lift={k,id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,touch:t,t0:e.timeStamp,go:false,w:t?setTimeout(()=>{if(lift&&!lift.go)liftOn()},380):0}});
addEventListener('pointermove',e=>{if(!lift||e.pointerId!==lift.id)return;lift.x=e.clientX;lift.y=e.clientY;const d=Math.hypot(lift.x-lift.x0,lift.y-lift.y0);if(!lift.go){if(lift.touch){if(e.timeStamp-lift.t0>=380)liftOn();else if(d>12)liftEnd(false)}else if(d>6)liftOn()}liftMove()});
addEventListener('pointerup',e=>{if(lift&&e.pointerId===lift.id){lift.x=e.clientX;lift.y=e.clientY;liftEnd(true)}});addEventListener('pointercancel',e=>{if(lift&&e.pointerId===lift.id)liftEnd(false)});addEventListener('blur',()=>liftEnd(false));
// puszczenie ikony po przenoszeniu to nie kliknięcie
addEventListener('click',e=>{if(e.detail&&performance.now()-ate<250){e.stopPropagation();e.preventDefault()}},true);
addEventListener('keydown',e=>{if(lift&&lift.go&&e.code==='Escape'){e.stopImmediatePropagation();liftEnd(false)}},true);
$('view').addEventListener('contextmenu',e=>{if(e.target.closest('.md,.btns .rb'))e.preventDefault()});
const gridBtn=()=>{$('tidy').hidden=!(S.grid&&S.grid[S.ship])};
$('tidy').addEventListener('click',()=>{delete S.grid[S.ship];gridBtn();save();sound.beep(620,.05);$('go').focus()});
$('mods').addEventListener('click',e=>{const b=e.target.closest('.md');if(!b)return;sound.start();b.blur();flip(b.dataset.md)});
// okrągłe przyciski lotu i menu: ikona z data/buttons.png (kolejność jak w art/buttons.py) i nazwa w dymku
const BTN=['auto','leave','start','market','drill','halt','jump','gear','mode','stop','follow','drop','map','view','saves','help','t0','play','setw','setm'],BKEY={set:'6',auto:'T',start:'L',market:'B',jump:'J',gear:'G',mode:'Z',follow:'U',stop:'I',drop:'K',map:'M',view:'V',saves:'O',help:'H',t0:'0'};
const nm2=(id,t)=>put($(id),t);
function nm(id,t,i){const b=$(id),s=b.lastChild;if(s.textContent!==t)s.textContent=t;if(i)b.style.setProperty('--b',BTN.indexOf(i))}
for(const b of document.querySelectorAll('#bar button')){const a=b.dataset.a,t=b.textContent;b.classList.add('rb');b.innerHTML='<i></i><span></span>';b.lastChild.textContent=t;if(BKEY[a])b.lastChild.dataset.k=BKEY[a];b.style.setProperty('--b',Math.max(0,BTN.indexOf(a)))}
// dymek z nazwą przesuwa się tak, żeby cały był w oknie
const tip=e=>{const b=e.target.closest?.('.rb');if(!b)return;const s=b.lastChild,w=s.offsetWidth/2,q=b.getBoundingClientRect(),x=q.left+q.width/2;s.style.setProperty('--dx',Math.round(Math.max(4+w-x,Math.min(0,innerWidth-4-w-x)))+'px')};
for(const k of['pointerover','pointerdown','focusin'])$('bar').addEventListener(k,tip);
const tipW=new ResizeObserver(l=>{for(const e of l)tip(e)});for(const e of document.querySelectorAll('.rb span'))tipW.observe(e); // napis zmienia się też pod kursorem
// tempo czasu: trójkąt, ostry koniec to 1×, wysoki 10000×; klik, przeciąganie albo strzałki
// trójkąt jest mały, więc palec po dotknięciu przesuwa tempo o stopień co 20 pikseli
{const t=$('tri');let on=0,x0=0,i0=0;const go=i=>{i=Math.max(1,Math.min(5,i));if(i!==on){on=i;act['t'+i]()}},at=e=>{const r=t.getBoundingClientRect();go(Math.ceil((e.clientX-r.left)/r.width*5))};
  t.addEventListener('pointerdown',e=>{e.preventDefault();t.setPointerCapture(e.pointerId);sound.start();on=0;at(e);x0=e.clientX;i0=on});t.addEventListener('pointermove',e=>{if(on)e.pointerType==='touch'?go(i0+Math.round((e.clientX-x0)/20)):at(e)});for(const n of['pointerup','pointercancel'])t.addEventListener(n,()=>{on=0});
  t.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();e.stopPropagation();warp(Math.max(1,Math.min(5,S.warp+d)))}})}
function drawBar(){const d=new Date(T0+S.t*1000).toLocaleString('pl-PL',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});if($('date').textContent!==d){$('date').textContent=d;C.date=d.split(/, | o /)}
  const wf=C.ui==='wf',hi=S.mode==='fly'&&S.alt>1e6,k=[C.ui,C.sm,C.tc,hi,S.warp,S.mode,S.at,S.site,S.drill,!!S.fight,S.fight&&!!Fight.foes(S.fight).length,Fight.greedy(S).length,!!(S.fight&&S.fight.track),S.fight&&Fight.neutrals(S.fight).length,!!S.ap,Fl.stopped(S),S.ctl,S.gear,S.fg,Sh.canMine(S),C.mode,S.fight?S.guns:'',S.dest&&S.dest.sys].join();if(k===barS)return;barS=k;for(const b of document.querySelectorAll('#bar [data-a^=t]'))b.setAttribute('aria-pressed',b.dataset.a==='t'+S.warp);{const t=$('tri'),n=Fl.WARPS[S.warp]+'×';{const w=S.warp*20;t.querySelector('polygon').setAttribute('points',`0,20 ${w},20 ${w},${20-w/5}`)}t.lastChild.textContent=n;t.setAttribute('aria-valuenow',Math.max(1,S.warp));t.setAttribute('aria-valuetext',n);t.classList.toggle('dis',!!S.fight)}
  $('bStart').hidden=S.mode==='fly';$('bMarket').hidden=!S.at&&!S.site;$('bMarket').setAttribute('aria-pressed',!!S.drill);const civ=!!(S.fight&&!Fight.foes(S.fight).length&&Fight.neutral(S.fight)),dig=civ||!!(S.fight&&S.fight.rocks&&!Fight.foes(S.fight).length);const won=!!S.fight&&!Fight.foes(S.fight).length;$('bAuto').hidden=!!S.fight&&!won;$('bSet').style.opacity=Sh.canMine(S)?'':'.45';nm('bSet',Sh.SETS[S.fg?1:0],S.fg?'setm':'setw');$('bSet').style.setProperty('--c',S.fg?'#1d8fa8':'');nm('bAuto',won?'Odleć':'Autopilot',won?'leave':'auto');$('bMode').hidden=S.mode!=='fly'||!!S.fight;$('bStop').hidden=S.mode!=='fly'||!!S.fight&&!won;$('bStop').setAttribute('aria-pressed',Fl.stopped(S));$('bJump').hidden=Fight.hot(S.fight);$('bGear').hidden=!!S.fight||S.mode!=='fly'&&!$('bMarket').hidden;$('bGear').disabled=S.mode!=='fly';$('bJump').setAttribute('aria-pressed',hi);$('bRocket').hidden=true;$('bDrop').hidden=!S.fight||!Fight.greedy(S).length;$('bTrack').hidden=!S.fight||!Fight.foes(S.fight).length&&!S.fight.puffs&&!civ;$('bTrack').setAttribute('aria-pressed',!!(S.fight&&S.fight.track));$('bEcm').hidden=true;for(const a of['map','saves','help'])document.querySelector('#bar [data-a='+a+']').hidden=!!S.fight&&!wf;$('pFire').hidden=!S.fight||civ;if($('pFire').hidden)touch.fire=0;$('pNext').hidden=!S.fight||!Fight.foes(S.fight).length&&Fight.neutrals(S.fight).length<2&&!S.fight.rocks;nm2('pNext',S.fight&&S.fight.rocks&&!Fight.foes(S.fight).length?S.fight.puffs?'Skupisko':'Skała':'Zmień cel');nm('bJump',S.dest?'Skok: '+sysById[S.dest.sys].name:'Skok');nm('bMarket',S.site?S.drill?'Stop':'Wierć':'Port',S.site?S.drill?'halt':'drill':'market');$('bAuto').setAttribute('aria-pressed',!!S.ap);$('bGear').setAttribute('aria-pressed',S.gear);nm('bMode',C.tc?'Silnik':S.ctl==='assist'?'Silnik: trzyma prędkość':'Silnik: ciąg ręczny');nm('bView',C.mode==='ext'?'Kokpit':C.tc?'Widok':'Widok z zewnątrz');nm('bDrop',C.tc?'Oddaj':'Oddaj część ładunku');nm('bPause',S.warp?'Pauza':'Wznów',S.warp?'t0':'play');$('view').classList.toggle('fgt',!!S.fight);
  padBox();topBar()}
// w locie z autopilotem kamera sama przechodzi za statek, żeby było widać cel i lot dziobem do przodu; po postoju wraca; przeciągnięcie widoku to przerywa
let glide=0,camMode='',camAp=null; // 1 za statek, 2 powrót na widok z przodu (po postoju w hangarze), 3 kamera stoi
function dockCam(dt){const fly=S.mode==='fly',ap=S.ap&&S.ap.id;if(S.mode!==camMode){if(fly)glide=1;else if(camMode==='fly')glide=S.mode==='docked'?2:3;camMode=S.mode}
  if(fly&&ap&&ap!==camAp)glide=1;camAp=ap;if(!glide||glide===3||C.mode!=='ext'||S.fight||S.mode==='dead')return;
  // przy starcie ze stacji kamera czeka, aż statek wyleci z hangaru, bo za nim jest ściana
  if(fly&&S.lift>0&&S.from==='docked'||fly&&(!S.ap||S.ap.phase!=='dokowanie')&&byId[S.F].kind==='station'&&len(S.r)<450)return;
  const to=glide===1?.3:S.mode==='docked'?2.8:VIEW0.yaw;let e=(to-C.yaw)%(2*Math.PI);if(e>Math.PI)e-=2*Math.PI;if(e<-Math.PI)e+=2*Math.PI;const k=1-Math.exp(-dt*.9);C.yaw+=e*k;C.pitch+=((S.mode==='docked'?.08:VIEW0.pitch-.04)-C.pitch)*k;if(Math.abs(e)<.004)glide=3}
export function frame(dt,ms){dockCam(dt);lookCam(dt);if(hop&&!hop.out)return jumpFrame(dt,ms);if(!paused&&$('empty').hidden){Fl.advance(S,dt,input());events();if(S.hangar&&S.hangar.length&&!S.fight&&msg.t<=0){const l=Hg.arrivals(S);if(l.length){say(landed(l),Hud.INK.g,8);sound.beep(880,.12);save()}}}else if(S.ref===undefined||!S.ref){const w=S.warp;S.warp=0;Fl.advance(S,0,input());S.warp=w}
  $('bar').style.visibility=$('mods').style.visibility=$('title').hidden?'':'hidden';if(!$('title').hidden&&S.mode!=='fly')C.yaw+=dt*.03;
  if(msg.t>0&&(msg.t-=dt)<=0)msg={s:'',t:0};const x=$('hud').getContext('2d'),yard=!$('market').hidden&&mkTab==='yard';if(yard){Yd.frame(dt,S,C.gs<Sc?C.gs:Sc-1);return{queue:0}}const info=Rn.draw(S,C,C.dash,dt,ms);
  if($('title').hidden)Hud.draw(x,W,H,S,C,msg);else x.clearRect(0,0,W,H);
  drawBar();drawMods();meetCard();sound.set(S.mode==='fly'?Math.min(1,len(S.thr)/196):S.drill?.3:0,paused||S.mode==='dead');Au.tension(!!S.fight&&Fight.foes(S.fight).length>0);if(flash>0){Hud.flash(x,W,H,flash);flash-=dt*1.6;if(flash<=0)hop=null}return info}
// karta spotkania: propozycja podlotu na trasie, a przy statku atak z potwierdzeniem
let meetK='';
function meetCard(){const f=S.fight,m=!f&&S.meet,x=f&&!Fight.foes(f).length&&Fight.neutral(f),show=!!(m||x)&&$('title').hidden&&!paused;if(C.askN!==x){C.ask=0;C.askN=x}
  const k=!show?'':m?'m'+m.l+m.near+Math.ceil(m.t)+[C.top,W,H]:'x'+x.c+C.ask+[C.top,W,H];if(k===meetK)return;meetK=k;const el=$('meet');el.hidden=!show;C.card=null;if(!show)return;el.style.top=`calc(${C.top+3}*var(--px))`;
  const nm=c=>Sh.classes[c].name+', '+Sh.classes[c].role;let t,b;
  if(m){t=`<b>W pobliżu: ${m.l.map(nm).join(' i ')}</b><span>Statek cywilny${Law.zoneOf(S.sys)==='NS'?', policji tu nie ma':Law.policed(S.sys,m.near)?m.near?', przy stacji, policja blisko':', policja w układzie':', z dala od policji'}. ${Math.ceil(m.t)} s</span>`;b='<button data-a="meet">Podleć</button><button data-a="skip">Pomiń</button>'}
  else{const d=Fight.crimeCost(S),e=Fight.crimeCost(S,'kill'),p=Law.policed(S.sys,f.near);t=C.ask?`<b>Zaatakować niewinny statek?</b><span>${d?`Reputacja ${Law.signed(d)}, za zniszczenie ${Law.signed(e)}. `:'Bez utraty reputacji. '}${p?'Przyleci policja.':'Policji tu nie ma.'}</span>`:`<b>${nm(x.c)}</b><span>Statek cywilny, broń zabezpieczona. ${p?'Policja w pobliżu.':'Policji tu nie ma.'}</span>`;b=C.ask?'<button data-a="meet" class="hot">Atakuj</button><button data-a="skip">Nie</button>':'<button data-a="meet">Atak</button>'}
  el.innerHTML=`<p>${t}</p><div>${b}</div>`;const r=el.getBoundingClientRect(),o=$('view').getBoundingClientRect(),q=Math.min(window.devicePixelRatio||1,3)/Sc;C.card=[(r.left-o.left)*q,(r.top-o.top)*q,(r.right-o.left)*q,(r.bottom-o.top)*q]}
// skok: gra stoi, a pod koniec tunelu w tle powstaje nowy układ
function jumpFrame(dt,ms){const T=calm?2.4:4.2,x=$('hud').getContext('2d');hop.t+=dt;const k=Math.min(1,hop.t/T);let i={queue:0};if(k>.55){if(!S.ref){const w=S.warp;S.warp=0;Fl.advance(S,0,input());S.warp=w}i=Rn.draw(S,C,C.dash,dt,ms)}
  Rn.tunnel(S,k,hop.t,calm,C.mode==='ext');Hud.jumpNote(x,W,H,hop.name,hop.ly);$('view').classList.add('hop');sound.set(0,true);if(k>=1){hop.out=1;flash=1;$('view').classList.remove('hop')}return i}
// przez 4 sekundy cztery piąte klatek trwa ponad 38 ms: obraz 3D wraca do większych pikseli do końca wizyty
let lagN=0,lagK=0,lagT=0;function lag(ms){if(slowPix||C.gs>=Sc||document.hidden||ms>2500||!$('title').hidden){lagN=lagK=lagT=0;return}lagN++;lagT+=ms;if(ms>38)lagK++;if(lagT>=4000){if(lagK>=lagN*.8){slowPix=true;resize()}lagN=lagK=lagT=0}}
function loop(t){lag(t-last);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!window.__stop)frame(dt,5);requestAnimationFrame(loop)}
async function boot(d){try{
    Sh.apply(S);await Promise.all([Rn.init($('gl'),s=>{$('load').textContent=s}),Hud.load()]);let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY))}catch{}
    const r=restore(d&&d.v?d:saved);if(S.mode==='fly'&&S.fuel<=0)S.event={k:'empty'};intro();card();if(r)$('go').textContent='Kontynuuj lot';$('new').hidden=!r;$('tSaves').hidden=!r&&!Sv.any();
    new ResizeObserver(()=>{resize();redraw()}).observe($('view'));resize();$('load').hidden=true;$('go').disabled=false;if(d&&d.v&&d.started&&r&&!Sh.banned(S))show('title',false);
    setInterval(()=>{if(S.mode!=='dead')save()},8000);addEventListener('pagehide',()=>{if(S.mode!=='dead')save()});if(hot&&hot.snapshot)hot.snapshot(snap);window.__g={get S(){return S},C,Fl,Rn,frame,act,show,setTarget,place:i=>Fl.place(S,i)};requestAnimationFrame(loop)
  }catch(e){console.error(e);$('load').textContent='Nie udało się uruchomić grafiki 3D (WebGL 2). Spróbuj w aktualnej wersji Chrome, Safari lub Firefoksa.'}}
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
