// Malowanie statków: kolory (z palety gry), wzory, barwa płomienia. Zapis w S.paints[statek], nazwa w S.name.
import {PAL} from './palette.js';
const C=[['bialy','Biały',4],['srebro','Srebrny',15],['grafit','Grafitowy',2],['czarny','Czarny',1],['czerwien','Czerwony',26],['cegla','Ceglasty',27],['pomarancz','Pomarańczowy',28],['zloto','Złoty',33],['krem','Kremowy',34],['zielen','Zielony',38],['limonka','Jasnozielony',40],['morski','Morski',44],['mieta','Miętowy',46],['granat','Granatowy',50],['blekit','Błękitny',52],['fiolet','Fioletowy',57],['liliowy','Liliowy',58],['roz','Różowy',64]];
export const COL=Object.fromEntries(C.map(([id,name,i])=>[id,{name,rgb:PAL[i]}]));
const F=(name,hex)=>({name,hex,rgb:[hex>>16,hex>>8&255,hex&255]});
export const FLAME={blekit:F('Błękitny',0x82e1ff),pomarancz:F('Pomarańczowy',0xffa040),zielen:F('Zielony',0x78ff9a),fiolet:F('Fioletowy',0xc88aff),czerwien:F('Czerwony',0xff5a4a),biel:F('Biały',0xf4f4ff)};
export const PATTERN=['Gładki','Pasy','Pas wzdłużny','Kamuflaż','Szachownica','Dziób i rufa'];
export const SLOT=['Kadłub','Akcent','Dodatki'];
export const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
export const STOCK={c:[0,0,0],p:0,f:'blekit'};
export function clean(p){const o={c:[0,1,2].map(i=>p&&Array.isArray(p.c)&&Object.hasOwn(COL,p.c[i])?p.c[i]:0),p:p&&PATTERN[p.p]?+p.p:0,f:p&&Object.hasOwn(FLAME,p.f)?p.f:'blekit'};return o}
// losowe malowanie: trzy różne kolory, akcent wyraźnie jaśniejszy albo ciemniejszy od kadłuba, zawsze inne niż obecne
export function shuffle(old){const pick=a=>a[Math.floor(Math.random()*a.length)],K=Object.keys(COL),far=(a,b)=>Math.abs(lum(COL[a].rgb)-lum(COL[b].rgb))>45,a=pick(K.filter(k=>k!==old.c[0])),b=pick(K.filter(k=>k!==a&&far(k,a)));
  return{c:[a,b,pick(K.filter(k=>k!==a&&k!==b))],p:Math.floor(Math.random()*PATTERN.length),f:pick(Object.keys(FLAME))}}
export const paintOf=(S,k)=>clean(S.paints&&S.paints[k]);
export const cleanName=s=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,18):'';
