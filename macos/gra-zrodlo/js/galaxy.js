// Galaktyka: Układ Słoneczny i wszystkie znane układy do 16 lat świetlnych. Same dane, bez terenu.
// Odległości, współrzędne, typy i masy gwiazd oraz potwierdzone planety: Wikipedia "List of nearest stars" i "List of nearest exoplanets" (grudzień 2026),
// orbity gwiazd podwójnych: Open Exoplanet Catalogue, orbity planet Słońca: JPL "Approximate Positions of the Planets".
const H=3600,DAY=86400,D=Math.PI/180,AU=1.495978707e11,LY=9.4607e15,GS=1.32712e20,GE=3.986e14,RE=6.371e6,RS=6.957e8;
const pl=(x,d=1)=>x.toFixed(d).replace('.',',').replace(/,0+$/,'');
const ECON={
 rolny:{zwierzeta:.55,zywnosc:.55,woda:.6,tkaniny:.65,maszyny:1.35,elektronika:1.25,metale:1.35,hel:1.3},
 stolica:{rzadkie:1.15,platyna:1.35,zwierzeta:1.2,sztuka:.7,leki:.78,tkaniny:.85,ruda:1.35,optyka:1.4,szklo:1.4,hel:1.35,metale:1.3},
 gornik:{rzadkie:.78,platyna:.85,zwierzeta:1.4,ruda:.5,metale:.62,szklo:.8,woda:2.3,zywnosc:1.6,leki:1.35,maszyny:1.3,sztuka:1.2},
 huta:{rzadkie:1.4,platyna:1.25,maszyny:.68,metale:.75,elektronika:.85,ruda:1.45,siarka:1.45,zywnosc:1.45,woda:1.8,sztuka:1.25},
 lodowy:{zwierzeta:1.55,woda:.35,optyka:.75,leki:.75,zywnosc:1.6,metale:1.35,tkaniny:1.4,siarka:1.35},
 wulkan:{rzadkie:.9,zwierzeta:1.5,siarka:.45,szklo:.6,optyka:.85,woda:2.2,zywnosc:1.7,leki:1.4,maszyny:1.35},
 rafineria:{platyna:1.4,hel:.58,elektronika:.9,zywnosc:1.65,tkaniny:1.35,siarka:1.4,sztuka:1.35,maszyny:1.2},
 nauka:{rzadkie:1.45,platyna:1.45,zwierzeta:1.35,elektronika:.7,optyka:.8,leki:.85,szklo:1.4,hel:1.3,ruda:1.4,zywnosc:1.3,siarka:1.4}};
// rudy i gazy dodane później: mnożniki bez udziału losowania, żeby układy w starych zapisach zostały takie same
const ECON2={rolny:{lit:1.2,amoniak:1.45,metan:1.2,zelazo:1.2},stolica:{srebro:1.25,diamenty:1.3,neon:1.25,zloto:1.3,miedz:1.3,ksenon:1.2},gornik:{kobalt:.62,lit:.66,srebro:.75,iryd:.85,diamenty:.85,zelazo:.5,miedz:.58,tytan:.64,uran:.7,zloto:.76,wodor:1.3},huta:{kobalt:1.45,lit:1.4,iryd:1.3,neon:1.2,zelazo:1.5,miedz:1.45,tytan:1.5,wodor:1.35,zloto:1.15},
 lodowy:{neon:.85,metan:.6,amoniak:.6,uran:1.3},wulkan:{srebro:.8,diamenty:.9,miedz:.78,zloto:.9,amoniak:1.3},rafineria:{neon:.65,krypton:.75,tryt:.8,lit:1.2,wodor:.58,metan:.62,amoniak:.75,ksenon:.72,uran:1.35},nauka:{iryd:1.4,tryt:1.45,krypton:1.4,diamenty:1.2,uran:1.5,ksenon:1.45,tytan:1.35,zloto:1.2}};
