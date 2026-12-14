const lesson=new URL('lessons',self.registration.scope).href;
const name='dishari.public.v1.'+self.registration.scope;
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(cache=>cache.add(lesson))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&e.request.url===lesson)
    e.respondWith(fetch(e.request).catch(()=>caches.open(name).then(cache=>cache.match(lesson))));
});
