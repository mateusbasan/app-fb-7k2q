const C='fbclinic-v15';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon-192.png','icon-180.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||/\.(png|webmanifest)$/.test(u.pathname))return; // dados do banco nunca passam pelo cache
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))});
self.addEventListener('push',e=>{
  let data={title:'FB Clinic',body:'Você tem pendências de hoje.'};
  try{if(e.data)data=e.data.json()}catch(err){try{data.body=e.data.text()}catch(e2){}}
  e.waitUntil(self.registration.showNotification(data.title||'FB Clinic',{
    body:data.body||'',
    icon:'icon-192.png',
    badge:'icon-192.png',
    data:{url:data.url||'./'}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=e.notification.data?.url||'./';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){if('focus' in c)return c.focus()}
    if(clients.openWindow)return clients.openWindow(url);
  }));
});
