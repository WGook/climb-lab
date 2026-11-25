import {readStore,saveCalendarEntry,deleteCalendarEntry,linkCalendarSession} from './athlete.js';
import {localDay,dateOf,moveMonth,monthDays,sessionDay,calendarDays} from './calendar-domain.js';
import {routines,exerciseById} from './domain.js';
import {todayPlan} from './planning.js';
import {buildCustomPlan} from './custom-domain.js';
import {sessionGroupName} from './group-browser.js';
import {historyDetail} from './records.js';
import {esc,icon,modal,notify,dateText} from './ui.js';

const week=['일','월','화','수','목','금','토'];
const badges={planned:'예정',done:'수행',active:'진행 중'};
const states={completed:'완료',adjusted:'조정 완료',partial:'부분 수행',active:'진행 중'};
const catalog=Object.values(exerciseById).sort((a,b)=>a.nameKo.localeCompare(b.nameKo,'ko'));
const movements=ids=>ids.map(id=>exerciseById[id]?.nameKo).filter(Boolean);
const summary=ids=>movements(ids).join(' · ');
const groupName=(id,groups)=>routines[id]?'그룹 '+id+' · '+routines[id].nameKo:groups.find(g=>g.id===id)?.name;
function groupPlan(id,groups,prefs){
  return Object.hasOwn(routines,id)?todayPlan(id,prefs):buildCustomPlan(groups.find(g=>g.id===id));
}
const planIds=plan=>[...new Set(plan.blocks.flatMap(b=>b.prescriptions.map(p=>p.exerciseId)))];
function action(key,label,primary=false){
  return '<button type="button" class="w-btn'+(primary?' w-primary':'')+'" data-cal-action="'+key+'">'+label+'</button>';
}
function entryEditor(store,date,initialStatus,existing,onSave){
  const groups=[...store.customGroups];
  if(existing?.groupSnapshot){
    const index=groups.findIndex(g=>g.id===existing.routineId);
    if(index<0)groups.push(existing.groupSnapshot);else groups[index]=existing.groupSnapshot;
  }
  const groupOptions=[...Object.keys(routines),...groups.map(g=>g.id)].map(id=>
    '<option value="'+esc(id)+'" '+(id===existing?.routineId?'selected':'')+'>'+esc(groupName(id,groups))+'</option>').join('');
  const choices=new Set(existing?.exerciseIds||[]);
  const routine=existing?.routineId;
  const defaultTitle=ids=>ids.length?movements(ids)[0]+(ids.length>1?' 외 '+(ids.length-1)+'개':''):'';
  const typedTitle=existing && !routine && existing.title!==defaultTitle(existing.exerciseIds)?existing.title:'';
  // For a manual group log, only claim movements the user explicitly confirms.
  if(existing?.status==='planned' && initialStatus==='done' && routine)choices.clear();
  modal(existing?'달력 항목 수정':'달력에 운동 추가',
    '<form class="cal-form"><div class="cal-form-pair"><label class="w-field">날짜<input type="date" required name="date" value="'+date+'" min="1000-01-01" max="9999-12-31"></label>'+
    '<label class="w-field">기록 구분<select name="status"><option value="planned">운동 예정</option><option value="done">수행한 운동</option></select></label></div>'+
    '<label class="w-field">훈련 그룹<select name="routine"><option value="">운동 직접 선택</option>'+groupOptions+'</select></label>'+
    '<label class="w-field" data-title-label>운동 이름 <small>종목을 선택하면 생략 가능</small><input name="title" maxlength="160" placeholder="예: 저녁 볼더링" value="'+esc(typedTitle)+'"></label>'+
    '<div data-plan-preview class="cal-plan-preview"></div>'+
    '<div data-picker class="cal-picker"><label class="w-field">운동 라이브러리<select name="pick"><option value="">운동을 골라 추가하세요</option>'+
    catalog.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.nameKo)+'</option>').join('')+'</select></label><div class="cal-chips" data-picks></div></div>'+
    '<label class="w-field">메모 <small>선택</small><textarea name="notes" maxlength="1500" rows="2" placeholder="훈련 장소, 세트 또는 기억할 점">'+esc(existing?.notes)+'</textarea></label>'+
    '<p class="cal-error" role="alert" hidden></p><div class="w-dialog-actions">'+action('cancel','취소')+'<button class="w-btn w-primary" type="submit">저장</button></div></form>',d=>{
      const form=d.querySelector('form'),fields=form.elements;
      fields.status.value=initialStatus;
      function draw(){
        const future=fields.date.value>localDay();
        fields.status.querySelector('[value="done"]').disabled=future && fields.status.value!=='done';
        fields.date.max=fields.status.value==='done'?localDay():'9999-12-31';
        const id=fields.routine.value,plannedGroup=id && fields.status.value==='planned';
        form.querySelector('[data-title-label]').hidden=Boolean(id);
        form.querySelector('[data-picker]').hidden=Boolean(plannedGroup);
        const preview=form.querySelector('[data-plan-preview]');
        preview.hidden=!plannedGroup;
        if(plannedGroup){
          const exercises=planIds(groupPlan(id,groups,store.prefs));
          preview.innerHTML='<b>예정 운동</b><p>'+esc(summary(exercises))+'</p>'+
            (Object.hasOwn(routines,id)?'<small>시작할 때 그날의 시간 설정과 컨디션을 적용합니다.</small>':'');
        }
        form.querySelector('[data-picks]').innerHTML=[...choices].map(exId=>'<button type="button" data-unpick="'+esc(exId)+'" aria-label="'+esc(exerciseById[exId].nameKo)+' 제외">'+esc(exerciseById[exId].nameKo)+icon('close',13)+'</button>').join('');
        for(const option of fields.pick.options)option.disabled=choices.has(option.value);
      }
      fields.date.onchange=draw;
      fields.routine.onchange=()=>{choices.clear();draw();};
      fields.status.onchange=()=>{
        if(fields.routine.value && fields.status.value==='done')choices.clear();
        draw();
      };
      fields.pick.onchange=()=>{if(fields.pick.value)choices.add(fields.pick.value);fields.pick.value='';draw();};
      form.querySelector('[data-picks]').onclick=e=>{const button=e.target.closest('[data-unpick]');if(button){choices.delete(button.dataset.unpick);draw();fields.pick.focus();}};
      form.querySelector('[data-cal-action="cancel"]').onclick=()=>d.close();
      form.onsubmit=e=>{
        e.preventDefault();
        try{
          const id=fields.routine.value || null,status=fields.status.value;
          const ids=id && status==='planned'?planIds(groupPlan(id,groups,store.prefs)):[...choices];
          const autoTitle=defaultTitle(ids);
          const title=id?groupName(id,groups):fields.title.value.trim()||autoTitle;
          if(!title)throw new Error('운동 이름을 입력하거나 라이브러리에서 운동을 선택하세요.');
          const entry=saveCalendarEntry({id:existing?.id,revision:existing?.revision,date:fields.date.value,
            routineId:id,status,title,groupRevision:groups.find(g=>g.id===id)?.revision,exerciseIds:ids,notes:fields.notes.value});
          d.close();onSave(entry.date);notify('달력에 저장했습니다.');
        }catch(err){const error=form.querySelector('.cal-error');error.hidden=false;error.textContent=err.message;}
      };
      draw();
    });
}
function confirmDelete(entry,onSave){
  modal('달력 항목을 삭제할까요?','<p>'+esc(entry.date)+' · '+esc(entry.title)+'</p><div class="w-dialog-actions">'+action('cancel','취소')+action('delete','삭제')+'</div>',d=>{
    d.querySelector('[data-cal-action="cancel"]').onclick=()=>d.close();
    d.querySelector('[data-cal-action="delete"]').onclick=()=>{
      try{deleteCalendarEntry(entry.id,entry.revision);d.close();onSave(entry.date);notify('달력에서 삭제했습니다.');}
      catch(e){notify(e.message);}
    };
  });
}
function itemCard(item,index,today,available){
  const {session,entry,linked,kind}=item;
  const title=session?sessionGroupName(session):entry.title;
  const ids=session?[...new Set(session.setLogs.map(l=>l.exerciseId))]:entry.exerciseIds;
  let label=session?states[session.status]:badges[kind];
  if(!session && !linked && kind==='planned' && entry.date<today)label='지난 예정';
  const time=session?new Intl.DateTimeFormat('ko-KR',{hour:'numeric',minute:'2-digit'}).format(session.startAt):'';
  const detail=session?time+' 시작 · '+session.setLogs.length+'건의 세트 기록':entry.routineId?'그룹 훈련':'직접 입력';
  const buttons=[];
  if(session || linked){
    const value=session||linked;
    buttons.push(value.status==='active'?action('resume','훈련 이어가기',true):action('detail','세트 기록 보기'));
  }else{
    if(kind==='planned' && entry.date<=today){
      if(entry.routineId)buttons.push(action('start','훈련 시작',true));
      if(available.some(i=>i.session && i.session.status!=='active' && i.session.routineId===entry.routineId && !i.session.calendarEntryId))
        buttons.push(action('link','기존 세션 연결'));
      buttons.push(action('done','수행 기록하기',!entry.routineId));
    }
    buttons.push(action('edit','수정'),action('remove','삭제'));
  }
  const notes=[entry?.notes,session?.userNotes].filter(Boolean);
  return '<article class="cal-item" data-item="'+index+'"><div class="cal-item-top"><span class="cal-badge cal-'+kind+'">'+esc(label)+'</span><small>'+esc(detail)+'</small></div>'+
    '<h3>'+esc(title)+'</h3>'+
    (session && entry && entry.date!==sessionDay(session)?'<p>원래 예정일 · '+esc(entry.date)+'</p>':'')+
    (linked?'<p>연결된 훈련 · '+esc(sessionDay(linked))+' · '+esc(states[linked.status])+'</p>':'')+
    (ids.length?'<p>'+esc(summary(ids))+'</p>':session?'<p>저장한 세트가 없습니다.</p>':'')+
    notes.map(n=>'<p class="cal-note">'+esc(n)+'</p>').join('')+
    '<div class="cal-item-actions">'+buttons.join('')+'</div></article>';
}
export function renderCalendar(root,ctx,arg){
  let selected=dateOf(arg)?arg:localDay();
  let items=[],store;
  function select(date,focus=false){
    selected=date;
    history.replaceState(null,'','#calendar/'+date);
    draw();
    if(focus)root.querySelector('[data-day="'+date+'"]')?.focus({preventScroll:true});
  }
  function draw(){
    store=readStore();
    const days=calendarDays(store),today=localDay(),day=dateOf(selected);
    items=days.get(selected)||[];
    const cells=monthDays(selected).map(key=>{
      if(!key)return '<span class="cal-blank" aria-hidden="true"></span>';
      const entries=days.get(key)||[],kinds=[...new Set(entries.map(i=>i.kind))];
      const counts=kinds.map(k=>badges[k]+' '+entries.filter(i=>i.kind===k).length+'건').join(', ');
      const first=entries[0];
      const title=first ? (first.session?sessionGroupName(first.session):first.entry.title) : '';
      const label=dateText(dateOf(key))+(key===today?', 오늘':'')+(counts?', '+counts+' · '+title:'');
      return '<button type="button" class="cal-day" data-day="'+key+'" tabindex="'+(selected===key?'0':'-1')+'" aria-pressed="'+(selected===key)+'" '+(today===key?'aria-current="date" ':'')+'aria-label="'+esc(label)+'"><b>'+Number(key.slice(-2))+'</b>'+
        '<span class="cal-indicators" aria-hidden="true">'+kinds.map(k=>'<i class="cal-dot cal-'+k+'"></i>').join('')+'</span>'+
        (title?'<small class="cal-cell-title">'+esc(title)+'</small>':'')+'</button>';
    }).join('');
    root.innerHTML='<header class="page-lead"><div class="eyebrow"><i></i>TRAINING CALENDAR</div><h1>훈련 달력</h1><p>날짜를 골라 운동을 계획하고 수행 기록을 확인하세요.</p></header>'+
      '<div class="cal-layout"><section class="cal-month" aria-label="월간 달력"><div class="cal-month-head"><h2><label class="cal-jump">'+day.getFullYear()+'년 '+(day.getMonth()+1)+'월'+icon('down',13)+'<input aria-label="날짜로 이동" type="date" data-jump value="'+selected+'" min="1000-01-01" max="9999-12-31"></label></h2><div>'+action('today','오늘')+
      '<button type="button" aria-label="이전 달" data-cal-action="prev">'+icon('back')+'</button><button type="button" aria-label="다음 달" data-cal-action="next">'+icon('chev')+'</button></div></div>'+
      '<div class="cal-week" aria-hidden="true">'+week.map(w=>'<b>'+w+'</b>').join('')+'</div><div class="cal-grid" role="group" aria-label="날짜 선택">'+cells+'</div>'+
      '<div class="cal-legend">'+Object.entries(badges).map(([k,v])=>'<span><i class="cal-dot cal-'+k+'"></i>'+v+'</span>').join('')+'</div></section>'+
      '<section class="cal-agenda" aria-label="선택한 날짜의 운동"><header><h2>'+String(day.getMonth()+1)+'월 '+day.getDate()+'일 <small>'+week[day.getDay()]+'요일</small></h2>'+
      action('add',icon('plus',16)+'운동 추가',true)+'</header>'+
      (items.length?items.map((item,i)=>itemCard(item,i,today,items)).join(''):'<div class="cal-empty">'+icon('calendar',28)+'<p>등록된 운동이 없습니다.</p><small>'+(selected>today?'이날 하고 싶은 운동을 추가하세요.':'운동을 했다면 이 날짜에 기록하세요.')+'</small></div>')+'</section></div>';
  }
  function click(e){
    const cell=e.target.closest('[data-day]');
    if(cell){select(cell.dataset.day,true);return;}
    const button=e.target.closest('[data-cal-action]');
    if(!button)return;
    const op=button.dataset.calAction;
    const item=items[button.closest('[data-item]')?.dataset.item],entry=item?.entry;
    try{
      if(op==='today')select(localDay(),true);
      else if(op==='prev'||op==='next'){select(moveMonth(selected,op==='prev'?-1:1));root.querySelector('[data-cal-action="'+op+'"]').focus({preventScroll:true});}
      else if(op==='add')entryEditor(store,selected,selected<localDay()?'done':'planned',null,select);
      else if(op==='edit'||op==='done')entryEditor(store,selected,op==='done'?'done':entry.status,entry,select);
      else if(op==='link'){
        const matches=items.map(i=>i.session).filter(s=>s && s.status!=='active' && !s.calendarEntryId && s.routineId===entry.routineId);
        modal('이 일정에 연결할 세션',matches.map((s,i)=>'<button class="w-btn cal-link-session" data-match="'+i+'">'+
          esc(sessionGroupName(s))+' · '+new Intl.DateTimeFormat('ko-KR',{hour:'numeric',minute:'2-digit'}).format(s.startAt)+' · '+states[s.status]+' · 세트 기록 '+s.setLogs.length+'건</button>').join(''),d=>{
          d.querySelectorAll('[data-match]').forEach(b=>b.onclick=()=>{
            try{linkCalendarSession(entry.id,entry.revision,matches[Number(b.dataset.match)].id);d.close();draw();notify('세션을 일정에 연결했습니다.');}
            catch(err){notify(err.message);}
          });
        });
      }
      else if(op==='remove')confirmDelete(entry,select);
      else if(op==='detail')historyDetail(item.session||item.linked,draw,ctx);
      else if(op==='resume')ctx.navigate('workout');
      else if(op==='start'){
        const plan=groupPlan(entry.routineId,[entry.groupSnapshot].filter(Boolean),readStore().prefs);
        ctx.start(plan,entry);
      }
    }catch(err){notify(err.message);}
  }
  function jump(e){
    if(e.target.matches('[data-jump]') && dateOf(e.target.value))select(e.target.value,true);
  }
  function keydown(e){
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    const value=e.target.closest('[data-day]')?.dataset.day;
    if(!offset || !value)return;
    e.preventDefault();
    const date=dateOf(value);date.setDate(date.getDate()+offset);
    const next=localDay(date);if(dateOf(next))select(next,true);
  }
  draw();
  root.addEventListener('click',click);root.addEventListener('keydown',keydown);root.addEventListener('change',jump);
  return ()=>{root.removeEventListener('click',click);root.removeEventListener('keydown',keydown);root.removeEventListener('change',jump);};
}
