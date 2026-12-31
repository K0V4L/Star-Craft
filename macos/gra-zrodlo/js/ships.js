// Klasy statków, udźwig, napędy, wyposażenie, broń, naprawy i zakup. Wszystkie nazwy i konstrukcje są własne.
import {clamp} from './math.js';
import {allPlaces,systems,sysById,starDist} from './galaxy.js';
import {used,good} from './trade.js';
import {byImg,pilotOf} from './pilot.js';
// mass: masa pustego kadłuba w tonach; cap: udźwig w tonach, wspólny dla napędu, broni, wyposażenia i ładunku;
// kl: klasa, czyli przeznaczenie (KLASA); tier: poziom slotów 1-3 (CLS), nie zależy od klasy ani wielkości; gen: punkty tarcz z podstawowego generatora; mw: moc seryjnego kondensatora
// crew: załoga z pilotem; shield: tarcze takiego statku u piratów i patroli
export const classes={
 gzik:{name:'Gzik',role:'prom towarowy',kl:'k',tier:1,mass:14,cap:30,crew:1,gen:35,mw:2.4,tank:.8,hull:60,shield:40,speed:285,acc:66,turn:1.1,seats:0,price:6000,cam:[0,2.0,-4.6],size:9,guns:.8},
 osa:{name:'Osa',role:'lekki myśliwiec',kl:'b',tier:1,mass:24,cap:30,crew:1,gen:65,mw:2.9,tank:.9,hull:70,shield:70,speed:400,acc:85,turn:1.5,seats:0,price:9000,cam:[0,1.45,-2.6],size:9,guns:1.05,pow:1.3},
 krogulec:{name:'Krogulec',role:'kurier',kl:'k',tier:1,mass:100,cap:52,crew:1,gen:70,mw:3.5,tank:1,hull:100,shield:80,speed:350,acc:72,turn:1.1,seats:2,price:12000,cam:[0,2.7,-8.8],size:13,guns:1},
 jaskolka:{name:'Jaskółka',role:'prom pasażerski',kl:'k',tier:1,mass:110,cap:54,crew:1,gen:100,mw:3.6,tank:1.1,hull:110,shield:100,speed:330,acc:60,turn:1,seats:12,price:19000,cam:[0,2.75,-5.8],size:14,guns:.8},
 szerszen:{name:'Szerszeń',role:'ciężki myśliwiec',kl:'b',tier:3,mass:130,cap:96,crew:1,gen:88,mw:6.8,tank:1.1,hull:190,shield:160,speed:350,acc:70,turn:1.2,seats:1,price:52000,cam:[0,2.8,-6.6],size:16,guns:1.7,pow:1.3},
 wol:{name:'Wół',role:'transportowiec',kl:'k',tier:1,mass:190,cap:160,crew:2,gen:130,mw:4.4,tank:1.2,hull:210,shield:130,speed:255,acc:39,turn:.7,seats:4,price:34000,cam:[0,3.75,-12.4],size:20,guns:.9},
 wedrowiec:{name:'Wędrowiec',role:'statek zwiadowczy',kl:'k',tier:3,mass:125,cap:108,crew:2,gen:70,mw:5.6,tank:1.6,hull:150,shield:140,speed:340,acc:61,turn:.95,seats:4,price:58000,cam:[0,2.35,-13],size:18,guns:1},
 bizon:{name:'Bizon',role:'średni frachtowiec',kl:'k',tier:2,mass:290,cap:250,crew:3,gen:90,mw:5.6,tank:1.3,hull:290,shield:180,speed:230,acc:32,turn:.56,seats:6,price:64000,cam:[0,4.6,-16.4],size:26,guns:1},
 tabor:{name:'Tabor',role:'ciężki frachtowiec',kl:'k',tier:2,mass:420,cap:350,crew:4,gen:120,mw:7.4,tank:1.4,hull:380,shield:240,speed:210,acc:27,turn:.45,seats:6,price:98000,cam:[0,9.5,-22],size:32,guns:1.1,pow:.7},
 kret:{name:'Kret',role:'statek górniczy',kl:'w',tier:2,mass:110,cap:112,crew:1,gen:65,mw:4.2,tank:1,hull:160,shield:90,speed:240,acc:48,turn:.95,seats:0,price:30000,cam:[0,3.35,-6.4],size:15,guns:.9},
 walen:{name:'Waleń',role:'kombajn planetoid',kl:'w',tier:3,mass:310,cap:330,crew:4,gen:88,mw:6.8,tank:1.3,hull:330,shield:180,speed:190,acc:27,turn:.55,seats:2,price:90000,cam:[0,9.4,-12.6],size:27,guns:1},
 nornik:{name:'Nornik',role:'mały statek górniczy',kl:'w',tier:1,mass:42,cap:64,crew:1,gen:70,mw:3.2,tank:.9,hull:135,shield:55,speed:245,acc:52,turn:1.05,seats:0,price:14500,cam:[0,2.35,-3.9],size:10,guns:.8,pow:1.6},
 rosomak:{name:'Rosomak',role:'statek szturmowy',kl:'b',tier:2,mass:92,cap:60,crew:1,gen:80,mw:5.4,tank:1,hull:145,shield:120,speed:375,acc:77,turn:1.3,seats:0,price:27000,cam:[0,2.1,-5.2],size:14,guns:1.35},
 // statki pirackie; shield i guns są dobrane tak, żeby w rękach piratów Szczur walczył jak Osa, a Hiena jak Szerszeń
 szczur:{name:'Szczur',role:'mały statek rabusiów',kl:'b',pir:1,tier:1,mass:32,cap:36,crew:1,gen:42,mw:2.83,tank:.9,hull:60,shield:80,speed:395,acc:84,turn:1.45,seats:0,price:14500,cam:[0,1.65,-3.3],size:9,guns:1.05,pow:.9},
 hiena:{name:'Hiena',role:'statek łupieżców',kl:'b',pir:1,tier:2,mass:98,cap:64,crew:1,gen:60,mw:4.67,tank:1,hull:120,shield:240,speed:350,acc:70,turn:1.2,seats:1,price:39000,cam:[0,2.75,-5.9],size:16,guns:1.7,pow:1.25},
 warg:{name:'Warg',role:'okręt herszta',kl:'b',pir:1,tier:3,mass:150,cap:100,crew:2,gen:70,mw:6.67,tank:1.2,hull:170,shield:330,speed:330,acc:62,turn:1.05,seats:2,price:79000,cam:[0,4.05,-7.4],size:22,guns:2,pow:1.3},
 // pirackie kurierskie i wydobywcze (życzenie użytkownika 2026-12-31: w każdej klasie statki pirackie na wszystkich trzech poziomach)
 sroka:{name:'Sroka',role:'statek przemytnika',kl:'k',pir:1,tier:1,mass:68,cap:58,crew:1,gen:58,mw:3.7,tank:1,hull:75,shield:90,speed:368,acc:77,turn:1.2,seats:2,price:19500,cam:[0,1.95,-3.9],size:12,guns:.9},
 kuna:{name:'Kuna',role:'frachtowiec przemytników',kl:'k',pir:1,tier:2,mass:180,cap:175,crew:2,gen:72,mw:5.8,tank:1.2,hull:190,shield:170,speed:300,acc:52,turn:.8,seats:4,price:76000,cam:[0,3.45,-6.6],size:20,guns:1},
 szakal:{name:'Szakal',role:'statek króla przemytu',kl:'k',pir:1,tier:3,mass:230,cap:215,crew:3,gen:80,mw:7.2,tank:1.7,hull:220,shield:230,speed:315,acc:54,turn:.8,seats:6,price:119000,cam:[0,3.95,-9],size:27,guns:1.1},
 kornik:{name:'Kornik',role:'dziki górnik',kl:'w',pir:1,tier:1,mass:50,cap:76,crew:1,gen:62,mw:3.8,tank:.9,hull:105,shield:65,speed:252,acc:54,turn:1.05,seats:0,price:21500,cam:[0,2.5,-3],size:12,guns:.8,pow:1.3},
 borsuk:{name:'Borsuk',role:'złodziej urobku',kl:'w',pir:1,tier:2,mass:125,cap:135,crew:1,gen:62,mw:5.2,tank:1,hull:135,shield:110,speed:248,acc:50,turn:.95,seats:0,price:44000,cam:[0,3.1,-4.6],size:16,guns:1},
 dzik:{name:'Dzik',role:'kruszarka planetoid',kl:'w',pir:1,tier:3,mass:300,cap:340,crew:3,gen:84,mw:8,tank:1.3,hull:270,shield:240,speed:200,acc:29,turn:.58,seats:2,price:122000,cam:[0,7.4,-7.4],size:29,guns:1.1},
 fregata:{name:'Zawieja',role:'fregata',tank:1,hull:750,shield:420,speed:150,acc:18,turn:.3,size:48,guns:2.2,turret:3},
 krazownik:{name:'Gromnica',role:'krążownik',tank:1,hull:2100,shield:900,speed:70,acc:6,turn:.1,size:150,guns:3,turret:5}};
