'use strict';
const CACHE='studyflow-shell-1.1.2';
const ASSETS=['index.html','app.html','style.css','manifest.webmanifest','assets/favicon.svg','assets/icon-192.png','assets/icon-512.png','assets/study-desk.svg','js/shell.js','js/domain/model.js','js/domain/planner.js','js/data/store.js','js/ui.js','js/views/courses.js','js/views/review.js','js/views/planner.js','js/views/insights.js','js/app.js'];
const shell=new Map(ASSETS.map(path=>[new URL(path,self.registration.scope).href,path]));
self.addEventListener('install',event=>event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
  try {
    const results=await Promise.allSettled(ASSETS.map(async path=>{
      const url=new URL(path,self.registration.scope);
      const result=await fetch(url,{cache:'reload'});
      if(!result.ok)throw Error('Could not save '+path+' for offline use.');
      // Pages may redirect .html requests to clean URLs. Cache the final document
      // as a fresh response so offline navigation works with manual redirect mode.
      const response=result.redirected?new Response(result.body,{
        status:result.status,statusText:result.statusText,headers:result.headers
      }):result;
      await cache.put(url,response);
    }));
    const failed=results.find(result=>result.status==='rejected');
    if(failed)throw failed.reason;
  } catch(error) {
    await caches.delete(CACHE);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();await Promise.all(names.filter(n=>n.startsWith('studyflow-shell-')&&n!==CACHE).map(n=>caches.delete(n)));
})()));
// A loaded page requests control after activation. Claiming during activation
// can delay a navigation that starts while the old worker is being replaced.
self.addEventListener('message',event=>{
  if(event.data==='studyflow-claim')event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);if(url.origin!==self.location.origin)return;
  url.search='';url.hash='';let path=shell.get(url.href);
  if(!path&&event.request.mode==='navigate'){
    const base=new URL(self.registration.scope).pathname;
    if([base,base+'index',base+'index/'].includes(url.pathname))path='index.html';
    if([base+'app',base+'app/'].includes(url.pathname))path='app.html';
  }
  if(path==='index.html'&&event.request.mode==='navigate'){
    // Assignment text can change independently of the application release.
    // Prefer the current published document online; retain offline access.
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const key=new URL(path,self.registration.scope);
      try{
        const result=await fetch(key,{cache:'no-store',redirect:'follow'});
        if(!result.ok)throw Error('Assignment home unavailable');
        const response=result.redirected?new Response(result.body,{
          status:result.status,statusText:result.statusText,headers:result.headers
        }):result;
        try{await cache.put(key,response.clone());}catch{/* A cache write must not hide the live page. */}
        return response;
      }catch(error){
        return (await cache.match(key))||Response.error();
      }
    })());
    return;
  }
  if(path)event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(new URL(path,self.registration.scope)))||fetch(event.request)));
});
