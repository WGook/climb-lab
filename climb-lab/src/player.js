import {attachExerciseNotes} from './exercise-notes.js';
import {mediaById} from './media.js';
import {studySrc} from './dashboard.js';
import {exerciseById} from './domain.js';
import {readStore} from './athlete.js';
import {icon,esc} from './ui.js';
export function renderMedia(el,id){
 const media=mediaById[id],ex=exerciseById[id];
 if(!ex){el.innerHTML='';return ()=>{};}
 if(!media?.src){
  const img=studySrc(id);el.innerHTML='<section class="player pending">'+(img?'<img class="study-poster" src="'+img+'" alt="'+esc(ex.nameKo)+' 정적 참고 삽화">':'<div class="guide-header">'+icon('book',30)+'</div>')+'<div class="pending-caption"><b>동작 영상 제작 예정</b><p>'+esc(media?.reviewNotes||'아래 수행 방법을 확인하세요. 이 동작은 영상 검수 대기 중입니다.')+'</p><div class="phase-tags">'+(ex.phases||[]).map((p,i)=>'<span>'+(i+1)+' · '+esc(p)+'</span>').join('')+'</div></div></section>';attachExerciseNotes(el,id);return ()=>{};
 }
 const prefs=readStore().prefs;
 const manual=Boolean(prefs.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches);
 const vq=media.version?'?v='+encodeURIComponent(media.version):'';
 el.innerHTML='<section class="player"><div class="player-stage"><video playsinline muted loop preload="'+(manual?'none':'metadata')+'" poster="'+esc(media.poster+vq)+'" aria-label="'+esc(ex.nameKo)+' 동작 시연"><source src="'+esc(media.src+vq)+'" type="video/mp4">'+(media.fallbackSrc?'<source src="'+esc(media.fallbackSrc+vq)+'" type="video/webm">':'')+'</video><span class="draft-label">'+(id==='tgu'?'자세 검수 전':'검수 전 시연')+'</span><button class="big-play" aria-label="동작 재생">'+icon('play',22)+'</button><span class="phase-now"></span></div><div class="player-controls"><div class="seek-row"><input class="vid-seek" type="range" min="0" max="'+media.duration+'" step="0.04" value="0" aria-label="영상 재생 위치"><output>0:00</output></div><div class="player-buttons"><button class="icon-btn" data-playing aria-label="재생">'+icon('play',18)+'</button><select class="speed-select" aria-label="재생 속도">'+[0.5,1,1.5].map(v=>'<option value="'+v+'" '+(v===(prefs.playbackSpeed||1)?'selected':'')+'>'+v+'×</option>').join('')+'</select><button class="icon-btn" data-loop aria-label="반복 재생" aria-pressed="true">'+icon('cycle',17)+'</button><button class="icon-btn" data-flip aria-label="영상 좌우 반전" aria-pressed="false">'+icon('flip',17)+'</button><button class="icon-btn" data-expand aria-label="화면 확대">'+icon('expand',17)+'</button></div><div class="phase-picks">'+media.phases.map((ph,i)=>'<button data-phase="'+i+'">'+(i+1)+' · '+esc(ph.label)+'</button>').join('')+'</div><small>근육 색상은 정성적 강조입니다. '+esc(media.reviewNotes)+'</small><span class="player-msg" role="status"></span></div></section>';
 const video=el.querySelector('video'),player=el.querySelector('.player'),seek=el.querySelector('.vid-seek'),msg=el.querySelector('.player-msg');video.playbackRate=+prefs.playbackSpeed||1;
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 const sync=()=>{const t=video.currentTime;seek.value=String(t);el.querySelector('output').textContent=stamp(t);const ph=media.phases.find(p=>p.start<=t&&p.end>t);el.querySelector('.phase-now').textContent=ph?.label||'준비';el.querySelectorAll('[data-phase]').forEach((btn,i)=>btn.classList.toggle('current',ph===media.phases[i]));};
 let pendingSeek=null;
 function seekTo(time){
  if(video.readyState>=1&&Number.isFinite(video.duration)){video.currentTime=Math.min(time,video.duration);sync();return;}
  pendingSeek=time;video.preload='metadata';if(video.networkState!==2)video.load();
 }
 video.ontimeupdate=sync;video.onloadedmetadata=()=>{seek.max=String(video.duration);if(pendingSeek!==null){video.currentTime=pendingSeek;pendingSeek=null;}sync();};
 const toggle=()=>{if(video.paused)video.play().then(()=>msg.textContent='').catch(()=>msg.textContent='영상을 재생할 수 없습니다. 연결과 오프라인 저장 상태를 확인하세요.');else video.pause();};
 const playBtn=el.querySelector('[data-playing]');playBtn.onclick=toggle;el.querySelector('.big-play').onclick=toggle;
 video.onplay=video.onpause=()=>{player.classList.toggle('playing',!video.paused);playBtn.innerHTML=icon(video.paused?'play':'pause');playBtn.setAttribute('aria-label',video.paused?'재생':'일시정지');};
 video.onerror=()=>{msg.textContent='영상 파일을 불러오지 못했습니다. 수행 방법과 단계 설명은 계속 이용할 수 있습니다.';};
 const sources=[...video.querySelectorAll('source')];sources.at(-1)?.addEventListener('error',()=>video.onerror());
 el.querySelector('.speed-select').onchange=e=>video.playbackRate=+e.target.value;
 seek.oninput=e=>{seekTo(+e.target.value);};
 el.querySelectorAll('[data-phase]').forEach((btn,i)=>btn.onclick=()=>{video.pause();seekTo(media.phases[i].start);});
 el.querySelector('[data-loop]').onclick=e=>{video.loop=!video.loop;e.currentTarget.setAttribute('aria-pressed',String(video.loop));};
 el.querySelector('[data-flip]').onclick=e=>{const active=video.classList.toggle('mirrored');e.currentTarget.setAttribute('aria-pressed',String(active));msg.textContent=active?'좌우 반전 · 시범의 지지측과 중량측이 화면에서 반대로 보입니다.':'';};
 const expand=el.querySelector('[data-expand]');expand.onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen();return;}if(player.classList.contains('expanded')){player.classList.remove('expanded');expand.setAttribute('aria-label','화면 확대');return;}if(player.requestFullscreen){try{await player.requestFullscreen();return;}catch{/* iOS uses an in-app expanded player. */}}player.classList.add('expanded');expand.setAttribute('aria-label','확대 닫기');};
 attachExerciseNotes(el,id);
 const vis=()=>{if(document.hidden)video.pause();};
 const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause();}):null;
 observer?.observe(video);document.addEventListener('visibilitychange',vis);sync();
 if(!manual&&!document.hidden)video.play().catch(()=>{});
 return ()=>{video.pause();observer?.disconnect();document.removeEventListener('visibilitychange',vis);player.classList.remove('expanded');};
}