// Sloty (życzenie użytkownika 2026-12-27): osłony, broń i moduły wydobywcze, dodatkowe wyposażenie. Napęd i kondensator zajmują po jednym slocie wyposażenia. Autopilot to program komputera pokładowego, slotu nie zajmuje
// Klasy (życzenie użytkownika 2026-12-27) mówią, do czego statek służy. y: mnożnik wydajności rodzin sprzętu; j: zasięg skoku; en: moc kondensatora; ore: urobek z rozbitych skał
export const KLASA={
 k:{name:'Kurierskie',one:'kurierska',info:'Szybkie, skaczą o 15% dalej.',j:1.15},
 b:{name:'Bitewne',one:'bitewna',info:'Tarcze i energia mocniejsze o 20%.',en:1.2,y:{tarcza:1.2}},
 w:{name:'Wydobywcze',one:'wydobywcza',info:'Wydobywają o 25% więcej. Udźwigną wiertnicę nawet na małym kadłubie.',ore:1.25,y:{czerpak:1.25,wiertnica:1.25}}};
// statek piracki (pir) należy do jednej z trzech klas, ma jej premię i jeden slot więcej każdego rodzaju
export const PIRINFO='Statek piracki: o jeden slot więcej każdego rodzaju, ale słaby kadłub i wysoka cena.';
// Premie pilota (życzenie użytkownika 2026-12-27), klucz to pierwsza litera portretu. sig: dodatkowy slot na sprzęt sygnałowy. Mnożą się z premią klasy
export const RACE={
 c:{name:'człowiek',info:'Skok o 25% dalszy.',j:1.25},
 h:{name:'humanoid',info:'Tarcze mocniejsze o 25%.',y:{tarcza:1.25}},
 m:{name:'mutant',info:'Kadłub mocniejszy o 50%.',hull:1.5},
 y:{name:'cyborg',info:'Zamontowany pancerz mocniejszy o 50% i slot sygnałowy.',armor:1.5,sig:1,nop:1},
 a:{name:'android',info:'Wydobycie większe o 25% i slot sygnałowy.',ore:1.25,y:{czerpak:1.25,wiertnica:1.25},sig:1,nop:1}};
export const race=S=>RACE[S.pilot&&byImg[S.pilot.img]?S.pilot.img[0]:S.pilot?pilotOf(S).img[0]:'c'];
// napęd i kondensator zużywają się (życzenie użytkownika 2026-12-27): S.naped i S.kond to stan 0..1. Nawet przy zerze działa połowa, więc statek zawsze doleci
export const shape=(S,k)=>Number.isFinite(S[k])?S[k]:1,broken=S=>S.hull<1||S.armor<1||shape(S,'naped')<1||shape(S,'kond')<1;
export const klas=S=>KLASA[cls(S).kl]||{},boost=(S,fam)=>((klas(S).y||{})[fam]||1)*((race(S).y||{})[fam]||1),jpow=(S,d=S.eq.n)=>DRIVE[d].j*(klas(S).j||1)*(race(S).j||1)*(d===S.eq.n?.6+.4*shape(S,'naped'):1),oreK=S=>(klas(S).ore||1)*(race(S).ore||1);
// najmniejsza masa kadłuba dla części; statków wydobywczych nie dotyczy przy wiertnicach i laserach górniczych
export const tooSmall=(S,g)=>(g.min||0)>cls(S).mass&&!(cls(S).kl==='w'&&(g.fam==='wiertnica'||g.rock));
export const CLS={1:{name:'niska',n:{o:1,b:2,d:3}},2:{name:'średnia',n:{o:2,b:3,d:5}},3:{name:'najwyższa',n:{o:3,b:5,d:8}}};
export const SLOTKIND={o:'Osłony',b:'Broń i wydobycie',d:'Wyposażenie',s:'Sygnał'};
// sprzęt sygnałowy: najpierw zajmuje slot sygnałowy cyborga i androida, reszta stoi w zwykłym wyposażeniu
export const SIGNAL=['analizator','sledzenie'],inSignal=S=>SIGNAL.filter(k=>has(S,k)).slice(0,slots(S,'s'));
export const kindOf=k=>/^(tarcza|wzmacniacz)/.test(k)?'o':/^(wiertnica|czerpak|kolektor)/.test(k)?'b':k==='autopilot'?'':'d';
export const slotN=(c,k)=>CLS[c.tier].n[k]+(c.pir?1:0),slots=(S,k)=>k==='s'?race(S).sig||0:slotN(cls(S),k);
export const taken=(S,k)=>k==='s'?inSignal(S).length:Object.keys(GEAR).reduce((a,g)=>a+(kindOf(g)===k?has(S,g):0),0)+(k==='b'?S.guns.filter(Boolean).length:k==='o'&&armorKind(S)!=='brak'?1:k==='d'?2-inSignal(S).length:0);
export const openSlots=(S,k)=>k?slots(S,k)-taken(S,k):9;
export const roomFor=(S,k)=>openSlots(S,kindOf(k))+(SIGNAL.includes(k)?openSlots(S,'s'):0);
// Uzbrojenie. Gniazdo: [x, y, z, skala] miejsca mocowania na kadłubie, od lewej burty do prawej.
export const SLOTS={sroka:[[-1.35,2.13,-0.2,0.8],[0,2.19,1.4,0.8],[1.35,2.13,-0.2,0.8]],kuna:[[-1.6,4.09,-1.6,0.95],[-1.6,4.09,1.2,0.95],[1.6,4.09,-1.6,0.95],[1.6,4.09,1.2,0.95]],szakal:[[-2.9,3.42,-1.6,0.95],[-2.9,3.62,2.6,0.95],[0,5.11,-2.4,1.05],[0,5.28,3,1.05],[2.9,3.42,-1.6,0.95],[2.9,3.62,2.6,0.95]],kornik:[[-1.35,2.8,-0.35,0.75],[0.2,2.79,1.9,0.8],[1.35,2.8,-0.2,0.75]],borsuk:[[-1.4,3.27,-0.9,0.9],[0,3.28,1.4,0.95],[1.4,3.27,-0.9,0.9],[1.4,3.25,3.6,0.85]],dzik:[[-1.9,7.5,-2,1.2],[-1.9,7.38,1.4,1.15],[-1.9,7.38,4.6,1.15],[1.9,7.39,-2,1.2],[1.9,7.38,1.4,1.15],[1.9,7.48,4.6,1.15]],
 szczur:[[-2.5,1.23,0.6,0.75],[0.55,1.98,0.3,0.8],[2.7,1.36,0.9,0.75]],hiena:[[-4.2,1.91,-0.9,1.0],[-1.1,2.76,1.2,0.95],[1.1,2.73,0.2,0.95],[4.2,2.36,-0.4,1.0]],warg:[[-5.4,3.88,-1.2,1.05],[-5.4,3.94,2.2,1.0],[0,5.27,-0.9,1.1],[0,5.31,4.4,1.1],[5.4,3.88,-1.2,1.05],[5.4,3.95,2.2,1.0]],nornik:[[-1.0,2.69,0.6,0.85],[1.0,2.69,0.6,0.85]],rosomak:[[-4.5,2.7,-0.4,0.95],[0,3.35,1.2,1.05],[4.5,2.7,-0.4,0.95]],kret:[[-1.7,3.61,-1.1,1.0],[0,3.61,1.9,1.0],[1.7,3.61,-1.1,1.0]],walen:[[-3.4,9.54,-3.6,1.3],[-3.4,9.54,4.6,1.3],[0,9.56,1,1.35],[3.4,9.54,-3.6,1.3],[3.4,9.54,4.6,1.3]],gzik:[[0,2.74,0.9,0.85],[0,2.72,3.0,0.8]],wedrowiec:[[-3.6,2.96,8,1.0],[-1.3,3.01,7.2,1.0],[0,2.63,-4.4,1.05],[1.3,3.01,7.2,1.0],[3.6,2.96,8,1.0]],bizon:[[-6,5.51,-9.4,1.25],[0,5.33,-8.6,1.3],[6,5.51,-9.4,1.25]],osa:[[-3.05,1.21,-1.9,0.85],[3.05,1.21,-1.9,0.85]],krogulec:[[-2,2.65,-1.2,1.05],[2,2.65,-1.2,1.05]],jaskolka:[[-2.2,2.85,6.2,0.85],[2.2,2.85,6.2,0.85]],wol:[[-2,5.23,-5,1.2],[2,5.23,-5,1.2]],
 szerszen:[[-5.6,2.84,-1,1.1],[-1.25,4.14,0.2,1.0],[0,4.16,3.6,1.1],[1.25,4.14,0.2,1.0],[5.6,2.84,-1,1.1]],tabor:[[-3,10.86,-9.6,1.35],[0,10.88,-0.6,1.4],[3,10.86,-9.6,1.35]]};