export const econName={rolny:'rolnictwo',stolica:'handel i usługi',gornik:'górnictwo',huta:'przemysł',lodowy:'wydobycie lodu',wulkan:'kopalnie siarki',rafineria:'rafineria helu',nauka:'laboratoria'};
const hsl=(h,s,l)=>{const f=n=>{const k=(n+h*12)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]};
const rng=s=>()=>(s=(s*48271)%2147483647)/2147483647,hash=t=>{let x=7;for(const c of t)x=(x*131+c.charCodeAt(0))%2147483629;return x+1};
// obłok gazowy: to też pole do wlatywania (kind 'roj'), ale z polem gas zamiast rock
const GASCOL={wodorowy:[226,96,124],metanowy:[236,146,72],amoniakalny:[96,196,128],szlachetny:[104,128,240],neonowy:[255,120,72],kryptonowy:[186,170,250],trytowy:[84,240,150]};
export const cloud=(n,gas,info)=>({name:'Obłok '+n,kind:'roj',R:6000,mu:0,gas,info:'obłok '+gas+': '+info,col:GASCOL[gas]});
function surface(b,k,r){const s=r;b.seed=3+s()*60;
  if(k==='terra'){Object.assign(b,{R:4.2e6+s()*2.6e6,g:7+s()*4,hmax:9e3,P:(14+s()*22)*H,info:'planeta z oceanami i lasami'});const h=s();
    b.veg=h<.4?undefined:h<.6?[[62,110,96],[196,170,120],[36,84,80]]:h<.8?[[132,70,96],[206,160,130],[92,48,84]]:[[156,128,50],[204,150,96],[112,96,44]];if(b.veg)b.info=h<.6?'planeta z turkusową roślinnością':h<.8?'planeta z purpurową roślinnością':'planeta z miedzianymi stepami';
    b.sea=h<.6?undefined:h<.8?[[96,104,156],[48,44,104]]:[[60,132,130],[22,72,88]];b.col=b.veg?b.veg[0]:[90,130,170];
    b.atm={H:8200,rho:1.1,tau:.2,col:h<.6?[.22,.47,.98]:h<.8?[.5,.42,.95]:[.3,.68,.86],low:[1,.52,.28]}}
  if(k==='desert'){const h=.02+s()*.09;Object.assign(b,{R:2.8e6+s()*2e6,g:3.2+s()*3,hmax:1.1e4,P:(18+s()*20)*H,col:hsl(h,.5,.5),info:'pustynia, rzadka atmosfera'});b.tint=[hsl(h-.01+1,.55,.32),hsl(h+.02,.6,.68)];b.atm={H:10500,rho:.05,tau:.1+s()*.06,col:s()<.6?[.86,.58,.4]:[.8,.74,.42],low:[.5,.6,.85]}}
  if(k==='rock')Object.assign(b,{R:1.2e6+s()*1.6e6,g:1.4+s()*2,hmax:9e3,P:(60+s()*600)*H,col:hsl(.03+s()*.12,.05+s()*.25,.5+s()*.1),info:'skała bez atmosfery'});
  if(k==='lava')Object.assign(b,{R:1.5e6+s()*1.4e6,g:1.7+s()*2,hmax:9e3,P:(40+s()*200)*H,col:[200,176,86],info:'świat wulkaniczny'});
  if(k==='ice')Object.assign(b,{R:1.6e6+s()*1.8e6,g:1.2+s()*1.8,hmax:3e3,P:(30+s()*100)*H,col:[190,214,222],info:'świat lodowy'});return b}

