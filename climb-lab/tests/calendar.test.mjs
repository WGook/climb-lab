import test,{beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {localDay,dateOf,monthDays,moveMonth,calendarDays} from '../src/calendar-domain.js';
import {buildPlan,recommend} from '../src/domain.js';
import {buildCustomPlan} from '../src/custom-domain.js';
import {readStore,saveCalendarEntry,deleteCalendarEntry,linkCalendarSession,beginSession,finishSession,reopenSession,deleteHistory,
  stepKey,logSet,rawBackup,importBackup,clearLocal,saveCustomGroup,deleteCustomGroup} from '../src/athlete.js';
const mem=new Map();
beforeEach(()=>{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}});
  clearLocal();mem.clear();
});
const at=new Date(2026,10,26,19).getTime(),today=localDay(at),yesterday='2026-11-25',tomorrow='2026-11-27';
const input=(patch={})=>({date:today,status:'planned',routineId:'A',title:'그룹 A',exerciseIds:['pull'],notes:'',...patch});
const add=patch=>saveCalendarEntry(input(patch),at);
const start=(entry,plan=buildPlan('A'))=>beginSession(plan,{calendarEntryId:entry.id,calendarRevision:entry.revision},at);
test('월 경계, 윤년, 현지 자정과 날짜 검증',()=>{
  assert.equal(moveMonth('2024-01-31',1),'2024-02-29');
  assert.equal(moveMonth('2026-01-31',-1),'2025-12-31');
  assert.equal(moveMonth('2026-03-31',-1),'2026-02-28');
  assert.equal(localDay(new Date(2026,10,26,0,1)),today);
  assert.equal(monthDays('2024-02-29').filter(Boolean).length,29);
  assert.equal(monthDays('2026-11-26')[0],'2026-11-01');
  for(const invalid of ['2025-02-29','2026-00-04','2026-12-00','2026-11-31','12/2/2026',null])assert.equal(dateOf(invalid),null);
});
test('직접 입력한 과거 기록과 미래 계획의 생성, 변경, 삭제와 동시 수정 보호',()=>{
  const past=add({date:yesterday,status:'done',routineId:null,title:'저녁 볼더링'});
  const future=add({date:tomorrow});
  assert.throws(()=>add({date:tomorrow,status:'done'}));
  assert.throws(()=>add({exerciseIds:['missing']}));
  assert.throws(()=>start(future));
  const edited=saveCalendarEntry({...future,date:today,notes:'이동'},at);
  assert.throws(()=>saveCalendarEntry({...future,notes:'충돌'},at));
  assert.throws(()=>deleteCalendarEntry(edited.id,future.revision));
  assert.equal(readStore().history.length,0);
  assert.equal(recommend(readStore().history),'A');
  assert.equal(calendarDays(readStore()).get(yesterday)[0].entry.id,past.id);
  deleteCalendarEntry(edited.id,edited.revision);
  assert.equal(readStore().calendarEntries.length,1);
});
test('일정 시작, 세트 기록, 종료 및 되돌리기에서 날짜 중복 없이 수행 내역 보존',()=>{
  const other=add({status:'done',title:'오전 산책',routineId:null,exerciseIds:[]});
  const planned=add();
  const a=start(planned);
  assert.throws(()=>start(planned));
  assert.throws(()=>deleteCalendarEntry(planned.id,planned.revision));
  assert.equal(calendarDays(readStore()).get(today).length,2);
  const step=a.steps[0];logSet(a.id,stepKey(step),{durationSec:60},at);
  finishSession(a.id,{},at+60000);
  const row=calendarDays(readStore()).get(today).find(i=>i.session);
  assert.equal(row.entry.id,planned.id);
  assert.equal(row.session.status,'partial');
  assert.deepEqual(row.session.setLogs.map(l=>l.exerciseId),['bike']);
  assert.throws(()=>start(planned));
  reopenSession(a.id);
  assert.equal(calendarDays(readStore()).get(today)[0].kind,'active');
  finishSession(a.id,{},at+90000);deleteHistory(a.id);
  assert.deepEqual(calendarDays(readStore()).get(today).map(i=>i.entry.id),[other.id,planned.id]);
});
test('다른 날 시작한 계획은 원래 날짜와 실제 수행일 양쪽에서 추적',()=>{
  const entry=add({date:yesterday});
  const a=start(entry);finishSession(a.id,{},at+1000);
  const days=calendarDays(readStore());
  assert.equal(days.get(yesterday)[0].linked.id,a.id);
  assert.equal(days.get(today)[0].entry.date,yesterday);
  const b=beginSession(buildPlan('B'),{},at);finishSession(b.id,{},at+1000);
  assert.equal(calendarDays(readStore()).get(today).length,2);
});
test('개인 그룹을 수정하거나 삭제해도 예약 당시의 훈련을 시작',()=>{
  const group=saveCustomGroup({name:'손목 보강',blocks:[{id:'wrist',mode:'reps',rounds:1,restSec:45,
    exercises:[{exerciseId:'reverse',countType:'rep',reps:12,sideMode:'bilateral',rpe:5}]}]});
  const entry=add({routineId:group.id,title:group.name,exerciseIds:['reverse']});
  saveCustomGroup({...group,name:'새 그룹 이름'});deleteCustomGroup(group.id);
  const changed=saveCalendarEntry({...entry,notes:'손목 확인'},at);
  assert.equal(changed.groupSnapshot.name,'손목 보강');
  assert.equal(start(changed,buildCustomPlan(changed.groupSnapshot)).steps[0].repMin,12);
});
test('달력과 연결된 수행 기록의 JSON 왕복, 중복 복원과 잘못된 데이터 보호, 이전 v2 읽기',()=>{
  const entry=add();const a=start(entry);finishSession(a.id,{},at+5000);
  const backup=rawBackup();
  clearLocal();assert.equal(importBackup(backup),1);assert.equal(importBackup(backup),0);
  assert.equal(readStore().calendarEntries.length,1);
  assert.equal(calendarDays(readStore()).get(today)[0].entry.id,entry.id);
  const old=JSON.parse(backup);delete old.calendarEntries;delete old.history[0].calendarEntryId;delete old.history[0].calendarDay;
  clearLocal();importBackup(JSON.stringify(old));
  assert.equal(calendarDays(readStore()).get(today)[0].session.id,a.id);
  const malformed=JSON.parse(backup);malformed.calendarEntries[0].date='2026-02-30';
  const before=rawBackup();assert.throws(()=>importBackup(JSON.stringify(malformed)));assert.equal(rawBackup(),before);
});

test('일반 경로에서 시작한 세션을 같은 날짜·그룹의 계획에 한 번 연결',()=>{
  const a=beginSession(buildPlan('A'),{},at);finishSession(a.id,{},at+70000);
  const b=add({routineId:'B'}),early=add({date:yesterday});
  assert.throws(()=>linkCalendarSession(b.id,b.revision,a.id));
  assert.throws(()=>linkCalendarSession(early.id,early.revision,a.id));
  const entry=add();linkCalendarSession(entry.id,entry.revision,a.id);
  assert.equal(calendarDays(readStore()).get(today)[0].entry.id,entry.id);
  assert.throws(()=>linkCalendarSession(entry.id,entry.revision,a.id));
});
