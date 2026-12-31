// Walka: osobna symulacja w metrach wokół statku gracza; świat na ten czas stoi. Bez grafiki.
import {add,sub,mul,mad,dot,cross,norm,len,clamp,limit,anyPerp,qRot,qLook,qToward,qMul,qAxis,qNorm,qConj} from './math.js';
import {oreK,scoopRate,classes,cls,shape,maxHull,maxArmor,maxShield,SLOTS,WPN,count,live,damage,ammo,useAmmo,agility,on,plate,GEAR,PIR} from './ships.js';
import * as En from './energy.js';
import {goods,used,carries} from './trade.js';
import {ROCK,GAS,FUELT,veinOf,veinMix,refined,mixOf,stow,rockBroken} from './mining.js';
import {ZONE,zoneOf,policed,outlaw,cost,shift} from './law.js';
const R=Math.random,rdir=()=>{let d;do d=[R()*2-1,R()*2-1,R()*2-1];while(len(d)>1||len(d)<.1);return norm(d)};
const pirate=lv=>PIR[lv-1][Math.floor(R()*3)],lvl=c=>classes[c].pir?classes[c].tier:0; // losowy statek piracki danego poziomu
const fw=q=>qRot(q,[0,0,-1]);
function ship(c,side,p,o={}){const k=classes[c];return{c,side,p,v:[0,0,0],q:qLook(norm(mul(p,-1)),[0,1,0]),hp:k.hull*(o.k||1)*.62,mh:k.hull*(o.k||1)*.62,sh:k.shield*(o.k||1)*.5,ms:k.shield*(o.k||1)*.5,cool:R()*2,rc:6+R()*8,st:'atak',tt:0,name:o.name||k.name,boss:o.boss||null,k:o.k||1,...(o.cop?{cop:1}:o.hunt?{hunt:1}:{})}}
// skała w roju: p, v, promień, wytrzymałość; duże pękają na mniejsze
const rock=(p,r,o={})=>({p,v:mul(rdir(),1+R()*7),r,hp:r*7,mh:r*7,q:qLook(rdir(),anyPerp([.3,.5,.8])),ax:rdir(),w:(.05+R()*.25)*20/r,s:Math.floor(R()*3),ht:-9,...o});
export function start(S,spec){const f=S.fight={t:0,ev:[],ships:[],beams:[],booms:[],pods:[],rk:[],sel:0,kind:spec.kind||'piraci',me:{p:[0,0,0],v:mul(fw(S.q),160),set:200,sh:maxShield(S),heat:0,over:false,g:Object.fromEntries(Object.keys(WPN).map(w=>[w,{heat:0,over:false,cool:0}])),hit:0,ht:-9},ap:spec.ap||null,won:false,out:0,kr:0,killed:0,near:!!spec.near};
  if(spec.field){const b=spec.field;f.field=b.id;f.rock=b.rock;f.rocks=[];f.me.v=mul(fw(S.q),30);f.me.set=60;f.raid=!S.safe&&R()<spec.danger*.75?45+R()*110:0;f.danger=spec.danger;
    // skały, które gracz widzi przed wejściem, zostają na swoich miejscach (życzenie użytkownika 2026-12-30)
    f.took=(spec.seen||[]).map(o=>o.i);for(const{x,p,q}of spec.seen||[])f.rocks.push({...rock(p,x.r,{top:1,vein:x.vein}),v:[0,0,0],q,ax:qRot(qAxis([1,0,0],x.e[0]),[0,1,0]),w:x.w,k:x.k});
    if(b.gas){f.gas=b.gas;f.me.set=90;f.puffs=[];for(let i=0;i<spec.n;i++){let p,k=0;const r=110+110*R();do p=i<3?add(mul(fw(S.q),520+i*430),mul(rdir(),210)):mul(rdir(),500+2500*R()**.75);while(k++<30&&f.puffs.some(o=>len(sub(o.p,p))<o.r+r+60));const t=2.6+3.6*R();f.puffs.push({p,r,t,t0:t,s:R()*6.28})}}
    else for(let i=f.rocks.length;i<spec.n;i++){let p,k=0;const r=16+30*R()**1.6;do p=i<4?add(mul(fw(S.q),420+i*190),mul(rdir(),170)):mul(rdir(),360+1900*R()**.7);while(k++<30&&(len(p)<r+200||f.rocks.some(o=>len(sub(o.p,p))<o.r+r+40)));f.rocks.push(rock(p,r,{top:1,vein:veinOf(b.rock,R(),spec.zone)}))}}
  spawn(S,f,spec);if(spec.civ)convoy(S,f,spec.civ);else if(spec.foes.length)call(S,f,9+R()*9);S.warp=1;return f}