// ---- Układ Słoneczny: pozycje planet liczone dla gry od 1 marca 3247 ----
const T=(Date.UTC(3247,2,1,6)-Date.UTC(2000,0,1,12))/(36525*DAY*1000);
const el=(a,e,i,L,Ld,pe,nd)=>({a:a*AU,e,inc:i,ph:((L+Ld*T)%360+360)%360,pe,nd});
// rój planetoid: bez grawitacji i portu, typ decyduje o składzie skał (js/mining.js)
const field=(n,rock,info)=>({name:'Rój '+n,kind:'roj',R:6000,mu:0,rock,info:'rój: '+info,col:{skala:[176,150,128],metal:[196,190,170],wegiel:[120,116,124],lod:[176,206,224]}[rock]});
const sun='slonce',rock=(R,g,P,col,seed,o={})=>({kind:'rock',R,g,P,col,seed,hmax:9e3,...o});
const SOL={id:'sol',name:'Układ Słoneczny',star:'Słońce',ly:0,x:0,y:0,z:0,danger:.25,light:[1.05,1.02,.96],bodies:[
 {id:sun,name:'Słońce',info:'gwiazda typu G',kind:'star',R:6.957e8,mu:GS,P:25.38*DAY,col:[255,244,214]},
 {id:'merkury',name:'Merkury',info:'spalona skała bez atmosfery',par:sun,...rock(2.4397e6,3.7,58.646*DAY,[158,146,134],11),...el(.38709927,.2056,7.005,252.2503,149472.6741,77.4578,48.3308)},
 {id:'wenus',name:'Wenus',info:'pustynia pod gęstą, żółtą atmosferą',par:sun,kind:'desert',R:6.0518e6,g:8.87,P:-243.02*DAY,hmax:1.1e4,col:[232,206,140],tint:[[168,112,52],[238,214,150]],nocap:1,seed:31,
   atm:{H:15900,rho:65,tau:.42,col:[.95,.8,.45],low:[1,.62,.3]},...el(.72333566,.0068,3.395,181.9791,58517.8154,131.6025,76.6798)},
 {id:'ziemia',name:'Ziemia',info:'błękitna planeta, dom ludzi',par:sun,kind:'terra',earth:1,R:RE,g:9.81,P:86164,hmax:9e3,col:[90,130,190],seed:3.3,
   atm:{H:8200,rho:1.2,tau:.2,col:[.22,.47,.98],low:[1,.52,.24]},...el(1.00000261,.0167,0,100.4646,35999.3724,102.9377,0)},
 {id:'ksiezyc',name:'Księżyc',info:'księżyc Ziemi, pokryty kraterami',par:'ziemia',...rock(1.7374e6,1.622,0,[172,173,178],27,{hmax:7e3,mare:1}),a:3.84399e8,ph:72,inc:5.1,lock:1},
 {id:'mars',name:'Mars',info:'czerwona pustynia, rzadka atmosfera',par:sun,kind:'desert',R:3.3895e6,g:3.71,P:88642.7,hmax:1.1e4,col:[196,112,66],seed:8.1,
   atm:{H:10500,rho:.05,tau:.13,col:[.86,.58,.4],low:[.5,.6,.85]},...el(1.52371034,.0934,1.85,-4.5534,19140.3027,-23.9436,49.5595)},
 {id:'ceres',name:'Ceres',info:'planeta karłowata w pasie planetoid',par:sun,...rock(4.697e5,.27,32667,[128,124,120],63,{hmax:8e3}),a:2.7654*AU,e:.08,inc:10.59,ph:160,pe:153,nd:80},
 {id:'jowisz',name:'Jowisz',info:'największa planeta, gazowy olbrzym',par:sun,kind:'gas',R:6.9911e7,g:24.79,P:35730,hmax:0,col:[214,176,130],seed:5,
   atm:{H:1.6e5,rho:1,tau:.1,col:[.95,.8,.62],low:[1,.5,.3]},...el(5.202887,.0484,1.304,34.3964,3034.7461,14.7285,100.4739)},
 {id:'io',name:'Io',info:'księżyc Jowisza, najbardziej wulkaniczny świat układu',par:'jowisz',kind:'lava',R:1.8216e6,g:1.796,a:4.216e8,ph:40,inc:0,lock:1,hmax:9e3,col:[226,196,86],seed:41},
 {id:'europa',name:'Europa',info:'księżyc Jowisza, lód nad oceanem',par:'jowisz',kind:'ice',R:1.5608e6,g:1.314,a:6.709e8,ph:250,inc:.5,lock:1,hmax:3e3,col:[212,206,196],seed:19},
 {id:'ganimedes',name:'Ganimedes',info:'największy księżyc Układu Słonecznego',par:'jowisz',...rock(2.6341e6,1.428,0,[150,138,122],14),a:1.0704e9,ph:130,inc:.2,lock:1},
 {id:'kallisto',name:'Kallisto',info:'ciemny księżyc Jowisza, cały w kraterach',par:'jowisz',...rock(2.4103e6,1.235,0,[112,102,92],52),a:1.8827e9,ph:310,inc:.2,lock:1},
 {id:'saturn',name:'Saturn',info:'gazowy olbrzym z pierścieniami',par:sun,kind:'gas',R:5.8232e7,g:10.44,P:38362,hmax:0,col:[226,204,150],tint:[[196,166,112],[244,228,184],[214,180,120]],seed:9,ring:[1.24,2.27],
   atm:{H:1.6e5,rho:1,tau:.1,col:[.95,.86,.66],low:[1,.6,.35]},...el(9.53667594,.0539,2.486,49.9542,1222.4936,92.5989,113.6624)},
 {id:'rea',name:'Rea',info:'lodowy księżyc Saturna',par:'saturn',kind:'ice',R:7.638e5,g:.264,a:5.27108e8,ph:20,inc:.3,lock:1,hmax:3e3,col:[204,206,210],seed:33},
 {id:'tytan',name:'Tytan',info:'księżyc Saturna z gęstą, pomarańczową atmosferą',par:'saturn',kind:'desert',R:2.5747e6,g:1.352,a:1.22187e9,ph:200,inc:.3,lock:1,hmax:1.1e4,col:[214,154,70],tint:[[110,72,36],[210,150,72]],nocap:1,seed:44,
   atm:{H:21000,rho:5.4,tau:.36,col:[.95,.62,.25],low:[.9,.45,.2]}},
 {id:'japet',name:'Japet',info:'dwubarwny księżyc Saturna',par:'saturn',...rock(7.345e5,.223,0,[150,136,116],71),a:3.56082e9,ph:95,inc:14.7,lock:1},
 {id:'uran',name:'Uran',info:'lodowy olbrzym',par:sun,kind:'gas',R:2.5362e7,g:8.87,P:-62064,hmax:0,col:[170,220,226],tint:[[140,200,212],[184,230,232],[200,236,236]],seed:15,
   atm:{H:7e4,rho:1,tau:.1,col:[.6,.86,.9],low:[.8,.9,.9]},...el(19.18916464,.0473,.773,313.2381,428.482,170.9543,74.0169)},
 {id:'tytania',name:'Tytania',info:'największy księżyc Urana',par:'uran',...rock(7.884e5,.367,0,[160,148,140],81),a:4.363e8,ph:60,inc:.1,lock:1},
 {id:'oberon',name:'Oberon',info:'zewnętrzny duży księżyc Urana',par:'uran',...rock(7.614e5,.346,0,[142,126,118],82),a:5.83519e8,ph:220,inc:.1,lock:1},
 {id:'neptun',name:'Neptun',info:'niebieski lodowy olbrzym',par:sun,kind:'gas',R:2.4622e7,g:11.15,P:57996,hmax:0,col:[76,120,214],tint:[[44,84,184],[92,142,226],[30,60,150]],seed:25,
   atm:{H:7e4,rho:1,tau:.1,col:[.35,.55,.98],low:[.6,.75,1]},...el(30.06992276,.0086,1.77,-55.12,218.4595,44.9648,131.7842)},
 {id:'tryton',name:'Tryton',info:'księżyc Neptuna krążący pod prąd',par:'neptun',kind:'ice',R:1.3534e6,g:.779,a:3.54759e8,ph:140,inc:157,lock:1,hmax:3e3,col:[220,204,200],seed:91},
 {id:'pluton',name:'Pluton',info:'lodowa planeta karłowata',par:sun,kind:'ice',R:1.1883e6,g:.62,P:-6.3872*DAY,hmax:3e3,col:[212,186,160],seed:95,...el(39.48211675,.2488,17.14,238.929,145.2078,224.0689,110.3039)},
 {id:'charon',name:'Charon',info:'księżyc Plutona, niemal jego bliźniak',par:'pluton',...rock(6.035e5,.288,0,[150,144,142],96),a:1.9591e7,ph:30,inc:.1,lock:1},
 // roje planetoid przy prawdziwych planetoidach; położenie na orbicie jest umowne
 {id:'r_eros',...field('Erosa','skala','planetoidy krążące blisko Ziemi'),par:sun,a:1.458*AU,e:.223,inc:10.8,ph:205,pe:123.2,nd:304.3},
 {id:'r_westa',...field('Westy','skala','rodzina Westy w pasie planetoid'),par:sun,a:2.362*AU,e:.0887,inc:7.14,ph:35,pe:254.9,nd:103.8},
 {id:'r_psyche',...field('Psyche','metal','metaliczne planetoidy w pasie głównym'),par:sun,a:2.922*AU,e:.134,inc:3.1,ph:285,pe:17.5,nd:150.3},
 {id:'r_pallas',...field('Pallas','wegiel','ciemne, bogate w węgiel planetoidy pasa głównego'),par:sun,a:2.772*AU,e:.23,inc:34.8,ph:95,pe:123,nd:173},
 {id:'r_hektor',...field('Hektora','lod','lodowe trojany na orbicie Jowisza'),par:sun,a:5.26*AU,e:.023,inc:18.2,ph:330,pe:167.8,nd:342.8},
 // obłoki gazowe są przypuszczalne: w prawdziwym Układzie Słonecznym nie odkryto takich skupisk
 {id:'g_wodnik',...cloud('Wodnika','wodorowy','przypuszczalne skupisko gazu między Marsem a pasem planetoid'),par:sun,a:1.86*AU,inc:3,ph:250},
 {id:'g_centaur',...cloud('Centaura','metanowy','przypuszczalne skupisko gazu za orbitą Jowisza'),par:sun,a:6.6*AU,inc:5,ph:20},
 {id:'g_feniks',...cloud('Feniksa','szlachetny','przypuszczalne skupisko gazu przy orbicie Neptuna'),par:sun,a:27*AU,inc:4,ph:210}],
 ports:[],econ:{_:{}}};
