// Fizyka lotu: grawitacja najbliższego ciała (stożki sklejane), silniki, opór, autopilot, lądowanie.
import {add,sub,mul,mad,dot,cross,norm,len,clamp,limit,anyPerp,smooth,qAxis,qMul,qNorm,qRot,qLook,qToward,qConj} from './math.js';
import {bodies,massive,byId,ports,relPos,relVel,toLocal,toWorld,height,absPos} from './world.js';
import {newTrade,tripFuel,DV} from './trade.js';
import * as En from './energy.js';
import {scoopRate,on,cls,mend,agility,jumpRange,rangeEmpty,military,DRIVE} from './ships.js';
import * as Fight from './combat.js';
import {current,loadSystem,sunOf} from './world.js';
import {drill,rocksLeft,fieldRocks,rockTurn} from './mining.js';
import {starDist,sysById} from './galaxy.js';
import {outlaw,zoneOf} from './law.js';
export const AMAX=196, GEAR=3, WARPS=[0,1,10,100,1000,10000], BAY={x:46,y0:-20,y1:30,z0:35,z1:182,z:105,cruise:-9};
const BP=[0,BAY.y0+GEAR,BAY.z]; // statek na płycie w hangarze stacji
const G9=9.81, AP=112, TAU_AP=3;

export function newState(){
  return{t:14400,seed:1+Math.floor(Math.random()*2e9),mode:'landed',at:'ziemia1',dir:null,F:'ziemia',r:[0,0,0],v:[0,0,0],q:[0,0,0,1],ql:[0,0,0,1],w:[0,0,0],
    ctl:'assist',naped:1,kond:1,heatN:0,heatC:0,set:0,ap:null,gear:true,warp:1,target:'ziemia2',lift:0,thr:[0,0,0],dead:null,visited:['ziemia1'],fine:false,fuel:1,tank:1,eco:newTrade(),sys:'sol',systems:['sol'],ship:'krogulec',sk:1,eq:{n:'k2',tarcza:1,autopilot:1,chwytak:1},pay:14400,spent:0,hull:1,armor:1,rockets:0,shells:0,guns:['laser',null],gun:'laser',missions:[],taken:[],rep:0,law:{},plan:null,dep:null,hold:null,kills:0,trips:0,done:{},hangar:[],depot:{},fight:null}}
export function place(S,id){ // ustaw statek w porcie lub doku
  const o=byId[id];S.at=id;S.site=null;S.drill=false;S.ap=null;S.hold=null;S.set=0;S.w=[0,0,0];S.lift=0;S.dk=0;S.dead=null;S.thr=[0,0,0];S.warp=1;S.gear=true;
  if(o.isPort){S.mode='landed';S.F=o.body.id;S.dir=o.dir.slice();S.ql=qLook(anyNorth(o.dir),o.dir)}
  else{S.mode='docked';S.F=o.par.id}
  pin(S)}
const anyNorth=u=>norm(sub([0,1,0],mul(u,u[1])));
export function pin(S){ // pozycja statku stojącego
  const o=byId[S.at];
  if(S.mode==='landed'){const F=byId[S.F],R=F.R+height(F,S.dir)+GEAR;
    S.r=toWorld(F,mul(S.dir,R),S.t);S.v=cross([0,F.w,0],S.r);S.q=qMul(qAxis([0,1,0],(F.th0+F.w*S.t)%(2*Math.PI)),S.ql)}
  else if(S.mode==='docked'){const F=byId[S.F];S.r=add(relPos(o,F,S.t),BP);S.v=relVel(o,F,S.t);const k=S.dk||0,a=Math.PI*k*k*(3-2*k);S.q=qLook([Math.sin(a),0,Math.cos(a)],[0,1,0])}} // dk: ile zostało obrotu na obrotnicy doku
export const fwd=S=>qRot(S.q,[0,0,-1]);
export const upv=S=>qRot(S.q,[0,1,0]);
export function altitude(S){const F=byId[S.F],R=len(S.r);return R-F.R-ground(F,S.r,S.t)}
// wysokość terenu pod punktem; z dala od powierzchni łagodnie przechodzi w wysokość nad średnim promieniem
function ground(F,r,t){if(!F.solid)return 0;const a=len(r)-F.R;return a>F.hmax*4?0:height(F,norm(toLocal(F,r,t)))*smooth(F.hmax*4,F.hmax*1.5,a)}
export const surfVel=(F,r)=>cross([0,F.w,0],r);
const gravAcc=(F,r)=>{const l=len(r);return mul(r,-F.mu/(l*l*l))};
// Układ odniesienia prędkości: stacja w pobliżu, powierzchnia albo ciało dominujące
export function reference(S){const F=byId[S.F];
  for(const b of bodies)if((b.kind==='station'||b.kind==='roj')&&b.par===F&&len(sub(relPos(b,F,S.t),S.r))<4e4)return{b,kind:'station',v:relVel(b,F,S.t),a:gravAcc(F,relPos(b,F,S.t))};
  const alt=len(S.r)-F.R;if(F.solid&&alt<1e5){const v=surfVel(F,S.r);return{b:F,kind:'surface',v,a:cross([0,F.w,0],v)}}
  return{b:F,kind:'body',v:[0,0,0],a:[0,0,0]}}
