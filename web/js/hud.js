// Przyrządy rysowane piksel w piksel na płótnie o rozdzielczości gry.
import {add,sub,mul,dot,cross as vx,norm,len,clamp,qRot,qConj} from './math.js';
import {byId,bodies,relPos} from './world.js';
import {FONT} from './font.js';
import {project,view,closed} from './render.js';
import {scoopRate,drillRate,drills,maxHull,maxArmor,maxShield,classes,cls,WPN,active,live as armed,ammo,on,has} from './ships.js';
import * as En from './energy.js';
import {foes,selected,bounty,aimed,puff,neutral,neutrals} from './combat.js';
import {ZONE,zoneOf,repOf,signed} from './law.js';
import {mixText,mixOf,ORE,ROCK,ROCKNAME,oreLeft,oreName,RATE} from './mining.js';
const ROCKCOL=Object.fromEntries(Object.entries(ORE).map(([k,c])=>[k,`rgb(${c})`]));
const at=S=>S.at||S.site||null,free=S=>Math.max(0,S.eco.hold-used(S)),haul=f=>Object.entries(f.haul||{}).map(([g,n])=>oreName(g)+' '+n+' t').join(', ');
import {fwd,upv,targetPos,targetVel,GEAR,canHold,ALTMAX} from './flight.js';
import {used} from './trade.js';
export const money=v=>Math.floor(v).toLocaleString('pl-PL').replace(/\s/g,' ')+' kr';
export const INK={g:'#8cf08c',d:'#4fa468',y:'#f8c050',r:'#ff6242',w:'#f2f6ff',k:'#04060c'};
let atlas,pit;const tint={};
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
export async function load(){[atlas,pit]=await Promise.all([img('data/font.png'),img('data/cockpit.png')])}
function sheet(c){if(tint[c])return tint[c];const k=document.createElement('canvas');k.width=atlas.width;k.height=atlas.height;const x=k.getContext('2d');x.drawImage(atlas,0,0);x.globalCompositeOperation='source-in';x.fillStyle=c;x.fillRect(0,0,k.width,k.height);return tint[c]=k}
// Krój w każdej skali ekranu dobiera się osobno: g to piksele ekranu na piksel litery (ok. 1 px CSS), n to piksele litery na piksel gry, a wysokości z FONT są najbliższe docelowym.
const near=v=>Object.keys(FONT).reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?+b:a,9);
let fc={n:2,j:12,t:9};
// q: piksele ekranu na piksel gry, Z: powiększenie napisów na telefonie, pit: pulpit kokpitu ma ekrany stałej wielkości, więc litery najwyżej 8 i 6 pikseli gry; wynik: ile pikseli płótna ma mieć piksel gry
export function face(q,dpr,tc,Z=1,pit=false){q*=Z;const u=q/dpr,g=tc?(dpr>=2&&q%2===0?2:1):Math.max(1,Math.round(dpr)),n=pit?Math.max(2,Math.round(q/g)):q/g,H=v=>near(v/u*n);fc=tc?{n,j:H(Math.min(5.8*u,10.8)),t:H(Math.min(4.8*u,9))}:{n,j:H(3+3.4*u),t:H(3+2.3*u)};if(pit){fc.j=near(Math.min(fc.j,8*n));fc.t=near(Math.min(fc.t,6*n))}
  for(const k of[2,4,6])if((k===2||k*Z<=q)&&Number.isInteger(k*Z/n))return k;return q/Z}
export const getFace=()=>fc,setFace=f=>{fc=f};
export function width(s,f='t'){const F=FONT[fc[f]];let w=-F.g;for(const c of s)w+=c===' '?F.sp:(F.m[c]||[0,F.sp])[1];return Math.ceil(Math.max(0,w)/fc.n*2)/2+1}
// f: 'j' duża, 't' mała; y to linia bazowa dawnych liter (8 i 6 px gry), mniejsze stoją w środku tej wysokości; al: 0 lewo, .5 środek, 1 prawo
export function text(x,s,px,py,c=INK.g,f='t',al=0){const a=sheet(c),h=fc[f],F=FONT[h],n=fc.n;px=Math.round((px-width(s,f)*al)*n)/n;py=Math.round((py-((f==='j'?8:6)-h/n)/2)*n)/n-F.u/n;
  for(const ch of s){if(ch===' '){px+=F.sp/n;continue}const m=F.m[ch];if(!m){px+=F.sp/n;continue}x.drawImage(a,m[0],F.y,m[3],F.h,px+m[2]/n,py,m[3]/n,F.h/n);px+=m[1]/n}return px}
// napis z cieniem, czytelny na jasnym tle
const ts=(x,s,X,Y,c,f='t',al=0)=>{const e=Math.ceil(fc.n/3)/fc.n;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])text(x,s,X+a*e,Y+b*e,'#04060c',f,al);return text(x,s,X,Y,c,f,al)};
const nf=(v,d)=>(Math.abs(v)<.5*10**-d?0:v).toFixed(d).replace('.',',').replace('-','−');
export function dist(m){const a=Math.abs(m);return a<1e3?nf(m,0)+' m':a<1e5?nf(m/1e3,a<1e4?2:1)+' km':a<1e7?nf(m/1e3,0)+' km':a<1.5e9?nf(m/1e6,a<1e8?1:0)+' tys. km':nf(m/1.495979e11,a<1.5e10?3:2)+' AU'}
export function speed(v){const a=Math.abs(v);return a<1e4?nf(v,a<20?1:0)+' m/s':nf(v/1e3,a<1e5?1:0)+' km/s'}
export function dur(s){if(s<90)return Math.round(s)+' s';if(s<5400)return Math.round(s/60)+' min';if(s<172800)return nf(s/3600,1)+' h';return nf(s/86400,1)+' dni'}
const line=(x,a,b,c,d)=>{a|=0;b|=0;c|=0;d|=0;const n=Math.max(Math.abs(c-a),Math.abs(d-b),1);if(n>3000)return;for(let i=0;i<=n;i++)x.fillRect(Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),1,1)};

// na ekranie dotykowym podpowiedzi podają nazwy przycisków zamiast klawiszy
let tc=false;export const touchHints=v=>{tc=v};
const KH=[[/\bB: (handel|zlecenia)/g,'Port: $1'],[/\bB: zacznij wiercić/g,'Wierć: zacznij wiercić'],[/\bT: autopilot leci/g,'Autopilot: lot'],[/\bT: odlatujemy/g,'Odleć: koniec zbierania'],[/\bT: lecimy dalej/g,'Odleć: lecimy dalej'],[/naciśnij T\b/g,'naciśnij Odleć'],[/K: oddaj część ładunku/g,'Oddaj: zostaw im część ładunku'],[/ ?1-4: broń\./g,''],[/ \([BKI]\)/g,''],[/Wybierz cel: M lub N/g,'Wybierz cel na mapie'],[/ klawiszami 2 do 5/g,' trójkątem obok Pauzy'],[/W i S ustawiają prędkość, R i F zmieniają wysokość/g,'Gaz i Hamuj ustawiają prędkość, W górę i W dół zmieniają wysokość'],[/Kliknij planetę/g,'Dotknij planety'],[/([Kk])liknij gwiazdę/g,(m,a)=>(a==='K'?'D':'d')+'otknij gwiazdy'],[/Kliknij skałę, aby ją/g,'Dotknij skały, aby ją'],[/Kliknij gniazdo/g,'Dotknij gniazda'],[/Kliknij/g,'Dotknij'],[/kliknij/g,'dotknij']];
export const hint=s=>tc?KH.reduce((t,[a,b])=>t.replace(a,b),s):s;

// kontrolki, zegary i szkło ekranów na tle z data/cockpit.png
// ekrany kokpitu z detalami [x,y,w,h] w układzie 640x360, te same co PS w art/cockpit.py; cały kokpit o 30% mniejszy (życzenie użytkownika)
const PS=[[231,332,41,23],[279,310,82,45],[368,332,41,23]];
// mały ekran: l to linie [tekst, kolor, tekst po prawej, jego kolor] w kolejności ważności; na telefonie dwie linie większymi literami, gdzie indziej trzy
function small(x,ox,oy,i,l){const[X0,Y0,w,h]=PS[i],X=ox+X0,Y=oy+Y0,big=C0.tc&&C0.px<1.2,n=big?2:3,f0=fc;l=l.filter(Boolean).slice(0,n);
  l.forEach(([s,c,r,rc],k)=>{const y=Y+(big?[10,20]:[7.5,14.5,21.5])[k],m=w-4;let f=big||!k&&width(s,'j')<=m-(r?width(r,'t')+2:0)?'j':'t';if(!r&&width(s,f)>m){const z=s.replace(/^\S+ (?=[A-ZŁŚŻŹĆ])/,'');if(z!==s&&k===0)s=z;if(width(s,f)>m)f='t'}let q=r?width(r,'t')+3:0;if(q&&width(s,f)+q>w-4)q=0;text(x,cut(s,f,w-4-q),X+2,y,c,f);if(q)text(x,r,X+w-1,y,rc||INK.d,'t',1)});fc=f0}
