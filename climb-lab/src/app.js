import {readStore,toggleFavorite,markViewed,beginSession} from './athlete.js';
import {renderDashboard,readiness} from './dashboard.js';
import {icon,mark,esc,dateText,notify,modal} from './ui.js';
import {sessionGroupName} from './group-browser.js';
const labels={calendar:'훈련 달력',custom:'내 그룹',home:'대시보드',program:'훈련 프로그램',library:'운동 라이브러리',history:'훈련 기록',settings:'설정',workout:'진행 중인 훈련',exercise:'운동 상세'};
const paths=['home','program','library','calendar','history','settings'];
function navItem(id,route){const active=route===id||(id==='library'&&route==='exercise')||(id==='program'&&['workout','custom'].includes(route));return '<a href="#'+id+'" aria-label="'+labels[id]+'" class="nav-link '+(active?'active':'')+'" '+(active?'aria-current="page"':'')+'>'+icon(id,19)+'<span>'+labels[id]+'</span></a>';}
const brand='<a class="brand" href="#home" aria-label="CLIMB LAB 홈"><span class="brand-symbol">'+mark+'</span><b>CLIMB <em>/</em> LAB</b></a>';
let dispose=()=>{},generation=0,lastRoute='',detailBack='library',detailRx=null,scrollPos={},lastKey='';
const app=document.querySelector('#app');
function navigate(route){if(location.hash==='#'+route)void render();else location.hash=route;}
function openExercise(id,prescription){detailRx=prescription;detailBack=location.hash.slice(1)||'library';navigate('exercise/'+id);}
function applyPrefs(prefs){document.documentElement.dataset.theme=prefs.theme||'light';}
function start(plan,entry){
 const s=readStore();if(s.active){modal('진행 중인 훈련','<p>'+esc(sessionGroupName(s.active))+' 기록이 남아 있습니다. 이어서 수행하거나 훈련 화면에서 종료할 수 있습니다.</p><button class="primary-btn wide" data-resume>기존 훈련 이어가기</button>',d=>d.querySelector('[data-resume]').onclick=()=>{d.close();navigate('workout');});return;}
 const begin=()=>{try{beginSession(plan,{readiness:readiness(s.prefs),choices:plan.choices,calendarEntryId:entry?.id,calendarRevision:entry?.revision});navigate('workout');}catch(e){notify(e.message);}};
 if(s.history.some(x=>new Date(x.endAt).toDateString()===new Date().toDateString())){modal('오늘의 추가 세션','<p>오늘 수행한 훈련이 있습니다. 피로와 다음 클라이밍 일정을 확인하세요.</p><button class="primary-btn wide" data-begin>새 세션 시작</button>',d=>d.querySelector('[data-begin]').onclick=()=>{d.close();begin();});}else begin();
}
let addExerciseId=null;
function addToCustom(exerciseId,groupId){addExerciseId=exerciseId;navigate(groupId?'custom/edit/'+groupId:'custom/new');}
function back(){navigate(detailBack||'library');}
const ctx={navigate,openExercise,applyPrefs,start,back,addToCustom,
 renderMedia:(...a)=>mediaRenderer(...a),
 offlineSettings:async el=>(await import('./offline.js')).offlineSettings(el)};