export function targetPos(S,id=S.target){const o=byId[id],F=byId[S.F];
  return o.isPort?add(relPos(o.body,F,S.t),toWorld(o.body,mul(o.dir,o.r),S.t)):relPos(o,F,S.t)}
export function targetVel(S,id=S.target){const o=byId[id],F=byId[S.F];
  return o.isPort?add(relVel(o.body,F,S.t),surfVel(o.body,toWorld(o.body,mul(o.dir,o.r),S.t))):relVel(o,F,S.t)}

const prof=(d,A,tau)=>A*tau*(Math.sqrt(1+2*d/(A*tau*tau))-1);
export function profTime(d,A=AP,tau=TAU_AP){return Math.sqrt(2*d/A)+tau*Math.log(1+d)*.4}
// przyspieszenie prowadzące do punktu o zadanym ruchu
function seek(S,goal,gv,ga,A,tau,tc,g){
  const d=sub(goal,S.r),D=len(d),dir=D>1e-6?mul(d,1/D):[0,1,0],vr=sub(S.v,gv),u=Math.sqrt(1+2*D/(A*tau*tau)),vd=A*tau*(u-1);
  const cl=dot(vr,dir),ff=clamp(cl,0,vd)/(tau*u);
  let a=mul(sub(mul(dir,vd),vr),1/tc);if(cl>vd*.5)a=mad(a,dir,-ff*Math.min(vd,cl)/Math.max(vd,1e-9));
  return{a:sub(add(a,ga),g),D,vrel:len(vr)}}

export const needFuel=(S,id=S.target)=>tripFuel(len(sub(targetPos(S,id),S.r)));
export function engage(S,id=S.target){if(S.mode==='dead'||S.fight)return;if(!S.eq.autopilot)return'brak';if(S.at!==id&&S.site!==id&&needFuel(S,id)>S.fuel)return'fuel';if(S.mode==='landed'||S.mode==='docked'){if(S.at===id||S.site===id)return false;launch(S);if(S.from==='docked')S.l0=S.lift=18}S.hold=null;S.ap={id,phase:'lot',eta:0};
  if(!S.safe&&S.trips>1)plan(S,id);return true}
// zdarzenie na trasie losuje się raz na wylot z portu: ponowne włączenie autopilota, zmiana celu ani wczytanie gry go nie zmienia; list gończy czeka zawsze na swojej trasie
function plan(S,id){const boss=S.missions.find(m=>m.k==='gonczy'&&!m.dead&&m.to===id&&S.t<m.end),hot=S.missions.some(m=>m.hot),D=current.sys.danger;let P=S.plan;
  if(!P){P=S.plan={from:S.dep};if(Math.random()<Math.min(.8,D*.5+(hot?.4:0)+(outlaw(S)?.4:0)+Math.min(D*.3,S.kills*.01)))P.amb={...spot(S,id),boss:null,hot};
    // albo spotkanie ze statkiem cywilnym, które gracz może pominąć
    else if(Math.random()<.45){const c=CIVIL[Math.floor(Math.random()*CIVIL.length)];P.civ={...spot(S,id),l:Math.random()<.25?[c,CIVIL[Math.floor(Math.random()*4)]]:[c]}}}
  if(boss&&(!P.boss||P.boss.boss!==boss.id))P.boss={left:.35+Math.random()*.35,boss:boss.id,hot};joinPlan(S)}
// podpina zaplanowane zdarzenie do autopilota; przy innym celu zachowuje przebytą część drogi
export function joinPlan(S){const P=S.plan,A=S.ap;if(!P||!A)return;const m=P.boss&&S.missions.find(m=>m.id===P.boss.boss);A.amb=m&&!m.dead&&m.to===A.id?P.boss:P.amb||null;A.civ=A.amb?null:P.civ||null;const D=len(sub(targetPos(S,A.id),S.r));for(const x of[A.amb,A.civ])if(x&&x.to!==A.id){if(x.d0)x.d0=D/clamp((x.d||x.d0)/x.d0,.05,1);x.to=A.id}}
const CIVIL=['wol','gzik','jaskolka','bizon','kret','wedrowiec','tabor','walen','nornik'];
// miejsce zdarzenia na trasie: w układach LS co trzecie wypada tuż przy porcie, gdzie czuwa policja
const spot=(S,id)=>{const near=zoneOf(S.sys)==='LS'&&!byId[id].mine&&byId[id].kind!=='roj'&&Math.random()<.35;return{near,left:near?.02+Math.random()*.02:.35+Math.random()*.35}};
// podlot do spotkanego statku
export function meet(S){const m=S.meet;if(!m||!S.ap)return false;const id=S.ap.id;S.meet=null;S.ap=null;S.set=0;S.ctl='newton';Fight.start(S,{kind:'spotkanie',foes:[],civ:m.l,near:m.near,ap:id});S.event={k:'meet',n:m.l.length};return true}
export function launch(S){if(S.mode!=='landed'&&S.mode!=='docked')return;S.dep=S.at||S.site||'teren';if(S.plan&&S.plan.from!==S.dep)S.plan=null;S.from=S.mode;S.mode='fly';S.at=S.site=null;S.drill=false;S.l0=S.lift=S.from==='docked'?11:4;S.set=0;S.hold=null;S.warp=1;S.lastAlt=0;if(S.fuel<=0)S.event={k:'empty'}}