// [id, gospodarka, ciało, szer., dł.] albo stacja [id, gospodarka, ciało, promień orbity, faza]
{const P=[['ziemia1','rolny','ziemia',52.2,21],['ksiezyc1','gornik','ksiezyc',8,24],['mars1','huta','mars',-14,60],['merkury1','gornik','merkury',30,140],['ceres1','gornik','ceres',10,40],['io1','wulkan','io',8,200],['europa1','lodowy','europa',-20,30],
  ['kallisto1','gornik','kallisto',12,80],['tytan1','rafineria','tytan',10,190],['tytania1','lodowy','tytania',5,60],['tryton1','lodowy','tryton',-10,100],['pluton1','nauka','pluton',20,170]],
 Q=[['ziemia2','nauka','ziemia',RE+1.1e6,170],['wenus2','stolica','wenus',6.0518e6+1.1e6,40],['jowisz2','rafineria','jowisz',2.4e8,90],['saturn2','rafineria','saturn',2.1e8,10],['neptun2','nauka','neptun',9e7,200]];
 for(const[id,k,body,lat,lon]of P){SOL.ports.push({id,name:'',body,lat,lon});SOL.econ[id]=ECON[k];SOL.econ._[id]=k}
 for(const[id,k,par,a,ph]of Q){SOL.bodies.push({id,name:'',info:'stacja orbitalna: '+SOL.bodies.find(b=>b.id===par).name,par,kind:'station',R:520,mu:0,a,ph,inc:6});SOL.econ[id]=ECON[k];SOL.econ._[id]=k}}