// rock: mnożnik obrażeń w skały (inna broń rozprasza większość urobku); ore: mnożnik urobku
// e: energia jednego strzału z jednej sztuki, w MJ
// ks, kh: mnożnik obrażeń w tarcze i w kadłub; ammo: pojemność jednego gniazda; cost: cena sztuki amunicji; t: masa; min: najmniejsza masa kadłuba; s: krótka nazwa
export const WPN={
 laser:{name:'Laser impulsowy',e:0.4,s:'Laser I',info:'Lekki i tani. Daleki zasięg, bez amunicji.',price:2500,t:1,dmg:8,cool:.2,heat:8.4,range:3000,ks:1,kh:1},
 laser2:{name:'Laser ciągły',e:0.64,s:'Laser II',info:'Półtora raza mocniejszy od impulsowego.',price:8000,t:5,ch:.75,dmg:12,cool:.2,heat:9.4,range:3000,ks:1,kh:1},
 laser3:{name:'Laser ciężki',e:1.1,s:'Laser III',info:'Ponad dwa razy mocniejszy. Szybko się grzeje.',price:22000,t:18,min:100,ch:.4,dmg:17.5,cool:.2,heat:12,range:3200,ks:1,kh:1},
 gornik:{name:'Laser górniczy',e:0.24,s:'Górniczy',info:'Kruszy planetoidy i nie marnuje urobku. W walce słaby.',price:5200,t:4,dmg:6,cool:.15,heat:3.4,range:1100,ks:.5,kh:.7,rock:4},
 gornik2:{name:'Laser górniczy wzmocniony',e:0.39,s:'Górniczy II',info:'Kruszy skały 2 razy szybciej, o 30% więcej urobku z każdej.',price:18000,t:6,ch:.5,dmg:6,cool:.15,heat:3.4,range:1100,ks:.5,kh:.7,rock:8,ore:1.3},
 gornik3:{name:'Laser górniczy przemysłowy',e:0.63,s:'Górniczy III',info:'Kruszy skały 3,5 raza szybciej, o 60% więcej urobku z każdej.',price:50000,t:9,min:100,ch:.2,dmg:6,cool:.15,heat:3.4,range:1100,ks:.5,kh:.7,rock:14,ore:1.6},
 dzialko:{name:'Działko',e:0.04,s:'Działko',info:'Mocne z bliska, słabnie z odległością.',price:3800,t:3,dmg:7.5,cool:.1,heat:3.2,range:1600,near:500,ks:.6,kh:1.3,ammo:240,cost:2},
 rakiety:{name:'Wyrzutnia rakiet',e:0.6,s:'Rakiety',info:'Rakiety same lecą do wybranego celu.',price:3000,t:3,dmg:95,cool:1.2,heat:0,range:4000,ks:1,kh:1,ammo:4,cost:350},
 jon:{name:'Działo jonowe',e:1.1,s:'Jonowe',info:'Zdziera tarcze. Bez tarcz wróg chwilę nie strzela.',price:6500,t:6,ch:.7,dmg:10,cool:.32,heat:12,range:2400,ks:3,kh:.25},
 plazma:{name:'Akcelerator plazmy',e:14,s:'Plazma',info:'Jeden potężny strzał co dwie sekundy.',price:58000,t:30,min:120,ch:.22,dmg:190,cool:2,heat:46,range:2600,ks:1,kh:1.1}};
export const STOCKGUN={sroka:['laser',null,null],kuna:['laser',null,null,'laser'],szakal:['laser2',null,null,null,null,'laser2'],kornik:[null,'gornik',null],borsuk:['gornik','laser',null,null],dzik:['gornik',null,null,null,null,'gornik'],szczur:['laser',null,null],hiena:['laser',null,null,'laser'],warg:['laser2',null,null,null,null,'laser2'],nornik:['gornik',null],rosomak:['laser',null,'laser'],kret:['gornik','laser',null],walen:['gornik',null,null,null,'gornik'],gzik:[null,null],osa:['laser',null],krogulec:['laser',null],jaskolka:['laser',null],wol:['laser',null],szerszen:['laser',null,null,null,'laser'],wedrowiec:[null,'laser',null,null,null],bizon:['laser',null,'laser'],tabor:['laser2',null,'laser2']};
// Napędy. Zasięg skoku w latach świetlnych = j / masa całego statku z ładunkiem. t: masa napędu
export const DRIVE={
 i:{name:'Międzyplanetarny',t:2,j:0,price:800,info:'Lekki. Nie skacze do innych układów.'},
 k1:{name:'Skokowy klasy 1',t:4,j:400,price:2500},k2:{name:'Skokowy klasy 2',t:14,j:1600,price:7000},k3:{name:'Skokowy klasy 3',t:34,j:3600,price:19000},k4:{name:'Skokowy klasy 4',t:70,j:6400,price:45000},k5:{name:'Skokowy klasy 5',t:130,j:10000,price:95000},
 w1:{name:'Wojskowy klasy 1',t:2,j:600,price:9000,ch:.35},w2:{name:'Wojskowy klasy 2',t:7,j:2400,price:26000,ch:.28},w3:{name:'Wojskowy klasy 3',t:17,j:5400,price:68000,ch:.2}};
export const military=S=>S.eq.n[0]==='w';
// p: pobór mocy w MW, e: energia jednego użycia w MJ, work: pobiera tylko podczas pracy, war: w walce pracuje cały czas
// Wyposażenie. t i price mogą zależeć od klasy statku; max: ile sztuk; ch: szansa, że stocznia ma to na składzie (brak: zawsze); fam: rodzina modeli o wspólnym limicie sztuk; r: wydajność wobec podstawowego modelu
const V=(x,c)=>typeof x==='function'?x(c):x;
export const GEAR={
 tarcza:{name:'Generator tarcz',p:c=>.15*c.gen/35,war:1,work:1,info:'Podstawowy, pasuje do każdego statku.',t:c=>Math.round(c.gen/9),price:c=>Math.round(c.gen*.69)*100,max:c=>slotN(c,'o'),fam:'tarcza',r:1},
 tarcza2:{name:'Generator wzmocniony',p:c=>.27*c.gen/35,war:1,work:1,info:'Tarcze mocniejsze o 80% od podstawowych.',t:c=>Math.round(c.gen/5.5),price:c=>Math.round(c.gen*1.5)*100,max:c=>slotN(c,'o'),ch:.65,fam:'tarcza',r:1.8},
 tarcza3:{name:'Generator ciężki',p:c=>.42*c.gen/35,war:1,work:1,info:'Prawie trzy razy mocniejszy od podstawowego.',t:c=>Math.round(c.gen/3.6),price:c=>Math.round(c.gen*2.9)*100,max:c=>slotN(c,'o'),ch:.35,fam:'tarcza',r:2.8},
 wzmacniacz:{name:'Wzmacniacz tarcz',p:.3,war:1,work:1,info:'Tarcze odnawiają się 2,5 raza szybciej.',t:8,price:9000,ch:.5},
 chlodzenie:{name:'Chłodzenie broni',p:.5,work:1,info:'Broń grzeje się o jedną trzecią wolniej.',t:1,price:3000,ch:.7},
 ecm:{name:'Zakłócacz rakiet',e:10,work:1,info:'Włączony sam niszczy wrogą rakietę, która podleci na 450 m. Kasuje wszystkie rakiety w promieniu 1,5 km, Twoje też.',t:2,price:4500,ch:.65},
 analizator:{name:'Analizator celu',p:.1,war:1,work:1,info:'Pokazuje klasę, tarcze i kadłub wroga oraz nagrodę.',t:1,price:900},
 sledzenie:{name:'Wzmacniacz śledzenia',p:.2,war:1,work:1,info:'Przy włączonym śledzeniu statek obraca się za wrogiem o 40% szybciej.',t:1,price:3800,ch:.7},
 autopilot:{name:'Autopilot',p:.1,info:'Sam startuje, leci i ląduje.',t:1,price:1200},
 zbiornik:{name:'Dodatkowy zbiornik',info:'O 60% normy więcej paliwa.',t:c=>Math.round(2+c.mass*.04),price:4000,max:2},
 czerpak:{name:'Czerpak gazu',p:.8,work:1,info:'Tankuje na niskiej orbicie gazowego olbrzyma i zbiera gaz w obłokach.',t:6,price:3500,ch:.6,fam:'czerpak',r:1},
 czerpak2:{name:'Czerpak wzmocniony',p:1.3,work:1,info:'Zbiera gaz i tankuje przy gazowym olbrzymie 2 razy szybciej.',t:9,price:12000,ch:.5,fam:'czerpak',r:2},
 czerpak3:{name:'Czerpak przemysłowy',p:2,work:1,info:'Zbiera gaz i tankuje przy gazowym olbrzymie 3,5 raza szybciej.',t:14,price:35000,ch:.2,fam:'czerpak',r:3.5},
 kolektor:{name:'Kolektor gwiezdny',p:1.2,work:1,info:'Tankuje w locie blisko gwiazdy. Wymaga generatora tarcz.',t:8,price:9000,ch:.55},
 wiertnica:{name:'Wiertnica',p:1,work:1,info:'Wydobywa 1,2 t na godzinę ze złóż na księżycach i planetach. Kilka działa razem.',t:10,price:7500,max:4,min:90,ch:.7,fam:'wiertnica',r:1},
 wiertnica2:{name:'Wiertnica wzmocniona',p:1.5,work:1,info:'Wydobywa 2,4 t na godzinę, 2 razy szybciej. Najwyżej 4 wiertnice razem.',t:15,price:22000,max:4,min:90,ch:.5,fam:'wiertnica',r:2},
 wiertnica3:{name:'Wiertnica przemysłowa',p:2.2,work:1,info:'Wydobywa 4,2 t na godzinę, 3,5 raza szybciej. Najwyżej 4 wiertnice razem.',t:23,price:55000,max:4,min:100,ch:.2,fam:'wiertnica',r:3.5},
 sonda:{name:'Skaner złóż',p:.3,info:'Podaje skład i zasobność złóż. O ćwierć więcej cennych minerałów.',t:2,price:4200,ch:.7},
 rafineria:{name:'Rafineria pokładowa',p:1,work:1,info:'Od razu przetapia rudę na metale, z dwóch ton jedną.',t:16,price:14000,min:100,ch:.45},
 chwytak:{name:'Chwytak ładunku',p:.3,war:1,work:1,info:'Zbiera kontenery po walce i urobek z planetoid.',t:2,price:1500},
 kabina:{name:'Kabina pasażerska',p:.05,info:'Cztery dodatkowe miejsca.',t:9,price:2800,max:8},
 zycie:{name:'Podtrzymywanie życia',p:.2,info:'Potrzebne do przewozu zwierząt.',t:1,price:700},
 naprawa:{name:'Automat naprawczy',p:1,work:1,info:'W locie naprawia kadłub, potem pancerz, na końcu napęd i kondensator, ok. 30% na dobę.',t:12,price:16000,min:100,ch:.35},
 kapsula:{name:'Kapsuła ratunkowa',info:'Po stracie statku chroni konto i reputację. Działa raz.',t:5,price:4000,ch:.75}};
