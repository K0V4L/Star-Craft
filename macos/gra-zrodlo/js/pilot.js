// Pilot: portret z galerii (data/pilots.png, robi ją art/pilots.py), kolory (maski data/pilots-mask.png, art/pilot_masks.py), imię i pseudonim. Poza draw() i load() działa bez DOM.
export const PW=112,PH=128,COLS=10;
// typ: nazwa i portrety [id, opis]; kolejność portretów musi być taka jak w art/pilots.py, w zapisie jest id
export const KIND=[
 ['Człowiek',[['c1','Kapitan frachtowca'],['c2','Łowca nagród'],['c3','As myśliwców'],['c4','Górnik z planetoid'],['c5','Oficer floty'],['c6','Wesoły handlarz'],['c7','Królowa piratów'],['c8','Weteran szlaków'],['c9','Pilotka wyścigowa'],['c10','Pilot z pustyni'],['c11','Pilot myśliwca']]],
 ['Humanoid',[['h1','Błękitny dyplomata'],['h2','Gadzi kupiec'],['h3','Rogata wojowniczka'],['h4','Koci zwiadowca'],['h5','Czaszkowaty mistyk'],['h6','Turkusowa ambasadorka'],['h7','Ptasi najemnik'],['h8','Rogaty wędrowiec'],['h9','Zielona nawigatorka'],['h10','Wilczy tropiciel']]],
 ['Android',[['a1','Porcelanowy pilot'],['a2','Złota dama'],['a3','Robot przemysłowy'],['a4','Czarny robot bojowy'],['a5','Miedziany staruszek'],['a6','Szmaragdowy robot'],['a7','Robot patrolowy'],['a8','Białowłosa syntetyczka'],['a9','Łatany zbieracz'],['a10','Kryształowy android']]],
 ['Cyborg',[['y1','Weteran z implantem'],['y2','Hakerka z irokezem'],['y3','Stary inżynier'],['y4','Żołnierz ze stalową szczęką'],['y5','Zielonooki nawigator'],['y6','Srebrna agentka'],['y7','Najemnik z tytanu'],['y8','Kurierka z wizjerem'],['y9','Stara admirał'],['y10','Mnich w masce']]],
 ['Mutant',[['m1','Napromieniowany pilot'],['m2','Kamienny osiłek'],['m3','Świetlista zjawa'],['m4','Wąsaty przemytnik'],['m5','Chitynowy lotnik'],['m6','Grzybowy pilot'],['m7','Rybia nurkini'],['m8','Lawowy olbrzym'],['m9','Szalony naukowiec'],['m10','Rogata zbieraczka']]]];
// inna fryzura i strój tej samej postaci: id portretu, kreska, litera; w arkuszu stoją po portretach z KIND
const EXTRA=['c3-b','c11-b'];
const ALL=KIND.flatMap(([,l],k)=>l.map(([id,name])=>({id,name,k})));ALL.forEach((p,i)=>{p.i=i});
export const byImg=Object.fromEntries(ALL.map(p=>[p.id,p]));
EXTRA.forEach((id,i)=>{const b=id.split('-')[0];byImg[id]={...byImg[b],id,i:ALL.length+i}});
export const base=img=>img.split('-')[0],styles=img=>[base(img),...EXTRA.filter(id=>base(id)===base(img))];
// barwy: pole w zapisie, nazwa, kanał maski i lista [nazwa, kolor]; brak pola = kolory oryginalne
export const DYE=[
 ['cs','Skóra',0,[['porcelanowa','#f0cdb8'],['jasna','#e0a884'],['oliwkowa','#c08e5c'],['śniada','#a0683e'],['brązowa','#784628'],['ciemna','#4e2c20'],['błękitna','#5c98c8'],['zielona','#74a04c'],['fioletowa','#9070b8'],['czerwona','#c04438'],['szara','#9098a4'],['złota','#d8a840']]],
 ['ch','Włosy',1,[['czarne','#2c2a38'],['brązowe','#5e3a26'],['kasztanowe','#8a4426'],['rude','#cc5a24'],['blond','#d8ac58'],['siwe','#8e92a0'],['białe','#d4d6e0'],['niebieskie','#3470c8'],['turkusowe','#249c98'],['zielone','#4a9c40'],['różowe','#dc4c94'],['fioletowe','#8448b8']]],
 ['cw','Ubiór',2,[['czarny','#30323e'],['szary','#767c8a'],['biały','#c8ccd6'],['granatowy','#2e4688'],['błękitny','#4a90c8'],['czerwony','#a82c30'],['pomarańczowy','#d06822'],['złoty','#c49a34'],['zielony','#46703a'],['brązowy','#7c5230'],['fioletowy','#6e3c98'],['różowy','#c44c80']]]];