// ---- pobliskie gwiazdy ----
// Gwiazda: litera, typ, masa (Słońce=1), dla towarzyszy: półoś (AU) lub okres (dni, ujemny), mimośród, nachylenie, wokół której gwiazdy
// Planeta: litera, masa (Ziemia=1, zwykle minimalna), półoś AU, okres w dniach, gwiazda
const NEAR=[
['alfa','Alfa Centauri','14 39 36.5','-60 50 2',4.3441,[['A','G2',1.079],['B','K1',.909,23.518,.5179,79.2]],[],'układ podwójny, najbliższy sąsiad Słońca obok Proximy'],
['proxima','Proxima Centauri','14 29 43','-62 40 46',4.2465,[['','M5.5',.122]],[['d',.26,.0289,5.122],['b',1.055,.0486,11.19]],'najbliższa Słońcu gwiazda'],
['barnard','Gwiazda Barnarda','17 57 48.5','4 41 36',5.9629,[['','M4',.144]],[['d',.26,.0188,2.34],['b',.3,.0229,3.154],['c',.34,.0274,4.124],['e',.19,.0381,6.739]]],
['luhman16','Luhman 16','10 49 18.9','-53 19 10',6.5102,[['A','L8',.032],['B','T1',.027,3.557,.343,100]],[]],
['wise0855','WISE 0855-0714','8 55 10.8','-7 14 43',7.43,[['','Y4',.006]],[]],
['wolf359','Wolf 359','10 56 29.2','7 0 53',7.856,[['','M6',.09]],[]],
['lalande','Lalande 21185','11 3 20.2','35 58 12',8.3044,[['','M2',.39]],[['b',2.69,.0788,12.94],['c',13.6,2.94,2946]]],
['syriusz','Syriusz','6 45 8.9','-16 42 58',8.7094,[['A','A1',2.063],['B','DA2',1.018,-18309,.59,136]],[],'najjaśniejsza gwiazda ziemskiego nieba, z białym karłem'],
['gliese65','Gliese 65','1 39 1.3','-17 57 1',8.77,[['A','M5.5',.102],['B','M6',.1,-9686,.62,127]],[]],
['ross154','Ross 154','18 49 49.4','-23 50 10',9.7063,[['','M3.5',.17]],[]],
['ross248','Ross 248','23 41 54.7','44 10 30',10.3057,[['','M5.5',.136]],[]],
['epseri','Epsilon Eridani','3 32 55.8','-9 27 30',10.4749,[['','K2',.82]],[['b',318,3.53,2680]]],
['gliese887','Gliese 887','23 5 52','-35 51 11',10.7241,[['','M0.5',.486]],[['b',3.9,.068,9.262],['c',6.5,.121,21.78],['d',6.1,.212,50.77]]],
['ross128','Ross 128','11 47 44.4','0 48 16',11.0074,[['','M4',.168]],[['b',1.4,.0496,9.866]]],
['ezaqr','EZ Aquarii','22 38 33.4','-15 17 57',11.109,[['A','M5',.11],['C','M',.1,.03,0,112],['B','M',.11,-822,.437,112]],[]],
['cyg61','61 Cygni','21 6 53.9','38 44 58',11.4039,[['A','K5',.7],['B','K7',.63,-247634,.49,51]],[]],
['procjon','Procjon','7 39 18.1','5 13 30',11.463,[['A','F5',1.499],['B','DQZ',.602,-14917,.398,31]],[]],
['struve','Struve 2398','18 42 46.7','59 37 49',11.4908,[['A','M3',.334],['B','M3.5',.248,48.86,.53,66]],[['b',2.78,.068,11.22],['c',3.4,.139,37.9,'B']]],
['groom34','Groombridge 34','0 18 22.9','44 1 23',11.6191,[['A','M1.5',.38],['B','M3.5',.15,95.9,.59,46]],[['b',3.03,.072,11.44],['c',36,5.4,7600]]],
['dxcnc','DX Cancri','8 29 49.5','26 46 37',11.6797,[['','M6.5',.09]],[]],
['epsind','Epsilon Indi','22 3 21.7','-56 47 10',11.867,[['A','K5',.754]],[['b',2005,28.4,63400]],'z daleką parą brązowych karłów'],
['tauceti','Tau Ceti','1 44 4.1','-15 56 15',11.9118,[['','G8',.783]],[],'planety zgłaszane, ale wciąż niepewne'],
['gj1061','GJ 1061','3 35 59.7','-44 30 45',11.9839,[['','M5.5',.113]],[['b',1.37,.021,3.204],['c',1.74,.035,6.689],['d',1.64,.054,13.03]]],
['yzcet','YZ Ceti','1 12 30.6','-16 59 56',12.1222,[['','M4.5',.13]],[['b',.7,.0163,2.021],['c',1.14,.0216,3.06],['d',1.09,.0285,4.656]]],
['luyten','Gwiazda Luytena','7 27 24.5','5 13 33',12.3485,[['','M3.5',.26]],[['c',1.18,.0365,4.723],['b',2.89,.0911,18.65]]],
['teegarden','Gwiazda Teegardena','2 53 0.9','16 52 53',12.497,[['','M6.5',.08]],[['b',1.16,.0259,4.906],['c',1.05,.0455,11.42],['d',.82,.0791,26.13]]],
['kapteyn','Gwiazda Kapteyna','5 11 40.6','-45 1 6',12.8308,[['','M1.5',.281]],[]],
['lacaille','Lacaille 8760','21 17 15.3','-38 52 3',12.9472,[['','M0',.6]],[]],
['scr1845','SCR 1845-6357','18 45 5.3','-63 57 48',13.0638,[['A','M8.5',.07],['B','T6',.03,-7305,0,20]],[]],
['kruger60','Kruger 60','22 27 59.5','57 41 45',13.0724,[['A','M3',.271],['B','M4',.176,-16315,.41,167]],[]],
['denis1048','DENIS J1048-3956','10 48 14.7','-39 56 6',13.1932,[['','M8.5',.08]],[]],
['ross614','Ross 614','6 29 23.4','-2 48 50',13.363,[['A','M4.5',.223],['B','M5.5',.111,-6061,0,30]],[]],
['ugps0722','UGPS J0722-0540','7 22 27.3','-5 40 30',13.43,[['','T9',.017]],[]],
['wolf1061','Wolf 1061','16 30 18.1','-12 39 45',14.05,[['','M3',.294]],[['b',1.91,.0375,4.887],['c',3.41,.089,17.87],['d',7.7,.47,217]]],
['maanen','Gwiazda van Maanena','0 49 9.9','5 23 19',14.0718,[['','DZ7',.67]],[]],
['gliese1','Gliese 1','0 5 24.4','-37 21 27',14.1747,[['','M1.5',.46]],[]],
['tzari','TZ Arietis','2 0 13.2','13 3 8',14.578,[['','M4.5',.14]],[['b',67,.88,771]]],
['wolf424','Wolf 424','12 33 17.2','9 1 15',14.595,[['A','M5.5',.143],['B','M7',.131,4.062,.295,103]],[]],
['gliese687','Gliese 687','17 36 25.9','68 20 21',14.8395,[['','M3',.401]],[['b',17.2,.163,38.14],['c',16,1.165,728]]],
['gliese674','Gliese 674','17 28 39.9','-46 53 43',14.8492,[['','M3',.35]],[['b',11.1,.039,4.694]]],
['lhs292','LHS 292','10 48 12.6','-11 20 14',14.8706,[['','M6.5',.08]],[]],
['gliese440','Gliese 440','11 45 42.9','-64 50 29',15.1226,[['','DQ6',.75]],[]],
['gj1245','GJ 1245','19 53 54.2','44 24 55',15.2001,[['A','M5.5',.11],['C','M5.5',.07,8,0,20],['B','M6',.1,33,0,25]],[]],
['wise1741','WISE 1741+2553','17 41 24.2','25 53 19',15.22,[['','T9',.015]],[]],
['gliese876','Gliese 876','22 53 16.7','-14 15 49',15.2382,[['','M3.5',.37]],[['d',6.68,.021,1.938],['c',235,.1309,30.1],['b',749,.2098,61.1],['e',16,.3355,123.6]]],
['wise1639','WISE 1639-6847','16 39 40.9','-68 47 46',15.336,[['','Y0.5',.012]],[]],
['lhs288','LHS 288','10 44 21.2','-61 12 36',15.7586,[['','M5.5',.11]],[]],
['gj1002','GJ 1002','0 6 43.8','-7 32 22',15.806,[['','M5.5',.11]],[['b',1.08,.0457,10.35],['c',1.36,.0738,21.2]]],
['denis0255','DENIS 0255-4700','2 55 3.7','-47 0 52',15.877,[['','L7.5',.045]],[]],
['groom1618','Groombridge 1618','10 11 22.1','49 27 15',15.8857,[['','K7',.67]],[]],
['gliese412','Gliese 412','11 5 28.6','43 31 36',15.9969,[['A','M1',.48],['B','M5.5',.1,152,0,30]],[]]];
const STAR={A:[[206,222,255],[.93,1,1.12],'biała gwiazda'],F:[[238,242,255],[.98,1,1.06],'jasna gwiazda'],G:[[255,244,214],[1.05,1.02,.96],'gwiazda'],K:[[255,216,160],[1.07,.98,.86],'pomarańczowa gwiazda'],M:[[255,150,96],[1.12,.8,.62],'czerwony karzeł'],
 L:[[206,84,70],[1.05,.66,.52],'brązowy karzeł'],T:[[170,64,84],[1,.62,.58],'brązowy karzeł'],Y:[[120,48,72],[.95,.6,.6],'brązowy karzeł'],D:[[220,234,255],[.94,1,1.12],'biały karzeł']};