// Kondensator: jeden naraz. c: pojemność wobec seryjnego; q: czas ładowania wobec seryjnego (moc ładowania rośnie z c/q); m: masa jako część masy kadłuba
export const KOND={
 brak:{name:'Seryjny',info:'Fabryczny, wystarcza na seryjne wyposażenie.',c:1,q:1,m:0,price:()=>0},
 zapas:{name:'Pojemny',info:'Duży zapas na długie serie i dalekie skoki, ale ładuje się powoli.',c:1.9,q:1.6,m:.03,price:c=>3000+35*c.mass},
 szybki:{name:'Szybki',info:'Mały, ale ładuje się prawie dwa razy szybciej.',c:1.1,q:.62,m:.025,price:c=>6000+60*c.mass,ch:.7},
 hutniczy:{name:'Przemysłowy',info:'Ciężki. Utrzyma wiertnice, rafinerię i kilka laserów naraz.',c:2.2,q:.95,m:.07,price:c=>9000+80*c.mass,ch:.55},
 polowy:{name:'Wojskowy',info:'Lekki, pojemny i najszybszy. Rzadko w sprzedaży.',c:1.7,q:.6,m:.04,price:c=>22000+190*c.mass,ch:.25}};
export const capKind=S=>KOND[S.eq.c]?S.eq.c:'brak';
// seryjna pojemność w MJ wynika z mocy mw danego statku
const CAPT=100,base=S=>CAPT/2.5*cls(S).mw*(klas(S).en||1);
export const capNom=(S,k=capKind(S))=>Math.round(base(S)*KOND[k].c),capOf=(S,k)=>Math.round(capNom(S,k)*(.5+.5*shape(S,'kond'))),capTime=(S,k=capKind(S))=>CAPT*KOND[k].q;
export const capT=(S,k=capKind(S))=>KOND[k].m?Math.max(1,Math.round(cls(S).mass*KOND[k].m)):0,capPrice=(S,k=capKind(S))=>KOND[k].price(cls(S));
export const capCost=(S,k)=>Math.round(capPrice(S,k)-capPrice(S)*.5*shape(S,'kond'));
export function noCap(S,k){return k===capKind(S)?'jest':!stocked(S,'c_'+k,KOND[k].ch)?'brak tutaj':room(S)<capT(S,k)-capT(S)?'brak ton':S.eco.kr<capCost(S,k)?'za drogo':''}
export function setCap(S,k){const n=noCap(S,k);if(n)return'Nie można zamontować: '+n+'.';const c=capCost(S,k);S.spent+=capPrice(S,k)-capPrice(S);S.eco.kr-=c;S.eq={...S.eq,c:k};if(k==='brak')delete S.eq.c;S.en=S.kond=1;S.heatC=0;apply(S);return''}
// Pancerz: jeden rodzaj naraz. add: dodatek do pancerza jako część kadłuba klasy; m: masa jako część masy kadłuba; las, rak: ile obrażeń od laserów i rakiet przechodzi; regen: odnowa na sekundę walki
export const ARMOR={
 brak:{name:'Brak',info:'Kiedy padną tarcze, wróg trafia prosto w kadłub.',add:0,m:0,price:()=>0},
 stal:{name:'Stalowy',info:'Tani i prosty.',add:.5,m:.06,price:c=>2000+30*c.mass},
 kompozyt:{name:'Kompozytowy',info:'Lekki jak na swoją wytrzymałość.',add:.65,m:.045,price:c=>5000+75*c.mass,ch:.7},
 ablacja:{name:'Ablacyjny',info:'Odparowuje pod laserem: lasery ranią go o 40% słabiej.',add:.55,m:.06,las:.6,price:c=>5000+65*c.mass,ch:.6},
 reaktywny:{name:'Reaktywny',info:'Odpycha wybuchy: rakiety ranią go o 65% słabiej.',add:.6,m:.07,rak:.35,price:c=>4500+60*c.mass,ch:.6},
 ciezki:{name:'Ciężki',info:'Najgrubszy, ale statek robi się ociężały.',add:1.1,m:.12,price:c=>8000+100*c.mass,ch:.5},
 zywy:{name:'Samonaprawczy',info:'Zasklepia się sam, także w walce: 1% na sekundę.',add:.55,m:.065,regen:.01,price:c=>14000+150*c.mass,ch:.28}};
export const armorKind=S=>ARMOR[S.eq.a]?S.eq.a:'brak',plate=S=>ARMOR[armorKind(S)];
export const armorT=(S,a=armorKind(S))=>ARMOR[a].m?Math.max(1,Math.round(cls(S).mass*ARMOR[a].m)):0,armorPrice=(S,a=armorKind(S))=>ARMOR[a].price(cls(S));
export const STOCK={sroka:{n:'k2',tarcza:1,autopilot:1,analizator:1},kuna:{n:'k3',tarcza:2,autopilot:1,analizator:1,chwytak:1},szakal:{n:'k3',tarcza:3,autopilot:1,analizator:1,chwytak:1},kornik:{n:'k1',tarcza:1,autopilot:1,czerpak:1,chwytak:1},borsuk:{n:'k2',tarcza:2,autopilot:1,wiertnica:1,chwytak:1,sonda:1},dzik:{n:'k3',tarcza:3,autopilot:1,analizator:1,wiertnica:3,chwytak:1,sonda:1,rafineria:1},szczur:{n:'k1',tarcza:1,autopilot:1,analizator:1,chwytak:1},hiena:{n:'k2',tarcza:2,autopilot:1,analizator:1,chwytak:1},warg:{n:'k2',tarcza:3,autopilot:1,analizator:1,chwytak:1},nornik:{n:'k1',tarcza:1,autopilot:1,czerpak:1,chwytak:1},rosomak:{n:'k2',tarcza:1,analizator:1,autopilot:1},gzik:{n:'i',autopilot:1},osa:{n:'k1',tarcza:1,analizator:1,autopilot:1},krogulec:{n:'k2',tarcza:1,autopilot:1,chwytak:1},jaskolka:{n:'k2',tarcza:1,analizator:1,autopilot:1},wol:{n:'k3',tarcza:1,analizator:1,autopilot:1},
 kret:{n:'k2',tarcza:1,autopilot:1,wiertnica:1,chwytak:1,sonda:1},bizon:{n:'k3',tarcza:2,analizator:1,autopilot:1},tabor:{n:'k4',tarcza:2,analizator:1,autopilot:1},
 szerszen:{n:'k2',tarcza:2,analizator:1,autopilot:1,chwytak:1},wedrowiec:{n:'k3',tarcza:2,analizator:1,autopilot:1,czerpak:1},walen:{n:'k3',tarcza:2,analizator:1,autopilot:1,wiertnica:3,chwytak:1,sonda:1,rafineria:1}};
export const has=(S,k)=>S.eq[k]||0;
// włączniki (życzenie użytkownika 2026-12-27): S.off to wyłączona broń i wyposażenie; on zwraca liczbę działających sztuk.
// Od 2026-12-29 (życzenie użytkownika) ikonę i włącznik ma tylko broń i sprzęt, którym steruje gracz (sw); reszta działa sama i widać ją w stoczni
export const sw=k=>!!WPN[k]||/^(czerpak|kolektor|wiertnica|ecm)/.test(k);
// Grupy ognia (życzenie użytkownika 2026-12-29): dwa zestawy włączników, S.fg to wybrany (0 bojowy, 1 górniczy).
// S.sets[zestaw] pamięta tylko wybory gracza (1 włączone, 0 wyłączone), resztę ustala preset z tego, co jest na pokładzie
export const SETS=['Zestaw bojowy','Zestaw górniczy'];
function preset(S,g,k){if(k==='rakiety')return false; // żeby seria z innej broni nie zużyła rakiet
  if(!WPN[k])return g===1||!k.startsWith('wiertnica');
  const rock=S.guns.some(w=>w&&WPN[w].rock),war=S.guns.some(w=>w&&w!=='rakiety'&&!WPN[w].rock);return WPN[k].rock?g===1||!war:g===0||!rock}