// ---- cywile i policja: side 2 to statki neutralne, w które nie da się trafić, dopóki gracz nie potwierdzi ataku ----
function convoy(S,f,L){const F=fw(S.q),h=norm(add(cross(F,[.1,1,.2]),mul(F,.35+R()*.4)));L.forEach((c,i)=>{const x=ship(c,2,add(f.me.p,add(mul(F,1150+i*140),mul(rdir(),130))),{});x.q=qLook(h,[0,1,0]);x.v=mul(h,classes[c].speed*.35);f.ships.push(x)});f.me.set=120;f.me.v=mul(F,120);
  // w układzie bez policji ładny frachtowiec bywa przynętą
  if(zoneOf(S.sys)==='NS'&&R()<.3)f.trap=7+R()*9}
export const neutrals=f=>f.ships.filter(s=>s.side===2&&s.hp>0);
export const neutral=f=>{const l=neutrals(f);if(!l.includes(f.nt))f.nt=l[0]||null;return f.nt};
export const crimeCost=(S,k='hit')=>cost(S.sys,S.fight.near,k);
// atak na niewinnego: ofiara staje się celem, reputacja spada, policja rusza, jeśli jest w pobliżu
export function strike(S,x){const f=S.fight;x.side=1;x.civ=1;if(R()<.65||classes[x.c].speed>=300)x.st='odwrot';else x.brave=1;f.nt=null;f.won=false;target(f,x);const d=crimeCost(S);if(d)shift(S,d);if(!f.crime){f.crime=1;f.cops=null;call(S,f,5+R()*3)}return{d,police:!!f.cops}}
// policja w drodze: po napastnika albo na pomoc napadniętemu; wyjętym spod prawa nie pomaga
function call(S,f,t){if(policed(S.sys,f.near)&&(f.crime||!outlaw(S)))f.cops={at:f.t+t,n:0}}
function police(S,f){const c=f.cops,n=c.n++;f.cops=n<1&&f.crime?{at:f.t+40,n:1}:null;if(!f.crime&&!foes(f).length)return;const L=f.crime?(n?['szerszen','szerszen']:['szerszen','osa']):['osa','szerszen'].slice(0,1+(foes(f).length>2)),d=rdir();
  L.forEach((k,i)=>f.ships.push(ship(k,f.crime?1:0,add(f.me.p,add(mul(d,(f.crime?2300:1500)+i*150),mul(rdir(),220))),{name:'Policja',k:f.crime?1:1.3,cop:1})));f.won=false;f.ev.push('cops:'+L.length)}
function spawn(S,f,spec){const d=norm(add(fw(S.q),mul(rdir(),.5)));spec.foes.forEach((x,i)=>{const o=typeof x==='string'?{c:x}:x;f.ships.push(ship(o.c,1,add(f.me.p,add(mul(d,2300+i*160+classes[o.c].size*4),mul(rdir(),420+classes[o.c].size*2))),o))});
  (spec.allies||[]).forEach((c,i)=>f.ships.push(ship(c,0,add(f.me.p,add(mul(fw(S.q),-300-i*150),mul(rdir(),300))),{name:'Patrol'})))}
// losowa zasadzka zależna od niebezpieczeństwa układu i wartości ładunku
export function ambush(S,danger,hot){const v=Object.entries(S.eco.cargo).reduce((a,[g,n])=>a+goods.find(x=>x.id===g).base*n,0),pow=danger*1.6+Math.min(2.2,v/16000)+Math.min(1.5,S.kills/14)+(hot?.5:0),foes=[];let n=1+Math.floor(R()*(1+pow*.8));n=Math.min(n,5);
  for(let i=0;i<n;i++)foes.push({c:pirate(R()<pow*.2-.1?2:1),k:.75+Math.min(.6,pow*.13)});if(pow>2.6&&R()<.22)foes.push({c:'fregata',k:.8});else if(pow>1.7&&R()<.25)foes[0].c=pirate(3);
  // za wyjętym spod prawa latają łowcy nagród: walka z nimi to obrona własna
  if(outlaw(S)&&R()<.6)return{kind:'lowcy',foes:foes.slice(0,3).map(x=>({...x,name:'Łowca nagród',hunt:1}))};return{kind:'piraci',foes}}