const RAD={syriuszA:1.71,procjonA:2.05,alfaA:1.22,alfaB:.86,tauceti:.79,epseri:.74};
const lum=(c,M)=>c==='D'?.0005:'LTY'.includes(c)?2e-5:M<.43?.23*M**2.3:M**4;
const deg=t=>{const[a,b,c]=t.replace('-','').split(' ').map(Number);return(a+b/60+c/3600)*(t[0]==='-'?-1:1)};
function near([id,name,ra,dec,ly,ST,PL,note]){const r=rng(hash(id)),A=deg(ra)*15*D,B=deg(dec)*D,E=23.4393*D,q=[Math.cos(B)*Math.cos(A),Math.cos(B)*Math.sin(A),Math.sin(B)],Y={},bodies=[],ports=[],econ={_:{}};
  const orb=o=>Object.assign(o,{ph:r()*360});
  ST.forEach(([l,cls,M,a,e=0,inc=0],i)=>{const c=cls[0],[col,,nm]=STAR[c],R=RS*(RAD[id+l]||(c==='D'?.0105*M**-.33:'LTY'.includes(c)?.1:M<.12?.12:M<1?M**.9:M**.85)),s={id:i?id+l:id,name:name+(l?' '+l:''),info:nm+' typu '+cls,kind:'star',R,mu:M*GS,P:25*DAY,col,short:l||undefined};
    if(i){s.par=id;s.a=a>0?a*AU:Math.cbrt((M+ST[0][2])*(a/365.25)**2)*AU;s.e=e;s.inc=inc;s.pe=r()*360;s.nd=r()*360;orb(s)}Y[l]={s,M,L:lum(c,M)};bodies.push(s)});
  const mk=(b,k)=>{const n=id+(ports.length+bodies.filter(x=>x.kind==='station').length+1);econ[n]=Object.fromEntries(Object.entries(ECON[k]).map(([g,m])=>[g,+(m*(.92+r()*.16)).toFixed(2)]));econ._[n]=k;
    if(b.kind==='star'||b.kind==='gas')bodies.push(orb({id:n,name:'',info:'stacja orbitalna: '+b.name,par:b.id,kind:'station',R:520,mu:0,inc:r()*4,a:b.sa}));else ports.push({id:n,name:'',body:b.id,lat:-45+r()*90,lon:r()*360})};
  for(const[l,m,a,P,st]of PL){const y=Y[st||ST[0][0]],S=y.L/a/a,g=m>=5,R=RE*(m<2?m**.28:m<5?m**.345:m<60?2.35*(m/6)**.24:m<150?9:11.6),b=orb({id:id+'_'+l,name:name+(st?' '+st:'')+' '+l,short:l,par:y.s.id,a:a*AU,inc:r()*2});
    let k=g?'gas':S>12?'lava':S>4?'rock':S>1.15?'desert':S>.3?(r()<.65?'terra':'desert'):'ice';b.kind=k;const hab=!g&&S>.3&&S<1.15;
    if(k==='gas'){const t=S>8?[[120,70,60],[214,150,110],[90,50,60]]:m>60?[[168,118,78],[240,220,180],[196,104,60]]:r()<.5?[[70,110,150],[176,206,222],[236,240,240]]:[[90,130,140],[170,216,210],[60,100,130]];Object.assign(b,{hmax:0,seed:5+r()*50,tint:t,col:t[1],P:(10+r()*8)*H});b.atm={H:R*.0025,rho:1,tau:.1,col:t[1].map(v=>v/255),low:[1,.5,.3]};if(m>200&&a>1)b.ring=[1.3,1.9]}
    else surface(b,k,r);
    Object.assign(b,{R,mu:m*GE,g:m*GE/R/R,lock:a<.25?1:0});b.info=(m>60?'gazowy olbrzym':g?'mini-Neptun':hab?'skalna planeta w strefie zdatnej do życia':S<=.3?'zimna skalna planeta':S>4?'gorąca skalna planeta':'skalna planeta')+', masa ok. '+(m>200?pl(m/318)+' Jowisza':pl(m,m<10?1:0)+' Ziemi')+', rok '+(P>1500?pl(P/365.25)+' lat':pl(P)+' dnia')+(g?'':', wygląd przypuszczalny');
    const soi=b.a*(b.mu/y.s.mu)**.4;b.sa=Math.min(R*3.6,soi*.4);bodies.push(b)}
  // porty: na potwierdzonych planetach, reszta na stacjach wokół gwiazd
  const ps=bodies.filter(b=>b.kind!=='star');for(const b of ps)if(b.kind==='gas'||ps.length<3||r()<.75)mk(b,{gas:'rafineria',lava:'wulkan',rock:'gornik',desert:'huta',terra:'rolny',ice:'lodowy'}[b.kind]);
  const lim=ST.length>1?Math.min(...bodies.slice(1).filter(b=>b.kind==='star'&&b.a>.1*AU).map(b=>b.a*(1-b.e)))*.28:1e99,out=ps.filter(b=>b.par===id&&b.a<1.5*AU).reduce((m,b)=>Math.max(m,b.a),0);
  const hub=ps.length?1:ST.length>1?3:2,K=['stolica','nauka','huta','gornik','rafineria'],k0=ps.length?0:Math.floor(r()*3);
  for(let i=0;i<hub;i++){const far=i===2&&ST.length>1&&bodies[ST.length-1].a<40*AU?bodies[ST.length-1]:bodies[0],m=Math.sqrt(far.mu/GS);
    far.sa=far===bodies[0]?Math.min(lim,Math.max(out*1.6,(.12+i*.22+r()*.08)*AU*Math.max(.5,m))):Math.min(.25*AU*Math.max(.5,m),far.a*(1-far.e)*.12);mk(far,i?K[1+(k0+i)%4]:'stolica')}
  // przypuszczalny rój planetoid za główną stacją; osobne ziarno, żeby reszta układu się nie zmieniła
  {const q=rng(hash(id+'/roj')),t=['skala','metal','wegiel','lod'][Math.floor(q()*4)];q();bodies.push({id:'r_'+id,...field(name.replace('Gwiazda ',''),t,'przypuszczalne planetoidy, '+{skala:'skaliste',metal:'metaliczne',wegiel:'bogate w węgiel',lod:'lodowe'}[t]),par:id,a:Math.min(bodies[0].sa*1.45,lim>1e90?1e99:lim*1.15),inc:q()*6,ph:q()*360})}
  // przypuszczalny obłok gazowy po drugiej stronie gwiazdy, na tej samej odległości co rój; nie ma go wszędzie
  {const q=rng(hash(id+'/oblok')),B=bodies[bodies.length-1];q();if(q()<.72){const t=['wodorowy','metanowy','amoniakalny','szlachetny'][Math.min(3,Math.floor(q()*3.7))];bodies.push({id:'g_'+id,...cloud(name.replace('Gwiazda ',''),t,'przypuszczalne skupisko gazu'),par:id,a:B.a,inc:q()*6,ph:(B.ph+140+q()*80)%360})}}
  return{id,name,ly,note,x:q[0]*ly,y:(q[1]*Math.cos(E)+q[2]*Math.sin(E))*ly,z:(-q[1]*Math.sin(E)+q[2]*Math.cos(E))*ly,danger:+Math.min(1,.05+ly*.028+r()**2*.55-(ps.length?.08:0)).toFixed(2),light:STAR[ST[0][1][0]][1],bodies,ports,econ}}
