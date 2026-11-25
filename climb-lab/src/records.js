import { exerciseById } from './domain.js';
import { readStore,doneCount,stepDone,elapsedMs,reopenSession,updateHistory,deleteHistory,rawBackup,preImportBackup,
  exportCsv,importBackup,clearLocal,storageWarning,updatePrefs } from './athlete.js';
import { esc,icon,notify,modal,dateText } from './ui.js';
import { targetLoadLabel } from './load-targets.js';

const statusText={completed:'완료',adjusted:'조정 완료',partial:'부분 수행'};
const loadTypes={bodyweight:'맨몸',external:'외부',added:'가중',assisted:'보조',none:'미기록'};
const loadLabel=l=>l.loadValue!=null?loadTypes[l.loadType]+' '+l.loadValue+' '+l.loadUnit:l.loadType==='bodyweight'?'맨몸':'—';
export function sessionName(session) {
  return session.plan?.kind==='custom' ? session.plan.name : 'GROUP '+session.routineId;
}
const elapsed=s=>s<60?Math.floor(s)+'초':Math.floor(s/60)+'분'+(s%60?' '+Math.floor(s%60)+'초':'');
const dateTime=at=>new Intl.DateTimeFormat('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(at);
const dateStamp=()=>new Date().toISOString().slice(0,10);
const btn=(k,label,klass='')=>'<button type="button" class="w-btn '+klass+'" data-op="'+k+'">'+label+'</button>';
const opt=(v,l,current)=>'<option value="'+esc(v)+'" '+(String(current)===String(v)?'selected':'')+'>'+esc(l)+'</option>';
const optField=(name,label,items,current)=>'<label class="w-field">'+esc(label)+'<select name="'+esc(name)+'">'+items.map(([v,l])=>opt(v,l,current)).join('')+'</select></label>';
const textField=(name,label,val='',limit=500)=>'<label class="w-field">'+esc(label)+'<input name="'+esc(name)+'" maxlength="'+limit+'" value="'+esc(val)+'"></label>';
const numberField=(name,label,val='',max=3000,step='any')=>'<label class="w-field">'+esc(label)+'<input type="number" inputmode="decimal" min="0" max="'+max+'" step="'+step+'" name="'+name+'" value="'+esc(val)+'"></label>';
function download(content,name,type) {
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function backupButtons() {
  return '<div class="w-row">'+btn('json',icon('local',16)+' JSON 백업')+btn('csv','CSV 내보내기')+btn('import','JSON 복원')+
    '<input type="file" data-import accept=".json,application/json" hidden aria-label="복원할 JSON 백업"></div>';
}
function confirmBox(title,body,label,fn) {
  modal(title,'<p class="w-dialog-body">'+esc(body)+'</p><div class="w-dialog-actions">'+btn('cancel','취소')+btn('yes',esc(label),'w-primary')+'</div>',d=>{
    d.querySelector('[data-op="cancel"]').onclick=()=>d.close();
    d.querySelector('[data-op="yes"]').onclick=()=>{try{fn();if(d.open)d.close();}catch(e){notify(e.message);}};
  });
}
function files(root,refresh) {
  function click(event) {
    const op=event.target.closest('[data-op]')?.dataset.op;
    try {
      if(op==='json')download(rawBackup(),'climb-lab-'+dateStamp()+'.json','application/json');
      if(op==='csv')download(exportCsv(),'climb-lab-'+dateStamp()+'.csv','text/csv;charset=utf-8');
      if(op==='import')root.querySelector('[data-import]').click();
      if(op==='previous')download(preImportBackup()||rawBackup(),'climb-lab-before-import.json','application/json');
    }catch(e){notify(e.message);}
  }
  async function change(event) {
    const el=event.target;if(!el.matches('[data-import]') || !el.files?.[0])return;
    try{
      const file=el.files[0];el.value='';
      if(file.size>24e6)throw new Error('24 MB 이하의 JSON 백업을 선택해 주세요.');
      const raw=await file.text();
      confirmBox('백업을 복원할까요?','달력, 개인 그룹과 세션 기록을 병합하고 설정을 복원합니다. 복원 직전 백업은 설정에서 다운로드할 수 있습니다.','복원',()=>{
        const n=importBackup(raw);refresh();notify('백업을 복원했습니다. 추가한 세션 '+n+'개');
      });
    }catch(e){notify(e.message);}
  }
  root.addEventListener('click',click);root.addEventListener('change',change);
  return ()=>{root.removeEventListener('click',click);root.removeEventListener('change',change);};
}
function trends(history,id,rpe) {
  const rows=[];
  for(const h of history) {
    for(const l of h.setLogs){
      if(l.exerciseId!==id || (rpe!=='' && l.rpeActual!==Number(rpe)))continue;
      const m=l.metrics||{};
      rows.push('<tr><td>'+esc(dateTime(h.startAt))+'</td><td>'+l.setNo+'</td><td>'+esc(l.side==='both'?'양측':l.side==='left'?'좌':'우')+'</td><td>'+esc(loadLabel(l))+'</td><td>'+esc(l.reps??'—')+'</td><td>'+esc(l.durationSec==null?'—':elapsed(l.durationSec))+'</td><td>'+esc(l.rpeActual??'—')+'</td><td>'+esc([m.watts!=null?m.watts+' W':'',m.velocityMean!=null?m.velocityMean+' m/s':'',l.qualityFlag].filter(Boolean).join(' · ')||'—')+'</td></tr>');
    }
  }
  return rows.length?'<div class="w-trend-table"><table><thead><tr>'+['세션','세트','측','중량','횟수','시간','RPE','출력·품질'].map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>':'<p class="w-note">이 조건에 기록된 세트가 없습니다.</p>';
}
export function historyDetail(h,draw,ctx){
  const counts=doneCount(h);
  const wodResults=h.plan.blocks.filter(b=>b.type==='wod').map(b=>{
    const steps=h.steps.filter(p=>p.blockId===b.id);
    const done=steps.filter(p=>stepDone(h,p)).length;
    const timer=h.wodClocks?.[b.id];
    const measured=timer && (timer.clock.elapsed>0 || timer.finishedAt!=null);
    const time=measured?elapsed(Math.floor(elapsedMs(timer.clock,h.endAt)/1000)):'시간 미기록';
    return '<div class="w-wod-result" data-wod-result><b>'+esc(b.title)+' · '+esc(time)+'</b><small>'+
      (done===steps.length?'전 라운드 완료':'부분 수행')+' · '+done+' / '+steps.length+'세트'+
      (b.timeCapSec?' · 타임캡 '+esc(elapsed(b.timeCapSec)):'')+'</small></div>';
  }).join('');
  const list=h.setLogs.length?h.setLogs.map(l=>{
    const m=l.metrics||{},side=l.side==='both'?'':l.side==='left'?' · 좌':' · 우';
    const details=[loadLabel(l),l.reps!=null?l.reps+'회':'',l.rpeActual!=null?'RPE '+l.rpeActual:'',
      l.durationSec!=null?elapsed(l.durationSec):'',l.restActualSec!=null?'휴식 '+elapsed(l.restActualSec):'',l.qualityFlag].filter(v=>v && v!=='—').join(' · ');
    const perf=Object.entries({velocityMean:'평균 속도 (m/s)',velocityPeak:'최고 속도 (m/s)',velocityLoss:'속도 감소율 (%)',gct:'접촉 시간 (초)',jumpHeight:'점프 높이 (cm)',watts:'출력 (W)',device:'기기',conditions:'측정 조건',metricType:'측정 구간'}).filter(([k])=>m[k]!=null).map(([k,v])=>v+' '+m[k]).join(' · ');
    const rx=l.prescription,planned=h.plan.kind==='custom'||Boolean(rx?.targetLoad);
    const targets=planned&&rx?['목표 '+rx.label,rx.targetLoad?'중량 '+targetLoadLabel(rx.targetLoad):'',rx.rpeMin!=null?'RPE '+String(rx.rpeLabel).replace(/^RPE\s*/i,''):''].filter(Boolean).join(' · '):'';
    return '<li><div><b>'+esc(exerciseById[l.exerciseId]?.nameKo)+'</b><small>'+l.setNo+'세트'+side+'</small>'+
      (targets?'<p class="w-log-target">'+esc(targets)+'</p>':'')+
      (details?'<p>'+(planned?'실제 ':'')+esc(details)+'</p>':'')+(perf?'<p>'+esc(perf)+'</p>':'')+(l.notes?'<p>'+esc(l.notes)+'</p>':'')+
      '</div><button class="w-btn w-mini" data-log="'+esc(l.id)+'" aria-label="'+esc(exerciseById[l.exerciseId]?.nameKo)+' '+l.setNo+'세트 수정">수정</button></li>';
  }).join(''):'<li>저장한 세트가 없습니다.</li>';
  modal(sessionName(h)+' · 세션 기록','<div class="w-dialog"><p class="w-muted">'+esc(dateTime(h.startAt))+' · '+statusText[h.status]+' · '+elapsed(h.actualDuration)+'</p>'+
    '<p>'+counts+' / '+h.steps.length+'세트 완료'+(h.sessionRpe!=null?' · 세션 RPE '+esc(h.sessionRpe):'')+'</p>'+
    wodResults+
    (h.readinessNotes?'<p class="w-note">훈련 전 · '+esc(h.readinessNotes)+'</p>':'')+(h.afterNotes?'<p class="w-note">훈련 후 · '+esc(h.afterNotes)+'</p>':'')+
    (h.userNotes?'<p>'+esc(h.userNotes)+'</p>':'')+(h.changes.length?'<details class="w-extra"><summary>세션 중 변경 '+h.changes.length+'건</summary>'+
      h.changes.map(c=>'<p>'+esc(c.from)+' → '+esc(c.to)+'</p>').join('')+'</details>':'')+
    (h.skipped.length?'<details class="w-extra"><summary>건너뛴 세트 '+h.skipped.length+'개</summary>'+h.skipped.map(sk=>{
      const p=h.steps.find(x=>JSON.stringify([x.occurrenceId,x.exerciseId,x.setNo])===sk.key);
      return '<p>'+esc(p?exerciseById[p.exerciseId].nameKo+' '+p.setNo+'세트':'세트')+(sk.reason?' · '+esc(sk.reason):'')+'</p>';
    }).join('')+'</details>':'')+
    '<ul class="w-logs">'+list+'</ul><div class="w-dialog-actions">'+btn('reopen','종료 되돌리기')+btn('edit','메모 수정')+btn('remove','기록 삭제','w-danger')+'</div></div>',d=>{
      d.querySelector('[data-op="edit"]').onclick=()=>editHistory(h,null,draw);
      d.querySelectorAll('[data-log]').forEach(el=>el.onclick=()=>editHistory(h,h.setLogs.find(l=>l.id===el.dataset.log),draw));
      d.querySelector('[data-op="remove"]').onclick=()=>confirmBox('이 세션을 삭제할까요?','이 세션에 저장한 모든 세트와 메모를 함께 삭제합니다.','삭제',()=>{deleteHistory(h.id);draw();});
      d.querySelector('[data-op="reopen"]').onclick=()=>confirmBox('세션을 다시 열까요?','완료를 되돌리고 일시정지 상태에서 이어갑니다.','다시 열기',()=>{reopenSession(h.id);ctx.navigate('workout');});
    });
}
function editHistory(h,log,draw){
  modal(log?'세트 기록 수정':'세션 메모 수정','<form class="w-dialog"><div class="w-fields">'+(log?
    numberField('reps','실제 횟수',log.reps,10000,1)+numberField('rpeActual','실제 RPE',log.rpeActual,10)+
    (['bodyweight','none'].includes(log.loadType)?'':numberField('loadValue','중량 ('+log.loadUnit+')',log.loadValue))+
    numberField('durationSec','실제 수행 시간 (초)',log.durationSec,86400):
    numberField('sessionRpe','세션 RPE',h.sessionRpe,10)+textField('afterNotes','훈련 후 컨디션',h.afterNotes,1500)+
    '<label class="w-field w-wide">메모<textarea name="userNotes" rows="3" maxlength="1500">'+esc(h.userNotes)+'</textarea></label>')+
    '</div><div class="w-dialog-actions"><button class="w-btn w-primary">변경 확인 및 저장</button></div></form>',d=>{
      d.querySelector('form').onsubmit=e=>{e.preventDefault();try{const data=Object.fromEntries(new FormData(e.target));
        if(log)data.logId=log.id;updateHistory(h.id,data);d.close();draw();notify('기록을 수정했습니다.');}catch(err){notify(err.message);}};
    });
}
export function renderHistory(root,ctx) {
  let group='',exercise='',rpe='';
  function draw(){
    const s=readStore(),list=s.history.filter(h=>!group || h.routineId===group);
    const groups=new Map([['A','GROUP A'],['B','GROUP B'],['C','GROUP C']]);
    for(const h of s.history)if(!groups.has(h.routineId))groups.set(h.routineId,sessionName(h));
    const ids=[...new Set(list.flatMap(h=>h.setLogs.map(l=>l.exerciseId)))].sort((a,b)=>exerciseById[a].nameKo.localeCompare(exerciseById[b].nameKo,'ko'));
    if(!ids.includes(exercise))exercise=ids[0]||'';
    const rpes=[...new Set(list.flatMap(h=>h.setLogs.filter(l=>l.exerciseId===exercise&&l.rpeActual!=null).map(l=>l.rpeActual)))].sort((a,b)=>a-b);
    if(!rpes.map(String).includes(rpe))rpe='';
    root.innerHTML='<section class="wt-page"><div class="w-heading"><div><span class="w-eyebrow">TRAINING LOG</span><h1>훈련 기록</h1></div></div>'+
      (storageWarning()?'<p role="alert" class="w-note">'+esc(storageWarning())+'</p>':'')+
      (s.history.length?'<div class="w-stats"><div><small>전체 세션</small><b>'+s.history.length+'<em>회</em></b></div><div><small>훈련 시간</small><b>'+Math.round(s.history.reduce((n,h)=>n+h.actualDuration,0)/60)+'<em>분</em></b></div><div><small>완료한 세트</small><b>'+s.history.reduce((n,h)=>n+doneCount(h),0)+'<em>세트</em></b></div></div>':'')+
      (s.history.length?'<div class="wt-card"><div class="w-between"><h2>세션 이력</h2><label class="w-inline-label">그룹<select data-group>'+[['','전체'],...groups].map(([v,l])=>opt(v,l,group)).join('')+'</select></label></div>'+
      '<div class="w-group-history">'+[...groups].map(([g,name])=>{
        const sessions=s.history.filter(h=>h.routineId===g);
        const last=sessions.find(h=>h.status!=='partial');
        return '<div><b>'+esc(name)+' · '+sessions.length+'회</b><small>'+esc(last?'최근 완료 '+dateText(last.endAt):'완료 기록 없음')+'</small></div>';
      }).join('')+'</div><div class="w-history-list">'+(list.length?list.map(h=>{
        const custom=h.plan.kind==='custom';
        const badge=custom?icon('layers',18):esc(h.routineId);
        const name=custom?esc(sessionName(h))+' · ':'';
        return '<button class="w-history-item" data-record="'+esc(h.id)+'"><b class="w-group g-'+(custom?'personal':esc(h.routineId))+'">'+badge+'</b><span><strong>'+name+esc(dateText(h.startAt))+'</strong><small>'+statusText[h.status]+' · '+elapsed(h.actualDuration)+' · '+doneCount(h)+' / '+h.steps.length+'세트</small></span>'+icon('chev',18)+'</button>';
      }).join(''):'<p class="w-note">이 그룹의 기록이 없습니다.</p>')+'</div></div>':
      '<article class="wt-card w-empty"><span class="w-empty-symbol">'+icon('history',34)+'</span><h2>아직 훈련 기록이 없습니다</h2><p>세션을 마치면 수행한 세트와 중량, RPE를 여기에서 확인할 수 있습니다.</p>'+btn('start','프로그램 선택 '+icon('arrow',16),'w-primary')+'</article>')+
      (ids.length?'<article class="wt-card"><h2>운동별 변화</h2><div class="w-fields">'+optField('trendExercise','운동',ids.map(id=>[id,exerciseById[id].nameKo]),exercise)+optField('trendRpe','같은 RPE 비교',[['','모든 RPE'],...rpes.map(v=>[v,'RPE '+v])],rpe)+'</div>'+trends(list,exercise,rpe)+'</article>':'')+
      '<article class="wt-card"><h3>기록 내보내기 및 복원</h3><p class="w-note">JSON에는 달력, 설정과 진행 중인 세션이 포함됩니다. CSV는 세트별 분석에 사용하세요.</p>'+backupButtons()+'</article></section>';
  }
  function click(e){const row=e.target.closest('[data-record]');if(row){const h=readStore().history.find(x=>x.id===row.dataset.record);if(h)historyDetail(h,draw,ctx);}
    if(e.target.closest('[data-op="start"]'))ctx.navigate('program');}
  function change(e){if(e.target.matches('[data-group]'))group=e.target.value;else if(e.target.name==='trendExercise'){exercise=e.target.value;rpe='';}else if(e.target.name==='trendRpe')rpe=e.target.value;else return;draw();}
  const off=files(root,draw);root.addEventListener('click',click);root.addEventListener('change',change);window.addEventListener('storage',draw);draw();
  return ()=>{off();root.removeEventListener('click',click);root.removeEventListener('change',change);window.removeEventListener('storage',draw);};
}
const toggles=[
  ['sound','타이머 소리','이 화면에서 타이머가 끝날 때 짧게 알립니다.'],
  ['vibration','타이머 진동','진동을 지원하는 기기에서 작동합니다.'],
  ['wakeLock','운동 중 화면 유지','브라우저와 절전 설정이 허용할 때 화면을 유지합니다.'],
  ['autoAdvance','자동으로 다음 세트','세트 완료와 휴식 종료 후 다음 세트로 이동합니다.'],
  ['reducedMotion','움직임 줄이기','운동 영상은 재생 버튼으로 시작합니다.']
];
function toggle(key,title,body,value){return '<label class="w-toggle"><span><b>'+esc(title)+'</b><small>'+esc(body)+'</small></span><input type="checkbox" name="'+key+'" '+(value?'checked':'')+'><i aria-hidden="true"></i></label>';}
export function renderSettings(root,ctx) {
  let offlineDispose;
  function draw(){
    if(typeof offlineDispose==='function')offlineDispose();
    const s=readStore(),p=s.prefs,prof=p.profile||{};
    let before=false;try{before=!!preImportBackup();}catch{/* storage status shown below */}
    root.innerHTML='<section class="wt-page"><div class="w-heading"><div><span class="w-eyebrow">PREFERENCES</span><h1>설정</h1></div></div>'+
      (storageWarning()?'<p role="alert" class="w-note">'+esc(storageWarning())+'</p>':'')+
      '<article class="wt-card"><h2>훈련 기본값</h2><div class="w-fields">'+
      optField('timeBudget','운동 가능 시간',[[40,'40분'],[50,'50분'],[60,'60분']],p.timeBudget)+optField('loadUnit','기록 중량 단위',[['kg','킬로그램 (kg)'],['lb','파운드 (lb)']],p.loadUnit)+
      optField('playbackSpeed','동작 영상 속도',[[.5,'0.5배속'],[1,'1배속'],[1.5,'1.5배속']],p.playbackSpeed)+
      optField('nameLanguage','우선 표시 운동명',[['ko','한국어'],['en','English']],p.nameLanguage||'ko')+
      optField('theme','화면 테마',[['light','라이트'],['dark','다크']],p.theme)+'</div></article>'+
      '<article class="wt-card"><h2>타이머 및 재생</h2>'+toggles.map(([k,t,b])=>toggle(k,t,b,p[k])).join('')+'</article>'+
      '<details class="wt-card w-extra"><summary>선수 프로필 및 장비</summary><form data-profile><div class="w-fields">'+
      optField('discipline','클라이밍 종목',[['','선택 안 함'],['boulder','볼더링'],['lead','리드'],['both','볼더링과 리드']],prof.discipline)+
      textField('level','현재 수준 / 등급',prof.level)+textField('frequency','클라이밍 빈도',prof.frequency)+textField('finger','손가락 근력 기록',prof.finger)+
      textField('limitations','무릎·엘보 상태 / 운동 제한',prof.limitations)+textField('equipment','사용 가능한 장비',p.equipmentAvailable)+'</div><div class="w-dialog-actions"><button class="w-btn">프로필 저장</button></div></form></details>'+
      '<article class="wt-card"><h2>오프라인 및 설치</h2><p class="w-note">iPhone Safari에서 공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택하세요. 최초 온라인 접속 후 기본 프로그램과 기록을 오프라인에서 사용할 수 있습니다.</p><div data-offline></div></article>'+
      '<article class="wt-card"><h2>개인 데이터</h2><p class="w-note">기록은 이 브라우저에 저장됩니다. iOS에서 사이트 데이터를 정리하기 전에 JSON 백업을 보관하세요.</p>'+backupButtons()+
      (before?'<div class="w-row">'+btn('previous','복원 직전 백업 다운로드')+'</div>':'')+
      (s.legacy?'<p class="w-note">이전 프로토타입의 중량과 선택 메모를 보존했습니다. 완료 날짜가 없는 체크 표시는 실제 세션으로 집계하지 않습니다.</p>':'')+
      '<div class="w-divider">'+btn('clear','기기 기록 및 설정 삭제','w-danger')+'</div></article></section>';
    offlineDispose=ctx.offlineSettings?.(root.querySelector('[data-offline]'));
  }
  function apply(){const p=readStore().prefs;document.documentElement.dataset.theme=p.theme;ctx.applyPrefs?.(p);}
  function onChange(e) {
    const el=e.target,k=el.name;
    if(!k||el.closest('[data-profile]'))return;
    const allowed=['timeBudget','loadUnit','playbackSpeed','nameLanguage','theme',...toggles.map(t=>t[0])];
    if(!allowed.includes(k))return;
    try{updatePrefs({[k]:el.type==='checkbox'?el.checked:['timeBudget','playbackSpeed'].includes(k)?Number(el.value):el.value});apply();notify('설정을 저장했습니다.');}catch(error){notify(error.message);}
  }
  function submit(e){if(!e.target.matches('[data-profile]'))return;e.preventDefault();
    try{const d=Object.fromEntries(new FormData(e.target)),equipment=String(d.equipment||'');delete d.equipment;
      updatePrefs({profile:d,equipmentAvailable:equipment});notify('프로필을 저장했습니다.');}catch(error){notify(error.message);}}
  function onClick(e){if(e.target.closest('[data-op="clear"]'))confirmBox('이 기기의 훈련 데이터를 삭제할까요?','달력, 개인 그룹, 운동 메모, 모든 세션, 즐겨찾기, 프로필과 복원 직전 백업을 지웁니다. 필요한 기록은 먼저 JSON으로 보관해 주세요.','모두 삭제',()=>{clearLocal();apply();draw();notify('기기 데이터를 삭제했습니다.');});}
  const off=files(root,()=>{apply();draw();});root.addEventListener('change',onChange);root.addEventListener('submit',submit);root.addEventListener('click',onClick);draw();
  return ()=>{if(typeof offlineDispose==='function')offlineDispose();off();root.removeEventListener('change',onChange);root.removeEventListener('submit',submit);root.removeEventListener('click',onClick);};
}
