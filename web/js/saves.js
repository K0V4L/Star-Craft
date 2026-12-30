// Sloty zapisu w localStorage. Zapis automatyczny ma osobny klucz (pogranicze-1) i nie jest tu ruszany.
export const SLOTS=[1,2,3,4,5].map(i=>'pogranicze-slot-'+i),COPY='pogranicze-kopia';
export const get=k=>{try{const d=JSON.parse(localStorage.getItem(k));return d&&d.v===1&&d.S?d:null}catch{return null}};
export const put=(k,d)=>{try{localStorage.setItem(k,JSON.stringify(d));return true}catch{return false}};
export const any=()=>[...SLOTS,COPY].some(get);