export const thug=()=>pirate(1); // obstawa ściganego z listu
export const foes=f=>f.ships.filter(s=>s.side===1&&s.hp>0);
// walka trwa, gdy są wrogowie albo policja jest w drodze; samo zbieranie gazu, skał lub kontenerów to nie walka
export const hot=f=>!!f&&(foes(f).length>0||!!(f.crime&&f.cops&&!f.cops.n));
// cel gracza: f.tg to wybrany statek, f.lock znaczy, że gracz wskazał go sam i trafienie w inny go nie zmienia
export const wanted=x=>!x.civ&&!x.cop&&!x.hunt; // za kogo jest nagroda
export const selected=f=>{const l=foes(f);if(f.tg&&!l.includes(f.tg)){f.tg=null;f.lock=false}if(!f.tg&&l.length)f.tg=l[f.sel%l.length];return f.tg||null};
export function target(f,x){f.tg=x;f.lock=true;f.sel=Math.max(0,foes(f).indexOf(x))}
export function nextFoe(f){const l=foes(f);if(!l.length){const n=neutrals(f);return n.length?f.nt=n[(n.indexOf(neutral(f))+1)%n.length]:null}target(f,l[(l.indexOf(selected(f))+1)%l.length]);return f.tg}
// śledzenie celu: prędkość obrotu (osie statku), która prowadzi dziób na wroga; wolniejsza od ręcznej i spóźniona za szybkim celem, więc przy bliskich minięciach trzeba pomóc sobie ręką
const TRK={max:.72,gain:3.4};
export function trackTurn(S,T){const f=S.fight,x=selected(f)||neutral(f)||puff(S);if(!x)return null;const d=norm(qRot(qConj(S.q),sub(x.p,f.me.p))),a=Math.acos(clamp(-d[2],-1,1));let ax=[d[1],-d[0],0];if(a<1e-4)return[0,0,0];if(len(ax)<1e-3)ax=[0,1,0];const k=on(S,'sledzenie')?1.4:1;return mul(norm(ax),Math.min(T*TRK.max*k,a*TRK.gain*k))}
const beam=(f,a,b,side)=>f.beams.push({a,b,side,t:side===7?.2:.09});
// by: 1 to strzał gracza; x.my i x.oth zbierają obrażenia gracza i pozostałych
function hurt(S,x,d,ks=1,kh=1,rak=0,by=1){if(x==='me'){const m=S.fight.me;m.ht=S.fight.t;m.hit=1;const s=Math.min(m.sh,d);m.sh-=s;d-=s;if(d>0){const A=maxArmor(S),g=plate(S),z=(rak?g.rak:g.las)||1,k=Math.min(S.armor*A,d*z);if(A)S.armor=Math.max(0,S.armor-k/A);if(S.armor<1e-6)S.armor=0;d-=k/z;if(d<1e-6)d=0;if(d>0){S.hull-=d/maxHull(S);if(R()<.35){const p=R()<.5?'naped':'kond';S[p]=Math.max(0,shape(S,p)-clamp(d/maxHull(S)*.7,.02,.08));S.fight.ev.push('part:'+p)}}S.fight.ev.push(d>0?'hull':'armor')}else S.fight.ev.push('shield');return}
  const s=Math.min(x.sh,d*ks);x.sh-=s;const h=(d-s/ks)*kh,k=by?'my':'oth';x[k]=(x[k]||0)+s+Math.min(h,Math.max(0,x.hp));x.hp-=h;x.ht=S.fight.t;if(!by&&x.boss)x.hp=Math.max(x.hp,1)} // ściganego z listu dobija tylko gracz
export const bounty=(x,S)=>!wanted(x)?0:Math.round((S?ZONE[zoneOf(S.sys)].pay:1)*([0,260,850,1700][lvl(x.c)]*(lvl(x.c)>1&&classes[x.c].kl!=='b'?.8:1)||{osa:260,szerszen:850,fregata:4200,krazownik:16000}[x.c]||300)*x.k/10)*10;
function kill(S,x){const f=S.fight;f.booms.push({p:x.p,v:mul(x.v,.4),t:0,r:classes[x.c].size});f.ev.push('boom');if(x.side!==1)return;
  if(x.civ||x.cop){const d=crimeCost(S,x.cop?'hit':'kill');if(d){shift(S,d);f.ev.push('rep:'+d)}if(x.civ)for(let i=0,n=2+Math.floor(classes[x.c].size/5);i<n;i++)f.pods.push({p:add(x.p,mul(rdir(),18)),v:mul(rdir(),4+R()*5),g:goods[4+Math.floor(R()**1.3*9)].id,n:1+Math.floor(R()*4),q:qLook(rdir(),rdir())});return}
  // nagroda i ranga tylko wtedy, gdy co najmniej połowę obrażeń zadał gracz
  const mine=x.boss||(x.my||0)>=(x.oth||0);f.killed++;if(mine){S.kills++;if(x.c==='fregata'||x.c==='krazownik')S.done.big=1;const b=bounty(x,S);f.kr+=b;S.eco.kr+=b}else if(wanted(x)){f.lost=1;f.ev.push('notmine')};if(x.boss){const m=S.missions.find(m=>m.id===x.boss);if(m){m.dead=1;f.ev.push('boss')}}
  const n=x.c==='osa'||lvl(x.c)===1?(R()<.7?1:0):x.c==='szerszen'||lvl(x.c)===2?2:lvl(x.c)===3?3:5;for(let i=0;i<n;i++)f.pods.push({p:add(x.p,mul(rdir(),18)),v:mul(rdir(),4+R()*5),g:goods[3+Math.floor(R()**1.5*10)].id,n:1+Math.floor(R()*3),q:qLook(rdir(),rdir())})}