// Czerpak tankuje na niskiej orbicie gazowego olbrzyma, kolektor w pobliżu gwiazdy. Granica przy gwieździe zależy od ciążenia, żeby statek mógł tam bezpiecznie krążyć
const SCOOP=2e6;
export const scooping=S=>{const F=byId[S.F];return S.mode==='fly'&&!S.fight&&S.fuel<S.tank&&(F.kind==='gas'?!!scoopRate(S)&&S.alt<SCOOP:F.kind==='star'&&!!on(S,'kolektor')&&len(S.r)<F.av*1.35)};
function autopilot(S,dt,g){
  const F=byId[S.F],o=byId[S.ap.id],B=o.isPort?o.body:o,t=S.t,tc=Math.max(.5,3.5*dt);
  const bp=relPos(B,F,t),bv=relVel(B,F,t),q=sub(S.r,bp),r=len(q),up=norm(S.r),alt=S.alt;
  const bAcc=x=>F===x?[0,0,0]:mul(sub(relVel(x,F,t+30),relVel(x,F,t-30)),1/60);
  let goal,gv,ga,A=AP,tau=TAU_AP,done=null;const ap=S.ap;
  // start: pionowo w górę ponad teren
  if(F.solid){const need=(F.atm?12e3:8e3);const near=o.isPort&&B===F&&len(sub(targetPos(S,ap.id),S.r))<6e4;
    if(ap.phase!=='podejście'&&alt<need*.9&&!near&&(ap.phase==='wznoszenie'||ap.phase==='lot')){ap.phase='wznoszenie';ap.eta=30;
      const sv=surfVel(F,S.r),vz=Math.min(900,30+alt*.25);S.face={f:null,up};return limit(sub(add(mul(sub(add(sv,mul(up,vz)),S.v),1/Math.max(1,tc)),[0,0,0]),g),AMAX*.45)}
    if(ap.phase==='wznoszenie')ap.phase='lot'}
  if(ap.phase==='lot'&&alt>15e3)S.gear=false;
  if(o.isPort){
    const u=toWorld(B,o.dir,t),pad=mul(u,o.r+GEAR),h=dot(sub(q,pad),u),side=sub(sub(q,pad),mul(u,h)),sl=len(side);
    if(ap.phase!=='podejście'&&sl<1500&&h<14e3&&h>0)ap.phase='podejście';
    if(ap.phase==='podejście'){S.gear=true;A=14;tau=5;
      // najpierw nad płytę, potem w dół
      const hold=Math.max(0,Math.min(h,(sl-6)*4));goal=add(bp,mul(u,o.r+GEAR-.6+hold));
      gv=add(bv,cross([0,B.w,0],goal=goal));if(F===B)gv=surfVel(B,goal);ga=F===B?cross([0,B.w,0],gv):[0,0,0];S.face={f:sl>25?mul(side,-1/sl):null,up:u};
      const k=seek(S,goal,gv,ga,A,tau,tc,g);ap.eta=profTime(k.D,A,tau);ap.soft=true;return limit(k.a,60)}
    goal=add(bp,mul(u,o.r+9000));gv=add(bv,surfVel(B,mul(u,o.r+9000)));ga=add(bAcc(B),cross([0,B.w,0],surfVel(B,mul(u,o.r))))}
  else if(o.kind==='station'){
    ga=F===o.par?gravAcc(F,bp):bAcc(o);gv=bv;const off=q,side=Math.hypot(off[0],off[1]);
    if(ap.phase!=='dokowanie'&&len(sub(off,[0,0,1600]))<60)ap.phase='dokowanie';
    if(ap.phase==='dokowanie'){S.gear=true;A=10;tau=4;
      // najpierw w osi wlotu, potem w głąb hangaru, na końcu w dół na płytę
      const lat=Math.hypot(off[0],off[1]-BAY.cruise),out=off[2]>BAY.z1+8&&off[2]<700?clamp((lat-5)*10,0,145):0;goal=add(bp,[0,BP[1]-.4+clamp((off[2]-BAY.z-.5)*4,0,BAY.cruise-BP[1]),BAY.z+out]);S.face={f:[0,0,-1],up:[0,1,0]};const k=seek(S,goal,gv,ga,A,tau,tc,g);ap.eta=profTime(k.D,A,tau);return limit(k.a,60)}
    goal=add(bp,[0,0,1600]);
    // nadlot od tyłu: łukiem obok pierścienia, nie przez niego
    if(off[2]<0&&side*1600/(1600-off[2])<620){const u=side<1?[1,0]:[off[0]/side,off[1]/side];goal=add(bp,[u[0]*1100,u[1]*1100,1100])}}
  else{const Ro=B.kind==='star'?on(S,'kolektor')?B.av*1.15:Math.max(B.R*4,B.av*1.7):B.kind==='gas'?scoopRate(S)?B.R+SCOOP*.6:Math.max(B.R*2.6,B.av*1.4):B.R*1.35+(B.atm?B.atm.H*8:0),n=norm(q),tg=norm(cross([0,1,0],n));
    goal=add(bp,mul(n,Ro));const vc=Math.sqrt(B.mu/Ro);gv=add(bv,mul(tg,vc));ga=add(bAcc(B),mul(n,-vc*vc/Ro));
    if(B.kind==='roj'){if(r<Ro*1.12&&len(sub(S.v,gv))<40){enterField(S,B);return[0,0,0]}}else if(Math.abs(r-Ro)<Ro*.01&&len(sub(S.v,gv))<25)done='orbita'}
  if(done){S.ap=null;S.ctl='newton';S.event={k:'orbit',id:o.id};return[0,0,0]}
  // omijanie ciał leżących na drodze
  const D0=len(sub(goal,S.r));let vcap=Infinity,rest=0;
  // od najdalszego do najbliższego, żeby ostatni punkt pośredni omijał ciało tuż przed statkiem
  const near=massive.map(b=>({b,p:relPos(b,F,t)})).sort((x,y)=>len(sub(S.r,y.p))-len(sub(S.r,x.p)));
  for(const{b,p}of near){
    const a=sub(S.r,p),e=sub(goal,p),ra=len(a),re=len(e);if(ra>D0*1.5+b.R*4&&re>D0*1.5+b.R*4)continue;
    const Rs=b.R+(b.hmax||0)+(b.atm?b.atm.H*4:0),Rc=Math.min(b.av+(b.atm?b.atm.H*4:0),ra*.9995,re*.9995);
    const ab=sub(e,a),k=clamp(-dot(a,ab)/dot(ab,ab),0,1);if(k<=0||k>=1)continue;
    if(len(mad(a,ab,k))>=Rc)continue;
    const Rw=Math.max(b.av*(b.kind==='star'?1.3:1.16),Rs*1.1),an=mul(a,1/ra);let tg=sub(norm(e),mul(an,dot(norm(e),an)));tg=len(tg)<1e-4?anyPerp(an):norm(tg);
    const ph=Math.acos(Math.min(1,Rw/ra))+.35,w=mul(add(mul(an,Math.cos(ph)),mul(tg,Math.sin(ph))),Rw),wp=add(p,w);
    rest+=len(sub(goal,wp));const lim=.35*AP*Rw;vcap=Math.min(vcap,Math.sqrt(lim+2*AP*.8*Math.max(0,ra-Rw*1.1)));goal=wp;gv=relVel(b,F,t);ga=[0,0,0]}
  const d=sub(goal,S.r),D=len(d),tot=D+rest;let k;
  if(vcap<Infinity){const vd=Math.min(prof(tot,A,tau),vcap);k={a:sub(mul(sub(add(mul(d,vd/D),gv),S.v),1/tc),g)}}
  else k=seek(S,goal,gv,ga,A,tau,tc,g);
  ap.eta=profTime(tot,A,tau);
  const a=limit(k.a,AMAX);S.face={f:norm(d)}; // cały lot dziobem do przodu: przy zwalnianiu pracują silniki hamujące na dziobie
  // ostatni odcinek nad powierzchnią: poziomo, dziobem do celu
  if(o.isPort&&len(sub(S.r,goal))<4e4){const e=sub(targetPos(S,ap.id),S.r),h=mad(e,up,-dot(e,up)),l=len(h);S.face={f:l>25?mul(h,1/l):null,up}}
  else if(o.kind==='station'&&len(sub(S.r,goal))<3e4){const sl=sub(S.v,gv);S.face={f:len(sub(q,[0,0,1600]))<320&&(len(sl)<30||sl[2]<0)?[0,0,-1]:norm(d),up:[0,1,0]}}
  return a}