const cut=(s,f,w)=>{if(width(s,f)<=w)return s;while(s.length>1&&width(s+'.',f)>w)s=s.slice(0,-1);return s.trimEnd()+'.'};
let C0={};
function live(x,W,H,S){const ox=Math.round((W-640)/2),oy=H-360,on=S.mode!=='dead',t=performance.now()/1000,bl=(t*2.5|0)%2,fly=S.mode==='fly',f=S.fight,q=S.fuel/S.tank;
  const L=[['PODW.',S.gear&&fly,INK.y],['AUTO',!!S.ap,INK.g],['SKOK',fly&&!f&&S.alt>1e6,'#8fb4ff'],['PALIWO',q<.2&&(q>.08||bl),INK.r],['KADŁUB',S.hull<.5&&(S.hull>.25||bl),INK.r],['WRÓG',f&&foes(f).length&&bl,INK.r]];
  L.forEach(([s,v,c],i)=>{const X=ox+(i<3?190:368)+(i%3)*28,Y=oy+321;x.fillStyle=on&&v?c:'#16222a';x.fillRect(X,Y,26,7);text(x,width(s,'t')>25?s.slice(0,4):s,X+13,Y+6,on&&v?INK.k:'#3b5a60','t',.5)});
  const G=(X,Y,v,red,s)=>{X+=ox;Y+=oy;const an=k=>(-225+270*k)*Math.PI/180;for(let i=0;i<=10;i++){const a=an(i/10);x.fillStyle=red(i/10)?INK.r:INK.d;for(const r of i%5?[8]:[8,7])x.fillRect(Math.round(X+Math.cos(a)*r),Math.round(Y+Math.sin(a)*r),1,1)}
    text(x,s,X+.5,Y+8.5,INK.d,'t',.5);const a=an(clamp(on?v:0,0,1));x.fillStyle=INK.y;line(x,X,Y,Math.round(X+Math.cos(a)*6),Math.round(Y+Math.sin(a)*6));x.fillStyle=INK.w;x.fillRect(X-1,Y-1,2,2)};
  if(f)G(207,343,f.me.heat/100,k=>k>.8,'T');else G(207,343,len(S.thr||[0,0,0])/196*(.98+.02*Math.sin(t*31)),k=>k>.8,'g');G(433,343,S.hull,k=>k<.35,'K');
  for(const[X,Y,w,h]of PS){x.fillStyle='#00000026';for(let j=1;j<h;j+=2)x.fillRect(ox+X,oy+Y+j,w,1);x.fillStyle='#d8f6ff0b';for(let j=0;j<h;j++){const a=(w*.66|0)-(j>>1);x.fillRect(ox+X+a,oy+Y+j,Math.min(w>>3,w-a),1);x.fillRect(ox+X+a+(w>>3)+4,oy+Y+j,Math.min(w>>5||2,w-a-(w>>3)-4),1)}x.fillStyle='#d8f6ff30';x.fillRect(ox+X+1,oy+Y+1,5,1);x.fillRect(ox+X+1,oy+Y+1,1,4)}}
// na wąskim telefonie wszystko rysuje się Z razy większe, bo piksel gry jest tam za mały na napisy
let Z=1;const pj=p=>{const v=project(p);v.x/=Z;v.y/=Z;return v};
export function draw(x,W,H,S,C,msg){if(C.face)fc=C.face;Z=C.ui==='mini'?C.hk:1;x.clearRect(0,0,W,H);x.save();if(Z!==1){x.scale(Z,Z);W/=Z;H/=Z;C={...C,card:C.card&&C.card.map(v=>v/Z)};for(const k of['dash','top','bar','padY','padX','padL','modY'])C[k]/=Z}
  draw0(x,W,H,S,C,msg);if(C.ui==='pit')live(x,W,H,S);else strip(x,W,S,C);if(C.ui==='wf')panel(x,W,H,S,C);if(C.ui==='mini')mini(x,W,H-C.eb,S);altim(x,W,H,S,C);if(S.mode!=='dead')thrust(x,W,H,S,C);x.restore()}
// zajęte miejsca na ekranie: podpisy szukają wolnego boku, żeby nie wchodzić na przyciski, komunikat, kartę spotkania ani na siebie
let taken=[],area=null,alb=null,tkb=null; // alb: miejsce wysokościomierza z ramką i etykietą celu, tkb: ciągu
const clash=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
function fitAt(w,h,L,must){let first=null;for(const[a,b]of L){const q=[a,b,a+w,b+h];if(q[0]<area.l||q[2]>area.r||q[1]<area.t||q[3]>area.b)continue;first=first||q;if(!taken.some(t=>clash(q,t))){taken.push(q);return q}}
  if(!must)return null;
  // wszystkie boki zajęte: najbliższe wolne miejsce tuż obok tego, co przeszkadza
  let best=null,bd=1e9;for(const[a,b]of L)for(const t of taken){if(!clash([a,b,a+w,b+h],t))continue;for(const[c,d]of[[t[0]-w-2,b],[t[2]+2,b],[a,t[1]-h-2],[a,t[3]+2]]){const q=[c,d,c+w,d+h],e=Math.abs(c-a)+Math.abs(d-b);if(e<bd&&q[0]>=area.l&&q[2]<=area.r&&q[1]>=area.t&&q[3]<=area.b&&!taken.some(t=>clash(q,t))){bd=e;best=q}}}
  if(best){taken.push(best);return best}
  const[a,b]=L[0],q=first||[clamp(a,area.l,area.r-w),clamp(b,area.t,area.b-h)];taken.push([q[0],q[1],q[0]+w,q[1]+h]);return q}
// podpis przy znaczniku o promieniu r: pod nim, nad nim (up to miejsce na paski) albo z boku
function label(x,ls,X,Y,r,must,up=0){const w=Math.max(...ls.map(([s,,f='j'])=>width(s,f))),h=ls.length*11,m=clamp(X-w/2,area.l,Math.max(area.l,area.r-w)),q=fitAt(w,h,[[m,Y+r+3],[m,Y-r-h-3-up],[X+r+6,Y-h/2],[X-r-6-w,Y-h/2]],must);if(q)ls.forEach(([s,c,f='j'],i)=>ts(x,s,q[0]+w/2,q[1]+9+i*11,c,f,.5))}
// strzałka do celu poza ekranem: mieści się między górnym paskiem, kartą, przyrządami i przyciskami dotykowymi
function edge(x,p,W,c,ls){const a=Math.atan2(-p.dy,p.dx),r0=Math.min(area.r-14,W/2+290),l0=Math.max(area.l+14,W/2-290),t0=area.t+16,b0=Math.min(area.b,area.pad)-16,Y=(t0+b0)/2+Math.sin(a)*(b0-t0)/2;let X=(l0+r0)/2+Math.cos(a)*(r0-l0)/2;if(alb&&clash([X-12,Y-12,X+12,Y+12],alb))X=alb[0]-13;if(tkb&&clash([X-12,Y-12,X+12,Y+12],tkb))X=tkb[2]+13;x.fillStyle=c;arrow(x,X,Y,a,11);arrow(x,X,Y,a,8);taken.push([X-10,Y-10,X+10,Y+10]);if(!ls)return;
  const w=Math.max(...ls.map(l=>width(l[0],'j'))),h=ls.length*11,m=clamp(X-w/2,area.l,area.r-w),up=[m,Y-13-h],dn=[m,Y+13],lf=[X-14-w,Y-h/2],rt=[X+14,Y-h/2],k=Math.cos(a),q=fitAt(w,h,k>.3?[lf,dn,up]:k<-.3?[rt,dn,up]:Math.sin(a)>0?[up,lf,rt]:[dn,lf,rt],true);ls.forEach(([s,c],i)=>ts(x,s,q[0]+w/2,q[1]+9+i*11,c,'j',.5))}
// punkt pod przyciskiem dotykowym albo kartą spotkania: zamiast ramki pokazuje się strzałka
const under=(C,p)=>C.padY&&p.y>C.padY-6&&(p.x<C.padL+4||p.x>C.padX-4)||C.card&&p.x>C.card[0]&&p.x<C.card[2]&&p.y<C.card[3]+6;
const lowScr=C=>C.padY&&C.padY-C.top<110;
// komunikat w wierszach, które mieszczą się między przyciskami
function wrap(s,w){const L=[];let q='';for(const t of s.split(' '))if(q&&width(q+' '+t,'j')>w){L.push(q);q=t}else q=q?q+' '+t:t;L.push(q);return L}
// wysokościomierz przy prawej krawędzi: skala logarytmiczna od gruntu do 1500 km (ALTMAX, życzenie użytkownika), wartość i prędkość pionowa przy wskaźniku
const lowAlt=S=>S.mode==='fly'&&!S.fight&&!closed&&byId[S.F].kind!=='star'&&S.alt<3e6;
const AT=[[0,'0'],[10,'10 m'],[100,'100 m'],[1e3,'1 km'],[1e4,'10 km'],[1e5,'100 km'],[ALTMAX,'1500 km']],AQ=h=>clamp(Math.log10(1+Math.max(0,h)/3)/Math.log10(1+ALTMAX/3),0,1);
// miejsce wysokościomierza, w pikselach gry podzielonych przez k; null, gdy go nie widać
// pionowy zakres wskaźników przy krawędziach ekranu
// znaczniki broni ograniczają zakres tylko wtedy, gdy sięgają prawego brzegu; w kokpicie z detalami zwykle stoją pośrodku
function span(H,C,side){const D=H-C.dash,top=C.top,y1=Math.round(side?Math.min(D-10,(C.padB||1e9)+2):Math.min(D-12,(C.padY||1e9)-10,(C.ui==='mini'||C.modX<C.w-75?1e9:C.modY||1e9)-10));return[Math.round(Math.max(top+(side?18:C.ui==='mini'&&y1-top>95?50:26),y1-190)),y1]}
function altBox(W,H,S,C){if(!lowAlt(S))return null;
  const side=lowScr(C); // niski ekran: skala staje obok przycisków Gaz i Hamuj zamiast nad nimi
  const[y0,y1]=span(H,C,side),h=y1-y0;if(h<34)return null;const X=Math.round((side?C.padX:W)-11),a=Math.max(0,S.alt-GEAR),vz=S.ref?dot(sub(S.v,S.ref.v),norm(S.r)):0,A=dist(a),B=(vz>0?'+':'')+speed(vz),w=Math.max(width(A,'j'),width(B)+9)+8;return{y0,y1,h,X,a,vz,A,B,w,L:X-8-w}}