// trafienie w skałę: duża pęka na dwie lub trzy, z każdej wylatuje urobek; broń inna niż górnicza rozprasza jego większość
function chip(S,x,d,w){const f=S.fight,W=WPN[w];x.hp-=d*(W.rock||1);x.ht=f.t;x.mined=(x.mined||0)+(W.rock?d*W.rock*(W.ore||1):d*.35)*oreK(S);x.tot=(x.tot||0)+d*(W.rock||1);if(x.hp>0||x.dead)return;x.dead=1;f.booms.push({p:x.p,v:x.v,t:0,r:x.r*.8});f.ev.push('crack');if(x.top)rockBroken(S,f.field);
  const eff=x.mined/x.tot,big=x.r>24,t=Math.min(x.r,46)**1.35*.075*eff*(big?.55:1);let n=Math.max(1,Math.round(t/2.2));for(let i=0;i<n;i++)f.pods.push({p:add(x.p,mul(rdir(),x.r*.5)),v:add(x.v,mul(rdir(),4+R()*7)),ore:t/n,vein:x.vein,n:Math.max(1,Math.round(t/n)),q:qLook(rdir(),rdir())});
  if(big)for(let i=0,k=2+(R()<.5?1:0);i<k;i++){const e=rdir();f.rocks.push(rock(add(x.p,mul(e,x.r*.6)),Math.min(x.r,70)*(.42+R()*.16),{vein:x.vein,v:add(x.v,mul(e,7+R()*8))}))}}
// wyloty luf broni w gniazdach
const muzzles=(S,w)=>S.guns.flatMap((g,i)=>{if(g!==w)return[];const[x,y,z,s]=SLOTS[S.ship][i];return[add(S.fight.me.p,qRot(S.q,[x,y+.1*s,z-3.1*s]))]});
export function fireRocket(S){const f=S.fight,G=f.me.g.rakiety,m=f.me,t=selected(f),n=count(S,'rakiety');if(!n||G.cool>0||S.rockets<1||!t||!En.use(S,'rakiety',WPN.rakiety.e))return false;const M=muzzles(S,'rakiety');S.rockets--;G.cool=WPN.rakiety.cool/Math.sqrt(n);f.rk.push({p:M[S.rockets%M.length],v:mad(m.v,fw(S.q),90),t:0,to:t,side:0,q:S.q});f.ev.push('rocket');return true}
// zakłócacz: wszystkie rakiety w pobliżu wybuchają, własne też
export function ecm(S){const f=S.fight,m=f.me;if(!on(S,'ecm')||(m.ecm||0)>f.t||!En.use(S,'ecm',GEAR.ecm.e))return false;let n=0;for(const r of f.rk)if(!r.dead&&len(sub(r.p,m.p))<1500){r.dead=1;n++;f.booms.push({p:r.p,v:r.v,t:0,r:5})}m.ecm=f.t+6;f.ev.push('ecm:'+n);return true}
// wrogowie, których skusi wyrzucony ładunek: nie policja, nie zaatakowany cywil, nie ścigany z listu ani ktoś, kto już ucieka
export const greedy=S=>S.fight?foes(S.fight).filter(x=>!x.cop&&!x.civ&&!x.boss&&x.st!=='odwrot'):[];
// oddanie 60% ładunku; zwraca tony albo 0, gdy nie ma komu lub czego oddać (wtedy nic nie znika)
export function jettison(S){const f=S.fight,l=greedy(S),C=S.eco.cargo,k=Object.keys(C).map(g=>[g,Math.ceil(C[g]*.6)]).filter(x=>x[1]>0),n=k.reduce((a,x)=>a+x[1],0);if(!l.length||n<2)return 0;
  for(const[g,q]of k){C[g]-=q;if(C[g]<=0){delete C[g];delete S.eco.paid[g]}}
  f.pods.push({p:mad(f.me.p,fw(S.q),-30),v:mul(fw(S.q),-10),g:'woda',n:0,q:[0,0,0,1]});for(const x of l)x.st='odwrot';f.paid=1;return n}