// docelowa wysokość: silnik sam zmienia prędkość pionową i patrzy na teren przed statkiem, ruch w poziomie zostaje przy pilocie
export const ALTMAX=1.5e6;const HMIN=10;
export const canHold=S=>S.mode==='fly'&&!S.fight&&!S.ap&&byId[S.F].kind!=='star'&&S.alt<3e6;
export function setHold(S,h){if(!canHold(S))return false;S.hold=clamp(h,HMIN,ALTMAX);S.holdOk=false;return true}
// wyhamowanie do zera względem stacji, powierzchni albo ciała; w scenie walki lub zbierania względem wybranej skały
export function stop(S){if(S.mode!=='fly')return false;if(S.fight){Fight.halt(S);return true}S.ap=null;S.meet=null;S.hold=null;S.set=0;S.ctl='assist';return true}
export const stopped=S=>S.mode==='fly'&&(S.fight?S.fight.me.set===0:!S.ap&&S.ctl==='assist'&&S.set===0&&!!S.ref&&len(sub(S.v,S.ref.v))<2);
function level(S,dt,a,g){const F=byId[S.F],R=len(S.r),u=mul(S.r,1/R),vz=dot(S.v,u),sv=F.solid?surfVel(F,S.r):[0,0,0],h=ground(F,S.r,S.t);let top=h;
  if(F.solid&&S.alt<F.hmax*4){const vs=sub(S.v,sv),vt=mad(vs,u,-dot(vs,u)),l=len(vt);if(l>3)for(const s of[.4,.9,1.6,2.8,5,9,17,32])top=Math.max(top,ground(F,add(S.r,mul(vt,s)),S.t))}
  const e=S.hold-(S.alt-GEAR)+top-h,vd=Math.sign(e)*Math.min(2500,prof(Math.abs(e),12,2.5)),vh=mad(S.v,u,-vz);
  if(!S.holdOk&&Math.abs(e)<Math.max(1.5,S.hold*.01)&&Math.abs(vz)<3){S.holdOk=true;if(!S.event)S.event={k:'level'}}
  const ar=clamp((vd-vz)/Math.max(.5,3*dt)-dot(g,u)-dot(vh,vh)/R,-AMAX,AMAX),at=limit(mad(a,u,-dot(a,u)),Math.sqrt(Math.max(0,AMAX*AMAX-ar*ar)));return mad(at,u,ar)}