export const isOn=(S,g,k)=>{const c=S.sets&&S.sets[g]&&S.sets[g][k];return c===undefined?preset(S,g,k):!!c};
export const isOff=(S,k)=>sw(k)&&!isOn(S,S.fg?1:0,k),on=(S,k)=>isOff(S,k)?0:has(S,k);
export function toggle(S,k){if(!sw(k))return true;const g=S.fg?1:0,v=isOn(S,g,k)?0:1;S.sets=[0,1].map(i=>({...(S.sets||[])[i],...(i===g?{[k]:v}:{})}));return!!v}
// zestaw górniczy ma sens tylko z laserem górniczym albo wiertnicą (życzenie użytkownika 2026-12-30)
export const canMine=S=>S.guns.some(w=>w&&WPN[w].rock)||drills(S)>0;
// nowo zamontowana część zaczyna od ustawień domyślnych obu zestawów
const forget=(S,k)=>{S.sets=[0,1].map(i=>{const o={...(S.sets||[])[i]};delete o[k];return o})};
export const swOwn=S=>[...arms(S),...Object.keys(GEAR).filter(k=>sw(k)&&has(S,k))];
// stary zapis: S.off zmieniane przez gracza przechodzi do zestawu bojowego, nietknięte ustępuje ustawieniom domyślnym
function tidySets(S){const F=S.off;delete S.off;if(!Array.isArray(S.sets)){S.sets=[{},{}];S.fg=S.drill?1:0;if(F&&typeof F==='object'){const o=Object.keys(F).filter(k=>F[k]&&sw(k)&&(WPN[k]||GEAR[k]));if(o.length!==1||o[0]!=='rakiety')for(const k of swOwn(S))S.sets[0][k]=o.includes(k)?0:1}}
  S.fg=S.fg===1&&canMine(S)?1:0;S.sets=[0,1].map(i=>{const q=S.sets[i],o={};if(q&&typeof q==='object')for(const k in q)if((WPN[k]||GEAR[k])&&sw(k))o[k]=q[k]?1:0;return o})}
// modele jednej rodziny dzielą limit sztuk; wydajność: czerpak jeden, wiertnice się sumują
const kin=k=>GEAR[k].fam?Object.keys(GEAR).filter(x=>GEAR[x].fam===GEAR[k].fam):[k];
export const owned=(S,k)=>kin(k).reduce((a,x)=>a+has(S,x),0);
const yieldOf=(S,k)=>kin(k).reduce((a,x)=>a+on(S,x)*GEAR[x].r,0)*boost(S,k);
export const scoopRate=S=>yieldOf(S,'czerpak'),drillRate=S=>yieldOf(S,'wiertnica'),drills=S=>owned(S,'wiertnica');
// najsłabszy zamontowany model tej rodziny, słabszy od k: to jego wymienia się na k
export const weaker=(S,k)=>kin(k).filter(x=>has(S,x)&&GEAR[x].r<GEAR[k].r).sort((a,b)=>GEAR[a].r-GEAR[b].r)[0]||null;
export const miner=S=>S.guns.filter(g=>g&&WPN[g].rock&&!isOff(S,g)).sort((a,b)=>WPN[b].rock-WPN[a].rock)[0]||null;
export const gearT=(S,k)=>V(GEAR[k].t,cls(S)),gearPrice=(S,k)=>V(GEAR[k].price,cls(S)),gearP=(S,k)=>V(GEAR[k].p,cls(S))||0,gearMax=(S,k)=>V(GEAR[k].max,cls(S))||1;
const gunsT=S=>S.guns.reduce((a,g)=>a+(g?WPN[g].t:0),0),kitT=S=>Object.keys(GEAR).reduce((a,k)=>a+has(S,k)*gearT(S,k),0);
export const loadout=S=>({drive:DRIVE[S.eq.n].t,guns:gunsT(S),armor:armorT(S),cap:capT(S),kit:kitT(S)});
export const fitted=S=>DRIVE[S.eq.n].t+gunsT(S)+armorT(S)+capT(S)+kitT(S);
export const room=S=>cls(S).cap-fitted(S)-used(S); // wolne tony
export const mass=S=>cls(S).mass+fitted(S)+used(S);
export const jumpRange=(S,m=mass(S))=>jpow(S)/m;
export const rangeEmpty=S=>jumpRange(S,cls(S).mass+fitted(S)),rangeFull=S=>jumpRange(S,cls(S).mass+cls(S).cap);
// lekki statek żwawiej przyspiesza i skręca, przeładowany ciężej
export const agility=S=>clamp((cls(S).mass+cls(S).cap*.7)/mass(S),.85,1.3);
export const wages=S=>(cls(S).crew-1)*40; // kr na dobę, pilot nie bierze pensji
export function payCrew(S){const d=Math.max(0,S.t-(S.pay||S.t))/86400,c=Math.min(S.eco.kr,Math.round(d*wages(S)));S.pay=S.t;S.eco.kr-=c;return c}
export function mend(S,dt){if(!on(S,'naprawa'))return;const k=dt/86400*.3;S.hull=Math.min(1,S.hull+k);if(S.hull<1)return;S.armor=Math.min(1,S.armor+k);if(S.armor>=1)for(const x of['naped','kond'])S[x]=Math.min(1,shape(S,x)+k)}
const STACK=[0,1,1.6,2.1,2.5,2.85,3.15]; // do sześciu sztuk, bo tyle gniazd ma Warg
export const count=(S,w)=>S.guns.filter(g=>g===w).length;
export const arms=S=>[...new Set(S.guns.filter(Boolean))]; // rodzaje broni na pokładzie, w kolejności gniazd: klawisze 1-4
export const live=S=>arms(S).filter(w=>!isOff(S,w)); // włączona broń, strzela cała naraz
export const active=S=>live(S).find(w=>w!=='rakiety')||live(S)[0]||null;
// różne rodzaje broni dzielą moc reaktora tak samo jak kilka sztuk jednego rodzaju; górnicze i rakiety się nie liczą
export const share=(S,w)=>{const n=WPN[w].rock||w==='rakiety'?1:live(S).filter(x=>!WPN[x].rock&&x!=='rakiety').length;return STACK[n]/n};
export const power=(S,w)=>w==='rakiety'?1:(cls(S).pow||cls(S).guns);
export const damage=(S,w)=>WPN[w].dmg*power(S,w)*(w==='rakiety'?1:STACK[count(S,w)]*share(S,w));
export const ammoCap=(S,w)=>(WPN[w].ammo||0)*count(S,w);
export const ammo=(S,w)=>w==='rakiety'?S.rockets:w==='dzialko'?S.shells:Infinity;
const setAmmo=(S,w,n)=>{if(w==='rakiety')S.rockets=n;if(w==='dzialko')S.shells=n};
export const useAmmo=(S,w,n)=>setAmmo(S,w,Math.max(0,ammo(S,w)-n));
export const gunCost=(S,i,w)=>(w?WPN[w].price:0)-(S.guns[i]?WPN[S.guns[i]].price*.5:0);
// montaż broni w gnieździe; nowa broń jest załadowana, stara i jej amunicja wracają za pół ceny
export function setGun(S,i,w){const o=S.guns[i]||null;if(!(i in S.guns)||o===w||w&&!WPN[w])return'';const c=gunCost(S,i,w);if(w&&!o&&openSlots(S,'b')<1)return'Brakuje wolnego slotu na broń. Sprzedaj inną broń albo moduł wydobywczy.';if(w&&tooSmall(S,WPN[w]))return'Ta broń jest za ciężka dla tak małego kadłuba.';if(w&&!stocked(S,'g_'+w,WPN[w].ch))return'Tej stoczni brakuje takiej broni.';if(room(S)<(w?WPN[w].t:0)-(o?WPN[o].t:0))return'Brakuje wolnych ton. Zdejmij coś albo sprzedaj ładunek.';if(S.eco.kr<c)return'Za mało pieniędzy na tę broń.';
  S.eco.kr-=c;S.spent=(S.spent||0)+(w?WPN[w].price:0)-(o?WPN[o].price:0);S.guns=S.guns.map((g,j)=>j===i?w:g);if(w&&w!==o)forget(S,w);if(o&&WPN[o].ammo){const x=ammo(S,o)-ammoCap(S,o);if(x>0){S.eco.kr+=x*WPN[o].cost*.5;setAmmo(S,o,ammoCap(S,o))}}
  if(w&&WPN[w].ammo)setAmmo(S,w,Math.min(ammoCap(S,w),ammo(S,w)+WPN[w].ammo));S.gun=active(S);apply(S);return''}
export const ammoLot=(S,w)=>Math.min(ammoCap(S,w)-ammo(S,w),w==='rakiety'?1:Math.min(120,Math.floor(S.eco.kr/WPN[w].cost)||1));
// all: od razu do pełna, a gdy brakuje pieniędzy, tyle, na ile wystarczy
export const ammoFill=(S,w)=>Math.min(ammoCap(S,w)-ammo(S,w),Math.floor(S.eco.kr/WPN[w].cost));
export function buyAmmo(S,w,all){const n=all?ammoFill(S,w):ammoLot(S,w),c=n*WPN[w].cost;if(n<=0||S.eco.kr<c)return false;S.eco.kr-=c;setAmmo(S,w,ammo(S,w)+n);return true}
// kolejność taka sama w art/fleet.py; nowe statki tylko na końcu, bo od kolejności zależy losowa oferta stoczni
export const forSale=['gzik','krogulec','jaskolka','wol','bizon','tabor','wedrowiec','osa','rosomak','szerszen','nornik','kret','walen','szczur','hiena','warg','sroka','kuna','szakal','kornik','borsuk','dzik'];
// statki pirackie sprzedają tylko porty w układach bez policji (NS)
export const black=k=>!!classes[k].pir;
// statki piratów według poziomu; życzenie użytkownika 2026-12-31: latają każdym statkiem pirackim (bojowy, przemytniczy, górniczy)
export const PIR=[['szczur','sroka','kornik'],['hiena','kuna','borsuk'],['warg','szakal','dzik']];
// zasada użytkownika 2026-12-27: cyborg i android (nop) nie wsiądą do statku pirackiego
export const NOPIR='Cyborg i android nie mogą latać statkami pirackimi.',banned=(S,k=S.ship)=>black(k)&&!!race(S).nop;
// Oferta stoczni: losowa dla każdego portu, wymieniana co 12 dni. W małych bazach bywa jeden statek, w stoczniach i dużych portach więcej.
const CHANCE={sroka:.45,kuna:.34,szakal:.24,kornik:.42,borsuk:.32,dzik:.22,szczur:.5,hiena:.4,warg:.28,nornik:.36,rosomak:.28,kret:.34,walen:.2,gzik:.4,wedrowiec:.24,bizon:.22,osa:.42,krogulec:.42,jaskolka:.32,wol:.32,szerszen:.22,tabor:.16},TURN=12*86400;
const size=p=>(p.name.startsWith('Stocznia')?.3:0)+(p.kind==='stolica'?.15:p.kind==='gornik'||p.kind==='wulkan'||p.kind==='lodowy'?-.08:0);
const luck=(S,at,k='')=>{let x=7;for(const c of at+'/'+Math.floor(S.t/TURN)+'/'+(S.seed||1)+k)x=(x*131+c.charCodeAt(0))%2147483629;const r=()=>(x=(x*48271)%2147483647)/2147483647;x++;for(let i=0;i<4;i++)r();return r};
// czy stocznia ma na składzie broń, napęd albo wyposażenie; ch: szansa, bez niej towar jest zawsze
export const stocked=(S,k,ch,at=S.at)=>!ch||!!allPlaces[at]&&luck(S,at,k)()<ch+size(allPlaces[at]);
// najbliższa stocznia, która ma tę część na składzie
export const nearest=(S,k,ch)=>close(S,p=>stocked(S,k,ch,p.id));
export function inStock(S,at=S.at){const p=allPlaces[at];if(!p)return[];const out=[],b=size(p),r=luck(S,at);
  for(const k of forSale)if((!black(k)||sysById[p.sys].zone==='NS')&&r()<CHANCE[k]+b)out.push(k);if(!out.length)out.push(forSale[Math.floor(r()*4)]);return out}
