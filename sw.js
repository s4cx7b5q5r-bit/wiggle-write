const scope=self.registration.scope,name='wiggle-write-main-1',pending=scope+'?candidate',backup=scope+'?previous';
const hashes={
 'icon.png':'3df2b28a9361ad8b156b7f28f5f161ee7d59a2961867ee8188c5417c97cdad77',
 'grandstander.woff2':'79d2a3d80a853cc9613d52baba559311b6abda94684a38aecb94db779a495f8e',
 'voice-uk-2.bin':'8a8a62ed648d965a8481e859ad4116592783453ad74138f6b3c2291b0c04e4dd'
};
const downloads=new Map(),verified=new Set();
const failed=scope+'?failed-launch';
async function version(r,legacy=false){
 if(!r?.ok)return 0;
 const s=await r.clone().text(),m=s.match(/const VER='(\d+\.\d+\.\d+)'/);
 if(!m||!s.includes("const KEY='snail-trail-v1'")||!(s.trimEnd().endsWith('</html><!-- wiggle-complete -->')||legacy&&s.trimEnd().endsWith('</html>')))return 0;
 return score(m[1])
}
const score=v=>v.split('.').reduce((n,x)=>n*10000+Number(x),0);
async function valid(r,key){
 if(!r?.ok)return false;
 const a=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer());
 return [...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('')===hashes[key]
}
async function asset(key){
 const url=scope+key,cache=await caches.open(name),old=await cache.match(url);
 if(old&&(verified.has(key)||await valid(old,key))){verified.add(key);return old}
 if(!downloads.has(key))downloads.set(key,(async()=>{
 const r=await fetch(url,{cache:old?'reload':'default',signal:AbortSignal.timeout(120000)});
 if(!await valid(r,key))throw Error('Incomplete asset');
 await cache.put(url,r.clone());verified.add(key);return r
 })().finally(()=>downloads.delete(key)));
 return (await downloads.get(key)).clone()
}
const ready=()=>Promise.all(Object.keys(hashes).map(asset));
async function install(){
 const cache=await caches.open(name),old=await cache.match(scope);
 const r=await fetch(scope,{cache:'reload'}),n=await version(r);
 if(!n||n<await version(old,true))throw Error('Incomplete game');
 await ready();
 await cache.put(old?pending:scope,r);
 await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function promote(v){
 const cache=await caches.open(name),r=await cache.match(pending),old=await cache.match(scope);
 if(!r||await version(r)!==score(v)||await version(old,true)>score(v))return;
 await ready();
 if(old&&await version(old,true))await cache.put(backup,old);
 await cache.put(scope,r);await cache.delete(pending);await cache.delete(failed)
}
async function rejectLaunch(){
 const cache=await caches.open(name),bad=await cache.match(pending);
 if(bad){await cache.put(failed,new Response(String(await version(bad))));await cache.delete(pending)}
}
self.addEventListener('message',e=>{if(e.data?.failed)e.waitUntil(rejectLaunch());else if(/^\d+\.\d+\.\d+$/.test(e.data?.ready))e.waitUntil(promote(e.data.ready))});
async function navigate(req){
 const cache=await caches.open(name);let old=await cache.match(scope);
 if(!await version(old,true))old=await cache.match(backup);
 const current=await version(old,true),candidate=await cache.match(pending);
 let next=candidate,n=await version(candidate);
 try{
 const r=await fetch(req,{cache:'no-cache',signal:AbortSignal.timeout(6500)}),v=await version(r);
 if(v>n){n=v;next=r}
 }catch{}
 const blocked=Number(await (await cache.match(failed))?.text());
 if(old&&n===blocked&&!candidate)return old;
 if(next&&n>current){
 try{await ready();await cache.put(pending,next.clone());return next}catch{if(!old)return next}
 }
 if(old&&current)return old;
 throw Error('Game unavailable')
}
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(scope))return;
 const k=r.url.slice(scope.length);
 if(k===''||k==='index.html')e.respondWith(navigate(r));
 else if(Object.hasOwn(hashes,k))e.respondWith(asset(k).catch(()=>new Response('Unavailable',{status:503})))
});