function altim(x,W,H,S,C){const G=altBox(W,H,S,C);if(!G)return;const{y0,y1,h,X,a,vz,A,B,w,L}=G;
  const F=byId[S.F],Y=v=>Math.round(y1-AQ(v)*h),y=Y(a),bad=vz<-6&&F.solid&&a/-vz<9,c=bad?INK.r:INK.g;
  x.fillStyle='#04060ca0';x.fillRect(X-3,y0-3,11,h+7);x.fillStyle='#24405a';x.fillRect(X,y0,5,h);
  for(let i=y1-3;i>=y0;i-=4){x.fillStyle=i>=y?(bad?'#c8402c':'#4fa468'):'#12202e';x.fillRect(X,i,5,3)}
  // docelowa wysokość: pomarańczowy znacznik z wartością i krzyżykiem, a bez niej przycisk nad skalą
  const T=S.hold!=null,FL=T&&flag(G,S),can=canHold(S);
  let i=0;for(const[v,s]of AT){const q=Y(v);x.fillStyle='#a9c6ee';x.fillRect(X-3,q,3,1);if(Math.abs(q-y)>13&&!(FL&&q>FL.y-4&&q<FL.y+14)&&(h>70||i++%2===0))ts(x,s,X-6,q+3,'#a9c6ee','t',1)}
  x.fillStyle='#6b84a8';x.fillRect(X-2,Y(1e6),2,1);for(let k=1;k<1e6;k*=10)for(const m of[2,5]){x.fillStyle='#6b84a8';x.fillRect(X-2,Y(k*m),2,1)}
  x.fillStyle=F.solid?'#c98a4a':'#8fb4ff';x.fillRect(X-3,y1,11,2); // grunt
  const yy=clamp(y,y0+11,y1-9);x.fillStyle='#04060cd8';x.fillRect(L,yy-11,w,22);x.fillStyle=c;x.fillRect(L,yy-11,w,1);x.fillRect(L,yy+10,w,1);x.fillRect(L,yy-11,1,22);for(let i=0;i<5;i++)x.fillRect(X-8+i,y-4+i,1,9-i*2);
  text(x,A,X-12,yy,INK.w,'j',1);text(x,B,X-12,yy+8,c,'t',1);const q=L+4;if(Math.abs(vz)>.5)for(let i=0;i<3;i++)x.fillRect(q+i,vz>0?yy+7-i:yy+3+i,5-i*2,1);
  if(FL){const O='#ffa23c',q=Y(S.hold);x.fillStyle=O;x.fillRect(X-4,q,13,1);for(let i=0;i<4;i++)x.fillRect(X+5+i,q-i,1,i*2+1);x.fillRect(FL.x,FL.y,FL.w,11);for(let k=FL.y+5,t=0;t<7;t++){const m=Math.round(k+(q-k)*t/6);x.fillRect(X-10+t,m,1,1)}text(x,FL.s,FL.x+4,FL.y+8,'#1a0c02','t');text(x,'x',FL.x+FL.w-4,FL.y+8,'#7a2c08','t',1)}
  else if(can){const b=holdBtn(G);x.fillStyle='#ffa23c';x.fillRect(b.x,b.y,b.w,b.h);text(x,'USTAW',b.x+b.w/2,b.y+8,'#1a0c02','t',.5)}}
const holdBtn=G=>({x:G.X-20,y:G.y0-15,w:30,h:11});
// etykieta celu omija ramkę z bieżącą wysokością
function flag(G,S){const s='CEL '+dist(S.hold),w=width(s)+15,q=Math.round(G.y1-AQ(S.hold)*G.h),yy=clamp(Math.round(G.y1-AQ(G.a)*G.h),G.y0+11,G.y1-9);let y=clamp(q-5,G.y0-8,G.y1-8);if(y+11>yy-12&&y<yy+12){const up=yy-23,dn=yy+12;y=S.hold>=G.a?up:dn;if(y<G.y0-14)y=dn;if(y+11>G.y1+8)y=up}return{s,w,x:G.X-12-w,y,q}}
// trafienie w wysokościomierz, w pikselach płótna: 'set' to przycisk, 'flag' etykieta celu, liczba to wysokość na skali
export function altAt(S,C,W,H,X,Y,tol=0){if(!canHold(S))return null;if(C.face)fc=C.face;const z=C.ui==='mini'?C.hk:1,c={...C};for(const k of['dash','top','bar','padY','padX','padL','modY'])c[k]/=z;const G=altBox(W/z,H/z,S,c);X/=z;Y/=z;tol/=z;if(!G)return null;
  const q=S.hold!=null?.35:.7,inB=b=>X>=b.x-tol*q&&X<=b.x+b.w+tol*(q-.35)*2&&Y>=b.y-tol*q&&Y<=b.y+b.h+tol*.35;if(S.hold!=null){const f=flag(G,S);if(inB({...f,h:11}))return'flag'}else if(inB(holdBtn(G)))return'set';
  if(X<G.X-34-tol*.5||X>G.X+10+tol||Y<G.y0-4||Y>G.y1+8)return null;return altVal(G,Y)}
