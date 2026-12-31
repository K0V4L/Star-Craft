// Most między grą a aplikacją. Uruchamiany przed skryptami gry.
// Zapis gry trafia do pliku w Application Support, bo localStorage w WKWebView bywa czyszczony.
(()=>{
  const mine=k=>String(k).startsWith('pogranicze'),disk=window.__zapis||{};
  const send=(k,v)=>{try{webkit.messageHandlers.zapis.postMessage({k,v})}catch{}};
  // Plik wczytujemy raz na uruchomienie aplikacji. Po odświeżeniu strony localStorage jest nowszy niż __zapis.
  try{if(!sessionStorage.getItem('wczytano')){
    for(const k of Object.keys(localStorage))if(mine(k)&&!(k in disk))localStorage.removeItem(k);
    for(const k in disk)localStorage.setItem(k,disk[k]);
    sessionStorage.setItem('wczytano','1');
  }}catch(e){console.error(e)}
  const set=Storage.prototype.setItem,del=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){if(this===localStorage&&mine(k))send(k,String(v));return set.call(this,k,v)};
  Storage.prototype.removeItem=function(k){if(this===localStorage&&mine(k))send(k,null);return del.call(this,k)};
  // Gra oddaje tu funkcję, która zwraca bieżący stan; używamy jej do zapisu przy zamykaniu.
  let snap=null;
  window.claude={hot:{data:null,snapshot:f=>{snap=f}}};
  window.__zapiszTeraz=()=>{if(!snap)return null;const d=snap();if(!d||!d.S||d.S.mode==='dead')return null;const s=JSON.stringify(d);localStorage.setItem('pogranicze-1',s);return s};
  addEventListener('contextmenu',e=>e.preventDefault());
})();