export const stockLeft=S=>TURN-S.t%TURN;
export const whereSold=(S,k)=>close(S,p=>inStock(S,p.id).includes(k));
function close(S,ok){let best=null,bd=1e9;for(const p of Object.values(allPlaces)){if(p.id===S.at||!ok(p))continue;const d=starDist(S.sys,p.sys);if(d<bd){bd=d;best=p}}return best&&{p:best,ly:bd}}
export const cls=S=>classes[S.ship];
// tarcze, potem pancerz, na końcu kadłub: pancerz daje tylko zamontowana część (życzenie użytkownika 2026-12-27), bez niej wynosi 0
export const maxHull=S=>cls(S).hull*(race(S).hull||1),armorOf=(S,a)=>cls(S).hull*ARMOR[a].add*(race(S).armor||1),maxArmor=S=>armorOf(S,armorKind(S)),maxShield=S=>Math.round(cls(S).gen*yieldOf(S,'tarcza'));
const swap=c=>c*.5; // za zdjętą część stocznia płaci połowę
// dlaczego nie da się zamontować jeszcze jednej sztuki; pusty napis: można
export function noPut(S,k){const g=GEAR[k];return owned(S,k)>=gearMax(S,k)?gearMax(S,k)>1?'komplet':'jest':tooSmall(S,g)?'za mały statek':roomFor(S,k)<1?'brak slotu':k==='kolektor'&&!owned(S,'tarcza')?'bez tarcz':''}
export const noStow=(S,k)=>!stocked(S,k,GEAR[k].ch)?'brak tutaj':room(S)<gearT(S,k)?'brak ton':S.eco.kr<gearPrice(S,k)?'za drogo':'';
export const noFit=(S,k)=>noPut(S,k)||noStow(S,k);
export function fit(S,k){const n=noFit(S,k);if(n)return'Nie można zamontować: '+n+'.';const c=gearPrice(S,k);S.eco.kr-=c;S.spent+=c;S.eq={...S.eq,[k]:has(S,k)+1};if(sw(k)&&has(S,k)<2)forget(S,k);apply(S);return''}
export function noUnfit(S,k){return kin('tarcza').includes(k)&&has(S,'kolektor')&&owned(S,'tarcza')<2?'Kolektor gwiezdny wymaga generatora tarcz.':k==='kabina'&&seatsFree(S)<2?'W kabinie są pasażerowie.':k==='zycie'&&S.eco.cargo.zwierzeta?'Masz na pokładzie zwierzęta.':''}
export function unfit(S,k,swap1){if(!has(S,k))return'Nie masz tego.';const n=swap1?'':noUnfit(S,k);if(n)return n;const c=gearPrice(S,k);S.eco.kr+=swap(c);S.spent-=c;S.eq={...S.eq,[k]:has(S,k)-1};if(!S.eq[k])delete S.eq[k];apply(S);return''}
// zamiana jednej części na inną: najpierw próba na kopii, żeby nie stracić starej, gdy nowa się nie zmieści
export const sellPrice=(S,k)=>Math.round(swap(gearPrice(S,k))),tradeCost=(S,a,b)=>gearPrice(S,b)-swap(gearPrice(S,a));
const twin=S=>({...S,eq:{...S.eq},eco:{...S.eco},guns:[...S.guns]});
const like=(a,b)=>!!GEAR[a].fam&&GEAR[a].fam===GEAR[b].fam; // zamiana w rodzinie: kolektor nie traci tarcz ani na chwilę
export function noTrade(S,a,b){const T=twin(S);return unfit(T,a,like(a,b))||noFit(T,b)}
export function trade(S,a,b){const n=noTrade(S,a,b);if(n)return'Nie można zamienić: '+n.replace(/\.$/,'')+'.';unfit(S,a,like(a,b));return fit(S,b)}
export const driveCost=(S,d)=>Math.round(DRIVE[d].price-swap(DRIVE[S.eq.n].price)*shape(S,'naped'));
const alone=S=>Math.min(...systems.filter(o=>o.id!==S.sys).map(o=>starDist(S.sys,o.id)));
export function noDrive(S,d){const D=DRIVE[d],o=DRIVE[S.eq.n];if(d===S.eq.n)return'jest';if(!stocked(S,'n_'+d,D.ch))return'brak tutaj';if(room(S)<D.t-o.t)return'brak ton';if(S.eco.kr<driveCost(S,d))return'za drogo';
  if(S.sys!=='sol'&&jpow(S,d)/(cls(S).mass+fitted(S)-o.t+D.t)<alone(S))return'za słaby tutaj';return''} // z takim napędem pilot utknąłby w obcym układzie
export function setDrive(S,d){const n=noDrive(S,d);if(n)return'Nie można zamontować: '+n+'.';const c=driveCost(S,d);S.spent+=DRIVE[d].price-DRIVE[S.eq.n].price;S.eco.kr-=c;S.eq={...S.eq,n:d};S.naped=1;S.heatN=0;apply(S);return''}
// nowy pancerz jest cały, a za stary stocznia płaci połowę ceny pomniejszoną o uszkodzenia
export const armorCost=(S,a)=>Math.round(armorPrice(S,a)-swap(armorPrice(S))*S.armor);
export function noArmor(S,a){return a===armorKind(S)?'jest':a!=='brak'&&armorKind(S)==='brak'&&openSlots(S,'o')<1?'brak slotu':!stocked(S,'a_'+a,ARMOR[a].ch)?'brak tutaj':room(S)<armorT(S,a)-armorT(S)?'brak ton':S.eco.kr<armorCost(S,a)?'za drogo':''}
export function setArmor(S,a){const n=noArmor(S,a);if(n)return'Nie można zamontować: '+n+'.';const c=armorCost(S,a);S.spent+=armorPrice(S,a)-armorPrice(S);S.eco.kr-=c;S.eq={...S.eq,a};if(a==='brak')delete S.eq.a;else S.armor=1;apply(S);return''}
export const stockHold=k=>{const S={ship:k,eq:STOCK[k],guns:STOCKGUN[k]};return classes[k].cap-fitted(S)};
export const seats=S=>cls(S).seats+4*has(S,'kabina'),seatsFree=S=>seats(S)-S.missions.reduce((a,m)=>a+(m.k==='pasazer'?m.n:0),0);
export function apply(S){if(armorKind(S)==='brak')S.armor=1;S.tank=+(cls(S).tank+.6*has(S,'zbiornik')).toFixed(3);S.fuel=Math.min(S.fuel,S.tank);const n=SLOTS[S.ship].length;if(!Array.isArray(S.guns)||S.guns.length!==n)S.guns=[...STOCKGUN[S.ship]];S.guns=S.guns.map(g=>WPN[g]?g:null);tidySets(S);S.rockets=clamp(Math.floor(+S.rockets||0),0,ammoCap(S,'rakiety'));S.shells=clamp(Math.floor(+S.shells||0),0,ammoCap(S,'dzialko'));S.gun=active(S);S.eco.hold=Math.max(0,cls(S).cap-fitted(S))}
export const tradeIn=S=>Math.round(Math.max(cls(S).price*.15,cls(S).price*.7+(S.spent||0)*.5-repairCost(S)));
export const shipCost=(S,id)=>classes[id].price-tradeIn(S);
// keep: stary statek zostaje w hangarze, więc nowy kosztuje pełną cenę (js/hangar.js)
export function noShip(S,id,used,keep){const c=keep?classes[id].price:shipCost(S,id),n=classes[id];if(S.ship===id)return'To Twój obecny statek.';if(banned(S,id))return NOPIR;if(!inStock(S).includes(id))return'Tej stoczni brakuje takiego statku.';if(S.eco.kr<c)return'Za mało pieniędzy.';if(used>stockHold(id))return'Ładunek nie zmieści się w tym statku.';
  if(seats(S)-seatsFree(S)>n.seats)return'Pasażerowie nie zmieszczą się w tym statku.';if(S.eco.cargo.zwierzeta)return'Najpierw sprzedaj zwierzęta: nowy statek nie ma podtrzymywania życia.';return''}