function control(S,dt,inp,g){const a=steer(S,dt,inp,g);return S.hold==null||S.ap||S.lift>0?a:level(S,dt,a,g)}
function steer(S,dt,inp,g){
  if(S.ap&&(S.lift<=0||S.from!=='docked')){S.lift=0;return autopilot(S,dt,g)}
  const turn=S.from==='docked'&&S.lift>0&&S.dk>0;S.face=S.ap||turn?{f:[0,0,1],up:[0,1,0]}:null;const ref=S.ref,f=fwd(S),up=upv(S),rt=qRot(S.q,[1,0,0]);
  if(S.lift>0){S.lift-=dt;const e=S.l0-S.lift,u=S.from!=='docked'?mul(norm(S.r),26):e<1.6?[0,3.4,0]:[0,0,Math.min(110,4+9*(e-1.6)**1.45)];return limit(sub(add(mul(sub(add(ref.v,u),S.v),1/Math.max(.5,3*dt)),ref.a),g),AMAX)}
  if(S.ctl==='assist'){
    const vv=ref.kind==='surface'?clamp(S.alt*.22,1.6,400):60,U=ref.kind==='surface'?norm(S.r):up;
    let vs=add(mul(f,S.set),add(mul(rt,inp.side*25),mul(U,inp.vert*vv)));
    return limit(sub(add(mul(sub(add(ref.v,vs),S.v),1/Math.max(.4,3*dt)),ref.a),g),AMAX)}
  const m=S.fine?14:AMAX;return add(mul(f,(inp.main>0?m:m*.5)*inp.main),add(mul(rt,inp.side*m*.25),mul(up,inp.vert*m*.25)))}

function maxStep(S){const F=byId[S.F],r=len(S.r);let m=.02*Math.sqrt(r**3/F.mu);
  for(const b of massive){const p=relPos(b,F,S.t),d=b===F?Math.max(S.alt,1):Math.max(len(sub(S.r,p))-b.R,1),v=len(sub(S.v,b===F?(b.solid?surfVel(F,S.r):[0,0,0]):relVel(b,F,S.t)));m=Math.min(m,Math.max(.012,.08*d/(v+1)))}
  if(S.ap){m=Math.min(m,Math.max(.03,S.ap.eta*.015));if(S.ap.phase!=='lot')m=Math.min(m,.12)}
  if(S.lift>0||(S.ctl==='assist'&&S.ref&&S.ref.kind!=='body'))m=Math.min(m,.2);if(S.hold!=null)m=Math.min(m,.25);return m}

function step(S,dt,inp){
  const F=byId[S.F],g=gravAcc(F,S.r);S.ref=reference(S);let a=control(S,dt,inp,g);S.thr=a;if(S.fuel<=0)a=S.thr=[0,0,0];else{S.fuel-=len(a)*dt/DV;if(S.fuel<=0){S.fuel=0;S.ap=null;S.warp=1;S.event={k:'empty'}}}
  mend(S,dt*En.duty(S));if(scooping(S)){S.fuel=Math.min(S.tank,S.fuel+En.duty(S,'',1)*dt*.0015*(byId[S.F].kind==='gas'?scoopRate(S):1));if(S.fuel>=S.tank)S.event={k:'scooped'}}
  S.v=mad(S.v,add(a,g),dt);
  if(F.atm&&F.solid){const h=len(S.r)-F.R,rho=F.atm.rho*Math.exp(-h/F.atm.H);if(rho>1e-7){const sv=surfVel(F,S.r),vr=sub(S.v,sv),k=1/(1+1.6e-4*rho*len(vr)*dt);S.v=add(sv,mul(vr,k));S.dyn=rho*dot(vr,vr)}else S.dyn=0}else S.dyn=0;
  S.r=mad(S.r,S.v,dt);S.t+=dt;
  // zmiana sfery wpływu
  const F0=S.F;
  if(F.par&&len(S.r)>F.soi*1.02+1){S.r=add(S.r,relPos(F,F.par,S.t));S.v=add(S.v,relVel(F,F.par,S.t));S.F=F.par.id}
  else for(const b of massive)if(b.par===F){const p=relPos(b,F,S.t);if(len(sub(S.r,p))<b.soi){S.r=sub(S.r,p);S.v=sub(S.v,relVel(b,F,S.t));S.F=b.id;break}}
  S.alt=altitude(S);if(S.hold!=null&&(S.F!==F0||F.kind==='star'||S.alt>3e6))S.hold=null;contact(S)}

