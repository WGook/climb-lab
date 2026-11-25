import {localDay} from './calendar-domain.js';
import {referenceBadge} from './exercise-notes.js';
import {exercises,exerciseById,routines,recommend} from './domain.js';
import {readStore,updatePrefs} from './athlete.js';
import {dayKey,readiness,availableBudget,todayPlan} from './planning.js';
export {readiness,availableBudget};
import {icon,esc,dateText,modal,notify} from './ui.js';

import {sessionGroupName,createGroupLink,personalGroupList} from './group-browser.js';

export const groupStyle={
 A:{title:'Strength & Structure',hero:'Strength &amp;<br>Structure',sub:'최대근력 · 상대근력 · 구조적 강화',icon:'dumbbell',rpe:'7–8'},
 B:{title:'Power & Control',hero:'Power &amp;<br>Control',sub:'전신 폭발력 · 협응 · 동적 안정성',icon:'bolt',rpe:'5–7'},
 C:{title:'Lower & Conditioning',hero:'Lower &amp;<br>Conditioning',sub:'하체 근력 · 코어 · 심폐지구력',icon:'mountain',rpe:'6–8'}
};
export const studyIds=['tgu','oneswing','bottom','halo'];
export const studySrc=id=>studyIds.includes(id)?'./media/'+id+'-study.webp':null;
export const readyOptions=['정상','전완·이두 피로','무릎 불편','엘보 불편','수면 부족·전신 피로','다음 날 강한 클라이밍','장비 제한'];
const readyMessages={'전완·이두 피로':'악력 부담이 적은 그룹 C를 우선하고 상체 보강량을 줄이세요.','무릎 불편':'점프와 불편을 유발하는 동작은 보류하세요. 무릎 접촉이 부담스러우면 대체 동작을 선택하세요.','엘보 불편':'당기기와 스윙, 캐리의 악력 부하를 확인하고 불편한 동작을 건너뛰세요.','수면 부족·전신 피로':'오늘은 쉬어도 순환 순서가 유지됩니다. 운동한다면 보강량을 줄이세요.','다음 날 강한 클라이밍':'다음 클라이밍에 맞춰 짧은 세션을 선택하거나 휴식을 취하세요.','장비 제한':'프로그램에서 사용할 수 있는 기구로 운동을 교체하세요.'};
export const budgetSelect=(budget)=>'<div class="budget-choices" role="group" aria-label="운동 가능 시간">'+[40,50,60].map(n=>'<button type="button" data-budget="'+n+'" aria-pressed="'+(budget===n)+'" class="'+(budget===n?'selected':'')+'">'+n+'분</button>').join('')+'</div>';
export function libraryCard(ex,favorites,poster,english=false,note){
 const img=studyIds.includes(ex.id)?'./media/'+ex.id+'-card.webp':poster;
 return '<article class="exercise-card"><a class="exercise-preview'+(poster&&!studyIds.includes(ex.id)?' motion-thumb':'')+'" href="#exercise/'+ex.id+'" aria-label="'+esc(ex.nameKo)+' 상세">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy">':'<span class="no-preview">'+icon('book',26)+'<small>동작 가이드</small></span>')+'</a>'+referenceBadge(note,ex.nameKo)+'<button class="save-ex '+(favorites.includes(ex.id)?'saved':'')+'" data-favorite="'+ex.id+'" aria-pressed="'+favorites.includes(ex.id)+'" aria-label="'+esc(ex.nameKo)+' 즐겨찾기">'+icon('bookmark',16)+'</button><a class="ex-info" href="#exercise/'+ex.id+'"><span class="ex-equipment"><i></i>'+esc(ex.equipment)+'</span><strong>'+esc(english?ex.nameEn:ex.nameKo)+'</strong><span>'+esc(english?ex.nameKo:ex.nameEn)+'</span></a></article>';
}
function groupCard(id){
 const g=groupStyle[id],r=routines[id];
 return '<a class="group-card group-'+id+'" href="#program/'+id+'"><div class="topography" aria-hidden="true"></div><div class="group-top"><span class="group-tag">GROUP '+id+'</span><span class="group-icon">'+icon(g.icon,22)+'</span></div><h3>'+esc(g.title)+'</h3><p>'+g.sub+'</p><div class="group-foot"><span>'+icon('clock',14)+r.targetMinutes+'분</span><span class="group-sep">·</span><span>RPE '+g.rpe+'</span><span class="circle-arrow">'+icon('arrow',15)+'</span></div></a>';
}
export function renderDashboard(root,ctx){
 const s=readStore(),prefs=s.prefs,conds=readiness(prefs),budget=availableBudget(prefs);
 const recommended=recommend(s.history,conds),id=s.active?.routineId||recommended;
 const custom=s.active?.plan.kind==='custom',groups=s.customGroups||[];
 const g=custom?{hero:esc(s.active.plan.name),sub:s.active.plan.blocks.length+'개 블록 · 개인 훈련 프로그램'}:groupStyle[id];

 const last=s.history.find(x=>['completed','adjusted'].includes(x.status));
 const plan=s.active?.plan||todayPlan(id,prefs);
 const today=localDay(),linked=new Set([s.active,...s.history].map(h=>h?.calendarEntryId));
 const nextDay=s.calendarEntries.filter(e=>e.status==='planned'&&e.date>=today&&!linked.has(e.id)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const showReady=conds.filter(x=>x!=='정상').join(' · ');
 root.innerHTML='<header class="page-lead"><div class="eyebrow"><i></i>TRAINING OVERVIEW</div><h1>트레이닝 대시보드</h1><p>오늘의 컨디션에 맞춰 클라이밍 보조 훈련을 시작하세요.</p></header>'+
 '<div class="hero-grid"><section class="hero"><div class="hero-image"></div><div class="hero-shade"></div><div class="hero-content"><div class="hero-kicker"><b><i></i>'+ (s.active?'진행 중인 세션':'다음 추천 프로그램')+'</b><span>'+(custom?'내 그룹':'GROUP '+id)+'</span></div><h2 '+(custom?'class="personal-hero-title"':'lang="en"')+'>'+g.hero+'</h2><p>'+g.sub+'</p><div class="hero-actions"><button class="primary-btn start-hero" id="heroStart">'+icon('play',14)+(s.active?'훈련 이어가기':'훈련 시작하기')+'</button><span>'+icon('clock',15)+plan.plannedMinutes+'분</span>'+(custom?'':'<span>'+icon('signal',15)+'RPE '+g.rpe+'</span>')+'</div></div></section>'+
 '<section class="prep-panel"><div class="panel-heading"><span class="prep-icon">'+icon('tune',18)+'</span><h2>오늘의 훈련 설정</h2></div><div class="prep-field"><label>운동 가능 시간</label>'+budgetSelect(budget)+'</div><div class="prep-field"><label for="readyButton">오늘의 컨디션</label><button class="ready-button" id="readyButton"><i class="'+(showReady?'amber':'')+'"></i><span>'+esc(showReady||'정상')+'</span>'+icon('down',15)+'</button></div><div class="rotation"><div><span>프로그램 순환</span><div class="rotation-track">'+['A','B','C'].map(l=>'<span class="rotate-letter '+(recommended===l?'current':'')+'">'+l+'</span>').join('<span class="rotate-line"></span>')+'</div></div><button class="rotation-help" aria-label="프로그램 순환 안내" id="cycleInfo">'+icon('info',16)+'</button></div></section></div>'+
 (nextDay?'<a class="calendar-next" href="#calendar/'+nextDay.date+'"><span>'+icon('calendar',18)+(nextDay.date===today?'오늘의 운동 일정':'다가오는 운동 일정')+'</span><strong>'+esc(nextDay.title)+'</strong><small>'+esc(nextDay.date)+'</small>'+icon('chev',15)+'</a>':'')+
 (showReady?'<aside class="readiness-note">'+icon('info',18)+'<p>'+esc(conds.filter(c=>readyMessages[c]).map(c=>readyMessages[c]).join(' '))+'</p></aside>':'')+
 '<div class="section-heading"><h2>훈련 프로그램</h2><div class="group-heading-actions">'+createGroupLink()+'<a href="#program/'+recommended+'">전체 보기 '+icon('arrow',14)+'</a></div></div><div class="group-grid">'+['A','B','C'].map(groupCard).join('')+'</div>'+
 (groups.length?'<div class="section-heading"><h2>내 그룹 <small>'+groups.length+'</small></h2><a href="#program/mine">전체 보기 '+icon('arrow',14)+'</a></div>'+personalGroupList(groups.slice(0,3)):'')+
 '<div class="section-heading library-heading"><h2>운동 라이브러리 <small>'+exercises.length+'</small></h2><a href="#library">전체 보기 '+icon('arrow',14)+'</a></div><div class="exercise-grid">'+studyIds.map(e=>libraryCard(exerciseById[e],s.favorites,null,prefs.nameLanguage==='en',s.exerciseNotes[e])).join('')+'</div>'+
 '<div class="section-heading"><h2>최근 훈련 기록</h2><a href="#history">전체 보기 '+icon('arrow',14)+'</a></div>'+(s.history.length?'<a class="last-row" href="#history">'+icon('history')+'<strong>'+esc(sessionGroupName(s.history[0]))+'</strong><span>'+dateText(s.history[0].endAt)+'</span>'+icon('chev')+'</a>':'<div class="home-empty">'+icon('history')+'첫 세션을 마치면 훈련 기록이 여기에 표시됩니다.</div>');
 root.querySelector('#heroStart').onclick=()=>s.active?ctx.navigate('workout'):ctx.start(plan);
 root.querySelectorAll('[data-budget]').forEach(b=>b.onclick=()=>{try{updatePrefs({timeBudget:+b.dataset.budget});}catch(e){notify(e.message);return;}renderDashboard(root,ctx);});
 root.querySelector('#cycleInfo').onclick=()=>modal('프로그램 순환','<p>마지막으로 완료한 그룹부터 A → B → C 순서로 이어집니다. 내 그룹은 별도로 수행할 수 있으며 기본 그룹 순환은 유지됩니다.</p><p>'+(last?'마지막 완료 · '+esc(sessionGroupName(last))+' · '+dateText(last.endAt):'아직 완료한 세션이 없습니다.')+'</p>');
 root.querySelector('#readyButton').onclick=()=>modal('오늘의 컨디션','<p>오늘 훈련에 영향을 주는 항목을 선택하세요.</p><div class="check-list">'+readyOptions.map((r,i)=>'<label><input type="checkbox" value="'+r+'" '+(conds.includes(r)?'checked':'')+' data-ready="'+i+'">'+r+'</label>').join('')+'</div><button class="primary-btn wide" data-apply>설정 적용</button>',d=>{
  const inputs=[...d.querySelectorAll('input')];inputs.forEach((el,i)=>el.onchange=()=>{if(i===0&&el.checked)inputs.slice(1).forEach(e=>e.checked=false);else if(el.checked)inputs[0].checked=false;});
  d.querySelector('[data-apply]').onclick=()=>{const val=inputs.filter(e=>e.checked).map(e=>e.value);try{updatePrefs({readiness:val.length?val:['정상'],readinessDate:dayKey()});}catch(e){notify(e.message);return;}d.close();renderDashboard(root,ctx);};
 });
}