export function buyShip(S,id,used,keep){const e=noShip(S,id,used,keep);if(e)return e;const c=keep?classes[id].price:shipCost(S,id),f=keep?1:S.fuel/S.tank;S.eco.kr-=c;S.ship=id;S.eq={...STOCK[id]};S.spent=0;S.pay=S.t;S.hull=S.armor=S.naped=S.kond=1;S.heatN=S.heatC=0;S.rockets=S.shells=0;S.guns=[...STOCKGUN[id]];S.sets=[{},{}];S.fg=0;S.en=1;S.fuel=9;apply(S);S.fuel=S.tank*f;return''}
// Naprawy: pełny remont kadłuba kosztuje 25% ceny statku, a pancerza połowę jego ceny. Rachunek zależy od uszkodzeń.
const FULL={hull:S=>cls(S).price*.25,armor:S=>armorPrice(S)*.5,naped:S=>DRIVE[S.eq.n].price*.5,kond:S=>Math.max(capPrice(S),1500+20*cls(S).mass)*.5};
export const fixCost=(S,k)=>Math.max(0,Math.ceil((1-shape(S,k))*FULL[k](S)-1e-6));
export const repairCost=S=>Object.keys(FULL).reduce((a,k)=>a+fixCost(S,k),0);
// do jakiego stanu (0..1) wystarczy pieniędzy
export const fixTo=(S,k)=>{const c=fixCost(S,k);return c<=S.eco.kr?1:S[k]+(1-S[k])*Math.max(0,S.eco.kr)/c};
export function repairPart(S,k){const c=fixCost(S,k);if(c<=0||S.eco.kr<1)return 0;const q=fixTo(S,k),p=Math.min(c,S.eco.kr);S[k]=q;S.eco.kr=Math.max(0,S.eco.kr-p);return p}
// udział własny po stracie statku: ćwierć konta, ale nie więcej niż pełny remont kadłuba
export const lossShare=S=>Math.min(S.eco.kr*.25,cls(S).price*.2);
// uzupełnij pola w starszych zapisach
export function repairSave(S){const old=!classes[S.ship];if(old||!forSale.includes(S.ship))S.ship='krogulec';for(const[k,d]of[['hull',1],['armor',1],['naped',1],['kond',1],['heatN',0],['heatC',0],['rockets',0],['rep',0],['kills',0],['spent',0],['trips',0],['pay',S.t]])if(!Number.isFinite(S[k]))S[k]=d;S.hull=clamp(S.hull,.05,1);S.armor=clamp(S.armor,0,1);S.naped=clamp(S.naped,0,1);S.kond=clamp(S.kond,0,1);S.heatN=clamp(S.heatN,0,1.2);S.heatC=clamp(S.heatC,0,1.2);
  if(!Array.isArray(S.missions))S.missions=[];if(!Array.isArray(S.systems))S.systems=['sol'];if(!S.done||typeof S.done!=='object')S.done={};if(!Array.isArray(S.taken))S.taken=[];
  if(!S.sk)reslot(S);{const b=S.bag&&typeof S.bag==='object'?S.bag:{};S.bag={};for(const k in b)if(known(k)&&b[k]>0)S.bag[k]=clamp(Math.floor(+b[k]||0),1,50);const v=S.bagi&&typeof S.bagi==='object'?S.bagi:{};S.bagi={};for(const k in S.bag)S.bagi[k]=Array.isArray(v[k])&&v[k].length===2&&v[k].every(x=>Number.isFinite(x)&&x>=0)?v[k]:[S.bag[k]*part(S,k).price,S.bag[k]*part(S,k).t]}
  // zapis sprzed gniazd: fabryczny laser, a dawna wyrzutnia rakiet dostaje własne gniazdo
  if(!Array.isArray(S.guns)){S.guns=[...STOCKGUN[S.ship]];const n=S.guns.filter(g=>!g).length&&(S.ship==='jaskolka'?0:Math.max(1,Math.ceil(S.rockets/4)));for(let i=0,k=n;i<S.guns.length&&k>0;i++)if(!S.guns[i]){S.guns[i]='rakiety';k--}}
  if(S.eq&&typeof S.eq==='object'&&DRIVE[S.eq.n]){const q={n:S.eq.n},a=ARMOR[S.eq.a]?S.eq.a:S.eq.plyty>1?'ciezki':S.eq.plyty?'stal':'';if(a&&a!=='brak')q.a=a;if(KOND[S.eq.c]&&S.eq.c!=='brak')q.c=S.eq.c;for(const k in GEAR){const v=clamp(Math.floor(+S.eq[k]||0),0,gearMax(S,k)-kin(k).reduce((a,x)=>a+(q[x]||0),0));if(v)q[k]=v}S.eq=q}else convert(S);delete S.up;if(!S.parked)settle(S);apply(S)}
// zapis sprzed wspólnego udźwigu: dawne ulepszenia stają się wyposażeniem, a za to, co się nie zmieści, wracają pieniądze
function convert(S){const u=S.up&&typeof S.up==='object'?S.up:{hold:S.eco.hold>=60?2:S.eco.hold>=36?1:0,tank:S.tank>1.5?1:0},l=k=>clamp(Math.floor(+u[k]||0),0,2),c=cls(S),H=({osa:[6,9,12],krogulec:[20,36,60],jaskolka:[14,22,30],szerszen:[16,24,34],wol:[90,120,150],tabor:[220,280,340]})[S.ship];let kr=0;
  S.eq={...STOCK[S.ship]};if(!Array.isArray(S.guns)||S.guns.length!==SLOTS[S.ship].length)S.guns=[...STOCKGUN[S.ship]];S.guns=S.guns.map(g=>WPN[g]?g:null);if(H)for(let i=0;i<l('hold');i++)kr+=(H[i+1]-H[i])*[400,750][i];
  const free=()=>c.cap-fitted(S),keep=Math.max(Math.min(used(S),free()),Math.round(stockHold(S.ship)*.7)),put=(k,price)=>{if(has(S,k)<gearMax(S,k)&&roomFor(S,k)>0&&free()-gearT(S,k)>=keep)S.eq[k]=has(S,k)+1;else kr+=price};
  if(!has(S,'chwytak'))put('chwytak',1500);if(l('tank'))put('zbiornik',5000);if(l('armor')){const a=l('armor')>1?'ciezki':'stal';if(openSlots(S,'o')>0&&free()-armorT(S,a)>=keep)S.eq.a=a;else kr+=l('armor')>1?11500:2500}kr+=[0,4800,9600][l('shield')];
  if(l('laser')){let ok=0;for(const w of l('laser')>1?['laser3','laser2']:['laser2'])S.guns=S.guns.map(g=>{if(g!=='laser'||(WPN[w].min||0)>c.mass||free()-WPN[w].t+1<keep)return g;ok=1;return w});if(!ok)kr+=l('laser')>1?15500:3500;if(l('laser')>1&&!S.guns.includes('laser3'))kr+=6000}
  let sold=0;for(let g of Object.keys(S.eco.cargo))while(S.eco.cargo[g]>0&&used(S)>free()){S.eco.cargo[g]--;kr+=good[g].base;sold++;if(!S.eco.cargo[g]){delete S.eco.cargo[g];delete S.eco.paid[g]}}
  S.sk=1;S.eco.kr+=kr;S.conv={kr:Math.round(kr),sold}}