function crash(S,why){S.mode='dead';S.booms=[{p:[0,0,0],v:[0,0,0],t:0,r:cls(S).size}];S.dead=why;S.ap=null;S.warp=1;S.event={k:'crash',why}}
// rój planetoid: osobna scena, w której skały są blisko statku
// skały roju wokół statku, od najbliższej: x z fieldRocks, p względem statku
export function seenRocks(S,b){if(b.gas)return[];const o=sub(relPos(b,byId[S.F],S.t),S.r);return fieldRocks(b).map((x,i)=>{const p=add(o,x.p);return{x,i,p,d:Math.max(0,len(p)-x.r),q:rockTurn(x,S.t)}}).sort((a,b)=>a.d-b.d)}
// rój albo obłok, przy którym jest statek poza sceną roju
export const nearField=S=>S.mode==='fly'&&!S.fight&&!S.ap?bodies.find(b=>b.kind==='roj'&&b.par===byId[S.F]&&len(sub(S.r,relPos(b,byId[S.F],S.t)))<b.R*1.6)||null:null;
export const drift=(S,b)=>len(sub(S.v,relVel(b,byId[S.F],S.t)));
export function enterField(S,b){S.ap=null;S.hold=null;S.plan=null;S.dep=b.id;S.set=0;S.ctl='newton';S.warp=1;const slow=drift(S,b)<2;S.v=relVel(b,byId[S.F],S.t);S.still=null;const n=rocksLeft(S,b.id),seen=seenRocks(S,b).filter(o=>o.d<2600).slice(0,Math.min(n,10));if(!n){S.left=b.id;S.event={k:'fieldempty',id:b.id};return}Fight.start(S,{kind:'roj',foes:[],field:b,n,seen,danger:current.sys.danger,zone:current.sys.zone});if(slow){S.fight.me.v=[0,0,0];S.fight.me.set=0}S.event={k:'field',id:b.id}}
function contact(S){const F=byId[S.F];
  if(!S.ap)for(const b of bodies)if(b.kind==='roj'&&b.par===F){const l=len(sub(S.r,relPos(b,F,S.t)));if(S.left===b.id){if(l>b.R*1.15)S.left=null;
    // po odlocie wystarczy zatrzymać statek w roju na 2 sekundy, żeby skały znowu dało się kruszyć
    else if(l<b.R&&stopped(S)&&rocksLeft(S,b.id)){if(S.still==null||S.still>S.t)S.still=S.t;if(S.t-S.still>2){enterField(S,b);return}}else S.still=null}else if(l<b.R&&len(sub(S.v,relVel(b,F,S.t)))<400){enterField(S,b);return}}
  if(F.kind==='star'&&len(S.r)<F.R*1.25)return crash(S,'Kadłub stopił się w koronie gwiazdy.');
  if(F.kind==='gas'&&S.alt<-2e5)return crash(S,'Ciśnienie w głębi gazowego olbrzyma zgniotło statek.');
  for(const b of bodies)if(b.kind==='station'&&b.par===F){const d=sub(S.r,relPos(b,F,S.t)),l=len(d);if(l>700)continue;
    const v=len(sub(S.v,relVel(b,F,S.t)));
    if(S.ap&&!(S.ap.id===b.id&&S.ap.phase==='dokowanie'))continue; // autopilot omija konstrukcję
    const dock=()=>{const nose=fwd(S)[2];S.trips++;place(S,b.id);if(nose<0){S.dk=1;pin(S)}S.event={k:'dock',id:b.id}};
    if(S.ap){if(Math.abs(d[2]-BAY.z)<3&&d[1]<BP[1]+.05&&v<4)dock();continue}
    const R=Math.hypot(d[0],d[1]),leave=S.lift>0||S.from==='docked'&&l<520&&d[2]>0&&dot(sub(S.v,relVel(b,F,S.t)),d)>0;
    const inside=Math.abs(d[0])<BAY.x-4&&d[1]>BAY.y0+1&&d[1]<BAY.y1-3&&d[2]>BAY.z0+5;
    if(!leave&&R<90&&d[2]>BAY.z0&&d[2]<350&&(inside||d[2]>BAY.z1+6)){
      if(v<=45){if(S.fuel<=0)return dock();S.ap={id:b.id,phase:'dokowanie',eta:0};S.event={k:'bay',id:b.id};return} // wieża przejmuje stery i wprowadza statek
      if(d[2]<BAY.z1+20)return crash(S,'Zderzenie ze stacją przy '+Math.round(v)+' m/s.')}
    if(leave&&inside)continue;
    if(Math.abs(d[2])<55&&R>380&&R<480||R<155&&Math.abs(d[2])<190||R<130&&d[2]<0&&d[2]>-250||Math.abs(d[2]+268)<10&&Math.abs(d[0])<330&&Math.abs(d[1])<90)return crash(S,'Zderzenie z konstrukcją stacji.')}
  if(!F.solid||S.alt>GEAR+.02)return;
  const u=norm(S.r),vr=sub(S.v,surfVel(F,S.r)),vz=dot(vr,u),vh=len(mad(vr,u,-vz)),tilt=dot(upv(S),u);
  if(S.lift>0||vz>.3){if(S.alt<GEAR){S.r=mul(u,len(S.r)+GEAR-S.alt);S.alt=GEAR}return}
  if(!S.gear&&!S.ap)return crash(S,'Lądowanie bez wysuniętego podwozia.');
  if(vz<-10)return crash(S,'Zbyt szybkie opadanie: '+Math.round(-vz)+' m/s.');
  if(vh>9)return crash(S,'Zbyt duża prędkość pozioma: '+Math.round(vh)+' m/s.');
  if(tilt<.8&&!S.ap)return crash(S,'Statek przewrócił się przy przyziemieniu.');
  const d=norm(toLocal(F,S.r,S.t));S.dir=d;let f=toLocal(F,fwd(S),S.t);f=mad(f,d,-dot(f,d));
  S.ql=qLook(len(f)<.05?anyPerp(d):norm(f),d);S.mode='landed';S.ap=null;S.set=0;S.w=[0,0,0];S.warp=1;S.thr=[0,0,0];
  S.trips++;const p=F.ports.find(p=>len(sub(p.dir,d))*F.R<900);S.at=p&&!p.mine?p.id:null;S.site=p&&p.mine?p.id:null;S.drill=false;S.event={k:'land',id:S.at,site:S.site,vz:-vz};pin(S)}

