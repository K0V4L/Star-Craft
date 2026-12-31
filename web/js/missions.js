// Zlecenia portowe, reputacja i kronika pilota.
import {allPlaces,systems,sysById,starDist} from './galaxy.js';
import {goods,good,used,places,carries,brought} from './trade.js';
import {reward,shift,repOf,signed} from './law.js';
import {PIR,seatsFree,cls,classes,rangeEmpty} from './ships.js';
const DAY=86400,rnd=s=>()=>(s=(s*48271)%2147483647)/2147483647;
const h=s=>{let x=7;for(const c of s)x=(x*131+c.charCodeAt(0))%2147483629;return x+1};
export const RANK=[[0,'nowicjusz'],[3,'kurier'],[8,'solidny pilot'],[16,'zaufany pilot'],[30,'mistrz szlaków'],[50,'legenda galaktyki']],COMBAT=[[0,'niegroźny'],[2,'zadziorny'],[6,'groźny'],[15,'postrach piratów'],[35,'as']];
export const title=(T,n)=>(T.filter(x=>n>=x[0]).pop()||T[0])[1]; // ranga bywa ujemna
const BOSS='Sęp,Kosa,Rdza,Żyleta,Ponury Jan,Szrama,Czarna Hanka,Kulawy,Zgrzyt,Hiena,Widmo,Trzask,Ruda Greta,Gwóźdź,Milczek,Wujek Kwas'.split(','),
 WHO=['lekarze','górnicy na zmianę','ekipa filmowa','rodzina osadników','inspektorzy','muzycy','geolodzy','turyści'],WHAT=['próbki medyczne','dokumenty sądowe','klucze szyfrowe','rdzeń pamięci','przesyłka dyplomatyczna','pilna poczta'];
export function board(S,port,reach){if(!allPlaces[port])return[];const per=Math.floor(S.t/(2*DAY)),me=allPlaces[port],r=rnd(h(port+per)),out=[],pay=1+Math.min(40,Math.max(0,S.rep))*.02,pick=a=>a[Math.floor(r()*a.length)];
  const all=Object.values(allPlaces).filter(p=>p.sys===me.sys&&p.id!==port),ok=reach?all.filter(p=>reach(p.id)<.85):all,local=ok.length?ok:all,near=Object.values(allPlaces).filter(p=>p.sys!==me.sys&&starDist(p.sys,me.sys)<=Math.max(8.3,Math.min(10,rangeEmpty(S)))),dg=sysById[me.sys].danger,n=6+Math.floor(r()*3);
  for(let i=0;i<n;i++){const q=r(),far=r()<.35&&near.length,to=far?pick(near):pick(local),ly=far?starDist(to.sys,me.sys):0,base=far?900+ly*120:230+r()*260,days=far?9+r()*6:(me.sys==='sol'?5:3)+r()*3,m={id:port+':'+per+':'+i,to:to.id,end:Math.round(S.t+days*DAY),from:port};let kr;
    if(q<.27){m.k='kurier';m.what=pick(WHAT);kr=base*(1+r()*.5);if(r()<.3){m.hot=1;kr*=1.7}}
    else if(q<.47){m.k='pasazer';m.n=1+Math.floor(r()**1.6*11);m.who=pick(WHO);kr=base*(.55+m.n*.42)}
    else if(q<.7){m.k='ladunek';m.g=pick(goods.slice(0,13)).id;m.n=[4,8,12,18,30,60,110][Math.floor(r()**1.4*7)];kr=base*(.6+m.n*.055)+m.n*14}
    else if(q<.83){m.k='popyt';const w=goods.filter(g=>me.econ[g.id]>1.15),g=w.length?pick(w):pick(goods);m.g=g.id;m.n=Math.min(3+Math.floor(r()*14),Math.max(2,Math.ceil(7000/g.base)));m.to=port;m.end=Math.round(S.t+(12+r()*10)*DAY);kr=m.n*g.base*(me.econ[g.id]||1)*1.35+300}
    else{m.k='gonczy';const lv=Math.min(3,Math.floor(r()*(1.4+dg*2)));m.lv=lv;m.boss=pick(BOSS);m.ship=lv>2?'fregata':PIR[lv?1:0][h('statek/'+m.id)%3];m.end=Math.round(S.t+(14+r()*8)*DAY);kr=[1300,3400,6200,14000][lv]*(.9+r()*.3)*(far?1.25:1)}
    m.kr=Math.round(kr*pay*reward(S,me.sys,to.sys)/10)*10;if(!S.taken.includes(m.id)&&!S.missions.some(x=>x.id===m.id))out.push(m)}
  // zlecenia społeczne: prawie bez zapłaty, za to poprawiają reputację w tym układzie; są zawsze, także dla wyjętych spod prawa
  {const q=rnd(h('spol/'+port+per));q();const P=a=>a[Math.floor(q()*a.length)],dl=local.filter(p=>p.where!==me.where),L=dl.length?dl:local.length?local:near;if(L.length)for(let i=0;i<2;i++){const to=P(L),kd=q(),far=to.sys!==me.sys,m={id:port+':'+per+':s'+i,to:to.id,from:port,us:me.sys,end:Math.round(S.t+(far?14:8)*DAY)};
    if(i===0&&kd<.55){m.k='kurier';m.what=P(AID);m.up=12;m.kr=100}
    else if(i===0||kd<.35){m.k='ladunek';m.g=P(['zywnosc','woda','leki']);m.n=P([4,6,10]);m.up=18;m.kr=150}
    else{const lv=dg>.5&&q()<.5?1:0;m.k='gonczy';m.lv=lv;m.boss=P(BOSS);m.ship=PIR[lv][h('statek/'+m.id)%3];m.up=25+lv*5;m.kr=300+lv*400;m.end+=8*DAY}
    if(!S.taken.includes(m.id)&&!S.missions.some(x=>x.id===m.id))out.unshift(m)}}
  return out}