// wysokość na skali zaokrąglona do dwóch cyfr znaczących
const altVal=(G,Y)=>{const v=3*((1+ALTMAX/3)**clamp((G.y1-Y)/G.h,0,1)-1),p=10**Math.max(0,Math.floor(Math.log10(Math.max(1,v)))-1);return clamp(Math.round(v/p)*p,10,ALTMAX)};
export function altDrag(S,C,W,H,Y){if(C.face)fc=C.face;const z=C.ui==='mini'?C.hk:1,c={...C};for(const k of['dash','top','bar','padY','padX','padL','modY'])c[k]/=z;const G=altBox(W/z,H/z,S,c);return G&&altVal(G,Y/z)}
function draw0(x,W,H,S,C,msg){
  x.imageSmoothingEnabled=false;const ox=Math.round((W-640)/2),oy=H-360,D=H-C.dash,F=byId[S.F],ref=S.ref;
  const fly=S.mode==='fly',o=byId[S.target],tp=sub(targetPos(S),S.r),td=len(tp),vh=H-C.dash;
  // komunikat najpierw rezerwuje miejsce, rysuje się na końcu
  const low=lowScr(C),card=C.card,G=altBox(W,H,S,C),B=S.mode==='dead'?null:thrBox(W,H,S,C),ml=low?B?B.X+B.w+4:C.padL:0,mr=low?G?G.X-46:C.padX:W,my=Math.max(C.top+(C.ui==='wf'&&S.site&&S.mode==='landed'?40:16),card?card[3]+15:0),L=msg&&msg.s?wrap(hint(msg.s),mr-ml-20):[],mw=Math.max(0,...L.map(s=>width(s,'j'))),mx=(ml+mr)/2;
  area={l:low?ml+4:4,r:low?C.padX-4:W-4,t:C.top+(C.ui==='wf'&&S.site&&S.mode==='landed'?26:2),b:C.ui==='mini'?D-94:D-3,pad:!low&&C.padY||1e9};if(card)area.t=Math.max(area.t,card[3]+2);
    if(C.modY){area.pad=Math.min(area.pad,C.modY);if(C.ui!=='wf')area.b=Math.min(area.b,C.modY-2)}
  taken=C.arc?[...C.arc]:[];alb=null;tkb=null;if(B)taken.push(tkb=[B.X-3,B.y0-5,B.X+B.w+2,B.y1+4]);if(C.padY&&!low)taken.push([0,C.padY,C.padL+3,D],[C.padX-3,C.padY,W,D]);if(L.length)taken.push([mx-mw/2-5,my-12,mx+mw/2+5,my+L.length*14-12]);if(G){taken.push(alb=[Math.min(G.L,G.X-44,S.hold!=null?flag(G,S).x:1e9)-3,G.y0-16,W,G.y1+4]);area.r=Math.min(area.r,G.X-6)}
  // rama okien pod znacznikami, pulpit potem na nich; podpisy omijają pochyłe słupki kawałkami
  if(C.ui==='pit'&&C.mode==='cockpit'){x.drawImage(pit,ox-80,oy-480);for(let y=Math.floor(area.t);y<D;y+=16)for(const[a,k,w]of[[146,.17,13],[183,.33,10]])for(const s of[-1,1]){const d=a+(H-40-y)*k;taken.push([W/2+s*d-w,y,W/2+s*d+w,y+16])}}
  // celownik i znaczniki
  if(S.fight)fightView(x,W,H,S,C,D);
  else if(S.mode!=='dead'){
    const lim=(p,m)=>p.z>0&&p.x>m&&p.x<W-m&&p.y>m+16&&p.y<D-m;
    if(C.mode==='cockpit'){const F=C.ly||C.lp?pj(add(view.off,mul(fwd(S),1e5))):{z:1,x:W>>1,y:vh>>1};if(F.z>0&&(!C.ly&&!C.lp||lim(F,9))){x.fillStyle=INK.g;cross(x,F.x|0,F.y|0,4,7)}}
    if(fly&&ref){const vr=sub(S.v,ref.v),l=len(vr);if(l>1)for(const s of[1,-1]){const p=pj(add(view.off,mul(vr,s*1e4/l)));if(!lim(p,5))continue;x.fillStyle=s>0?INK.y:INK.r;const X=p.x|0,Y=p.y|0;
        if(s>0){for(const[a,b]of[[-3,-1],[-3,0],[-3,1],[3,-1],[3,0],[3,1],[-1,-3],[0,-3],[1,-3],[-1,3],[0,3],[1,3],[-2,-2],[2,-2],[-2,2],[2,2],[0,0],[-5,0],[-4,0],[4,0],[5,0],[0,-4],[0,-5]])x.fillRect(X+a,Y+b,1,1)}
        else for(let i=-3;i<4;i++){x.fillRect(X+i,Y+i,1,1);x.fillRect(X+i,Y-i,1,1)}}}
    if(at(S)!==S.target){const p=pj(tp),ls=[[o.name,INK.y],[dist(td),INK.g]];
      if(lim(p,9)&&!under(C,p)){const X=p.x|0,Y=p.y|0;x.fillStyle=INK.g;for(const a of[-1,1])for(const b of[-1,1]){x.fillRect(X+a*7-(a>0?3:0),Y+b*7,4,1);x.fillRect(X+a*7,Y+b*7-(b>0?3:0),1,4)}taken.push([X-8,Y-8,X+8,Y+8]);label(x,ls,X,Y,8,true)}
      else edge(x,p,W,INK.y,ls)}
    for(const b of bodies){if(!C.labels||closed||b.id===S.target||b===F||S.fight)continue;const p=pj(sub(relPos(b,F,S.t),S.r));if(!lim(p,8))continue;const w=width(b.name,'j'),q=fitAt(w+6,10,[[p.x+4,p.y-6],[p.x-w-10,p.y-6]]);if(!q)continue;const rt=q[0]>p.x;x.fillStyle=INK.d;x.fillRect(rt?p.x+4:p.x-7,p.y-3,3,1);ts(x,b.name,rt?p.x+9:p.x-w-9,p.y+2,INK.d,'j')}}
  L.forEach((s,i)=>{const ww=width(s,'j');x.fillStyle='#0a1218cc';x.fillRect(Math.round(mx-ww/2)-5,my+i*14-12,ww+10,14);text(x,s,mx,my+i*14-1,msg.c||INK.w,'j',.5)});
  if(C.ui==='mini'){if(S.mode==='dead'&&(performance.now()/400|0)%2)text(x,'BRAK SYGNAŁU',W/2,D-12,INK.r,'j',.5);return}
  // kokpit z detalami (do wyboru w opcjach) albo same płyty
  if(C.ui==='pit'){x.drawImage(pit,0,792,800,48,ox-80,oy+312,800,48);x.drawImage(pit,336,765,128,30,ox+256,oy+285,128,30);
    if(W>800){x.fillStyle='#1c212c';x.fillRect(0,oy+322,ox-80,38);x.fillRect(W-ox+80,oy+322,ox-80,38)}}
  else if(C.ui==='wf'){if(S.mode==='dead'&&(performance.now()/400|0)%2)text(x,'BRAK SYGNAŁU',W>>1,D-12,INK.r,'j',.5);return}
  C0=C;const Mx=ox+PS[1][0],My=oy+PS[1][1];
  if(S.mode==='dead'){if((performance.now()/400|0)%2)text(x,'BRAK SYGNAŁU',Mx+41,My+25,INK.r,'t',.5);return}
  if(S.fight){fightPanels(x,S,ox,oy,Mx,My);return}
  // lewy ekran: lot; stan podwozia, autopilota i skoku pokazują lampki nad ekranem, kadłub zegar po prawej, paliwo środkowy ekran
  const vr=ref?sub(S.v,ref.v):[0,0,0],v=len(vr),up=norm(S.r),zn=zoneOf(S.sys),zc=ZONE[zn].col,site=S.site&&!fly&&byId[S.site],load=[used(S)+' z '+S.eco.hold+' t',INK.g];
  small(x,ox,oy,0,site?[[S.drill?mine(S,site)[0][0].replace(/Wiercenie.*?: jeszcze ok\./,'Wierci').replace(',0',''):!drillRate(S)?drills(S)?'Wyłączona':'Brak wiertnicy':free(S)<1?'Pełna ładownia':oreLeft(S,site)<1?'Złoże puste':'Złoże gotowe',mine(S,site)[0][1]],load,['złoże '+Math.floor(oreLeft(S,site))+' t',INK.d],[money(S.eco.kr),INK.y]]
    :!fly?[[S.mode==='landed'?'Na gruncie':'W doku',INK.w,zn,zc],load,[money(S.eco.kr),INK.y],[ref?ref.b.name.replace('Stacja ',''):'',INK.d]]
    :[[speed(v),INK.w,zn,zc],S.ap?['Autopilot',INK.y]:S.ctl==='assist'?['> '+speed(S.set),INK.y]:[S.fine?'ciąg 1 g':'ciąg 20 g',INK.r],[ref?ref.b.name.replace('Stacja ',''):'',INK.g],lowAlt(S)?null:[dist(Math.max(0,S.alt-GEAR)),INK.d]]);
  // środek: sztuczny horyzont i kierunek celu
  const cx=Mx+41,cy=My+22;
  {radar(x,S,cx,cy,15);
    text(x,'20 g',Mx+2,My+7,INK.d);const e=clamp(len(S.thr)/196,0,1);x.fillStyle='#143038';x.fillRect(Mx+4,My+10,4,31);x.fillStyle=e>.8?INK.r:INK.y;x.fillRect(Mx+4,My+41-Math.round(31*e),4,Math.round(31*e));x.fillStyle='#05080c';for(let j=3;j<31;j+=4)x.fillRect(Mx+4,My+41-j,4,1);
    {const q=S.fuel/S.tank,X=Mx+74;x.fillStyle='#143038';x.fillRect(X,My+10,4,25);const n=S.fuel>0?Math.max(1,Math.round(25*q)):0;x.fillStyle=q<.15?INK.r:INK.g;x.fillRect(X,My+35-n,4,n);x.fillStyle='#05080c';for(let j=3;j<25;j+=4)x.fillRect(X,My+35-j,4,1);text(x,'PAL.',Mx+80,My+43,q<.15?INK.r:INK.d,'t',1)}
    text(x,S.eff===undefined?'':'×'+(S.eff<10?Math.round(S.eff):Math.round(S.eff/10)*10),Mx+80,My+7,INK.y,'t',1)}
  // prawy ekran: cel
  if(at(S)===S.target)small(x,ox,oy,2,[[o.name,INK.w],['Jesteś tutaj',INK.g],['Wybierz cel',INK.d]]);
  else{const vt=sub(S.v,targetVel(S)),cl=dot(vt,norm(tp)),eta=S.ap?dur(S.ap.eta):cl>1&&fly?dur(td/cl):'';
    small(x,ox,oy,2,[[o.name,INK.w],[dist(td),INK.g],eta?['za '+eta,S.ap?INK.y:INK.g]:fly&&cl<-1?['oddala się',INK.r]:null,fly?[speed(cl),cl<0?INK.r:INK.d]:null])}}

