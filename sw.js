// Never alias a game navigation to the chooser. Cache a game only once it is requested.
const NAME='wiggle-write-compare-1',scope=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(NAME);
 await c.add(new Request(scope,{cache:'reload'}));
 await Promise.allSettled(['icon.png','grandstander.woff2'].map(file=>c.add(file)));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const c=await caches.open(NAME);
 // Keep the last playable offline game when upgrading an existing installation.
 if(await caches.has('wiggle-write-1')){
  const old=await caches.open('wiggle-write-1'),r=await old.match(scope);
  if(r&&(await r.clone().text()).includes('id="cv"')&&!await c.match('original.html'))await c.put('original.html',r);
 }
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if(q.method!=='GET'||(!font&&!u.href.startsWith(scope)))return;
 const nav=q.mode==='navigate',key=nav&&u.href===scope+'index.html'?scope:q;
 const job=(async()=>{
  const c=await caches.open(NAME),old=await c.match(key);
  if(font&&old)return old;
  try{
   const r=await fetch(q,nav?{cache:'no-cache',signal:AbortSignal.timeout(6500)}:{});
   if(r.ok||r.type==='opaque')await c.put(key,r.clone()).catch(()=>{});
   return !r.ok&&old?old:r
  }catch(err){
   if(old)return old;
   if(!nav)throw err;
   return new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wiggle Write</title><body style="background:#9bda50;text-align:center;font: bold 20px system-ui;color:#17360f;padding:10vh 5vw"><a href="./" style="display:inline-block;padding:14px">‹ Versions</a><h1>Wiggle Write</h1><p>Connect to the internet to open this version for the first time.</p><button style="padding:14px 28px;font:inherit;border-radius:25px" onclick="location.reload()">Retry</button>`,{headers:{'Content-Type':'text/html;charset=utf-8'}})
  }
 })();
 e.respondWith(job)
});
