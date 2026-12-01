'use strict';
try{document.documentElement.dataset.theme=localStorage.getItem('studyflow-appearance')||'system';}catch{}
function networkStatus(){
  const el=document.getElementById('connection');if(!el)return;
  if(location.protocol==='file:'){el.textContent='Local copy';return;}
  el.textContent=navigator.onLine?(navigator.serviceWorker?.controller?'Offline ready':'Online'):'Offline';
}
window.addEventListener('online',networkStatus);window.addEventListener('offline',networkStatus);networkStatus();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.addEventListener('controllerchange',networkStatus);
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(registration=>{
    if(!navigator.serviceWorker.controller)registration.active?.postMessage('studyflow-claim');
    networkStatus();
  }).catch(()=>{const el=document.getElementById('connection');if(el)el.textContent='Offline setup unavailable';});
}
