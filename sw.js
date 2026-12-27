// Only replace the offline installation after receiving the direct game.
const scope=self.registration.scope, name='wiggle-write-main-1';
const assets=['icon.png','grandstander.woff2','voice-uk-2.bin'].map(path=>new URL(path,scope).href);
async function game(response){
 return response.ok && (await response.clone().text()).includes("const KEY='snail-trail-v1'");
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const res=await fetch(scope,{cache:'reload'});
 if(!await game(res))throw Error('Waiting for the Wiggle Write game page');
 const cache=await caches.open(name);
 await cache.put(scope,res);
 await Promise.allSettled(assets.map(url=>cache.add(url)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 await Promise.all(['wiggle-write-1','wiggle-write-compare-1'].map(k=>caches.delete(k)));
 // Clear out narrators that are no longer used.
 const cache=await caches.open(name);
 for(const old of ['voice-lady-1.bin','voice-man-1.bin','voice-uk-1.bin'])await cache.delete(new URL(old,scope).href);
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const entry=req.url===scope||req.url===scope+'index.html';
 if(!entry&&!assets.includes(req.url)&&!/voice-\w+-\d\.bin$/.test(req.url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(name),key=entry?scope:req.url,old=await cache.match(key);
  // The narrator file never changes under the same name, so the saved copy is always right.
  if(old&&/voice-\w+-\d\.bin$/.test(req.url))return old;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
  try{
   const res=await fetch(req,{cache:'no-cache',signal:controller.signal});
   if(entry?!await game(res):!res.ok)return old||res;
   await cache.put(key,res.clone()).catch(()=>{});
   return res;
  }catch(error){
   if(old)return old;
   throw error;
  }finally{clearTimeout(timer)}
 })());
});
