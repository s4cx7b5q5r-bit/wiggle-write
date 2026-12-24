/* Keeps a copy of the game so it opens without internet. Online, the newest version always wins. */
const NAME='wiggle-write-1',FILES=['./','icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wiggle-write-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
 const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if(!font&&!u.href.startsWith(self.registration.scope))return;
 const key=q.mode==='navigate'?'./':q;
 e.respondWith((async()=>{
  const c=await caches.open(NAME),old=await c.match(key);
  if(font&&old)return old;
  const live=fetch(q.mode==='navigate'?new Request(u.href,{cache:'no-cache'}):q).then(r=>{if(r.ok)c.put(key,r.clone());return r});
  if(!old)return live;
  live.catch(()=>{});
  return Promise.race([live.catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),4000))]);
 })());
});