// ---- walka ----
// pasek z drobnych segmentów w połówkach piksela gry (płótno napisów jest dwa razy gęstsze): pełne w kolorze, ostatni zaczęty przygaszony, puste ciemne
const HP=.5;
function segs(x,X,Y,w,h,q,c,sg,off){const n=Math.max(1,Math.floor((w+HP)/(sg+HP))),v=clamp(q||0,0,1)*n;for(let i=0;i<n;i++){const k=v-i,a=X+i*(sg+HP);x.fillStyle=off;x.fillRect(a,Y,sg,h);if(k>=.95||i===0&&k>0){x.fillStyle=c;x.fillRect(a,Y,sg,h);x.fillStyle='#ffffff50';x.fillRect(a,Y,sg,HP)}else if(k>.05){x.globalAlpha=.5;x.fillStyle=c;x.fillRect(a,Y,sg,h);x.globalAlpha=1}}}
const bar=(x,X,Y,w,q,c)=>{x.fillStyle='#05070bb0';x.fillRect(X-HP,Y,w+HP,3);segs(x,X,Y+HP,w,2,q,c,1.5,'#1c3a44')};
function box(x,X,Y,r,c){x.fillStyle=c;for(const a of[-1,1])for(const b of[-1,1]){x.fillRect(X+a*r-(a>0?3:0),Y+b*r,4,1);x.fillRect(X+a*r,Y+b*r-(b>0?3:0),1,4)}}
// wrogi statek pod punktem ekranu: najbliższy palcowi, bo cele są małe i ruchome
export function foeAt(S,C,W,H,X,Y,tol){const f=S.fight,vh=H-C.dash;let b=null,s=1e9;for(const o of foes(f).length?foes(f):neutrals(f)){const v=sub(o.p,f.me.p),p=project(v);if(!(p.z>0))continue;const r=clamp(classes[o.c].size*.85/len(v)*vh*.87,6,60),e=Math.hypot(p.x-X,p.y-Y)-r;if(e<=tol&&e<s){s=e;b=o}}return b}
// skała pod punktem ekranu (piksele gry); z kilku wybierana jest najbliższa statkowi
export const rockAt=(S,C,W,H,X,Y,tol)=>rockHit(S.fight.puffs||S.fight.rocks,S.fight.me.p,C,H,X,Y,tol);
export function rockHit(L,me,C,H,X,Y,tol){const vh=H-C.dash;let b=null,s=1e9;for(const o of L){const v=sub(o.p,me),d=len(v),p=project(v);if(!(p.z>0))continue;const r=o.r/d*vh*.87,e=Math.hypot(p.x-X,p.y-Y);if(e>r+tol)continue;const q=e<=r?d:1e5+e*1e3+d;if(q<s){s=q;b=o}}return b}
function fightView(x,W,H,S,C,D){const f=S.fight,m=f.me,vh=H-C.dash,cx=W>>1,cy=vh>>1,sel=selected(f)||neutral(f);
  const F=pj(mul(fwd(S),2500));if(C.mode==='cockpit'||F.z>0){const X=C.mode==='cockpit'?cx:F.x|0,Y=C.mode==='cockpit'?cy:F.y|0;x.fillStyle=m.over?INK.r:INK.g;cross(x,X,Y,4,9)}
  const seen=p=>p.z>0&&p.x>8&&p.x<W-8&&p.y>C.top+8&&p.y<D-8,alarm=f.rk.some(r=>r.side)&&(performance.now()/180|0)%2;
  if(f.rk.some(r=>r.side))taken.push([cx-24,cy+24,cx+24,cy+37]);
  const show=(o,c,r,lab)=>{const p=pj(sub(o.p,m.p));if(seen(p)&&!(o===sel&&under(C,p))){box(x,p.x|0,p.y|0,r,c);if(o===sel)box(x,p.x|0,p.y|0,r+3,f.track?INK.y:INK.w);if(lab)lab(p.x|0,p.y|0)}else if(o===sel)edge(x,p,W,c,[[dist(len(sub(o.p,m.p))),c]])};
  for(const s of f.ships){const p=pj(sub(s.p,m.p)),r=clamp(Math.round(classes[s.c].size*.85/len(sub(s.p,m.p))*vh*.87),6,60);if(seen(p))taken.push([p.x-r,p.y-r,p.x+r,p.y+r])} // ramki innych statków też są zajęte
  for(const s of f.ships.slice().sort((a,b)=>(b===sel)-(a===sel))){const d=len(sub(s.p,m.p)),r=clamp(Math.round(classes[s.c].size*.85/d*vh*.87),6,60),c=s.side===2?(s===sel?INK.w:'#aab4c8'):s.side?(s===sel?INK.r:'#b0503c'):'#8fb4ff';show(s,c,r,(X,Y)=>{if(s!==sel)return label(x,[[dist(d),c]],X,Y,r);const an=s.side!==2&&on(S,'analizator');if(an){bar(x,X-14,Y-r-9,28,s.sh/s.ms,INK.g);bar(x,X-14,Y-r-5,28,s.hp/s.mh,INK.r)}label(x,[[s.side===2||an?s.name:'Cel',s.side===2?INK.w:INK.r],[dist(d),INK.g]],X,Y,r+2,true,an?8:0)})}
  if(f.puffs){const a=puff(S);
    for(const o of f.puffs){const d=len(sub(o.p,m.p)),p=pj(sub(o.p,m.p)),X=p.x|0,Y=p.y|0;if(d<o.r){ts(x,scoopRate(S)?f.sip?'CZERPIESZ GAZ':'ŁADOWNIA PEŁNA':'BRAK CZERPAKA',cx,cy+30,f.sip?INK.g:INK.r,'t',.5);bar(x,cx-20,cy+34,40,o.t/o.t0,f.sip?INK.g:INK.r);continue}
      if(!seen(p)){if(o===a&&!foes(f).length)edge(x,p,W,INK.y);continue}
      if(o===a){const r=clamp(Math.round(o.r*.8/d*vh*.87),7,60);box(x,X,Y,r,INK.y);if(o===f.pick)box(x,X,Y,r+3,INK.w);bar(x,X-14,Y-r-6,28,o.t/o.t0,INK.y);label(x,[[dist(Math.max(0,d-o.r)),INK.g]],X,Y,r,true,6)}else{x.fillStyle='#d8a0c0';x.fillRect(X-1,Y,3,1);x.fillRect(X,Y-1,1,3)}}}
  else if(f.rocks){const a=aimed(S);for(const o of f.rocks){const d=len(sub(o.p,m.p)),p=pj(sub(o.p,m.p));if(!seen(p)){if(o===f.pick)edge(x,p,W,INK.y);continue}const X=p.x|0,Y=p.y|0;if(o===a){const r=clamp(Math.round(o.r*1.1/d*vh*.87),6,70);box(x,X,Y,r,INK.y);if(o===f.pick)box(x,X,Y,r+3,INK.w);bar(x,X-14,Y-r-6,28,o.hp/o.mh,INK.y);label(x,[[dist(Math.max(0,d-o.r)),d-o.r<1100?INK.g:INK.d],...(o.vein?[[oreName(o.vein),INK.y]]:[])],X,Y,r,true,6)}else if(d>500){x.fillStyle='#a08058';x.fillRect(X-1,Y,3,1);x.fillRect(X,Y-1,1,3)}}}
  for(const p of f.pods)if(p.n)show(p,INK.y,5,(X,Y)=>text(x,p.n+' t',X+8,Y+2,INK.y));
  for(const r of f.rk)if(r.side){const p=pj(sub(r.p,m.p));if(p.z>0){x.fillStyle=INK.r;x.fillRect(p.x-1,p.y-1,3,3)}}if(alarm)ts(x,'RAKIETA!',cx,cy+34,INK.r,'j',.5);
  if(m.hit>0){x.globalAlpha=Math.min(1,m.hit)*.55;x.fillStyle=m.sh>0?'#7cb8f0':'#ff5a3c';const w=5,b=C.ui==='pit'?D+8:H;x.fillRect(0,0,W,w);x.fillRect(0,0,w,b);x.fillRect(W-w,0,w,b);x.globalAlpha=1}}
function fightPanels(x,S,ox,oy,Mx,My){const f=S.fight,m=f.me,sel=selected(f)||neutral(f),q=S.hull,big=C0.tc&&C0.px<1.2,L=ox+PS[0][0]+2,R=ox+PS[2][0]+2,T=oy+PS[0][1],bw=PS[0][2]-4;
  // lewy ekran: tarcze, pancerz, kadłub i energia, niżej prędkość i zadana; ciepło broni pokazuje zegar T, amunicję znacznik broni
  [[m.sh/(maxShield(S)||1),VCOL[0]],[maxArmor(S)?S.armor:0,VCOL[1]],[q,q<.25?INK.r:VCOL[2]],[En.charge(S),ENC]].forEach(([v,c],i)=>bar(x,L,T+1+i*3.5,bw,v,c));
  text(x,speed(len(m.v)),L,T+21.5,INK.w,big||width(speed(len(m.v)),'j')<=bw?'j':'t');
  // skaner 3D: płaszczyzna statku, słupek pokazuje wysokość
  const cx=Mx+41,cy=My+26,qi=qConj(S.q),RR=3000;for(const k of[1,.66,.33]){x.fillStyle=k===1?'#3f8f86':'#1c4650';for(let i=0;i<150;i++){const a=i/150*6.2832;x.fillRect(Math.round(cx+Math.cos(a)*38*k),Math.round(cy+Math.sin(a)*17*k),1,1)}}x.fillStyle='#1c4650';x.fillRect(cx,cy-17,1,34);x.fillRect(cx-38,cy,76,1);x.fillStyle=INK.w;x.fillRect(cx-1,cy-1,3,3);
  const dot3=(p,c,s)=>{const d=qRot(qi,sub(p,m.p)),l=len(d),k=Math.min(1,l/RR)**.6/(l||1),X=Math.round(cx+d[0]*k*36),Y=Math.round(cy+d[2]*k*16),h=Math.round(d[1]*k*15);x.fillStyle='#3f8f86';x.fillRect(X,Math.min(Y,Y-h),1,Math.abs(h));x.fillStyle=c;x.fillRect(X-(s>2?1:0),Y-h-(s>2?1:0),s,s)};
  for(const o of f.puffs||f.rocks||[])o===f.pick?dot3(o.p,INK.y,3):dot3(o.p,f.puffs?'#e088b8':ROCKCOL[o.vein]||'#c08a54',2);for(const s of f.ships)dot3(s.p,s.side===2?INK.w:s.side?INK.r:'#8fb4ff',s===sel?4:3);for(const p of f.pods)if(p.n)dot3(p.p,INK.y,2);for(const r of f.rk)if(r.side)dot3(r.p,INK.w,2);
  const n=foes(f).length;text(x,n?'WROGOWIE '+n:f.puffs?'SKUPISKA '+f.puffs.length:f.rocks?'SKAŁY '+f.rocks.length:'CZYSTO',Mx+41,My+7,n?INK.r:INK.g,'t',.5);
  const d=sel&&dist(len(sub(sel.p,m.p)));
  if(sel&&sel.side===2)small(x,ox,oy,2,[[sel.name,INK.w],[d,INK.g],['cywilny',INK.d],[classes[sel.c].role,INK.d]]);
  else if(sel&&!on(S,'analizator'))small(x,ox,oy,2,[[d,INK.r],['Brak danych',INK.d],['o celu',INK.d]]);
  else if(sel){text(x,big?d:cut(sel.name,'t',bw),R,T+(big?10:7),big?INK.g:INK.r,big?'j':'t');if(!big)text(x,d,R,T+13.5,INK.g,'t');bar(x,R,T+15,bw,sel.sh/sel.ms,'#4aa3ff');bar(x,R,T+19,bw,sel.hp/sel.mh,INK.r)}
  else if(f.rocks){const b=Object.entries(f.haul||{}).sort((p,q)=>q[1]-p[1]).slice(0,2).map(([g,n])=>[oreName(g)+' '+n+' t',INK.g]);small(x,ox,oy,2,[[used(S)+' z '+S.eco.hold+' t',free(S)?INK.y:INK.r],...(b.length?b:[[f.gas?cap1(f.gas):cap1(ROCKNAME[f.rock]),INK.g]]),['T: odlot',INK.d]])}
  else small(x,ox,oy,2,[[f.kr?'+'+money(f.kr):'Koniec walki',INK.y],[f.pods.some(p=>p.n)?'Zbierz ładunek':'Bez łupów',INK.g],['T: lecimy dalej',INK.d]])}
// nazwa włączonej broni, a przy kilku rodzajach także ich liczba
const guns=S=>{const l=armed(S),n=l.length;return n?n>1?WPN[active(S)].s+' +'+(n-1):WPN[active(S)].name:S.guns.some(Boolean)?'Broń wyłączona':'Bez broni'};
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):'';