const AID=['leki dla szpitala','krew dla rannych','filtry powietrza','części do respiratorów','szczepionki'];
export function text(m){const p=allPlaces[m.to],w=p.name+' ('+p.where+(p.sys==='sol'||p.where.startsWith(sysById[p.sys].name)?'':', '+sysById[p.sys].name)+')';switch(m.up?'s'+m.k:m.k){
  case'skurier':return['Pomoc: '+m.what,'Zawieź do: '+w+'.'];
  case'sladunek':return['Pomoc: '+good[m.g].name.toLowerCase()+' dla potrzebujących, '+m.n+' t','Zawieź do: '+w+'. Ładunek czeka w porcie.'];
  case'sgonczy':return['Dla policji: '+m.boss+', '+classes[m.ship].role,'Czai się na szlaku do: '+w+'. Trudność '+(m.lv+1)+' z 4.'];
  case'kurier':return['Kurier: '+m.what,'Dostarcz do: '+w+(m.hot?'. Ktoś może chcieć to przechwycić.':'.')];
  case'pasazer':return['Pasażerowie: '+m.who+' ('+m.n+')','Zawieź do: '+w+'.'];
  case'ladunek':return['Transport: '+good[m.g].name.toLowerCase()+', '+m.n+' t','Zawieź do: '+w+'. Ładunek czeka w porcie.'];
  case'popyt':return['Zapotrzebowanie: '+good[m.g].name.toLowerCase()+', '+m.n+' t','Zdobądź towar i przywieź go do: '+w+'.'];
  case'gonczy':return['List gończy: '+m.boss+', '+classes[m.ship].role,'Czai się na szlaku do: '+w+'. Trudność '+(m.lv+1)+' z 4.']}}
export function accept(S,m){if(S.missions.length>=8&&!ready(S,m))return'Masz już 8 zleceń.';if(m.k==='pasazer'&&seatsFree(S)<m.n)return'Za mało miejsc pasażerskich: trzeba '+m.n+', masz '+seatsFree(S)+'.';
  if(!carries(S,m.g))return'Do zwierząt trzeba zamontować podtrzymywanie życia.';if(m.k==='ladunek'&&S.eco.hold-used(S)<m.n)return'Za mało miejsca w ładowni: trzeba '+m.n+' t.';S.missions.push(m);S.taken.push(m.id);if(S.taken.length>80)S.taken.splice(0,40);return''}
