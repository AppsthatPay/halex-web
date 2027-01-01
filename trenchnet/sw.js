/* TrenchNet service worker v19 — cache-bust release.
   Purges every older cache, claims clients immediately, and reloads open
   TrenchNet pages once so phones stuck on the old Read It script (stuck on
   "Downloading Kokoro") pick up the fixed newsroom.js?v=lean1. HTML/JS/CSS are
   always network-first with no-store; cache is offline fallback only. */
const C='tnet-v41-black-links';
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>Promise.all(
    ['/halex-web/trenchnet/','/halex-web/trenchnet/assets/newsroom.css?v=blacklinks1','/halex-web/trenchnet/assets/polish.css?v=bootfix2',
     '/halex-web/trenchnet/assets/newsroom.js?v=lean1','/halex-web/trenchnet/assets/uxss-shell.js']
    .map(u=>fetch(u,{cache:'no-store'}).then(r=>{if(r&&r.ok)return c.put(u,r)}).catch(()=>{}))
  )).catch(()=>{}));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys();
  const hadOld=ks.some(k=>k!==C);
  await Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)));
  await clients.claim();
  if(hadOld){
    const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
    await Promise.all(cs.filter(c=>c.url.includes('/trenchnet/'))
      .map(c=>c.navigate(c.url).catch(()=>{})));
  }
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const fresh=e.request.mode==='navigate'||/\.(?:js|css)(?:\?|$)/.test(u.pathname+u.search);
  e.respondWith(
    fetch(e.request,fresh?{cache:'no-store'}:undefined).then(r=>{
      const c=r.clone();
      caches.open(C).then(x=>x.put(e.request,c)).catch(()=>{});
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}))
  );
});
/*ai-report-v*//*mrbeast-spy-v*//*kroger-ai-v*//*cuba-usa-v*//*cuban-report-v*//*cuba-stranded-v*/