// walka w zapisie gry: bez efektów, a wskaźniki na statki zamienione na numery
export function freeze(f){if(!f)return null;const at=x=>f.ships.indexOf(x);return{...f,ev:[],beams:[],booms:[],np:null,pick:null,tg:at(f.tg),nt:at(f.nt),rk:f.rk.filter(r=>r.to==='me'||at(r.to)>=0).map(r=>({...r,to:r.to==='me'?'me':at(r.to)}))}}
export function thaw(d){try{const v=a=>Array.isArray(a)&&a.every(Number.isFinite);if(!d||!v(d.me.p)||!v(d.me.v)||!d.ships.every(x=>classes[x.c]&&v(x.p)&&v(x.v)&&v(x.q)))return null;const f={...d,me:{...d.me,g:{...d.me.g}}};for(const w in WPN)f.me.g[w]=f.me.g[w]||{heat:0,over:false,cool:0};f.tg=f.ships[d.tg]||null;f.nt=f.ships[d.nt]||null;f.rk=f.rk.map(r=>({...r,to:r.to==='me'?'me':f.ships[r.to]})).filter(r=>r.to);return f}catch{return null}}
// następna skała albo skupisko: najpierw te przed dziobem, od najbliższej
export function nextRock(S){const f=S.fight,F=fw(S.q),L=[...(f.puffs||f.rocks||[])].map(x=>{const d=sub(x.p,f.me.p),D=len(d);return{x,D:D-x.r,c:dot(d,F)/(D||1)}}).sort((a,b)=>a.D-b.D),A=L.filter(o=>o.c>.6);const l=(A.length?A:L).map(o=>o.x);return f.pick=l.length?l[(l.indexOf(f.pick)+1)%l.length]:null}
// zatrzymanie: prędkość zero względem wybranej skały w zasięgu lasera, a gdy jej nie ma, względem otoczenia
export function halt(S){const f=S.fight,m=f.me,r=f.rocks&&!f.puffs&&!foes(f).length?aimed(S):null;m.set=0;m.at=r&&len(sub(r.p,m.p))-r.r<1500?r.v.slice():null}
export function step(S,dt,inp){const f=S.fight,m=f.me,k=cls(S);f.ev=f.ev||[];f.t+=dt;
  if(f.cops&&f.t>f.cops.at)police(S,f);
  if(f.trap&&f.t>f.trap){f.trap=0;const l=neutrals(f);for(const x of l){x.side=1;x.brave=1;x.st='atak'}if(l.length){f.won=false;f.ev.push('trap')}}
  // przy cywilu broń jest zabezpieczona
  if(inp.fire&&!foes(f).length&&neutrals(f).length){inp={...inp,fire:false};if(f.t-(f.lk||-9)>4){f.lk=f.t;f.ev.push('locked')}}
  // gracz
  m.set=clamp(m.set+inp.main*150*dt,0,k.speed);if(m.set>0)m.at=null;const F=fw(S.q),want=add(add(mul(F,m.set),m.at||[0,0,0]),add(mul(qRot(S.q,[1,0,0]),inp.side*70),mul(qRot(S.q,[0,1,0]),inp.vert*70)));
  const a=limit(mul(sub(want,m.v),2.2),k.acc*agility(S)*(m.set>k.speed*.9?1.15:1)*(En.weak(S)?.5:1)*(.5+.5*shape(S,'naped')));En.battle(S,dt,Math.min(1,len(a)/k.acc));S.thr=mul(a,196/k.acc*.7);m.v=mad(m.v,a,dt);m.p=mad(m.p,m.v,dt);m.hit=Math.max(0,m.hit-dt*3);for(const w in m.g){const G=m.g[w];G.cool-=dt;G.heat=Math.max(0,G.heat-24*dt);if(G.over&&G.heat<35)G.over=false}
  m.sh=Math.min(m.sh,maxShield(S));if(f.t-m.ht>4&&m.sh<maxShield(S)){const u=Math.min(maxShield(S)-m.sh,maxShield(S)*(on(S,'wzmacniacz')?.125:.05)*dt);if(En.use(S,'tarcza',En.shieldCost(u)))m.sh+=u}
  if(plate(S).regen&&S.armor<1)S.armor=Math.min(1,S.armor+plate(S).regen*dt);
  // strzela cała włączona broń; w skały celuje laser górniczy, jeśli jest włączony, bo inna broń rozprasza urobek
  const L=live(S);if(inp.fire&&!L.length&&S.guns.some(Boolean)&&f.t-(f.nl||-9)>4){f.nl=f.t;f.ev.push('gunsoff')}
  if(inp.fire)for(const gun of L){const W=WPN[gun],G=m.g[gun];if(G.cool>0||G.over)continue;
    if(ammo(S,gun)<1){if(!G.dry){G.dry=1;f.ev.push('empty:'+gun)}continue}G.dry=0;
    if(gun==='rakiety'){const t=selected(f),d=t&&sub(t.p,m.p),D=t?len(d):1;if(t&&D<W.range&&dot(d,F)/D>.85)fireRocket(S);continue}
    let best=null,rk=null,bd=1e9;for(const x of foes(f)){const d=sub(x.p,m.p),D=len(d),an=Math.acos(clamp(dot(d,F)/D,-1,1));if(D<W.range&&an<Math.max(.022,classes[x.c].size*1.15/D)&&D<bd){best=x;bd=D}}
    for(const x of f.rocks||[]){const d=sub(x.p,m.p),D=len(d);if(D-x.r<W.range&&Math.acos(clamp(dot(d,F)/D,-1,1))<Math.max(.022,Math.atan(x.r*1.05/D))&&D-x.r<bd){rk=x;bd=D-x.r}}
    if(!W.rock&&f.rocks&&(rk||!foes(f).length)&&L.some(w=>WPN[w].rock))continue;
    const M=muzzles(S,gun),sd={gornik:8,gornik2:8,gornik3:8,laser:0,dzialko:3,jon:4,laser2:5,laser3:6,plazma:7}[gun];if(!En.use(S,gun,W.e*M.length))continue;useAmmo(S,gun,M.length);G.cool=W.cool;G.heat+=W.heat*(on(S,'chlodzenie')&&En.use(S,'chlodzenie',GEAR.chlodzenie.p*W.cool)?.66:1);if(G.heat>=100){G.over=true;f.ev.push('hot:'+gun)}f.ev.push('fire:'+gun);
    if(rk){const e=add(rk.p,mul(norm(sub(m.p,rk.p)),rk.r*.9)),pt=add(e,mul(rdir(),rk.r*.22));for(const o of M)beam(f,o,pt,sd);f.booms.push({p:pt,v:rk.v,t:0,r:gun==='plazma'?7:2.4,spark:1});chip(S,rk,damage(S,gun),gun)}
    else if(best){const e=add(best.p,mul(rdir(),classes[best.c].size*.4)),far=W.near?clamp(1-(bd-W.near)/(W.range-W.near)*.75,.25,1):1;for(const o of M)beam(f,o,e,sd);hurt(S,best,damage(S,gun)*far,W.ks,W.kh);if(gun==='jon'&&best.sh<=0&&!classes[best.c].turret)best.cool=Math.max(best.cool,.8);
      f.booms.push({p:e,v:best.v,t:0,r:gun==='plazma'?7:1.6,spark:gun==='jon'?2:gun==='plazma'?0:1});if(best.hp<=0)kill(S,best);else if(!f.lock||!selected(f)){f.tg=best;f.sel=Math.max(0,foes(f).indexOf(best))}}
    else for(const o of M)beam(f,o,mad(o,F,W.range*.87),sd)}
  En.strain(S,dt,Math.min(1,len(S.thr)/(196*.7)));
  m.heat=Math.max(0,...L.map(w=>m.g[w].heat));m.over=L.some(w=>w!=='rakiety')&&L.every(w=>w==='rakiety'||m.g[w].over);
  // włączony zakłócacz sam niszczy rakiety, które podeszły blisko
  if(on(S,'ecm')&&(m.ecm||0)<=f.t&&f.rk.some(r=>!r.dead&&r.to==='me'&&len(sub(r.p,m.p))<450))ecm(S);
  // pozostałe statki
  for(const x of f.ships){if(x.hp<=0)continue;const c=classes[x.c],T=[...(x.side===1?[{p:m.p,v:m.v,me:1}]:[]),...x.side===2?[]:f.ships.filter(y=>y.hp>0&&y.side!==x.side&&y.side!==2)];x.tt-=dt;x.cool-=dt;x.rc-=dt;if(f.t-(x.ht??-9)>6)x.sh=Math.min(x.ms,x.sh+x.ms*.03*dt);
    let g=null,gd=1e9;for(const y of T){const d=len(sub(y.p,x.p))*(y.me?.8:1);if(d<gd){gd=d;g=y}}if(!g){x.p=mad(x.p,x.v,dt);continue}
    let to=sub(g.p,x.p),D=len(to),big=!!c.turret,dir;if(x.st!=='odwrot'&&!big&&!x.boss&&x.side===1&&x.hp<x.mh*.22&&!x.brave){if(R()<.5)x.st='odwrot';else x.brave=1}
    if(x.st==='odwrot')dir=mul(to,-1/D);else if(big)dir=D>1500?mul(to,1/D):norm(add(cross(mul(to,1/D),[0,1,0]),mul(to,(D-1100)/D/900)));
    else{if(x.st==='atak'&&D<260+c.size*2+(g.me?k.size:20)){x.st='odejście';x.tt=2.2+R()*2.4;x.wp=norm(add(mul(norm(x.v),1),mul(rdir(),1.1)))}if(x.st==='odejście'){dir=x.wp;if(x.tt<=0)x.st='atak'}else{const lead=add(to,mul(sub(g.v,x.v),D/2600));dir=norm(lead)}}
    x.q=qToward(x.q,qLook(dir,qRot(x.q,[0,1,0])),c.turn*.62*dt*(x.boss?1.2:1));const xf=fw(x.q),sp=x.st==='odwrot'?c.speed*1.05:x.st==='atak'?(D<900?c.speed*.55:c.speed*.8):c.speed*.85;x.v=mad(x.v,limit(mul(sub(mul(xf,sp),x.v),1.6),c.acc),dt);x.p=mad(x.p,x.v,dt);
    if(x.st!=='odwrot'&&x.cool<=0&&D<2200){const al=dot(xf,mul(to,1/D));if(big||al>.985){x.cool=(big?1.15:.62)*(.8+R()*.5);const tr=len(cross(sub(g.v,x.v),mul(to,1/D)))/140,sz=(g.me?k.size:classes[g.c].size)/14,ac=clamp(.62*sz**.4-D/5200-tr*.13,.06,.8);for(let i=0;i<(c.turret||1);i++){const hit=R()<ac,o=big?add(x.p,mul(rdir(),c.size*.5)):add(x.p,mul(xf,c.size*.7));
        beam(f,o,hit?add(g.p,mul(rdir(),4)):add(g.p,mul(rdir(),30+R()*60)),1+x.side);if(hit){const dm=6.6*c.guns*(x.c==='krazownik'?.95:x.c==='fregata'?1.15:1.2)*(.6+.4*x.k);if(g.me)hurt(S,'me',dm);else{hurt(S,g,dm*1.4,1,1,0,0);if(g.hp<=0)kill(S,g)}}}}}
    if(x.side===1&&x.rc<=0&&(x.c==='szerszen'||lvl(x.c)>1||big)&&D>500&&D<2600&&g.me){x.rc=14+R()*10;f.rk.push({p:x.p,v:mad(x.v,xf,80),t:0,to:'me',side:1,q:x.q});f.ev.push('warn')}}
  // rakiety
  for(const r of f.rk){r.t+=dt;const tg=r.to==='me'?m:r.to,ok=r.to==='me'||r.to.hp>0,d=sub(tg.p,r.p),D=len(d);if(ok){const vs=mul(norm(add(d,mul(sub(tg.v,r.v),Math.min(2,D/520)*.6))),r.side?400:560);r.v=mad(r.v,limit(mul(sub(vs,r.v),3),r.side?150:300),dt)}r.p=mad(r.p,r.v,dt);r.q=qLook(norm(r.v),[0,1,0]);
    if(ok&&D<(r.to==='me'?k.size:classes[r.to.c].size)*.8+10){r.dead=1;f.booms.push({p:r.p,v:tg.v,t:0,r:9});f.ev.push('boom');if(r.to==='me')hurt(S,'me',34,1,1,1);else{hurt(S,r.to,WPN.rakiety.dmg);if(r.to.hp<=0)kill(S,r.to)}}else if(r.t>(r.side?9:12))r.dead=1}
  // zestrzelenie wrogiej rakiety ogniem ciągłym
  if(inp.fire&&L.some(w=>w!=='rakiety'&&!m.g[w].over&&!En.cut(S,w)&&ammo(S,w)>0))for(const r of f.rk)if(r.side===1&&!r.dead){const d=sub(r.p,m.p),D=len(d);if(D<900&&dot(d,F)/D>.9994){r.dead=1;f.booms.push({p:r.p,v:r.v,t:0,r:5})}}
  if(f.puffs)scoop(S,f,m,dt);if(f.rocks)rocks(S,f,m,k,dt);
  for(const p of f.pods){p.p=mad(p.p,p.v,dt);p.q=qMul(p.q,qAxis([.6,.8,0],dt*.7));const d=sub(m.p,p.p),D=len(d);if(!on(S,'chwytak')){if(p.n&&D<60&&!p.no){p.no=1;f.ev.push('nohook')}continue}if(p.n&&D<260)p.p=mad(p.p,d,Math.min(1,dt*160/D));if(p.ore&&D<26+k.size*.4){if(S.eco.hold-used(S)<1){if(!p.no){p.no=1;f.ev.push('orefull')}continue}p.got=1;const x=mixOf(S,veinMix(ROCK[f.rock],p.vein));let n=0;for(const g in x){const a=stow(S,g,p.ore*x[g]);n+=a;if(a){f.haul=f.haul||{};const q=refined(S,g);f.haul[q]=(f.haul[q]||0)+a}}S.dug=(S.dug||0)+n;f.ev.push('ore');continue}if(p.n&&!p.ore&&D<26){p.got=1;const n=carries(S,p.g)?Math.min(p.n,S.eco.hold-used(S)):0;if(n>0){const h=S.eco.cargo[p.g]||0;S.eco.paid[p.g]=(S.eco.paid[p.g]||0)*h/(h+n);S.eco.cargo[p.g]=h+n;f.ev.push('pod:'+p.g+':'+n)}else f.ev.push('full')}}
  for(const b of f.beams)b.t-=dt;for(const b of f.booms){b.t+=dt;b.p=mad(b.p,b.v,dt)}
  f.beams=f.beams.filter(b=>b.t>0);f.booms=f.booms.filter(b=>b.t<(b.spark?.25:1.8));f.rk=f.rk.filter(r=>!r.dead);f.pods=f.pods.filter(p=>!p.got);f.ships=f.ships.filter(s=>s.hp>0&&!(s.st==='odwrot'&&len(sub(s.p,m.p))>4500));
  if(S.hull<=0){S.hull=0;return'dead'}
  if(f.rocks){if(f.raid&&f.t>f.raid){f.raid=0;f.raided=1;const a=ambush(S,f.danger,0);a.foes=a.foes.slice(0,3);spawn(S,f,a);call(S,f,9+R()*9);f.won=false;f.ev.push('raid:'+a.foes.length)}const l=foes(f);if(f.raided&&!l.length&&!f.won){f.won=true;f.ev.push('raidwon')}if(l.length&&l.every(x=>len(sub(x.p,m.p))>8000))return'fled';return len(m.p)>6000?'out':''}
  const l=foes(f),nt=neutrals(f);if(!l.length&&nt.length&&!f.crime)return nt.every(x=>len(sub(x.p,m.p))>7000)?'pass':'';
  if(!l.length&&f.crime&&f.cops&&!f.cops.n)return''; // pierwszy patrol zawsze zdąży na miejsce
  if(!l.length){if(!f.won){f.won=true;f.ev.push('won')}f.out+=dt;if((!on(S,'chwytak')||!f.pods.some(p=>p.n))&&f.out>3)return'end';if(f.out>90)return'end'}
  else if(l.every(x=>len(sub(x.p,m.p))>8000))return'fled';return''}