// portrety bez włosów i te, które mają obudowę zamiast skóry
export const BALD=['h1','h2','h5','a1','a3','a4','a5','y5','m1','m2','m4','m5','h6','h7','h10','a6','a7','a9','a10','y10','m6','m8'],hasDye=(img,f)=>f!=='ch'||!BALD.includes(img),dyeName=(img,f,n)=>f==='cs'&&/^(a|y5)/.test(img)?'Obudowa':f==='cs'&&(img==='h4'||img==='h10')?'Futro':f==='cs'&&img==='h7'?'Pióra':n;
const FIRST=['Ada','Igor','Lena','Oskar','Maja','Tymon','Nina','Borys','Iga','Kaj','Sara','Leon','Wera','Olaf','Zoja','Kornel'],LAST=['Sowa','Wilk','Zima','Kania','Wrona','Gil','Mróz','Lis','Burza','Jastrząb','Sikora','Dąb','Klon','Kruk','Rosa','Granit'],NICK=['Iskra','Grom','Kometa','Cień','Rtęć','Szron','Zefir','Neon','Orbita','Kobalt','Sztorm','Pulsar','Żar','Echo','Wektor','Rdza'];
const rng=s=>{let a=s>>>0||1;return()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const tidyName=(s,n=16)=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,n):'';
const pick=(a,r)=>a[Math.floor(r()*a.length)];
// imię pasuje do portretu: kobiece z listy kończą się na „a”, dla robotów i części obcych każde jest dobre
const SHE=['c1','c3','c5','c7','c9','h3','a2','y2','y6','m3','h6','h9','a8','y8','y9','m7','m10'],HE=['c2','c4','c6','c8','c10','c11','y1','y3','h8','y7','y10','m9'];
export const names=(im,r=Math.random)=>{const img=base(im);return{name:pick(FIRST.filter(n=>SHE.includes(img)?n.endsWith('a'):HE.includes(img)?!n.endsWith('a'):true),r)+' '+pick(LAST,r),nick:pick(NICK,r)}};
// losowy portret, inny niż obecny
export const look=(old,r=Math.random)=>({img:pick(ALL.filter(p=>p.id!==base(old)),r).id});
export const random=(r=Math.random)=>{const img=pick(KIND[0][1],r)[0];return{...names(img,r),img}};
// pilot z dawnego edytora (cera 6 i 7 to barwy obcych, znak 4 to wszczep) dostaje portret podobnego typu
const heir=(p,d,r)=>p.skin===6?'h1':p.skin===7?'h2':p.mark===4?pick(KIND[3][1],r)[0]:FIRST.includes(String(p.name).split(' ')[0])?pick((/a$/.test(String(p.name).split(' ')[0])?SHE:HE).filter(i=>i[0]==='c'),r):d.img;
export function clean(p,seed=1){const r=rng((seed||1)*7919+13),d=random(r);if(!p||typeof p!=='object')return d;const o={name:tidyName(p.name,24)||d.name,nick:tidyName(p.nick),img:Object.hasOwn(byImg,p.img)?p.img:heir(p,d,r)};for(const[f,,,l]of DYE)if(o.img===p.img&&Number.isInteger(p[f])&&p[f]>=0&&p[f]<l.length&&hasDye(o.img,f))o[f]=p[f];return o}
const hash=s=>[...String(s)].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);
export const pilotOf=S=>clean(S.pilot,S.pilot?hash(S.pilot.name):typeof S.seed==='number'?S.seed:hash(S.seed));
export const label=p=>p.nick?`${p.name} „${p.nick}”`:p.name;
const img=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
let sheet=null,mask=null;
export const load=()=>sheet=sheet||img('data/pilots.png');
const loadMask=()=>mask=mask||img('data/pilots-mask.png');
const lum=(r,g,b)=>r*.3+g*.55+b*.15,mix=(a,b,t)=>a+(b-a)*t;
// Zamienia barwę obszaru: jasność w obszarze rozciąga na cień, kolor i światło, a odchyłki od średniej (usta, piegi, naszywki) częściowo zostawia.
export function dye(d,m,ch,hex,keep){const at=[],L=[];for(let i=0;i<d.length;i+=4)if(m[i+ch]>127){at.push(i);L.push(lum(d[i],d[i+1],d[i+2]))}
  if(!at.length)return;const s=[...L].sort((a,b)=>a-b),lo=s[s.length*.03|0],hi=Math.max(lo+30,s[s.length*.97|0]),N=12,avg=Array.from({length:N},()=>[0,0,0,0]),t=L.map(l=>Math.min(1,Math.max(0,(l-lo)/(hi-lo))));
  at.forEach((i,k)=>{const a=avg[Math.min(N-1,t[k]*N|0)];a[0]+=d[i];a[1]+=d[i+1];a[2]+=d[i+2];a[3]++});
  const c=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)),dark=[c[0]*.14+4,c[1]*.1+3,c[2]*.16+10],lite=c.map(v=>mix(v,255,.5)),mid=.62;
  at.forEach((i,k)=>{const a=avg[Math.min(N-1,t[k]*N|0)],u=t[k];for(let q=0;q<3;q++){const v=u<mid?mix(dark[q],c[q],u/mid):mix(c[q],lite[q],(u-mid)/(1-mid));d[i+q]=v+(d[i+q]-a[q]/a[3])*keep}})}
const KEEP={cs:.75,ch:.2,cw:.3};
export function draw(cv,p){cv.width=PW;cv.height=PH;const n=byImg[p.img].i,x=n%COLS*PW,y=Math.floor(n/COLS)*PH,on=DYE.filter(([f])=>p[f]!==undefined&&hasDye(p.img,f)).map(([f,,ch,l])=>[f,ch,l[p[f]][1]]),key=cv.dataset.img=p.img+on.map(([f])=>f+p[f]).join('');
  Promise.all([load(),on.length?loadMask():null]).then(([i,m])=>{if(!i||cv.dataset.img!==key)return;const g=cv.getContext('2d');g.drawImage(i,x,y,PW,PH,0,0,PW,PH);if(!m)return;
    const o=document.createElement('canvas');o.width=PW;o.height=PH;const h=o.getContext('2d');h.drawImage(m,x,y,PW,PH,0,0,PW,PH);const md=h.getImageData(0,0,PW,PH).data,d=g.getImageData(0,0,PW,PH);
    for(const[f,ch,hex]of on)dye(d.data,md,ch,hex,KEEP[f]);g.putImageData(d,0,0)})}