// ---- panel lotu: płyty, pasek stanu u góry, radar ----
const cross=(x,X,Y,g,l)=>{x.fillRect(X-g-l,Y,l,1);x.fillRect(X+g+1,Y,l,1);x.fillRect(X,Y-g-l,1,l);x.fillRect(X,Y+g+1,1,l);x.fillRect(X,Y,1,1)};
const arrow=(x,X,Y,a,l)=>{const p=k=>[X-l*Math.cos(a+k),Y-l*Math.sin(a+k)],b=p(.55),c=p(-.55);line(x,X,Y,...b);line(x,X,Y,...c);line(x,...b,...c)};
const plates={};
// złoże, na którym stoi statek: stan wiercenia i skład
function mine(S,p){const left=Math.floor(oreLeft(S,p)),du=En.duty(S,'drill'),n=drillRate(S)*du,fr=free(S),t=Math.min(left,fr)/(RATE*(n||1)),m=on(S,'sonda')?mixText(mixOf(S,p.mix),3):(p.vein?'Główny urobek: '+oreName(p.vein)+'. ':'')+'Dokładny skład pokaże skaner złóż.';
  return[S.drill?['Wiercenie'+(du<.97?' ('+Math.round(du*100)+'%, mało energii)':'')+': jeszcze ok. '+dur(t*3600),INK.y]:[!n?drills(S)?'Wiertnica wyłączona':'Złoże wymaga wiertnicy':fr<1?'Ładownia pełna':left<1?'Złoże wyczerpane':hint('B: zacznij wiercić'),n&&fr>=1&&left>=1?INK.g:INK.r],[on(S,'sonda')?'Zasoby: '+left+' t. '+m[0].toUpperCase()+m.slice(1):m,INK.d]]}
// barwy płyt: [góra, środek, dół, spód, krawędź jasna, krawędź]
const STEEL=['#39435a','#2a3246','#1e2535','#151a27','#8494b8','#4c566b'];
// płyta pulpitu ze ściętym narożnikiem po zewnętrznej stronie: sd -1 lewa, 1 prawa, 0 obie
function plate(x,X,Y,w,h,T=STEEL,sd=0){const k=w+'x'+h+T[0]+sd;let c=plates[k];if(!c){c=plates[k]=document.createElement('canvas');c.width=w;c.height=h;const p=c.getContext('2d');let s=w*31+h;const r=()=>(s=(s*16807+11)%2147483647)/2147483647,n=h>30?7:h>20?5:3,L=j=>sd<1?Math.max(0,n-j):0,Q=j=>sd>-1?Math.max(0,n-j):0;
    for(let j=0;j<h;j++){const t=j/h,a=L(j),b=w-Q(j);p.fillStyle=T[t<.16?0:t<.5?1:t<.84?2:3];p.fillRect(a,j,b-a,1);
      if(j){p.fillStyle=T[a?4:5];p.fillRect(a,j,1,1);p.fillStyle=Q(j)?T[4]:'#0a0d15';p.fillRect(b-1,j,1,1)}}
    for(const[f,a,b]of[[.16,T[1],T[0]],[.5,T[2],T[1]],[.84,T[3],T[2]]]){const y=Math.round(h*f);if(y<=n)continue;for(let i=2;i<w-2;i+=2){p.fillStyle=a;p.fillRect(i,y-1,1,1);p.fillStyle=b;p.fillRect(i+1,y,1,1)}}
    for(let i=0;i<w*h/70;i++){p.fillStyle=r()<.5?'#ffffff0c':'#0000001c';p.fillRect(8+r()*(w-18)|0,n+r()*(h-n-1)|0,1+r()*4|0,1)}
    p.fillStyle=T[4];p.fillRect(L(0),0,w-L(0)-Q(0),1);p.fillStyle='#0a0d15';p.fillRect(0,h-1,w,1);
    // rowek pod krawędzią i nity
    if(h>30){p.fillStyle='#0a0d1590';p.fillRect(L(2)+2,2,w-L(2)-Q(2)-4,1);p.fillStyle='#ffffff14';p.fillRect(L(2)+2,3,w-L(2)-Q(2)-4,1);for(const a of[2,w-4]){p.fillStyle='#0a0d15';p.fillRect(a,h-4,2,2);p.fillStyle=T[4];p.fillRect(a,h-4,1,1)}}}
  x.drawImage(c,X,Y)}
// data z prawej u góry na szerokim ekranie; osłony są na okręgach wokół żyrokompasu (shells)
export const vitals=S=>[!maxShield(S)?0:S.fight?S.fight.me.sh/maxShield(S):1,maxArmor(S)?S.armor:0,S.hull];
// pola wskaźników z ostatniej klatki [x0,y0,x1,y1] w pikselach ekranu gry, do dotknięcia
let boxes=[];
function strip(x,W,S,C){const d=C.date||['',''],D=(d[0]||'')+(d[1]?', '+d[1]:''),wf=C.ui==='wf';boxes=[];if(wf)ts(x,D,W-4,12,'#e6ecfa','t',1)}
// dotknięcie wskaźnika osłon albo paliwa podaje dokładne wartości
export const stripAt=(C,X,Y)=>C.ui!=='pit'&&(boxes.some(b=>X>=b[0]&&X<=b[2]&&Y>=b[1]&&Y<=b[3])||rings&&Math.abs(Math.hypot(X-rings[0],Y-rings[1])-41.2*Z)<4.5*Z);
// ciąg: pionowy wskaźnik bez tła przy lewej krawędzi, naprzeciw wysokościomierza (życzenie użytkownika)
const TW=17;
// lewa kolumna: ciąg, a bezpośrednio pod nim paliwo, oba pionowo (życzenie użytkownika 2026-12-27). Na komputerze pod kolumną nic nie stoi, więc sięga dołu ekranu
const thrSpan=(H,C)=>{const[a,b]=span(H,C,lowScr(C));return[a,C.ui==='wf'&&!C.padY?Math.min(H-34,b+56):b]};
function thrBox(W,H,S,C){if(C.ui==='pit')return null;const side=lowScr(C),[a,y1]=thrSpan(H,C),X=side?Math.round(C.padL)+3:3,k=C.card,site=C.ui==='wf'&&!S.fight&&S.site&&S.mode==='landed'?mine(S,byId[S.site]).length:0;
  const y0=Math.max(a,k&&k[0]<X+TW?Math.ceil(k[3])+(side?4:36):0,site?49+site*12:0),h=y1-y0;if(h<64)return null;
  // ciąg, paliwo i energia jedno pod drugim; gdy kolumna jest za krótka na trzy napisy, energia staje obok
  const col=(X,y1,n)=>({X,y1,n}),two=h<150,N=Math.floor((h-(two?7:14))/4);if(two){const m=Math.max(8,Math.round(N*.45)),t=N-m,yt=y1-m*4-7;return{X,w:TW*2+2,y0:yt-t*4,y1,fuel:col(X,y1,m),thr:col(X,yt,t),en:col(X+TW+2,y1,N+1)}}
  const m=Math.max(9,Math.round(N*.29)),t=N-2*m,yf=y1-m*4-7,yt=yf-m*4-7;return{X,w:TW,y0:yt-t*4,y1,en:col(X,y1,m),fuel:col(X,yf,m),thr:col(X,yt,t)}}
function column(x,{X,y1,n},q,c,name,ticks){const a=X+2,on=q>0?Math.max(1,Math.round(q*n)):0;
  for(let k=0;k<n;k++){const y=y1-3-k*4;x.fillStyle='#05070bb0';x.fillRect(a-.5,y-.5,3.5,4);x.fillStyle=k<on?c:'#1c2f48';x.fillRect(a,y,2.5,3)}
  for(let k=0;k<=ticks;k++){const y=Math.round(y1-n*4*k/ticks)-(k===ticks?0:1),w=k%2?1:2;x.fillStyle='#05070bb0';x.fillRect(a+3,y-.5,w+1,2);x.fillStyle='#c4d6f2';x.fillRect(a+3.5,y,w,1)}
  x.save();x.translate(a+12,y1-1);x.rotate(-Math.PI/2);ts(x,name,0,0,'#e6ecfa','t');x.restore()}
// energia czerwona (życzenie użytkownika 2026-12-27), dlatego mało paliwa lub energii pokazuje miganie na biało, nie czerwień
const ENC='#ff3d52';
function thrust(x,W,H,S,C){const wink=(performance.now()/260|0)%2;const G=thrBox(W,H,S,C);if(!G)return;const q=S.fuel/S.tank,F=G.fuel;
  column(x,G.thr,S.mode==='fly'?clamp(len(S.thr||[0,0,0])/196,0,1):0,'#7cb8f0','CIĄG',4);column(x,F,q,q<.15&&wink?'#ffffff':'#ff9a2e','PALIWO',2);
  const e=En.charge(S);column(x,G.en,e,wink&&e<(S.fight?.25:.1)?'#ffffff':ENC,'ENERGIA',2);
  for(const b of[F,G.en])boxes.push([b.X-3,b.y1-b.n*4-2,b.X+TW+1,b.y1+3].map(k=>k*Z))}