// ruch skał i zderzenia ze statkiem gracza
// czerpanie gazu: tyle, ile statek przeleci przez skupisko; wodór najpierw dopełnia zbiornik
const SC=['czerpak3','czerpak2','czerpak'];
function scoop(S,f,m,dt){f.sip=0;for(const x of f.puffs){const D=len(sub(m.p,x.p));if(D>x.r)continue;if(!scoopRate(S)){if(!f.no){f.no=1;f.ev.push('noscoop')}continue}if(!SC.some(k=>on(S,k)&&En.run(S,k,dt)))continue;
    const n=Math.min(x.t,.0105*scoopRate(S)*len(m.v)*dt*(1-.5*(D/x.r)**2)),M=mixOf(S,GAS[f.gas]);let got=0;
    for(const g in M){let q=n*M[g];if(g==='wodor'&&S.fuel<S.tank){const u=Math.min(q,(S.tank-S.fuel)/FUELT);S.fuel=Math.min(S.tank,S.fuel+u*FUELT);f.fuel=(f.fuel||0)+u*FUELT;q-=u;got+=u}
      if(q>0&&S.eco.hold-used(S)>=1){const a=stow(S,g,q);got+=q;if(a){f.haul=f.haul||{};f.haul[g]=(f.haul[g]||0)+a}}}
    if(got<=0){if(!f.full){f.full=1;f.ev.push('orefull')}continue}f.sip=1;x.t-=n;if(x.t<.05){x.dead=1;f.ev.push('puff');rockBroken(S,f.field)}}
  if(S.eco.hold-used(S)>=2)f.full=0;if(f.puffs.some(x=>x.dead))f.puffs=f.puffs.filter(x=>!x.dead)}