// ---- sprzęt w ładowni: S.bag to {klucz: sztuki}. Klucz: nazwa z GEAR, g_ broń, a_ pancerz, c_ kondensator. Waży swoje, nie działa i nie pobiera mocy ----
export function part(S,k){const p=k.slice(0,2),q=k.slice(2);return p==='g_'?{q,name:WPN[q].name,t:WPN[q].t,price:WPN[q].price}:p==='a_'?{q,name:'Pancerz: '+ARMOR[q].name.toLowerCase(),t:armorT(S,q),price:armorPrice(S,q)}:p==='c_'?{q,name:'Kondensator: '+KOND[q].name.toLowerCase(),t:capT(S,q),price:capPrice(S,q)}:{q:k,name:GEAR[k].name,t:gearT(S,k),price:gearPrice(S,k)}}
const known=k=>k.startsWith('g_')?WPN[k.slice(2)]:k.startsWith('a_')?k!=='a_brak'&&ARMOR[k.slice(2)]:k.startsWith('c_')?k!=='c_brak'&&KOND[k.slice(2)]:GEAR[k];
// broń leży w ładowni, a wszystkie gniazda są puste
export const disarmed=S=>!S.guns.some(Boolean)&&Object.keys(S.bag||{}).some(k=>k.startsWith('g_'));
// po zmianie pilota slot sygnałowy może zniknąć: część, na którą brakuje miejsca, idzie do ładowni
export function settle(S){const out=[];for(const k of['sledzenie','analizator'])if(openSlots(S,'d')<0&&has(S,k)){S.spent=(S.spent||0)-gearPrice(S,k);S.eq={...S.eq};delete S.eq[k];pack(S,k);out.push(GEAR[k].name.toLowerCase())}return out}
// Część w ładowni zachowuje cenę i tony z chwili zdjęcia lub zakupu: S.bagi[klucz] = [suma cen, suma ton]. Bez tego zmiana statku zmieniałaby ich wartość
const lot=(S,k)=>{const n=(S.bag||{})[k]||0,x=(S.bagi||{})[k],p=part(S,k);return n?x||[n*p.price,n*p.t]:[0,0]};
export const inBag=(S,k)=>{const n=(S.bag||{})[k]||0,p=part(S,k),[c,t]=lot(S,k);return n?{...p,price:c/n,t:t/n}:p};
// dopasowanie do większego kadłuba: dopłata do ceny tej części w obecnym statku
export const adapt=(S,k)=>Math.max(0,Math.round(part(S,k).price-inBag(S,k).price));
export const bagT=S=>Object.keys(S.bag||{}).reduce((a,k)=>a+lot(S,k)[1],0);
const pack=(S,k,n=1)=>{const v=((S.bag||{})[k]||0)+n,p=n>0?part(S,k):inBag(S,k),[c,t]=lot(S,k);S.bag={...S.bag,[k]:v};S.bagi={...S.bagi,[k]:[c+n*p.price,t+n*p.t]};if(v<=0){delete S.bag[k];delete S.bagi[k]}};
// zakup prosto do ładowni
export function stow(S,k){const p=part(S,k),g=k.startsWith('g_'),n=g?(!stocked(S,k,WPN[p.q].ch)?'brak tutaj':room(S)<p.t?'brak ton':S.eco.kr<p.price?'za drogo':''):noStow(S,k);if(n)return'Nie można kupić: '+n+'.';S.eco.kr-=p.price;pack(S,k);apply(S);return''}
// zdjęcie do ładowni; i: numer gniazda broni
export function strip(S,k,i=0){const p=part(S,k);if(k.startsWith('g_')){if(S.guns[i]!==p.q)return'Nie masz tego.';S.guns=S.guns.map((g,j)=>j===i?null:g);const x=WPN[p.q].ammo?ammo(S,p.q)-ammoCap(S,p.q):0;if(x>0){S.eco.kr+=x*WPN[p.q].cost*.5;setAmmo(S,p.q,ammoCap(S,p.q))}}
  else if(k.startsWith('a_')){if(S.armor<.999)return'Najpierw napraw pancerz.';S.eq={...S.eq};delete S.eq.a}else if(k.startsWith('c_')){if(shape(S,'kond')<.999)return'Najpierw napraw kondensator.';S.eq={...S.eq};delete S.eq.c}
  else{const n=!has(S,k)?'Nie masz tego.':noUnfit(S,k);if(n)return n;S.eq={...S.eq,[k]:has(S,k)-1};if(!S.eq[k])delete S.eq[k]}
  S.spent=(S.spent||0)-p.price;pack(S,k);apply(S);return''}
// dlaczego nie da się zamontować części z ładowni; pancerz i kondensator wymieniają się z obecnym
export function noMount(S,k){const n=slotless(S,k);return n||(room(S)<part(S,k).t-inBag(S,k).t-1e-6?'brak ton':S.eco.kr<adapt(S,k)?'za drogo':'')}
function slotless(S,k){const p=part(S,k);if(k.startsWith('g_'))return tooSmall(S,WPN[p.q])?'za mały statek':openSlots(S,'b')<1||!S.guns.includes(null)?'brak slotu':'';if(k.startsWith('a_'))return armorKind(S)===p.q?'jest':armorKind(S)==='brak'?openSlots(S,'o')<1?'brak slotu':'':S.armor<.999?'napraw pancerz':'';if(k.startsWith('c_'))return capKind(S)===p.q?'jest':shape(S,'kond')<.999?'napraw kondensator':'';return noPut(S,k)}
export function mount(S,k){if(!(S.bag||{})[k])return'Nie masz tego w ładowni.';const n=noMount(S,k),p=part(S,k);if(n)return'Nie można zamontować: '+n+'.';S.eco.kr-=adapt(S,k);
  if(k.startsWith('g_')){const i=S.guns.indexOf(null);S.guns=S.guns.map((g,j)=>j===i?p.q:g)}
  else if(k.startsWith('a_')){if(armorKind(S)!=='brak')strip(S,'a_'+armorKind(S));S.eq={...S.eq,a:p.q};S.armor=1}else if(k.startsWith('c_')){if(capKind(S)!=='brak')strip(S,'c_'+capKind(S));S.eq={...S.eq,c:p.q};S.kond=1;S.heatC=0}
  else{S.eq={...S.eq,[k]:has(S,k)+1};if(sw(k)&&has(S,k)<2)forget(S,k)}
  S.spent=(S.spent||0)+p.price;pack(S,k,-1);apply(S);return''}
export function dump(S,k){if(!(S.bag||{})[k])return'Nie masz tego w ładowni.';S.eco.kr+=Math.round(inBag(S,k).price*.5);pack(S,k,-1);apply(S);return''}
// zapis sprzed slotów (S.sk): sprzęt trafia do slotów, a to, co się nie mieści, do ładowni (życzenie użytkownika)
function reslot(S){S.sk=1;const e=S.eq;if(!e||typeof e!=='object'||!DRIVE[e.n])return;const c=cls(S),N={o:slotN(c,'o'),b:slotN(c,'b'),d:slotN(c,'d')},num=k=>clamp(Math.floor(+e[k]||0),0,20),q={...e},lost=[];let kr=0,sp=0;S.bag={};const drop=k=>{const p=part(S,k);lost.push(p.name.toLowerCase());sp+=p.price;pack(S,k)};
  // osłony: najpierw tarcze, potem pancerz i wzmacniacz; generatory dawnej wielkości (35 pkt, 2400 kr) zamieniają się na nowe
  for(const k in GEAR)if(q[k]!==undefined)q[k]=num(k);
  const pts=35*num('tarcza'),arm=ARMOR[e.a]&&e.a!=='brak',amp=num('wzmacniacz')>0;for(const k of kin('tarcza'))delete q[k];let left=N.o-(pts?1:0);
  if(arm){if(left>0)left--;else{drop('a_'+e.a);delete q.a}}
  if(amp){if(left>0)left--;else{drop('wzmacniacz');delete q.wzmacniacz}}
  if(pts){let best=null;for(const k of kin('tarcza'))for(let n=1;n<=left+1;n++){const p=c.gen*GEAR[k].r*n,x={k,n,p:Math.min(p,pts*.94),cost:V(GEAR[k].price,c)*n};if(!best||x.p>best.p+.5||x.p>best.p-.5&&x.cost<best.cost)best=x}q[best.k]=best.n;const back=2400*num('tarcza')-best.cost;if(back>0)kr+=back}
  // broń i moduły wydobywcze: zostają najdroższe, ale uzbrojony statek zachowuje w slocie co najmniej jedną broń, najlepiej bojową
  const old=Array.isArray(S.guns)?S.guns.map(g=>WPN[g]?g:null):null,B=[...(old||[]).flatMap((g,i)=>g?[{g,i,p:WPN[g].price}]:[]),...Object.keys(GEAR).filter(k=>kindOf(k)==='b').flatMap(k=>Array(num(k)).fill().map(()=>({k,p:V(GEAR[k].price,c)})))].sort((a,b)=>b.p-a.p),arms=B.find(x=>x.g&&!WPN[x.g].rock)||B.find(x=>x.g);if(arms)B.unshift(...B.splice(B.indexOf(arms),1));
  if(old){const G=Array(SLOTS[S.ship].length).fill(null);B.slice(0,N.b).filter(x=>x.g).sort((a,b)=>a.i-b.i).forEach(x=>{let i=x.i<G.length&&!G[x.i]?x.i:G.indexOf(null);G[i]=x.g});S.guns=G}
  for(const x of B.slice(N.b)){drop(x.g?'g_'+x.g:x.k);if(x.k)q[x.k]--}
  // dodatkowe wyposażenie: najpierw potrzebne w tej chwili, potem najdroższe; dawna kabina miała dwa miejsca, nowa cztery
  const cab=num('kabina'),m=Math.ceil(cab/2),pas=(S.missions||[]).some(x=>x.k==='pasazer'),D=[];if(cab){q.kabina=m;kr+=Math.max(0,cab*1500-m*2800)}
  for(const k in GEAR)if(kindOf(k)==='d')for(let i=0;i<(k==='kabina'?m:num(k));i++)D.push({k,p:V(GEAR[k].price,c),w:k==='kabina'&&pas?8:k==='zycie'&&S.eco.cargo.zwierzeta?8:k==='chwytak'?3:k==='analizator'?2:1});
  D.sort((a,b)=>b.w-a.w||b.p-a.p);if(slots(S,'s')){const i=D.findIndex(x=>SIGNAL.includes(x.k));if(i>=0)D.splice(i,1)}
for(const x of D.slice(N.d-2)){q[x.k]--;drop(x.k)}
  for(const k in GEAR)if(q[k]<=0)delete q[k];S.eq=q;
  // czego nie uniesie też ładownia, to wraca w pieniądzach, od najcięższych części
  let sold=0;while(room(S)<0&&Object.keys(S.bag).length){const k=Object.keys(S.bag).sort((a,b)=>inBag(S,b).t-inBag(S,a).t)[0],x=inBag(S,k).price;pack(S,k,-1);S.eco.kr+=x;sold+=x}kr=Math.round(kr);S.eco.kr+=kr;S.spent=Math.max(0,(+S.spent||0)-kr-sp);if(kr||lost.length)S.conv={kr:kr+sold,lost,slots:1}}