export const systems=[SOL,...NEAR.map(near)];
// kategoria bezpieczeństwa układu: HS policja wszędzie, LS tylko przy stacjach, NS bez policji. danger to ryzyko napadu i siła piratów
for(const s of systems){s.zone=s.id==='sol'||s.danger<.4?'HS':s.danger<.65?'LS':'NS';if(s.zone==='HS')s.danger=+(s.danger*.45).toFixed(2);
  // bez policji trafiają się cenniejsze obłoki
  for(const b of s.bodies)if(b.gas&&s.id!=='sol'){const q=hash(s.id+'/gaz')%100,t=s.zone==='NS'?(q<55?'trytowy':q<85?'kryptonowy':b.gas):s.zone==='LS'?(q<45?'kryptonowy':q<65?'neonowy':b.gas):q<35?'neonowy':b.gas;Object.assign(b,cloud(s.name.replace('Gwiazda ',''),t,'przypuszczalne skupisko gazu'))}}
export const sysById=Object.fromEntries(systems.map(s=>[s.id,s]));
export const starDist=(a,b)=>{const p=sysById[a],q=sysById[b];return Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)};
// wszystkie miejsca do lądowania we wszystkich układach: id -> {id,name,sys,econ,kind,where}
export const allPlaces={};for(const s of systems){const by=Object.fromEntries(s.bodies.map(b=>[b.id,b]));for(const p of s.ports)allPlaces[p.id]={id:p.id,name:'',sys:s.id,econ:s.econ[p.id],kind:s.econ._[p.id],where:by[p.body].name,body:by[p.body].kind};
  for(const b of s.bodies)if(b.kind==='station')allPlaces[b.id]={id:b.id,name:'',sys:s.id,econ:s.econ[b.id],kind:s.econ._[b.id],where:by[b.par].name,station:true}}