function panel(x,W,H,S,C){const f=S.fight,D=H-80,cx=W>>1,ref=S.ref,F=byId[S.F],fly=S.mode==='fly';
  // dwie linie danych pod paskiem
  const o=byId[S.target],tp=sub(targetPos(S),S.r),td=len(tp),vr=ref?sub(S.v,ref.v):[0,0,0],lnd=F.solid&&S.alt<1e5,warp='×'+(S.eff===undefined?1:S.eff<10?Math.round(S.eff):Math.round(S.eff/10)*10);
  const Lt=(a,y)=>{let X=4;for(const[s,c]of a)X=ts(x,s,X,y-13,c,'j')+7},Rt=(a,y)=>{let X=W-4;for(const[s,c]of a.slice().reverse()){ts(x,s,X,y,c,'j',1);X-=width(s,'j')+7}};
  if(S.mode==='dead')return void Lt([['Brak łączności ze statkiem',INK.r]],27);
  if(f){const n=foes(f).length;Lt([[n?'Walka, wrogowie: '+n:f.rocks?byId[f.field].name+(f.puffs?', skupiska: '+f.puffs.length:', skały: '+f.rocks.length):neutral(f)?'Spotkanie: '+neutral(f).name:f.crime&&f.cops&&!f.cops.n?'Policja w drodze':'Przestrzeń czysta',n?INK.r:INK.g],[guns(S),armed(S).some(w=>ammo(S,w)>0)?INK.y:INK.r]],27);Rt([[speed(len(f.me.v))+' > '+speed(f.me.set),INK.g]],27);if(!n&&f.rocks){Lt([[haul(f)?(f.gas?'Zebrany gaz: ':'Urobek: ')+haul(f):f.gas?f.fuel?'Wodór trafia do zbiornika paliwa':hint('Przelatuj przez skupiska gazu. T: odlatujemy'):hint('Krusz skały i zbieraj urobek. T: odlatujemy'),haul(f)?INK.y:INK.g]],39);Rt([['ładownia '+used(S)+' z '+S.eco.hold+' t',free(S)?INK.g:INK.r]],39)}else if(!n&&!neutral(f))Lt([[(f.kr?'+'+money(f.kr):'Bez nagrody'),INK.y],[hint(f.pods.some(p=>p.n)?'Zbierz kontenery. T: lecimy dalej':'T: lecimy dalej'),INK.g]],39)}
  else{const st=S.mode==='landed'?'Na gruncie':S.mode==='docked'?'W doku':S.ap?'Autopilot: '+S.ap.phase:S.ctl==='assist'?S.set===0&&len(vr)<1?'Statek stoi':'Silnik trzyma prędkość':S.fine?'Ciąg 1 g':'Ciąg 20 g';
    Lt([[st,S.ap?INK.y:INK.g],[at(S)?byId[at(S)].name:ref?'względem: '+ref.b.name:'',INK.d],[zoneOf(S.sys)+(repOf(S)?' '+signed(repOf(S)):''),ZONE[zoneOf(S.sys)].col]],27);
    Rt(fly?[[speed(len(vr))+(S.ctl==='assist'&&!S.ap?' > '+speed(S.set):''),INK.g],[warp,INK.y]]:[['Konto '+money(S.eco.kr),INK.y],['ładunek '+used(S)+' z '+S.eco.hold+' t',INK.g]],27);
    if(at(S)!==S.target){const c=dot(sub(S.v,targetVel(S)),norm(tp));Lt([['Cel: '+o.name,INK.y],[dist(td),INK.g],...(fly?[[S.ap?'za '+dur(S.ap.eta):c>1?'za '+dur(td/c):'oddala się',S.ap||c>1?INK.g:INK.r]]:[])],39)}
    if(fly&&!lowAlt(S)&&!closed)Rt([['wysokość '+dist(Math.max(0,S.alt-GEAR)),INK.g]],39)}
  if(!f&&S.site&&S.mode==='landed'){const p=byId[S.site],l=mine(S,p);l.forEach(([s,c],i)=>ts(x,s,4,38+i*12,c,'j'))}
  radar(x,S,cx,H-46,30)}
export const MP=73; // wysokość płyty z danymi na wąskim telefonie
// okrągły przyrząd: obracana róża kursu na obręczy, w środku kula żyroskopu blisko gruntu albo skaner w kosmosie i w walce
const disc={};
function canv(k,n,draw){let c=disc[k];if(!c){c=disc[k]=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n)}return c}
const pix=(p,n,f)=>{const I=p.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=f((i+.5)*2/n-1,(j+.5)*2/n-1,i,j);if(q){const k=(j*n+i)*4;I.data[k]=q[0];I.data[k+1]=q[1];I.data[k+2]=q[2];I.data[k+3]=q[3]===undefined?255:q[3]}}p.putImageData(I,0,0)};
// obręcz: metal oświetlony z lewej u góry, w środku ciemny kanał róży
const bezel=R=>canv('b'+R,(R+7)*4,(p,n)=>pix(p,n,(X,Y)=>{const o=R+7,r=Math.hypot(X,Y)*o;if(r>o-.3||r<R-.4)return null;const l=-(X*.6+Y*.8)*o/r;if(r>o-1.2)return[8,11,18];if(r>o-2.6){const v=112+l*92;return[v*.86,v*.94,v*1.12]}if(r<R+.7){const v=58-l*46;return[v*.8,v*.92,v*1.15]}const v=15+(r-R)*1.6;return[v*.8,v,v*1.5]}));
// tarcza skanera
const scope=R=>canv('s'+R,R*4,(p,n)=>pix(p,n,(X,Y,i,j)=>{const r=Math.hypot(X,Y);if(r>1)return null;const ln=Math.min(Math.abs(r-.36),Math.abs(r-.68))*R<.3,ax=Math.min(Math.abs(X),Math.abs(Y))*R<.26,cone=Y<0&&Math.abs(X)<-Y*.7,e=cone&&Math.abs(Math.abs(X)+Y*.7)*R<.5,g=(1-r)*.55+.3+(cone?.16:0)+((i>>1)+(j>>1)&1?.03:0),k=e?.95:ln?.72:ax?.55:g*.42;return[k*38,k*190+6,k*165+12]}));
const globe=document.createElement('canvas');let globeI=null;
// kula: każdy punkt to kierunek widziany przez szybę, więc horyzont przechyla się tak jak świat za oknem
function ball(R,u,n,e){const N=R*4;if(globe.width!==N){globe.width=globe.height=N;globeI=null}const p=globe.getContext('2d'),I=globeI=globeI||p.createImageData(N,N),D=I.data,ln=1.15/R;
  for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=4){const X=(i+.5)*2/N-1,Y=1-(j+.5)*2/N,q=X*X+Y*Y;if(q>1){D[k+3]=0;continue}const z=-Math.sqrt(1-q),el=X*u[0]+Y*u[1]+z*u[2],a=Math.asin(clamp(el,-1,1))*5.7296,co=Math.sqrt(Math.max(0,1-el*el)),up=el>0;let c;
    const rim=Math.max(.16,-z),t=.2*ln*17/Math.max(.3,-z); // grubość kresek w dziesiątkach stopni
    const m3=Math.abs(a/3-Math.round(a/3))*3,m1=Math.abs(a-Math.round(a));
    if(Math.abs(a)<t*1.5)c=[250,250,240];
    else{const az=Math.atan2(X*e[0]+Y*e[1]+z*e[2],X*n[0]+Y*n[1]+z*n[2])*1.90986,A=Math.abs(az-Math.round(az)),dx=A*co*3,mer=dx<t*.75&&Math.abs(a)<7.6,main=mer&&Math.round(az)===0&&a<0; // południki co 30°, północ na czerwono
      if(main)c=[255,96,60];else if(m3<t*.8&&Math.abs(a)>1)c=up?[196,228,255]:[236,186,128];else if(mer)c=up?[104,158,214]:[150,104,62];
      
      else{const s=Math.min(1,Math.abs(a)/9),d=(i+j&2)?.03:0,v=Math.floor((s+d)*5)/5;c=up?[92-v*66,156-v*96,222-v*98]:[142-v*84,92-v*58,46-v*30]}}
    const L=clamp(.5+.62*(-X*.42+Y*.6-z*.62),.26,1.12),gl=Math.max(0,1-Math.hypot((X+.36)*1.5,(Y-.5)*2.4)*1.7)*60;D[k]=Math.min(255,c[0]*L+gl);D[k+1]=Math.min(255,c[1]*L+gl);D[k+2]=Math.min(255,c[2]*L+gl);D[k+3]=255}
  p.putImageData(I,0,0)}
// osłony: trzy cienkie, pełne okręgi dookoła żyrokompasu (życzenie użytkownika 2026-12-27): od zewnątrz tarcze, pancerz, kadłub. Ubywają od góry zgodnie z ruchem wskazówek
export const VCOL=['#3f9dff','#4fd66a','#ff962e'];
let rings=null;
function shells(x,S,cx,cy){rings=[cx*Z,cy*Z];const v=vitals(S),has=[maxShield(S),maxArmor(S),1],bl=(performance.now()/260|0)%2,T=-Math.PI/2,P=Math.PI*2;x.save();x.lineCap='butt';
  const arc=(r,a,b,w,c)=>{x.beginPath();x.arc(cx,cy,r,a,b);x.lineWidth=w;x.strokeStyle=c;x.stroke()};arc(41.2,0,P,7.4,'#05070b99');
  v.forEach((q,i)=>{const r=43.6-i*2.4;arc(r,0,P,1.5,has[i]?'#26324c':'#161d2c');if(has[i]&&q>0)arc(r,T+P*(1-clamp(q,0,1)),T+P,1.5,q<.25&&bl?'#ffffff':VCOL[i])});x.restore()}
