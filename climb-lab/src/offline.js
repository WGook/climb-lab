import {mediaById} from './media.js';
import {exerciseById} from './domain.js';
import {esc,icon} from './ui.js';
export const mediaCache='climb-lab-exercise-media-v1';
export async function offlineSettings(el){
 const media=Object.values(mediaById).filter(m=>m.src);
 const size=m=>((m.fileSize+(m.fallbackSize||0)+(m.posterSize||0))/1048576).toFixed(1)+' MB';const pending=new Map();
 if(!('caches' in window)||!navigator.serviceWorker){el.innerHTML='<p>오프라인 저장은 HTTPS 또는 localhost에서 사용할 수 있습니다.</p>';return;}
 const cache=await caches.open(mediaCache);
 async function draw(message=''){
  const have=await Promise.all(media.map(m=>cache.match(new URL(m.src,document.baseURI))));
  el.innerHTML='<p>루틴과 기록은 이 기기에 저장됩니다. 동작 영상은 필요한 항목만 내려받으세요.</p><div class="offline-control"><button class="soft-btn" data-group-media="A">그룹 A 저장</button><button class="soft-btn" data-group-media="B">그룹 B 저장</button><button class="soft-btn" data-group-media="C">그룹 C 저장</button></div>'+media.map((m,i)=>'<div class="offline-row"><span><strong>'+esc(exerciseById[m.exerciseId].nameKo)+'</strong><small>'+size(m)+'</small></span><button class="soft-btn" data-m="'+i+'">'+(pending.has(m.id)?'취소':have[i]?'저장 해제':'저장')+'</button></div>').join('')+'<small>저장된 영상 '+have.filter(Boolean).length+'개 / 제작된 영상 '+media.length+'개</small><p role="status">'+esc(message)+'</p>';
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.m,m=media[i];if(pending.has(m.id)){pending.get(m.id).abort();return;}if(have[i]){await cache.delete(m.src);await cache.delete(m.poster);if(m.fallbackSrc)await cache.delete(m.fallbackSrc);await draw('기기에서 영상을 삭제했습니다.');}else await save(m);});
  el.querySelectorAll('[data-group-media]').forEach(b=>b.onclick=async()=>{for(const m of media.filter(x=>exerciseById[x.exerciseId].groups.includes(b.dataset.groupMedia)))if(!await cache.match(m.src)&&!pending.has(m.id))await save(m);});
 }
 async function save(m){if(pending.has(m.id))return;const ctrl=new AbortController();pending.set(m.id,ctrl);await draw('영상을 저장하는 중입니다.');try{const urls=[m.poster,m.fallbackSrc,m.src].filter(Boolean);const responses=await Promise.all(urls.map(async url=>{const r=await fetch(url,{signal:ctrl.signal});if(!r.ok||r.status!==200)throw Error('download');return new Response(await r.blob(),{headers:r.headers});}));for(const [i,url] of urls.entries())await cache.put(url,responses[i]);pending.delete(m.id);await draw('오프라인 저장을 마쳤습니다.');}catch(e){pending.delete(m.id);await draw(e.name==='AbortError'?'저장을 취소했습니다.':'저장에 실패했습니다. 연결과 기기 여유 공간을 확인하세요.');}}
 await draw();
}