export function drop(S,id){const m=S.missions.find(x=>x.id===id);if(m){S.missions=S.missions.filter(x=>x!==m);S.rep=Math.max(-10,S.rep-1)}}
// rozlicz zlecenia po przybyciu; zwraca komunikaty
// dostawa do portu, w którym stoi statek: liczy się tylko towar przywieziony, kupiony na miejscu nie
export const ready=(S,m)=>m.k==='popyt'&&m.to===S.at&&S.t<=m.end&&brought(S,m.g)>=m.n;
export function arrive(S){const out=[];for(const m of[...S.missions]){if(S.t>m.end&&!m.dead){S.missions=S.missions.filter(x=>x!==m);S.rep=Math.max(-10,S.rep-1);out.push('Zlecenie po terminie: '+text(m)[0]+'.');continue}
    if(m.k==='gonczy'){if(!m.dead)continue}else if(m.to!==S.at)continue;
    if(m.k==='popyt'&&brought(S,m.g)<m.n)continue;out.push(...settle(S,m))}
  return out}
export function settle(S,m){const out=[];if(m.k==='popyt'){S.eco.cargo[m.g]-=m.n;if(!S.eco.cargo[m.g]){delete S.eco.cargo[m.g];delete S.eco.paid[m.g]}}
    S.missions=S.missions.filter(x=>x!==m);S.eco.kr+=m.kr;S.rep+=m.k==='gonczy'?2:1;S.done.jobs=(S.done.jobs||0)+1;out.push('Zlecenie wykonane: +'+m.kr.toLocaleString('pl-PL')+' kr.');if(m.up){shift(S,m.up,m.us);out.push('Reputacja w układzie '+(m.us==='sol'?'Słonecznym':sysById[m.us].name)+': '+signed(repOf(S,m.us))+'.')}
  return out}
export function wreckMissions(S){const n=S.missions.length;S.missions=S.missions.filter(m=>m.k==='popyt'||m.k==='gonczy');S.rep=Math.max(-10,S.rep-(n-S.missions.length))}
export const GOALS=[
 ['trade','Pierwszy zysk','Zarób na handlu 1000 kr.',S=>S.eco.profit>=1000],['perun','Nasze podwórko','Odwiedź osiem miejsc w Układzie Słonecznym.',S=>S.visited.filter(v=>allPlaces[v]&&allPlaces[v].sys==='sol').length>=8],
 ['jump','Poza dom','Skocz do innego układu.',S=>S.systems.length>1],['ship','Nowy statek','Kup inny statek.',S=>S.ship!=='krogulec'||S.done.ship],['jobs','Słowny pilot','Wykonaj 10 zleceń.',S=>(S.done.jobs||0)>=10],
 ['kills','Pogromca','Zniszcz 10 pirackich statków.',S=>S.kills>=10],['big','Pan przestworzy','Zniszcz fregatę albo krążownik.',S=>S.done.big],['rich','Majątek','Miej na koncie 100 000 kr.',S=>S.eco.kr>=1e5||S.done.rich],
 ['dig','Górnik','Wydobądź 100 ton minerałów.',S=>(S.dug||0)>=100],
 ['tabor','Potentat','Kup frachtowiec Tabor.',S=>S.ship==='tabor'||S.done.tabor],['all','Kartograf','Odwiedź 14 układów gwiezdnych.',S=>S.systems.length>=14]];
export function goals(S){const out=[];for(const[k,n,,f]of GOALS)if(!S.done['g_'+k]&&f(S)){S.done['g_'+k]=1;if(k==='ship')S.done.ship=1;if(k==='rich')S.done.rich=1;if(k==='tabor')S.done.tabor=1;out.push('Kronika: '+n+'!')}return out}
export const goalsLeft=S=>GOALS.filter(g=>!S.done['g_'+g[0]]).length;