for(const p of Object.values(allPlaces))p.econ={...p.econ,...Object.fromEntries(Object.entries(ECON2[p.kind]||{}).map(([g,m])=>[g,+(m*(.93+hash(p.id+g)%997/997*.14)).toFixed(2)]))};

// ---- stacje handlowe ----
// Towary kupuje się i sprzedaje tylko tutaj: cztery stacje w Układzie Słonecznym, gdzie indziej jedna, a w dużych układach dwie.
// Każda skupuje wyroby okolicy, więc jej ceny łączą dwie gospodarki: pierwsza ma pierwszeństwo.
{const E=(a,b)=>{const o={};for(const k of[b,a])Object.assign(o,ECON[k],ECON2[k]);return o},set=(p,a,b)=>{p.trade=true;p.kind=a;p.econ=Object.fromEntries(Object.entries(E(a,b)).map(([g,m])=>[g,+(m*(.93+hash(p.id+'/t/'+g)%997/997*.14)).toFixed(2)]))};
 for(const[id,a,b]of[['ziemia2','rolny','nauka'],['wenus2','stolica','gornik'],['jowisz2','rafineria','wulkan'],['neptun2','nauka','lodowy']])set(allPlaces[id],a,b);
 for(const s of systems)if(s.id!=='sol'){const P=Object.values(allPlaces).filter(p=>p.sys===s.id),st=P.filter(p=>p.station).reverse(),hub=st.find(p=>p.kind==='stolica')||st[0],own=[...new Set(P.map(p=>p.kind))].filter(k=>k!=='stolica'),all=Object.keys(ECON).filter(k=>k!=='stolica'),h=hash(s.id+'/targ'),a=own.length>1||P.length>2?own[h%own.length]:all[h%all.length];
   set(hub,a,h%2?'stolica':all[(h>>4)%all.length]);const two=P.length>=5&&st.find(p=>p!==hub);if(two){const l=all.filter(k=>k!==a);set(two,l[h%l.length],'stolica')}}}

// ---- losowe nazwy portów: każda nowa gra ma inne, ziarno jest w zapisie ----
const PN='Wrzos,Grot,Jesion,Krzemień,Mgła,Kalina,Bursztyn,Rokita,Jarzębina,Szafir,Sokół,Olcha,Dąbrowa,Przełęcz,Kuźnia,Iskra,Tarnina,Granit,Jantar,Ostoja,Wicher,Brzask,Zmierzch,Cisza,Echo,Łan,Kotwica,Latarnia,Strażnica,Modrzew,Zawrat,Turnia,Rosa,Płomień,Szron,Kłos,Lipiec,Grudzień,Sierpień,Kruk,Żuraw,Bocian,Rybitwa,Czapla,Jastrząb,Puchacz,Gawra,Ostrów,Perz,Piołun,Baszta,Bory,Cedr,Chmiel,Czyżyk,Dzwon,Fala,Gniazdo,Głóg,Hejnał,Irga,Jemioła,Kamień,Klon,Kompas,Konwalia,Krokus,Leszczyna,Len,Lin,Lotos,Magnes,Malina,Miedza,Mosiądz,Narew,Nów,Obłok,Orlik,Osika,Paproć,Pełnia,Perła,Polana,Przylądek,Przystań Mała,Pszczoła,Rdest,Róg,Rubin,Sad,Sasanka,Słup,Stal,Świerk,Świt,Szałwia,Topola,Wiklina,Zenit'.split(',');
const KINDS={station:['Stacja','Stocznia','Dok','Węzeł','Przystań','Stacja','Stocznia'],terra:['Port','Kosmoport','Lądowisko','Port'],rock:['Baza','Kopalnia','Posterunek','Baza'],desert:['Osada','Kolonia','Huta','Baza'],lava:['Posterunek','Kopalnia','Baza'],ice:['Baza','Osada','Posterunek']},
 S1='Kar,Mor,Tar,Bel,Dor,Vel,Hal,Zan,Rad,Ost,Kel,Mir,Sar,Gor,Lun,Ner,Bar,Tol,Wer,Ark,Dal,Fer,Gal,Hor,Jar,Kol,Lar,Mal,Nor,Or,Pel,Rav,Sel,Tyr,Ur,Vor,Zel,Bron,Drak,Kron'.split(','),S2='a,e,i,o,u,an,en,in,or,ar,al,ev,ov,is,'.split(','),S3='din,gard,mir,ton,wa,nik,sk,ra,na,tis,rek,dor,lin,ba,war,nea,ris,kor,da,ma,sen,vik,mund,lia,tar'.split(',');
export function nameAll(seed){const r=rng((Math.floor(seed)%2147483000)+1),pick=a=>a[Math.floor(r()*a.length)],used=new Set;for(let i=0;i<5;i++)r();
  for(const p of Object.values(allPlaces)){const T=KINDS[p.station?'station':p.body]||KINDS.rock;let n;do{const q=r();n=pick(T)+' '+(q<.45?pick(PN.filter(x=>!x.includes(' '))):pick(S1)+pick(S2)+pick(S3))+(q>.86?'-'+(2+Math.floor(r()*18)):'')}while(used.has(n.split(' ')[1]));used.add(n.split(' ')[1]);p.name=p.trade?['Giełda','Faktoria','Targ'][hash(p.id)%3]+n.slice(n.indexOf(' ')):n}}
nameAll(1);
