// Офлайн-first: приложение всегда открывается из памяти устройства, без ожидания сети.
// Если интернет есть — файлы тихо обновляются в фоне (новая версия видна при следующем открытии).
// Если связь "есть, но не работает" (глушат/слабый сигнал) — приложение всё равно открывается мгновенно.
// Поменяли программу — увеличьте номер версии кэша.
const C='navigator-v16';
const F=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const rq=e.request;
  if(rq.method!=='GET')return;
  if(new URL(rq.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(C);
    const hit=await c.match(rq,{ignoreSearch:true});
    const net=fetch(rq).then(r=>{if(r&&r.ok)c.put(rq,r.clone());return r;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const r=await net;
    return r||(await c.match('./index.html'))||Response.error();
  })());
});