let mediaRenderer=()=>()=>{};
let scrollRestoring=false;
window.addEventListener('scroll',()=>{if(lastKey&&!scrollRestoring)scrollPos[lastKey]=scrollY;},{passive:true});
async function render(){
 const step=++generation;
 dispose?.();dispose=()=>{};
 const [requested,...parts]=location.hash.slice(1).split('/');
 let route=requested;
 const arg=parts.join('/');
 if(!labels[route])route='home';
 const s=readStore();applyPrefs(s.prefs);
 if(route==='exercise'){
  if(detailRx?.exerciseId!==arg){
   detailRx=null;
   if(lastRoute!=='exercise')detailBack=lastKey||'library';
  }
  if(lastRoute!=='exercise')markViewed(arg);
 }else detailRx=null;
 lastRoute=route;
 const key=route+(arg?'/'+arg:'');
 if(key!==lastKey)document.querySelector('#dialog[open]')?.close();
 const previously=scrollPos[key]||0;
 scrollRestoring=true;lastKey=key;
 const title=labels[route];document.title=title+' · CLIMB / LAB';
 app.innerHTML='<aside class="sidebar"><div class="brand-box">'+brand+'<span>ATHLETIC PERFORMANCE SYSTEM</span></div><nav class="main-nav" aria-label="주 메뉴"><span class="nav-label">WORKSPACE</span>'+paths.slice(0,-1).map(i=>navItem(i,route)).join('')+'<div class="nav-divider"></div>'+navItem('settings',route)+'</nav><div class="side-bottom"><div class="profile-icon">'+icon('user',19)+'</div><div><b>개인 워크스페이스</b><span><i></i>로컬 저장 모드</span></div></div></aside><div class="main-area"><div class="topbar"><div class="breadcrumb">'+icon('home',15)+'<a href="#home">워크스페이스</a>'+icon('chev',12)+'<strong>'+title+'</strong></div><div class="mobile-brand">'+brand+'</div><a class="date-tag" href="#calendar" aria-label="오늘의 훈련 달력 열기">'+icon('calendar',15)+dateText(Date.now(),true)+'</a></div><main id="content" tabindex="-1"></main></div><nav class="mobile-nav" aria-label="모바일 주 메뉴">'+paths.map(i=>navItem(i,route)).join('')+'</nav>';
 const root=document.querySelector('#content');
 if(route==='home')renderDashboard(root,ctx);
 else {
  root.innerHTML='<p class="load-message" role="status">불러오는 중입니다…</p>';
  if(route==='custom'){const mod=await import('./custom-editor.js');if(step!==generation)return;const selected=addExerciseId;addExerciseId=null;dispose=mod.renderCustom(root,{...ctx,addExerciseId:selected},arg);}
  if(route==='calendar'){const mod=await import('./calendar.js');if(step!==generation)return;dispose=mod.renderCalendar(root,ctx,arg);}
  if(route==='program'){const mod=await import('./program.js');if(step!==generation)return;dispose=mod.renderProgram(root,ctx,arg||'A');}
  if(route==='library'||route==='exercise'){const [mod,player]=await Promise.all([import('./library.js'),import('./player.js')]);if(step!==generation)return;mediaRenderer=player.renderMedia;dispose=route==='library'?mod.renderLibrary(root):mod.renderExercise(root,ctx,arg,detailRx);}
  if(['history','settings','workout'].includes(route)){const [mod,player]=await Promise.all([import('./workout.js'),import('./player.js')]);if(step!==generation)return;mediaRenderer=player.renderMedia;dispose=({workout:mod.renderWorkout,history:mod.renderHistory,settings:mod.renderSettings})[route](root,ctx);}
 }
 if(step!==generation)return;
 window.scrollTo(0,previously);
 requestAnimationFrame(()=>{scrollRestoring=false;});
}
function safeRender(){render().catch(e=>{console.error(e);const root=document.querySelector('#content')||app;root.innerHTML='<div class="empty-panel"><h2>화면을 열 수 없습니다</h2><p>연결을 확인하고 다시 열어 주세요. 저장된 운동 기록은 이 기기에 보관됩니다.</p><a class="soft-btn" href="#home">대시보드로</a></div>';});}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-favorite]');if(!b)return;
 const id=b.dataset.favorite;try{toggleFavorite(id);}catch(e){notify(e.message);return;}const active=readStore().favorites.includes(id);b.classList.toggle('saved',active);b.setAttribute('aria-pressed',String(active));notify(active?'즐겨찾기에 저장했습니다.':'즐겨찾기에서 해제했습니다.');
 if(location.hash==='#library'&&document.querySelector('[data-only-favorites]')?.classList.contains('active'))safeRender();
});
window.addEventListener('climb-storage-message',e=>notify(e.detail));
window.addEventListener('hashchange',safeRender);
window.addEventListener('offline',()=>notify('오프라인 · 이 기기의 저장 데이터로 훈련을 계속합니다.'));
window.addEventListener('online',()=>notify('온라인 연결이 복원되었습니다.'));
window.addEventListener('storage',e=>{if(e.key?.includes('climb')&&!location.hash.startsWith('#workout'))safeRender();});
document.querySelector('.skip-content').onclick=e=>{e.preventDefault();document.querySelector('#content')?.focus();};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
 if(reg.waiting)notify('업데이트가 준비되었습니다. 훈련 후 앱을 모두 닫고 다시 열어 주세요.');
 reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',()=>{if(reg.waiting&&navigator.serviceWorker.controller)notify('다음 실행 시 새 버전이 적용됩니다.');}));
}).catch(()=>notify('오프라인 준비에 실패했습니다. 온라인에서 다시 열어 주세요.'));
safeRender();
