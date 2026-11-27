const CORE='climb-lab-core-CORE_VERSION';
const MEDIA='climb-lab-exercise-media-v1';
const FILES=CORE_FILES;
const scoped=url=>new URL(url,self.registration.scope).href;
const tguCurrent=TGU_MEDIA_FILES.map(scoped);
const tguPrevious=['./media/exercises/tgu/demo.mp4','./media/exercises/tgu/demo.webm','./media/exercises/tgu/poster.webp'].map(scoped);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const core=await caches.open(CORE);await core.addAll(FILES);
 self.skipWaiting();
 if(tguCurrent[0]===tguPrevious[0])return;
 const media=await caches.open(MEDIA);
 if(await media.match(tguPrevious[0]))await media.addAll(tguCurrent);
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const media=await caches.open(MEDIA);
 if(tguCurrent[0]!==tguPrevious[0]){
  if(await media.match(tguCurrent[0]))await Promise.all(tguPrevious.filter(url=>!tguCurrent.includes(url)).map(url=>media.delete(url)));
 }
 for(const k of await caches.keys())if(k.startsWith('climb-lab-core-')&&k!==CORE)await caches.delete(k);
 await self.clients.claim();
})()));
async function cachedMedia(request){
 const cache=await caches.open(MEDIA),cached=await cache.match(request.url,{ignoreSearch:true});
 if(!cached){
  if(new URL(request.url).pathname.endsWith('/poster.webp')){
   const poster=await (await caches.open(CORE)).match(request.url,{ignoreSearch:true});if(poster)return poster;
  }
  try{return await fetch(request);}catch{return new Response(null,{status:503,statusText:'Offline media unavailable'});}
 }
 const range=request.headers.get('range');if(!range)return cached;
 const data=await cached.arrayBuffer(),parts=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!parts)return fetch(request);
 const start=parts[1]?+parts[1]:Math.max(0,data.byteLength-Number(parts[2]));
 const end=parts[1]&&parts[2]?Math.min(+parts[2],data.byteLength-1):data.byteLength-1;
 if(start>end||start>=data.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.byteLength}});
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||(request.url.endsWith('.webm')?'video/webm':'video/mp4'),'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength}});
}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(u.pathname.includes('/media/exercises/')){e.respondWith(cachedMedia(r));return;}
 e.respondWith((async()=>{const c=await caches.open(CORE);if(r.mode==='navigate')return await c.match(new URL('./index.html',self.registration.scope))||fetch(r);return await c.match(r,{ignoreSearch:true})||fetch(r);})());
});