function spring(S){const A=S.ap.amb,id=S.ap.id,b=A.boss&&S.missions.find(m=>m.id===A.boss);let sp;
  if(b){sp={kind:'gonczy',foes:[{c:b.ship,k:[1,.9,1.25,1][b.lv],name:b.boss,boss:b.id},...Array.from({length:b.lv},()=>({c:Fight.thug(),k:.8}))]}}else sp=Fight.ambush(S,current.sys.danger,A.hot);if(S.plan)S.plan[b?'boss':'amb']=null;
  S.ap=null;S.set=0;S.ctl='newton';Fight.start(S,{...sp,near:A.near,ap:id});S.event={k:'fight',n:sp.foes.length,boss:b?b.boss:null,hunt:sp.kind==='lowcy',help:!!S.fight.cops}}
function fightFrame(S,real,inp){if(S.warp>1)S.warp=1;S.eff=S.warp;if(!S.warp){return}
  const k=1-Math.exp(-real*7),T=cls(S).turn*Math.sqrt(agility(S)),f=S.fight;
  // ręczny obrót przerywa śledzenie, przechył nie
  if(f.track&&Math.max(Math.abs(inp.rot[0]),Math.abs(inp.rot[1]))>.25){f.track=false;(f.ev=f.ev||[]).push('trackoff')}
  const tr=f.track?Fight.trackTurn(S,T):null;if(f.track&&!tr)f.track=false;S.w=S.w.map((w,i)=>w+((tr&&i<2?tr[i]:inp.rot[i]*T*(i===2?1.6:1))-w)*k);const a=len(S.w)*real;if(a>1e-7)S.q=qNorm(qMul(S.q,qAxis(norm(S.w),a)));
  const r=Fight.step(S,real,inp);if(r==='dead'){S.fight=null;crash(S,'Statek zniszczony w walce.')}else if(r)endFight(S,r)}
export function endFight(S,how='end'){const f=S.fight;if(!f)return;S.fight=null;S.thr=[0,0,0];S.w=[0,0,0];S.event={k:'fightend',how,kr:f.kr,n:f.killed,field:f.field,crime:f.crime,met:f.kind==='spotkanie'};if(f.field){S.left=f.field;S.still=null;S.r=add(S.r,f.me.p)}if(f.ap){S.ap={id:f.ap,phase:'lot',eta:0}}}
// ---- skok międzygwiezdny ----
// zasięg zależy od napędu i masy statku, zużycie od tego, jaką część zasięgu trzeba przeskoczyć
export const jumpFuel=(S,ly)=>.04+.36*ly/Math.max(.1,jumpRange(S));
export const jumpDays=(S,ly)=>(.5+2.5*Math.min(1,ly/Math.max(.1,jumpRange(S))))*(military(S)?.5:1);
const jumpBar=(S,id)=>{const ly=starDist(S.sys,id);if(id===S.sys)return'Jesteś już w tym układzie.';if(!DRIVE[S.eq.n].j)return'Ten statek ma tylko napęd międzyplanetarny.';if(ly>jumpRange(S))return'Za daleko: zasięg skoku to '+jumpRange(S).toFixed(1).replace('.',',')+' roku świetlnego.'+(ly<=rangeEmpty(S)?' Bez ładunku wystarczy.':'');if(Fight.hot(S.fight))return'Nie można skoczyć podczas walki.';if(S.mode!=='fly')return'Najpierw wystartuj.';if(byId[S.F].kind!=='star'&&S.alt<1e6)return'Za blisko '+(byId[S.F].kind==='gas'?'planety':'powierzchni')+': wznieś się ponad 1000 km.';if(S.fuel<jumpFuel(S,ly))return'Za mało paliwa: skok wymaga '+Math.ceil(jumpFuel(S,ly)*100)+'%.';return''};
export function jumpBlock(S,id){const e=jumpBar(S,id),ly=starDist(S.sys,id);return e||(jumpWait(S,ly)?'Kondensator ma '+Math.floor(En.charge(S)*100)+'%, a skok wymaga '+Math.ceil(jumpPower(S,ly)*100)+'%. Naładuje się za '+Math.ceil(jumpWait(S,ly))+' s.':'')}
// sekundy ładowania, gdy do skoku brakuje już tylko energii
export const jumpCharge=(S,id)=>jumpBar(S,id)?0:Math.ceil(jumpWait(S,starDist(S.sys,id)));
export const jumpPower=(S,ly)=>En.jumpNeed(S,ly/Math.max(.1,jumpRange(S))),jumpWait=(S,ly)=>En.wait(S,jumpPower(S,ly));
export function jump(S,id){const e=jumpBlock(S,id);if(e)return e;if(S.fight){endFight(S);S.event=null;S.left=null} // skok z obłoku, roju albo po wygranej walce
  const ly=starDist(S.sys,id),d=jumpDays(S,ly)*86400;S.fuel-=jumpFuel(S,ly);S.t+=d;S.en=Math.max(0,En.charge(S)-En.jumpNeed(S,ly/jumpRange(S)));En.jumpHeat(S,ly/jumpRange(S));mend(S,d*En.duty(S));S.sys=id;S.plan=null;S.dep=null;loadSystem(id);if(!S.systems.includes(id))S.systems.push(id);
  // wyjście ze skoku niedaleko głównej zamieszkanej planety
  const hub=bodies.find(b=>b.kind==='station'),main=bodies.find(b=>b.kind==='terra'&&b.ports.some(p=>!p.mine))||(ports.find(p=>!p.mine)||ports[0]||{}).body||null,tg=main?main.ports.find(p=>!p.mine)||main.ports[0]:hub;let m=main||hub;while(m.par.kind!=='star')m=m.par;const star=m.par;
  const p=relPos(m,star,S.t),o=norm(cross([0,1,0],p));S.F=star.id;S.r=add(p,add(mul(o,1.6e10),mul(norm(p),1.1e10)));S.v=relVel(m,star,S.t);S.w=[0,0,0];S.q=qLook(norm(sub(p,S.r)),[0,1,0]);S.ap=null;S.hold=null;S.set=0;S.warp=1;S.ctl='newton';S.gear=false;S.alt=null;S.from=null;S.lift=0;
  S.target=tg.id;S.event={k:'jump',id};S.alt=altitude(S);S.ref=reference(S);return''}

