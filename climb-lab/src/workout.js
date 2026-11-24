import { exerciseById, buildPlan } from './domain.js';
import { readStore,elapsedMs,stepKey,isSided,logsFor,stepDone,doneCount,toggleSession,controlTimer,
  moveTo,skipCurrent,saveDraft,logSet,replaceBlock,finishSession } from './athlete.js';
import { esc,icon,modal,notify } from './ui.js';
export { renderHistory, renderSettings } from './records.js';

export const timeText = seconds => {
  const n=Math.max(0,Math.floor(seconds));
  return [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
};
const LOAD={none:'기록 안 함',external:'외부 중량',bodyweight:'맨몸',assisted:'보조 중량',added:'가중 중량'};
const sideText=(side,dir)=>({both:dir?'양방향':'양쪽',left:dir?'반시계':'왼쪽',right:dir?'시계':'오른쪽'}[side]);
function loadHint(e){
  const gear=String(e.equipment);
  if(gear.includes('덤벨'))return '덤벨 한 손 기준';
  if(gear.includes('케틀벨'))return '케틀벨 한 개 기준';
  if(gear.includes('바벨'))return '바와 원판을 포함한 총중량';
  if(/머신|케이블/.test(gear))return '머신 스택 표시 중량';
  return '사용한 외부 중량';
}
const option=(v,label,chosen)=>'<option value="'+esc(v)+'" '+(String(v)===String(chosen)?'selected':'')+'>'+esc(label)+'</option>';
const field=(key,label,value='',opts='')=>'<label class="w-field">'+esc(label)+'<input name="'+esc(key)+'" value="'+esc(value)+'" '+opts+'></label>';
const numeric=(key,label,value='',max=3000,step='any')=>field(key,label,value,'type="number" inputmode="decimal" min="0" max="'+max+'" step="'+step+'"');
const action=(key,label,cls='',disabled=false)=>'<button type="button" class="w-btn '+cls+'" data-a="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function metricsForm(draft,id,type) {
  const power=['pogo','seatedjump','clean','boxsq','oneswing','swing','throw'].includes(id), cardio=type==='cardio';
  return '<details class="w-extra"><summary>메모 및 추가 기록</summary><div class="w-fields">'+
    numeric('durationSec','실제 수행 시간 (초)',draft.durationSec,86400)+
    '<label class="w-field">동작 품질<select name="qualityFlag">'+['','안정적','속도 저하','균형 흔들림','불편감으로 중단'].map(x=>option(x,x||'선택 안 함',draft.qualityFlag)).join('')+'</select></label>'+
    (cardio?numeric('watts','기기 출력 (W)',draft.watts,100000):'')+
    (power?numeric('velocityMean','평균 속도 (m/s)',draft.velocityMean,100)+numeric('velocityPeak','최고 속도 (m/s)',draft.velocityPeak,100)+numeric('velocityLoss','속도 감소율 (%)',draft.velocityLoss,100)+numeric('gct','지면 접촉 시간 (초)',draft.gct,60)+numeric('jumpHeight','점프 높이 (cm)',draft.jumpHeight,500)+field('metricType','속도 측정 구간',draft.metricType,'maxlength="300" placeholder="예: 추진 구간"'):'')+
    (power||cardio?field('device','측정 기기',draft.device,'maxlength="300"')+field('conditions','측정 조건',draft.conditions,'maxlength="300"'):'')+
    '<label class="w-field w-wide">세트 메모<textarea name="notes" rows="2" maxlength="1500">'+esc(draft.notes)+'</textarea></label></div></details>';
}
function lastLog(store,p){
  return store.history.flatMap(h=>h.setLogs.slice().reverse()).find(l=>l.exerciseId===p.exerciseId && (!l.prescription?.countType||l.prescription.countType===p.countType) &&
    (l.exerciseId!=='bike' || l.prescription?.durationSec===p.durationSec));
}
const restLeft=(a,at=Date.now())=>Math.max(0,Math.ceil(a.rest.target-elapsedMs(a.rest.clock,at)/1000));
const restLabel=l=>l.loadValue!==null && l.loadValue!==undefined ? [LOAD[l.loadType],l.loadValue+l.loadUnit].join(' ') : LOAD[l.loadType]||'';
function logSummary(l) {
  return [l.loadType==='none'?'':restLabel(l),l.reps!=null?l.reps+'회':'',l.durationSec!=null?timeText(l.durationSec):'',l.rpeActual!=null?'RPE '+l.rpeActual:''].filter(Boolean).join(' · ')||'세트 완료';
}
function nextAction(a,direction){return a.cursor+direction>=0&&a.cursor+direction<a.steps.length;}
function infoForm(a,kind) {
  if(kind==='finish') return '<p class="w-muted">'+doneCount(a)+' / '+a.steps.length+'세트 완료 · '+
    (doneCount(a)===a.steps.length?'오늘의 훈련을 저장합니다.':'지금 마치면 수행한 세트와 미완료 상태를 저장합니다.')+'</p>'+
    '<div class="w-fields">'+numeric('sessionRpe','전체 세션 RPE (선택)',a.sessionRpe,10)+field('afterNotes','훈련 후 컨디션 (선택)',a.afterNotes,'maxlength="1500"')+
    '<label class="w-field w-wide">세션 메모<textarea name="userNotes" rows="2" maxlength="1500">'+esc(a.userNotes)+'</textarea></label></div>';
  return field('reason','건너뛰는 이유 (선택)','','maxlength="300" placeholder="예: 기구 대기, 피로"');
}
export function renderWorkout(root,ctx) {
  let disposed=false, state, session, key, mediaDispose, audioCtx, lock, pendingLock=false, notified='', viewId='';
  const guard=fn=>(...args)=>{try{return fn(...args);}catch(e){notify(e.message);}};
  function sound(){
    if(state.prefs.vibration && navigator.vibrate)navigator.vibrate([120,60,120]);
    if(!state.prefs.sound || !audioCtx || audioCtx.state!=='running')return;
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    gain.gain.setValueAtTime(.08,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.2);
    osc.frequency.value=620;osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+.21);
  }
  async function wake(){
    if(disposed||pendingLock||lock||!state?.prefs.wakeLock||!session||session.clock.start===null||document.hidden||!navigator.wakeLock)return;
    pendingLock=true;
    try{const acquired=await navigator.wakeLock.request('screen');if(disposed||document.hidden||session?.clock.start===null)await acquired.release();
      else{lock=acquired;acquired.addEventListener('release',()=>{lock=null;},{once:true});}}
    catch{/* System power settings can deny wake lock. Timers use timestamps. */}
    finally{pendingLock=false;}
  }
  function clockTick() {
    if(disposed || !session || !root.isConnected)return;
    const a=session,p=a.steps[a.cursor],n=Date.now(),show=(id,txt)=>{const el=root.querySelector('[data-time="'+id+'"]');if(el)el.textContent=txt;};
    show('session',timeText(elapsedMs(a.clock,n)/1000));
    const current=elapsedMs(a.workClock,n)/1000;
    show('work',timeText(p.countType==='time'?Math.max(0,Math.ceil(p.durationSec-current)):current));
    const left=restLeft(a,n);show('rest',timeText(left));
    if(a.rest.shown && left===0 && a.rest.clock.start!==null && a.clock.start!==null) {
      show('restNote','휴식 시간 완료');const token=[a.id,key,a.rest.clock.start,a.rest.target].join('/');
      if(notified!==token){notified=token;sound();}
      if(state.prefs.autoAdvance && nextAction(a,1) && stepDone(a,p) && !document.hidden){
        guard(()=>{moveTo(a.id,a.cursor+1);draw();})(); 
      }
    }
    if(p.countType==='time'&&current>=p.durationSec&&a.workClock.start!==null){
      show('workNote','목표 시간 완료');
      const token=[a.id,key,a.workClock.start].join('/');
      if(notified!==token){notified=token;sound();}
    }
  }
  function draw(){
    if(disposed)return;
    state=readStore(); session=state.active;
    const mediaTarget=root.querySelector('[data-live-media]');
    const nextId=session?.steps[session.cursor]?.exerciseId;
    const reuse=mediaTarget && nextId && mediaTarget.dataset.mediaId===nextId;
    // Keep the same player and playback position when a timer or set log changes.
    const continuing=reuse&&mediaTarget.querySelector('video')?.paused===false;
    if(!reuse){mediaDispose?.();mediaDispose=null;}
    if(!session){root.innerHTML='<section class="wt-page"><h1>운동 모드</h1><div class="wt-card w-empty">'+icon('dumbbell',36)+'<h2>시작할 프로그램을 선택하세요</h2>'+action('start','프로그램 보기','w-primary')+'</div></section>';return;}
    const a=session,p=a.steps[a.cursor],e=exerciseById[p.exerciseId],d=a.drafts[stepKey(p)]||{},block=a.plan.blocks.find(b=>b.id===p.blockId);
    key=stepKey(p);viewId=a.id;
    const paused=a.clock.start===null, completed=stepDone(a,p), previously=lastLog(state,p), logged=logsFor(a,p),dir=p.sideMode==='perDirection';
    const nextSide=logged.length ? logged[0].side==='left'?'right':'left':d.side||'both';
    const type=d.loadType || (['pull','dip','roll','deadbug','side','crunch','tib','warm','pogo','seatedjump','airplane','hollow'].includes(p.exerciseId)?'bodyweight':p.exerciseId==='bike'?'none':'external');
    const count=doneCount(a),percent=100*count/a.steps.length;
    root.innerHTML='<section class="wt-page"><div class="w-heading"><div><span class="w-eyebrow">ACTIVE WORKOUT</span><h1>운동 모드</h1></div>'+action('finish','세션 종료')+'</div>'+
      '<div class="wt-card w-session"><div class="w-between"><b>GROUP '+esc(a.routineId)+' <span>· '+esc(a.plan.plannedMinutes)+'분 계획</span></b><span class="w-clock">'+icon('clock',16)+'<time data-time="session">00:00</time></span></div>'+
      '<div class="w-progress" role="progressbar" aria-label="세트 진행률" aria-valuenow="'+count+'" aria-valuemax="'+a.steps.length+'" aria-valuemin="0"><i style="width:'+percent+'%"></i></div>'+
      '<div class="w-between"><small>'+count+' / '+a.steps.length+'세트 완료</small>'+action('pause',icon(paused?'play':'pause',14)+(paused?' 세션 재개':' 일시정지'),'w-mini')+'</div></div>'+
      '<article class="wt-card w-current"><div class="w-between"><span class="w-eyebrow">'+esc(block?.title || '현재 운동')+'</span><small>'+p.setNo+' / '+p.sets+'세트</small></div>'+
      '<h2>'+esc(state.prefs.nameLanguage==='en'?e.nameEn:e.nameKo)+'</h2><p class="w-english">'+esc(state.prefs.nameLanguage==='en'?e.nameKo:e.nameEn)+'</p>'+
      '<div class="w-dose"><div><small>운동량</small><b>'+esc(p.label)+'</b></div><div><small>목표 강도</small><b>'+esc(String(p.rpeLabel).replace(/^RPE\s*/i,''))+' RPE</b></div><div><small>권장 휴식</small><b>'+esc(p.restLabel)+'</b></div></div>'+
      (p.notes?'<p class="w-note">'+esc(p.notes)+'</p>':'')+
      (e.cues?.[0]?'<p class="w-cue">'+icon('guide',18)+esc(e.cues[0])+'</p>':'')+
      '<div class="w-row">'+action('detail',icon('book',16)+' 동작 가이드')+(block?.options?.length>1?action('replace',icon('cycle',16)+' 운동 교체'):'')+'</div><div data-live-media></div></article>'+
      '<section class="wt-card"><div class="w-between"><h3>수행 타이머</h3><small data-time="workNote">'+(p.countType==='time'?'목표 '+timeText(p.durationSec):'경과 시간')+'</small></div><div class="w-between"><strong class="w-digits" data-time="work">00:00</strong><div class="w-row">'+
      action('work-reset','초기화','',paused)+action('work-toggle',icon(a.workClock.start===null?'play':'pause',15)+(a.workClock.start===null?' 시작':' 정지'),'',paused||completed)+'</div></div></section>'+
      '<section class="wt-card"><div class="w-between"><h3>세트 기록</h3><small>'+(completed?'저장 완료':p.setNo+'세트')+'</small></div>'+
      (previously?'<p class="w-note">지난 기록 · '+esc(logSummary(previously))+'</p>':state.legacy?.weights?.[p.exerciseId]?'<p class="w-note">이전 앱 중량 메모 · '+esc(state.legacy.weights[p.exerciseId])+'</p>':'')+
      (logged.length?'<ul class="w-logged">'+logged.map(l=>'<li>'+icon('check',14)+esc((isSided(p)?sideText(l.side,dir)+' · ':'')+logSummary(l))+'</li>').join('')+'</ul>':'')+
      (!completed?'<form id="set-input"><fieldset '+(paused?'disabled':'')+'>'+
      '<div class="w-fields">'+(isSided(p)?'<label class="w-field">수행 방향<select name="side">'+(logged.length?[nextSide]:['both','left','right']).map(v=>option(v,v==='both'?sideText(v,dir)+' 한 쌍으로':sideText(v,dir),nextSide)).join('')+'</select></label>':'')+
      '<label class="w-field">중량 종류<select name="loadType">'+Object.entries(LOAD).map(([v,label])=>option(v,label,type)).join('')+'</select></label>'+
      '<div data-load-field '+(['none','bodyweight'].includes(type)?'hidden':'')+'>'+numeric('loadValue',loadHint(e)+' ('+state.prefs.loadUnit+')',d.loadValue)+'</div>'+
      (p.countType==='rep'?numeric('reps','실제 횟수'+(isSided(p)?' / '+(dir?'방향':'측'):p.sideMode==='alternatingTotal'?' (총 교대)':''),d.reps,10000,'1'):'')+
      numeric('rpeActual','실제 RPE',d.rpeActual,10)+'</div>'+metricsForm(d,p.exerciseId,p.rpeType)+'</fieldset></form>':'')+'</section>'+
      '<section class="wt-card '+(a.rest.shown?'w-rest':'')+'"><div class="w-between"><h3>휴식 타이머</h3><small data-time="restNote">'+(a.rest.shown?(a.rest.clock.start===null?'일시정지':'휴식 중'):'대기 중')+'</small></div>'+
      (a.rest.shown?'<b class="w-digits" data-time="rest">'+timeText(restLeft(a))+'</b><div class="w-row">'+action('rest-toggle',a.rest.clock.start===null?'재개':'정지','',paused)+action('rest-15','+15초','',paused)+action('rest-30','+30초','',paused)+action('rest-reset','초기화','',paused)+action('rest-skip','휴식 종료')+'</div>':
      '<div class="w-between"><small>권장 '+esc(p.restLabel)+'</small>'+action('rest-toggle',icon('clock',15)+' 휴식 시작','',paused)+'</div>')+'</section>'+
      '<details class="wt-card w-agenda"><summary>전체 세트 순서</summary><div class="w-agenda-list">'+a.steps.map((st,i)=>'<button data-position="'+i+'" class="'+(i===a.cursor?'current':'')+'"><span>'+esc(exerciseById[st.exerciseId]?.nameKo)+'</span><small>'+st.setNo+'세트 · '+(stepDone(a,st)?'완료':a.skipped.some(x=>x.key===stepKey(st))?'생략':i===a.cursor?'현재':'대기')+'</small></button>').join('')+'</div></details>'+
      '<div class="w-row w-skip">'+action('skip','이 세트 건너뛰기','w-link',completed||paused)+'</div>'+
      '<div class="w-controls">'+action('prev',icon('back',18)+' 이전','',!nextAction(a,-1))+
      action('complete',paused?'세션 재개':completed?(nextAction(a,1)?'다음 세트':'세션 마치기'):icon('check',17)+(logged.length?' 반대쪽 완료':' 세트 완료'),'w-primary')+
      action('next','다음 '+icon('chev',16),'',!nextAction(a,1))+'</div></section>';
    const slot=root.querySelector('[data-live-media]');
    if(reuse){
      slot.replaceWith(mediaTarget);
      if(continuing && !document.hidden)void mediaTarget.querySelector('video')?.play().catch(()=>{});
    }else if(ctx.renderMedia){
      slot.dataset.mediaId=p.exerciseId;mediaDispose=ctx.renderMedia(slot,p.exerciseId,p);
    }
    clockTick();if(paused)lock?.release();else void wake();
  }
  function collect(){const f=root.querySelector('#set-input');return f?Object.fromEntries(new FormData(f)):{};}
  function persistDraft(event){
    if(!event.target.closest('#set-input'))return;
    const data=collect(),box=root.querySelector('[data-load-field]');
    if(box)box.hidden=['bodyweight','none'].includes(data.loadType);
    guard(()=>saveDraft(viewId,key,data))();
  }
  function formDialog(mode){
    const a=session,fin=mode==='finish';
    modal(fin?'세션을 마칠까요?':'세트 건너뛰기','<form class="w-dialog">'+infoForm(a,mode)+'<div class="w-dialog-actions">'+
      '<button type="button" class="w-btn" data-cancel>취소</button><button class="w-btn w-primary" type="submit">'+(fin?'기록 저장':'건너뛰기')+'</button></div></form>',d=>{
      d.querySelector('[data-cancel]').onclick=()=>d.close();
      d.querySelector('form').onsubmit=e=>{e.preventDefault();guard(()=>{
        const fields=Object.fromEntries(new FormData(e.target));
        if(fin){finishSession(a.id,fields);d.close();ctx.navigate('history');}
        else{skipCurrent(a.id,fields.reason);d.close();draw();}
      })();};
    });
  }
  function swap(){
    const a=session,p=a.steps[a.cursor],block=a.plan.blocks.find(b=>b.id===p.blockId);
    if(!block?.options.length)return;
    const makePlan=(id,gate)=>buildPlan(a.routineId,{budget:a.plan.budget,readiness:a.plan.readiness||[],
      order:a.plan.blocks.map(b=>b.id),straightBlocks:a.plan.blocks.filter(b=>b.originalType!==b.type&&b.type==='straight').map(b=>b.id),
      choices:{...a.choices,[block.id]:id},gates:{...state.prefs.safetyAcknowledgements,...Object.fromEntries(Object.values(a.choices).map(x=>[x,true])),[id]:gate}});
    modal('남은 세트 운동 교체','<form class="w-dialog"><label class="w-field">이 블록에서 수행할 운동<select name="choice">'+block.options.map(o=>option(o.id,o.label,block.selectedOptionId)).join('')+'</select></label>'+
      '<div data-swap-desc></div><div class="w-dialog-actions"><button class="w-btn w-primary">선택 적용</button></div></form>',d=>{
      const sel=d.querySelector('select'),desc=d.querySelector('[data-swap-desc]');
      function preview(){
        const item=block.options.find(o=>o.id===sel.value);
        const b=makePlan(sel.value,true).blocks.find(b=>b.id===block.id);
        desc.innerHTML='<p class="w-note">'+(b?.prescriptions||[]).map(p=>esc(p.label)+' · '+esc(p.rpeLabel)+' · '+esc(p.restLabel)).join('<br>')+'</p>'+
          (item.gate?'<label class="w-gate"><input name="gate" type="checkbox" required>'+esc(item.id==='clean'?'파워 클린 기술 숙련과 준비 세트를 확인했습니다.':'무릎과 착지·기구 부하 허용 여부를 확인했습니다.')+'</label>':'');
      }
      preview();sel.onchange=preview;
      d.querySelector('form').onsubmit=ev=>{ev.preventDefault();guard(()=>{
        if(sel.value!==block.selectedOptionId){const plan=makePlan(sel.value,true);
          checkReplacement(plan,block.id,sel.value); replaceBlock(a.id,plan,block.id);}
        d.close();draw();
      })();};
    });
  }
  function click(event){
    const el=event.target.closest('button');if(!el || !root.contains(el))return;
    if(!audioCtx && state?.prefs.sound){try{const C=window.AudioContext||window.webkitAudioContext;if(C)audioCtx=new C();}catch{/* optional audio */}}
    if(audioCtx?.state==='suspended')void audioCtx.resume().catch(()=>{});
    const k=el.dataset.a,a=session;
    if(el.dataset.position!=null){moveTo(a.id,Number(el.dataset.position));draw();return;}
    if(!k)return;
    if(k==='start'){ctx.navigate('program');return;}
    if(k==='finish'||k==='skip'){formDialog(k);return;}
    if(k==='detail'){ctx.openExercise(a.steps[a.cursor].exerciseId,a.steps[a.cursor]);return;}
    if(k==='replace'){swap();return;}
    if(k==='pause'){toggleSession(a.id);}
    if(k==='prev'||k==='next')moveTo(a.id,a.cursor+(k==='prev'?-1:1));
    if(k==='complete'){
      if(a.clock.start===null)toggleSession(a.id);
      else if(stepDone(a,a.steps[a.cursor])){
        if(nextAction(a,1))moveTo(a.id,a.cursor+1);else {formDialog('finish');return;}
      } else {
        const form=root.querySelector('#set-input');if(!form.reportValidity())return;
        logSet(a.id,key,collect());
        const latest=readStore().active;
        if(state.prefs.autoAdvance && !latest.rest.shown && stepDone(latest,latest.steps[latest.cursor]) && nextAction(latest,1))moveTo(latest.id,latest.cursor+1);
      }
    }
    if(k==='work-toggle')controlTimer(a.id,'work',a.workClock.start===null?'start':'pause');
    if(k==='work-reset')controlTimer(a.id,'work','reset');
    if(k==='rest-toggle')controlTimer(a.id,'rest',a.rest.clock.start===null?'start':'pause');
    if(k==='rest-15'||k==='rest-30')controlTimer(a.id,'rest','extend',k==='rest-15'?15:30);
    if(k==='rest-reset')controlTimer(a.id,'rest','reset');
    if(k==='rest-skip')controlTimer(a.id,'rest','skip');
    draw();
  }
  function checkReplacement(plan,id,value){if(plan.blocks.find(b=>b.id===id)?.selectedOptionId!==value)throw new Error('오늘의 제한 조건에 맞는 다른 운동을 선택해 주세요.');}
  const handler=guard(click);
  const visible=()=>{if(!document.hidden){draw();void wake();}};
  root.addEventListener('click',handler);root.addEventListener('input',persistDraft);
  root.addEventListener('change',persistDraft);document.addEventListener('visibilitychange',visible);
  window.addEventListener('storage',draw);draw();const tick=setInterval(clockTick,300);
  return ()=>{disposed=true;clearInterval(tick);mediaDispose?.();void lock?.release();void audioCtx?.close();
    root.removeEventListener('click',handler);root.removeEventListener('input',persistDraft);root.removeEventListener('change',persistDraft);
    document.removeEventListener('visibilitychange',visible);window.removeEventListener('storage',draw);};
}