// skupisko wskazane kliknięciem albo najlepsze: blisko i przed dziobem
export function puff(S){const f=S.fight,F=fw(S.q);if(!f.puffs)return null;if(f.pick){if(f.puffs.includes(f.pick))return f.pick;f.pick=null}if(f.np&&f.puffs.includes(f.np)&&len(sub(f.np.p,f.me.p))<f.np.r*1.6)return f.np;let b=null,s=1e9;for(const x of f.puffs){const d=sub(x.p,f.me.p),D=len(d),q=D*(1.7-dot(d,F)/(D||1)*.7);if(q<s){s=q;b=x}}return f.np=b}
function rocks(S,f,m,k,dt){for(const x of f.rocks){x.p=mad(x.p,x.v,dt);x.q=qMul(qAxis(x.ax,x.w*dt),x.q);const d=sub(m.p,x.p),D=len(d),lim=x.r*.95+k.size*.6;if(D<lim){const n=mul(d,1/(D||1)),vr=dot(sub(m.v,x.v),n);m.p=add(x.p,mul(n,lim));if(vr<0){m.v=mad(m.v,n,-vr*1.4);m.set=Math.min(m.set,30);m.at=null;if(vr<-25&&f.t-(m.bump||-9)>.6){m.bump=f.t;hurt(S,'me',Math.min(45,(-vr-15)*.3));f.ev.push('bump')}}}}
  f.rocks=f.rocks.filter(x=>!x.dead)}
// skała zaznaczona kliknięciem, a bez niej ta na celowniku albo najbliższa
export function aimed(S){const f=S.fight,F=fw(S.q);if(f.pick){if(!f.pick.dead&&f.rocks&&f.rocks.includes(f.pick))return f.pick;f.pick=null}let b=null,s=1e9;for(const x of f.rocks||[]){const d=sub(x.p,f.me.p),D=len(d),an=Math.acos(clamp(dot(d,F)/D,-1,1)),q=an<Math.max(.03,x.r*1.05/D)?D-1e6:D*(1+an*1.6);if(q<s){s=q;b=x}}return b}
