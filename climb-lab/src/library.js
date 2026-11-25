import {exerciseById,exercises,variants} from './domain.js';
import {libraryAxes,categoryLabels,libraryMatches,librarySections} from './data/library-categories.js';
import {intensityGuide} from './data/intensity.js';
import {readStore} from './athlete.js';
import {mediaById} from './media.js';
import {libraryCard,studyIds} from './dashboard.js';
import {targetLoadLabel} from './load-targets.js';
import {compatibleSlots,planSettings,persistPlan} from './planning.js';
import {esc,icon,modal} from './ui.js';

const defaults={axis:'region',query:'',tool:'',region:'',activity:'',purpose:'',pattern:'',muscle:'',flag:'',media:'',sort:'추천순',favorites:false,includeVariants:false};
const state={...defaults};
const musclesOf=e=>[...e.primaryMuscles,...e.secondaryMuscles,...e.stabilizers];
const flags={'무릎 접촉':e=>e.kneeContact,'충격 부하':e=>e.impactLevel==='충격 있음','악력 부하':e=>['high','높음'].includes(e.gripDemand),'오버헤드':e=>e.overheadLoad,'기술 숙련':e=>e.techniqueRequired,'조건부':e=>e.conditional,'기본':e=>!e.conditional};
const orderings=['추천순','가나다순','영문순','최근 조회','즐겨찾기순'];
const detailFilters=['purpose','pattern','muscle','flag','media'];
const options=(values,selected)=>values.map(([value,label])=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('');
const unique=values=>[...new Set(values)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ko'));

function filtered(catalog,store){
 const result=catalog.filter(e=>libraryMatches(e,state,state.query) &&
   (!state.favorites||store.favorites.includes(e.id)) &&
   (!state.muscle||musclesOf(e).includes(state.muscle)) && (!state.pattern||state.pattern===e.movementPattern) &&
   (!state.purpose||state.purpose===e.purpose) && (!state.flag||flags[state.flag](e)) &&
   (!state.media||state.media===(mediaById[e.id]?.src?'영상 있음':'제작 예정')));
 const featured=[...studyIds,'wind'];
 const rank=(a,ids)=>ids.includes(a.id)?ids.indexOf(a.id):ids.length;
 const comparators={'추천순':(a,b)=>rank(a,featured)-rank(b,featured),'가나다순':(a,b)=>a.nameKo.localeCompare(b.nameKo,'ko'),'영문순':(a,b)=>a.nameEn.localeCompare(b.nameEn),'최근 조회':(a,b)=>rank(a,store.recent)-rank(b,store.recent),'즐겨찾기순':(a,b)=>rank(a,store.favorites)-rank(b,store.favorites)};
 return result.sort(comparators[state.sort]);
}
function openLibraryFilters(refresh){
 const catalog=[...exercises,...variants];
 const fields=[
   ['pattern','움직임 패턴',unique(catalog.map(e=>e.movementPattern))],
   ['purpose','훈련 목적',unique(catalog.map(e=>e.purpose))],
   ['muscle','관련 근육',unique(catalog.flatMap(musclesOf))],
   ['flag','운동 조건',Object.keys(flags)],['media','동작 영상',['영상 있음','제작 예정']]
 ];
 modal('상세 필터','<div class="filter-fields">'+fields.map(([k,label,opts])=>'<label class="field-label">'+label+'<select data-criteria="'+k+'">'+
   options([['','전체'],...opts.map(v=>[v,v])],state[k])+'</select></label>').join('')+
   '<label class="include-variants"><input type="checkbox" data-variants '+(state.includeVariants?'checked':'')+'>대체 운동 '+variants.length+'개 포함</label></div>'+
   '<button class="primary-btn wide" data-apply>필터 적용</button>',d=>{
    d.querySelector('[data-apply]').onclick=()=>{
     d.querySelectorAll('[data-criteria]').forEach(el=>state[el.dataset.criteria]=el.value);
     state.includeVariants=d.querySelector('[data-variants]').checked;
     d.close();refresh();
    };
 });
}
export function renderLibrary(root){
 root.innerHTML='<header class="page-lead"><div class="eyebrow"><i></i>EXERCISE LIBRARY</div><h1>운동 라이브러리</h1><p>운동 부위와 도구, 운동 유형을 골라 동작을 찾아보세요.</p></header>'+
   '<div class="library-toolbar"><label class="search-field">'+icon('search')+'<input type="search" id="ex-search" value="'+esc(state.query)+'" placeholder="운동명, 부위, 도구 검색" aria-label="운동 검색"></label>'+
   '<button class="soft-btn" data-filters>'+icon('tune')+'<span>상세 필터</span></button></div>'+
   '<section class="library-browser" aria-label="운동 분류"><div class="lib-axes" role="group" aria-label="목록 분류 기준">'+
   Object.entries(libraryAxes).map(([axis,label])=>'<button type="button" data-axis="'+axis+'">'+label+'별</button>').join('')+'</div>'+
   '<div data-category-picker></div><div data-chosen-filters></div></section>'+
   '<div class="lib-result-tools"><div class="result-count" role="status"></div><button class="pill" data-only-favorites>'+icon('bookmark',14)+'즐겨찾기</button>'+
   '<select id="ex-sort" aria-label="분류 안 운동 정렬">'+options(orderings.map(v=>[v,v]),state.sort)+'</select></div><div class="library-results"></div>';
 function results(){
  const store=readStore(),catalog=state.includeVariants?[...exercises,...variants]:exercises;
  const items=filtered(catalog,store),axis=state.axis;
  root.querySelector('.result-count').textContent=items.length+'개 운동';
  const list=root.querySelector('.library-results');
  if(!items.length){
   const emptyStatic=state.activity==='static'&&!catalog.some(e=>libraryMatches(e,{activity:'static'}));
   list.innerHTML='<div class="empty-panel">'+icon(emptyStatic?'book':'search',28)+'<h3>'+(emptyStatic?'등록된 정적 스트레칭이 없습니다':'조건에 맞는 운동이 없습니다')+'</h3>'+
     (emptyStatic?'':'<p>검색어나 선택한 조건을 변경해 보세요.</p>')+'<button class="soft-btn" data-reset>전체 운동 보기</button></div>';
   return;
  }
  list.innerHTML=librarySections(items,axis,state[axis]).map(([key,entries])=>'<section class="lib-section"><h2>'+esc(categoryLabels[axis][key])+
    ' <small>'+entries.length+'</small></h2><div class="exercise-grid">'+entries.map(e=>libraryCard(e,store.favorites,mediaById[e.id]?.poster,store.prefs.nameLanguage==='en',store.exerciseNotes[e.id])).join('')+'</div></section>').join('');
 }
 function refresh(){
  const axis=state.axis;
  for(const b of root.querySelectorAll('[data-axis]'))b.setAttribute('aria-pressed',String(b.dataset.axis===axis));
  const entries=[['','전체'],...Object.entries(categoryLabels[axis])],picker=root.querySelector('[data-category-picker]');
  if(axis==='tool'){
   picker.innerHTML='<label class="lib-tool-select">도구 선택<select data-tool>'+options(entries,state.tool)+'</select></label>';
  }else{
   picker.innerHTML='<div class="lib-choices" role="group" aria-label="'+libraryAxes[axis]+' 선택">'+entries.map(([key,label])=>
     '<button type="button" class="pill" data-category="'+key+'" aria-pressed="'+(state[axis]===key)+'">'+esc(label)+'</button>').join('')+'</div>';
  }
  const chosen=[...Object.keys(libraryAxes).filter(k=>k!==axis),...detailFilters,'includeVariants'].filter(k=>state[k]);
  root.querySelector('[data-chosen-filters]').innerHTML=chosen.map(k=>{
   const label=k==='includeVariants'?'대체 운동 포함':categoryLabels[k]?.[state[k]]||state[k];
   return '<button type="button" class="lib-clear" data-remove-filter="'+k+'" aria-label="'+esc(label)+' 조건 해제">'+esc(label)+icon('close',13)+'</button>';
  }).join('');
  const count=detailFilters.filter(k=>state[k]).length+Number(state.includeVariants);
  root.querySelector('[data-filters] span').textContent='상세 필터'+(count?' ('+count+')':'');
  const favorite=root.querySelector('[data-only-favorites]');
  favorite.classList.toggle('active',state.favorites);favorite.setAttribute('aria-pressed',String(state.favorites));
  results();
 }
 function click(event){
  const b=event.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-axis')){state.axis=b.dataset.axis;refresh();}
  else if(b.hasAttribute('data-category')){
   state[state.axis]=b.dataset.category;refresh();
   root.querySelector('[data-category][aria-pressed="true"]').focus({preventScroll:true});
  }else if(b.hasAttribute('data-remove-filter')){
   const key=b.dataset.removeFilter;state[key]=defaults[key];refresh();
   root.querySelector('[data-axis][aria-pressed="true"]').focus({preventScroll:true});
  }else if(b.hasAttribute('data-filters'))openLibraryFilters(refresh);
  else if(b.hasAttribute('data-only-favorites')){state.favorites=!state.favorites;refresh();}
  else if(b.hasAttribute('data-reset')){
   Object.assign(state,defaults,{axis:state.axis,sort:state.sort});
   root.querySelector('#ex-search').value='';refresh();root.querySelector('#ex-search').focus({preventScroll:true});
  }
 }
 root.querySelector('#ex-search').oninput=e=>{state.query=e.target.value;results();};
 root.querySelector('#ex-sort').onchange=e=>{state.sort=e.target.value;results();};
 root.querySelector('[data-category-picker]').onchange=e=>{
  if(e.target.matches('[data-tool]')){state.tool=e.target.value;results();}
 };
 root.addEventListener('click',click);refresh();
 return ()=>root.removeEventListener('click',click);
}

const formatRange=([min,max])=>min===max?String(min):min+'–'+max;
function intensityPanel(id,compact){
 const guide=intensityGuide(id);
 if(!guide)return '';
 const side={bilateral:'',perSide:' · 한쪽당',perDirection:' · 방향마다',alternatingTotal:' · 양쪽 합계'}[guide.sideMode];
 const heading=guide.unit==='회'?'횟수':guide.kind==='hold'?'유지 시간':'시간';
 const effort=['power','control','carry','hold','conditional','cardio','warmup','warmupTime'].includes(guide.kind)?'체감 RPE':'목표 RPE';
 const rows=guide.levels.map(l=>'<tr><th scope="row">'+esc(l.label)+'</th><td>'+formatRange(l.effort)+'</td><td><strong>'+
   formatRange(l.amount)+guide.unit+'</strong></td><td>'+formatRange(l.sets)+'</td></tr>').join('');
 const body=(guide.condition?'<p class="intensity-condition">'+esc(guide.condition)+'</p>':'')+
   '<table class="intensity-table"><caption>'+(guide.levels.length>1?'강도 택 1 · ':'')+'한 세트 기준'+side+'</caption><thead><tr><th scope="col">강도</th><th scope="col">'+effort+
   '</th><th scope="col">'+heading+'</th><th scope="col">세트 수</th></tr></thead><tbody>'+rows+'</tbody></table>'+
   '<div class="meta-row"><span>휴식</span><strong>'+esc(guide.rest)+'</strong></div><p>'+esc(guide.cue)+'</p>';
 if(compact)return '<details class="info-panel intensity-panel" data-intensity-guide><summary>'+guide.title+'</summary>'+body+'</details>';
 return '<section class="info-panel intensity-panel" data-intensity-guide><h3>'+guide.title+'</h3>'+body+'</section>';
}
function sessionPanel(p,exercise){
 const targetText=p.targetLoad?targetLoadLabel(p.targetLoad):'';
 return '<section class="info-panel"><h3>세션 처방</h3><div class="prescription-big">'+esc(p.label||exercise.generalPrescription)+'</div>'+
   '<div class="meta-row"><span>목표 RPE</span><strong>'+esc(p.rpeLabel||'미설정')+'</strong></div>'+
   (targetText?'<div class="meta-row"><span>목표 중량</span><strong>'+esc(targetText)+'</strong></div>':'')+
   '<div class="meta-row"><span>휴식</span><strong>'+esc(p.restLabel||exercise.restLabel)+'</strong></div>'+(p.notes?'<p>'+esc(p.notes)+'</p>':'')+'</section>';
}
export function renderExercise(root,ctx,id,p){
 const e=exerciseById[id];if(!e){ctx.navigate('library');return;}
 const s=readStore();
 const section=(title,body)=>'<section class="info-panel"><h3>'+title+'</h3>'+body+'</section>';
 const list=(arr,ordered=false)=>{const t=ordered?'ol':'ul';return '<'+t+'>'+arr.filter(Boolean).map(x=>'<li>'+esc(x)+'</li>').join('')+'</'+t+'>';};
 const prescription=(p?sessionPanel(p,e):'')+intensityPanel(id,Boolean(p));
 const muscles=[['주동근',e.primaryMuscles],['보조근',e.secondaryMuscles],['안정화근',e.stabilizers]];
 root.innerHTML='<button class="back-link" data-return>'+icon('back',15)+'이전 화면</button><header class="page-lead detail-lead"><div class="eyebrow"><i></i>EXERCISE GUIDE</div><h1>'+esc(s.prefs.nameLanguage==='en'?e.nameEn:e.nameKo)+'</h1><p>'+esc(s.prefs.nameLanguage==='en'?e.nameKo:e.nameEn)+'</p></header><div class="ex-tools"><span class="tag">'+esc(e.equipment)+'</span><span class="tag">'+esc(e.difficulty)+'</span><button class="soft-btn" data-favorite="'+id+'" aria-pressed="'+s.favorites.includes(id)+'">'+icon('bookmark',15)+'즐겨찾기</button>'+(!p?'<button class="soft-btn" data-use>기본 그룹에 적용</button><button class="soft-btn" data-add-personal>내 그룹에 추가</button>':'')+'</div><div class="detail-grid"><div data-player></div><div class="detail-summary">'+prescription+section('훈련 목적','<strong>'+esc(e.purpose)+'</strong><p>'+esc(e.why)+'</p>')+'</div></div><div class="detail-notes">'+section('수행 방법',list(e.cues,true))+section('관련 근육',muscles.map(([k,v])=>'<div class="meta-row"><span>'+k+'</span><b>'+esc(v.join(', ')||'미확인')+'</b></div>').join('')+'<small>색상과 근육 구분은 정성적 설명이며 개인별 근활성 측정치는 제공하지 않습니다.</small>')+section('흔한 실수와 주의사항',list([...e.commonMistakes,...e.precautions,...[e.stopCriteria].flat()]))+section('부하와 회복','<p>'+esc(e.progression||'목표 반복을 안정적으로 수행하고 회복을 확인한 뒤 한 가지 변수만 조정하세요.')+'</p><p>'+esc(e.breathing||'편안하게 호흡을 이어가세요.')+'</p><small>클라이밍 동작으로의 직접 전이에는 개인차가 있습니다.</small>')+(e.alternativeIds.length?section('대체 운동','<div class="alt-links">'+e.alternativeIds.map(a=>'<a href="#exercise/'+a+'">'+esc(exerciseById[a]?.nameKo||a)+icon('chev',13)+'</a>').join('')+'</div>'):'')+'</div><p class="source-note">'+esc(e.evidenceStatus)+' · 프로젝트 훈련 명세 기반 · 수정 '+esc(e.updatedAt||'2026-11-24')+'</p>';
 const add=root.querySelector('[data-add-personal]');
 if(add)add.onclick=()=>{
  const groups=readStore().customGroups||[];
  if(!groups.length){ctx.addToCustom(id);return;}
  modal('내 그룹에 추가','<div class="option-list">'+groups.map(g=>'<button data-personal-id="'+esc(g.id)+'"><strong>'+esc(g.name)+'</strong>'+icon('chev',15)+'</button>').join('')+'<button data-personal-id=""><strong>새 그룹 만들기</strong>'+icon('plus',15)+'</button></div>',d=>{
   d.querySelectorAll('[data-personal-id]').forEach(b=>b.onclick=()=>{d.close();ctx.addToCustom(id,b.dataset.personalId);});
  });
 };
 const use=root.querySelector('[data-use]');
 if(use)use.onclick=()=>{
  const slots=compatibleSlots(id,s.prefs);
  if(!slots.length){modal('현재 구성에서 사용 가능한 슬롯이 없습니다','<p>운동 가능 시간과 오늘의 컨디션에 따라 일부 보강 운동이 생략됩니다.</p>');return;}
  modal('훈련에 적용','<p>오늘 수행할 프로그램의 슬롯을 선택하세요.</p><div class="option-list">'+slots.map((o,i)=>'<button data-slot="'+i+'"><span><strong>GROUP '+o.id+' · '+esc(o.title)+'</strong><small>'+esc(o.label)+'</small></span>'+icon('chev',14)+'</button>').join('')+'</div>',d=>{
   d.querySelectorAll('[data-slot]').forEach(btn=>btn.onclick=()=>{const o=slots[+btn.dataset.slot],state=planSettings(o.id);
    const apply=()=>{state.choices[o.block]=o.option;persistPlan(o.id);d.close();ctx.navigate('program/'+o.id);};
    if(o.gate&&!state.gates[o.gate])modal('선택 조건 확인','<p>'+esc(o.gateMessage)+'</p><button class="primary-btn wide" data-ack>조건 확인 후 적용</button>',m=>m.querySelector('[data-ack]').onclick=()=>{state.gates[o.gate]=true;apply();});else apply();
   });
  });
 };
 root.querySelector('[data-return]').onclick=ctx.back;
 return ctx.renderMedia(root.querySelector('[data-player]'),id,p);
}