export function radar(x,S,cx,cy,R){const f=S.fight,F=byId[S.F],fly=S.mode==='fly',gnd=!f&&F.solid&&S.alt<1e5&&fly||S.mode==='landed',tp=sub(targetPos(S),S.r),qi=qConj(S.q),A=R,B=R,U=gnd?norm(S.r):[0,1,0],o=R+7;
  const E=norm(add(vx([0,1,0],U),[0,0,gnd?0:1e-9])),e0=gnd?qRot(qi,E):[1,0,0],u=qRot(qi,U),n0=gnd?qRot(qi,vx(U,E)):[0,0,-1];
  shells(x,S,cx,cy);x.drawImage(bezel(R),cx-o,cy-o,o*2,o*2);
  if(gnd){ball(R,u,n0,e0);x.drawImage(globe,cx-R,cy-R,R*2,R*2);
    // drabinka pochylenia co 10° wokół dziobu
    {const hx=Math.hypot(u[0],u[1])||1,ux=u[0]/hx,uy=u[1]/hx,p0=Math.asin(clamp(-u[2],-1,1));for(let k=-8;k<=8;k++){if(!k||k%3===0)continue;const a=k*Math.PI/18-p0;if(Math.abs(a)>.62)continue;const d=Math.sin(a)*R,h=3;x.fillStyle=k>0?'#e4f2ff':'#ffd9a8';for(let i=-h;i<=h;i+=.5)x.fillRect(cx+ux*d-uy*-i-.25,cy-(uy*d+ux*-i)-.25,.5,.5)}}
    x.fillStyle='#0a0d15';x.fillRect(cx-R*.55-.5|0,cy-1,R*.34+2,3);x.fillRect(cx+R*.2,cy-1,R*.34+2,3);x.fillRect(cx-1.5,cy-1.5,3,3);x.fillStyle=INK.y;x.fillRect(cx-R*.55|0,cy-.5,R*.34,1.5);x.fillRect(cx+R*.2+.5|0,cy-.5,R*.34,1.5);x.fillRect(cx-.5,cy-.5,1.5,1.5)}
  else{x.drawImage(scope(R),cx-R,cy-R,R*2,R*2);
    const dot3=(p,Q,c,s,lg)=>{const d=qRot(qi,p),l=len(d)||1,k=(lg?clamp((Math.log10(l)-2)/10,.06,.94):Math.min(.93,(l/Q)**.6))/l,X=Math.round(cx+d[0]*k*A),Y=Math.round(cy+d[2]*k*B),h=Math.round(d[1]*k*R*.7);x.fillStyle='#5fd8b488';x.fillRect(X,Math.min(Y,Y-h),1,Math.abs(h));x.fillRect(X-1,Y,3,1);x.fillStyle=c;x.fillRect(X-(s>>1),Y-h-(s>>1),s,s)};
    if(f){for(const o of f.puffs||f.rocks||[])o===f.pick?dot3(sub(o.p,f.me.p),3000,INK.y,3):dot3(sub(o.p,f.me.p),3000,f.puffs?'#e088b8':ROCKCOL[o.vein]||'#c08a54',2);for(const s of f.ships)dot3(sub(s.p,f.me.p),3000,s.side===2?INK.w:s.side?INK.r:'#7cb8f0',s===selected(f)?4:3);for(const p of f.pods)if(p.n)dot3(sub(p.p,f.me.p),3000,INK.y,2);for(const r of f.rk)if(r.side)dot3(sub(r.p,f.me.p),3000,INK.w,2)}
    else{for(const b of bodies)if(b!==F&&b.id!==S.target)dot3(sub(relPos(b,F,S.t),S.r),0,b.kind==='star'?INK.y:'#7cb8f0',2,1);if(at(S)!==S.target)dot3(tp,0,INK.w,3,1)}
    x.fillStyle=INK.w;x.fillRect(cx-1,cy,3,1);x.fillRect(cx,cy-1,1,3)}
  // róża kursu: u góry kierunek, w którym patrzy dziób
  const nose=qRot(S.q,[0,0,-1]),top=qRot(S.q,[0,1,0]),bear=v=>gnd?Math.atan2(dot(v,E),dot(v,vx(U,E))):Math.atan2(v[0],-v[2]),hv=Math.abs(dot(nose,U))>.96?mul(top,-Math.sign(dot(nose,U))):nose,hd=bear(hv),at_=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r];
  for(let i=0;i<36;i++){const m=i%9===0;if(m&&gnd)continue;const a=i*Math.PI/18-hd,[X,Y]=at_(a,R+(i%3?3.2:2.8));x.fillStyle=m?INK.w:i%3?'#4f6488':'#a9c6ee';const s=i%3?.8:1.4;x.fillRect(X-s/2,Y-s/2,s,s)}
  if(gnd)['N','E','S','W'].forEach((s,i)=>{const[X,Y]=at_(i*Math.PI/2-hd,R+3);text(x,s,X+.5,Y+2.5,i?INK.w:'#ff7a50','t',.5)});
  const tri=(a,c)=>{x.fillStyle=c;for(let i=0;i<4;i++)for(let w=-i;w<=i;w++){const r=R+.2+i*.9,[X,Y]=at_(a+w*.5/r,r);x.fillRect(X-.4,Y-.4,.9,.9)}};
  if(!f&&at(S)!==S.target)tri(bear(tp)-hd,INK.g);tri(0,INK.y)}
// wąski telefon: dwa ekrany z danymi na dole i radar nad nimi, między przyciskami; paski u góry już pokazują paliwo, kadłub i tarcze
function mini(x,W,H,S){ // H: dolna krawędź ekranów danych, pod nią jest rząd wyposażenia
  if(S.mode==='dead')return;const cx=Math.round(W/2),f=S.fight,o=byId[S.target],fly=S.mode==='fly',rf=S.ref,f1=(s,X,y,c,al=0,w=112)=>text(x,s,X,y,c,width(s,'j')>w?'t':'j',al);
  plate(x,cx-126,H-MP,252,MP);for(const[a,c]of[[cx-122,'#8ad0ff'],[cx+2,'#ffc070']]){x.fillStyle='#070c14';x.fillRect(a,H-MP+5,120,MP-9);x.fillStyle='#0d1826';for(let j=2;j<MP-9;j+=3)x.fillRect(a+1,H-MP+5+j,118,1);x.fillStyle=c;x.fillRect(a+(a<cx-9?4:0),H-MP+4,116,1);x.globalAlpha=.35;x.fillRect(a,H-5,120,1);x.globalAlpha=1}radar(x,S,cx,H-MP-46,30);
  const put=(X,ls)=>ls.forEach((l,i)=>{const y=H-MP+15+i*12;for(const[s,c,r]of Array.isArray(l[0])?l:[l])f1(s,r?X+113:X,y,c,r?1:0,r?70:112)}),l=[],r=[],load=[used(S)+' z '+S.eco.hold+' t',free(S)?INK.g:INK.r];
  if(f){const g=active(S),n=foes(f).length,t=selected(f)||neutral(f);l.push([guns(S),armed(S).some(w=>ammo(S,w)>0)?INK.y:INK.r],[g&&!armed(S).some(w=>ammo(S,w)>0)?'Brak amunicji':f.me.over?'Przegrzana':'Gotowa',f.me.over?INK.r:INK.g],[speed(len(f.me.v)),INK.w],['Zadana '+speed(f.me.set),INK.d],[n?'Wrogowie: '+n:f.puffs?'Skupiska: '+f.puffs.length:f.rocks?'Skały: '+f.rocks.length:t?'Spotkanie':'Czysto',n?INK.r:INK.g]);
    if(t){const k=t.side===2||on(S,'analizator');r.push([k?t.name:'Wróg',t.side===2?INK.w:INK.r],[k?classes[t.c].role:'Pomoże analizator',INK.d],[dist(len(sub(t.p,f.me.p))),INK.g]);if(t.side===2)r.push(['Broń zabezpieczona',INK.y]);else if(bounty(t,S))r.push(['+'+money(bounty(t,S)),INK.y])}
    else if(f.rocks){r.push([['Ładunek',INK.d],[...load,1]]);const b=Object.entries(f.haul||{});if(b.length)b.sort((p,q)=>q[1]-p[1]).slice(0,3).forEach(([g,n])=>r.push([oreName(g)+' '+n+' t',INK.g]));else r.push(...(f.gas?['Wleć w skupisko','„Śledź” celuje']:['Krusz skały','Podleć po urobek']).map(s=>[s,INK.g]));r.push(['Odleć: koniec',INK.d])}
    else r.push(['Koniec walki',INK.g],[(f.kr?'+'+money(f.kr):'Bez nagrody'),INK.y],[f.pods.some(p=>p.n)?'Zbierz kontenery':'Odleć: w drogę',INK.g])}
  else{const z=[zoneOf(S.sys)+(repOf(S)?' '+signed(repOf(S)):''),ZONE[zoneOf(S.sys)].col,1],v=len(sub(S.v,rf?rf.v:S.v));
    l.push([[S.mode==='landed'?'Na gruncie':S.mode==='docked'?'W doku':S.ap?'Autopilot':S.ctl==='assist'?'Zadana '+speed(S.set):S.fine?'Ciąg 1 g':'Ciąg 20 g',S.ap||S.ctl==='assist'&&fly?INK.y:INK.g],z]);
    if(fly){l.push([speed(v),INK.w],[rf?'wzgl. '+rf.b.name.replace('Stacja ',''):'',INK.d]);if(!lowAlt(S))l.push(['wys. '+dist(Math.max(0,S.alt-GEAR)),INK.g]);l.push(['czas ×'+(S.eff===undefined?1:S.eff<10?Math.round(S.eff):Math.round(S.eff/10)*10),INK.y])}
    else{l.push([[at(S)?byId[at(S)].name:byId[S.F].name,INK.w]],[money(S.eco.kr),INK.y],[['Ładunek',INK.d],[...load,1]]);if(S.site){const m=mine(S,byId[S.site])[0];l[2]=['Złoże '+Math.floor(oreLeft(S,byId[S.site]))+' t',INK.d];l.push([m[0].replace('Wiercenie: jeszcze','Wierci:').replace('zacznij wiercić','zacznij'),m[1]])}}
    if(at(S)===S.target)r.push(['Jesteś u celu',INK.g],['Wybierz cel',INK.d],['na mapie',INK.d]);
    else{const tp=sub(targetPos(S),S.r),td=len(tp),c=dot(sub(S.v,targetVel(S)),norm(tp));r.push([o.name,INK.w],[dist(td),INK.g]);if(fly){r.push([c<0?'oddala się':'zbliża się',c<0?INK.r:INK.g],[speed(Math.abs(c)),c<0?INK.r:INK.g]);if(S.ap)r.push([[S.ap.phase,INK.y],[dur(S.ap.eta),INK.y,1]]);else if(c>1)r.push(['za '+dur(td/c),INK.g])}}}
  put(cx-119,l);put(cx+5,r)}
// podpis w tunelu skoku i jasny błysk po wyjściu
export function jumpNote(x,W,H,name,ly){x.clearRect(0,0,W,H);ts(x,'SKOK MIĘDZYGWIEZDNY',W>>1,H-34,'#a9c6ee','t',.5);ts(x,name,W>>1,H-20,INK.y,'j',.5);ts(x,ly.toFixed(1).replace('.',',')+' roku świetlnego',W>>1,H-9,INK.w,'t',.5)}
export function flash(x,W,H,k){x.globalAlpha=clamp(k,0,1);x.fillStyle='#eaf7ff';x.fillRect(0,0,W,H);x.globalAlpha=1}