// Jedna klatka: real = czas rzeczywisty w sekundach
export function advance(S,real,inp){
  S.eff=WARPS[S.warp];
  if(S.mode==='dead')return;
  if(S.fight){fightFrame(S,real,inp);return}
  if(S.mode!=='fly'){S.t+=real*S.eff;En.cruise(S,real*S.eff);if(S.drill&&S.site){const e=S.eff?drill(S,byId[S.site],real*S.eff):'';if(e){S.drill=false;S.warp=Math.min(S.warp,1);S.event={k:'drilled',how:e}}}if(S.dk>0)S.dk=Math.max(0,S.dk-real/4);pin(S);S.alt=S.mode==='landed'?GEAR:altitude(S);S.ref=reference(S);S.thr=[0,0,0];return}
  if(S.alt===undefined||S.alt===null)S.alt=altitude(S);S.ref=reference(S);
  if(S.eff===0){S.thr=[0,0,0];return}
  // obrót ręczny z tłumieniem
  if(!S.ap){const k=1-Math.exp(-real*6);S.w=S.w.map((w,i)=>w+(inp.rot[i]*1.1-w)*k);const a=len(S.w)*real;if(a>1e-7)S.q=qNorm(qMul(S.q,qAxis(norm(S.w),a)));
    if(S.ctl==='assist'&&inp.main){const m=S.ref.kind==='surface'&&S.alt<3000?25:Math.max(40,Math.abs(S.set)*1.1);S.set=clamp(S.set+inp.main*m*real,S.ref.kind==='body'?-2e6:-3000,2e6);if(Math.abs(S.set)<.4)S.set=0}}
  if(S.hold!=null&&inp.vert&&!(S.lift>0)){S.hold=null;if(!S.event)S.event={k:'unhold'}}
  let left=real*S.eff;
  if(S.ap&&S.ap.amb&&S.ap.phase==='lot'){const D=len(sub(targetPos(S,S.ap.id),S.r)),A=S.ap.amb;A.d=D;if(!A.d0)A.d0=D;else if(D<A.d0*A.left&&S.alt>4e5){spring(S);return}}
  if(S.ap&&S.ap.civ&&S.ap.phase==='lot'){const D=len(sub(targetPos(S,S.ap.id),S.r)),A=S.ap.civ;A.d=D;if(!A.d0)A.d0=D;else if(D<A.d0*A.left&&S.alt>4e5){S.meet={l:A.l,near:A.near,t:14};S.ap.civ=null;if(S.plan)S.plan.civ=null;S.event={k:'near'}}}
  if(S.meet&&(!S.ap||(S.meet.t-=real)<=0))S.meet=null;
  if(S.ap){const lim=S.ap.phase==='lot'?Math.max(10,S.ap.eta/1.4):10;S.eff=Math.min(S.eff,lim);left=real*S.eff}
  else if(S.warp>1){const u=norm(S.r),F=byId[S.F],vz=-dot(S.v,u);if(F.solid&&vz>0&&S.alt/vz<S.eff*2.5){S.warp--;S.event={k:'warpdown'}}}
  const tot=left;let n=0;
  while(left>1e-9&&n<160&&S.mode==='fly'){const dt=Math.min(left,maxStep(S));step(S,dt,inp);left-=dt;n++}
  S.eff*=(tot-Math.max(0,left))/tot;En.cruise(S,real*S.eff,scooping(S));
  if(S.mode==='fly'&&S.dk>0&&S.lift<=0)S.dk=0;
  if((S.ap||S.dk>0)&&S.face){let u=S.face.up||norm(S.r),f=S.face.f;if(!f){f=fwd(S);f=mad(f,u,-dot(f,u));f=len(f)<.05?anyPerp(u):norm(f)}
    else if(Math.abs(dot(f,u))>.9){u=upv(S);const k=dot(f,u);if(Math.abs(k)>.8)u=mul(fwd(S),-Math.sign(k))} // prawie pionowo: bez obrotu wokół osi
    S.q=qToward(S.q,qLook(f,u),real*(S.face.up?1.4:.8))}}
