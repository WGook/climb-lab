import test,{beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan,recommend } from '../src/domain.js';
import {
  beginSession,readStore,stepDone,stepKey,doneCount,logSet,controlTimer,elapsedMs,toggleSession,moveTo,finishSession,
  reopenSession,rawBackup,exportCsv,importBackup,preImportBackup,updatePrefs,toggleFavorite,markViewed,clearLocal,
  storageWarning,updateHistory,replaceBlock,saveDraft,skipCurrent,saveExerciseNote,saveIntensityLevel
} from '../src/athlete.js';
import {intensityGuide} from '../src/data/intensity.js';
const mem=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},configurable:true});
beforeEach(()=>{clearLocal();mem.clear();});
const active=()=>readStore().active;
const start=(g='A',options={},at=10_000)=>beginSession(buildPlan(g,options),{},at);
function select(a,id,setNo=1){const pos=a.steps.findIndex(p=>p.exerciseId===id&&p.setNo===setNo);assert.ok(pos>=0);moveTo(a.id,pos,30_000);return active().steps[pos];}
function record(a,p,data={},at=40_000){return logSet(a.id,stepKey(p),data,at);}
test('personal intensity rows keep independent loads and ranges through backup, merge and reset',()=>{
  const plan=start('B').plan;
  const old=JSON.parse(rawBackup());delete old.intensityOverrides;
  const load={type:'external',value:0,unit:'kg'};
  saveIntensityLevel('tgu','light',{amount:[2,3],effort:[4,4.5],sets:[1,1],targetLoad:load});
  const first=rawBackup();
  assert.throws(()=>saveIntensityLevel('tgu','light',{},null),/다른 화면/);
  assert.equal(rawBackup(),first);
  assert.deepEqual(readStore().intensityOverrides,{'tgu/light':{amount:[2,3],effort:[4,4.5],targetLoad:load}});
  clearLocal();importBackup(first);
  assert.deepEqual(intensityGuide('tgu',readStore().intensityOverrides).levels[0].targetLoad,load);
  saveIntensityLevel('tgu','light',{targetLoad:{type:'bodyweight',value:null,unit:'lb'}});
  saveIntensityLevel('tgu','standard',{amount:[4,5]});
  saveIntensityLevel('bike','cardio',{amount:[10.5,15]});
  importBackup(first);importBackup(JSON.stringify(old));
  assert.equal(readStore().intensityOverrides['tgu/light'].targetLoad.type,'bodyweight');
  assert.deepEqual(readStore().intensityOverrides['tgu/standard'].amount,[4,5]);
  assert.deepEqual(readStore().active.plan,plan);
  saveIntensityLevel('tgu','light',{});
  assert.equal(readStore().intensityOverrides['tgu/light'],undefined);
  assert.deepEqual(intensityGuide('tgu',readStore().intensityOverrides).levels[0],intensityGuide('tgu').levels[0]);
  const raw=rawBackup();
  for(const [key,value] of [['skip/light',{}],['pogo/light',{}],['pull/heavy',{amount:[6,3]}],
    ['tgu/light',{sets:[0,1]}],['bike/cardio',{effort:[5.5,11]}],['pull/heavy',{amount:[4.5,6]}],
    ['warm/warmup',{targetLoad:{type:'assisted',unit:'kg',value:null}}],['tgu/light',{label:'invalid'}]]){
    const invalid=JSON.parse(raw);invalid.intensityOverrides[key]=value;
    assert.throws(()=>importBackup(JSON.stringify(invalid)));assert.equal(rawBackup(),raw);
  }
});
test('timestamps survive reload, pause, rest extensions and idle background intervals',()=>{
  const a=start(),p=select(a,'pull');
  controlTimer(a.id,'work','start',0,30_000);
  toggleSession(a.id,35_000);toggleSession(a.id,55_000);
  assert.equal(elapsedMs(active().workClock,70_000),20_000);
  record(a,p,{loadType:'added',loadValue:0,reps:4,rpeActual:7.5},70_000);
  assert.equal(active().setLogs[0].durationSec,20);
  assert.equal(elapsedMs(active().rest.clock,170_000),100_000);
  controlTimer(a.id,'rest','extend',30,170_000);
  assert.equal(active().rest.target,p.restAfterSec+30);
  toggleSession(a.id,175_000);toggleSession(a.id,195_000);
  controlTimer(a.id,'rest','skip',0,200_000);
  const l=active().setLogs[0];assert.equal(l.restActualSec,110);assert.equal(l.loadValue,0);assert.equal(l.loadType,'added');
  const h=finishSession(a.id,{},210_000);assert.equal(h.actualDuration,160);assert.equal(h.status,'partial');
  assert.equal(recommend(readStore().history),'A');
  assert.equal(finishSession(a.id,{},215_000).id,a.id);assert.equal(readStore().history.length,1);
});
test('sided logging rejects double counting, preserves unloaded, assisted and decimal values',()=>{
  const a=start(),p=select(a,'bottom');
  record(a,p,{side:'left',loadType:'external',loadValue:'0',rpeActual:'5.5'});
  assert.equal(stepDone(active(),p),false);
  assert.throws(()=>record(a,p,{side:'both'}));
  assert.throws(()=>record(a,p,{side:'left'}));
  record(a,p,{side:'right',loadType:'bodyweight'});assert.equal(stepDone(active(),p),true);
  assert.equal(active().setLogs[1].loadValue,null);assert.equal(doneCount(active()),1);
  const pull=select(a,'pull');assert.throws(()=>record(a,pull,{loadType:'assisted'}));
  assert.throws(()=>record(a,pull,{rpeActual:11}));assert.throws(()=>record(a,pull,{reps:2.2}));
  record(a,pull,{loadType:'assisted',loadValue:3.5,reps:4});assert.equal(active().setLogs.at(-1).loadValue,3.5);
});
test('rest and work clocks are mutually exclusive; partial draft and skip persist across navigation',()=>{
  const a=start();const p=select(a,'halo');saveDraft(a.id,stepKey(p),{notes:'첫 세트',rpeActual:'4.5'});
  controlTimer(a.id,'work','start',0,40_000);controlTimer(a.id,'rest','start',30,60_000);
  assert.equal(active().workClock.elapsed,20_000);assert.equal(active().workClock.start,null);
  controlTimer(a.id,'work','start',0,70_000);assert.equal(active().rest.shown,false);
  skipCurrent(a.id,'기구 점유 중',80_000);
  assert.equal(active().drafts[stepKey(p)].notes,'첫 세트');assert.equal(active().skipped[0].reason,'기구 점유 중');
});
test('mid-session swaps retain old logs, update prescription and recompute timeline',()=>{
  const a=start('B'),sw=select(a,'swing');
  record(a,sw,{reps:8});const plan=buildPlan('B',{choices:{'b-power':'clean'},gates:{clean:true}});
  replaceBlock(a.id,plan,'b-power',80_000);
  const u=active();assert.equal(u.setLogs[0].exerciseId,'swing');
  assert.equal(u.steps[u.cursor].exerciseId,'clean');assert.equal(u.steps[u.cursor].setNo,2);
  assert.equal(u.steps.filter(s=>s.blockId==='b-power').length,4);
  assert.equal(u.plan.plannedMinutes,u.plan.blocks.at(-1).endMin);
  assert.equal(u.plannedDuration,u.plan.plannedMinutes*60);assert.equal(u.changes[0].from,'swing');assert.equal(u.changes[0].to,'clean');
  assert.doesNotThrow(()=>importBackup(rawBackup()));
});
test('all three completed groups rotate, short sessions count as adjusted and early sessions stay partial',()=>{
  for(const [g,next] of [['A','B'],['B','C'],['C','A']]){
    const a=start(g,{budget:40});
    for(let i=0;i<a.steps.length;i++){moveTo(a.id,i);record(a,a.steps[i],{});}
    finishSession(a.id,{});assert.equal(readStore().history[0].status,'adjusted');assert.equal(recommend(readStore().history),next);
  }
  const h=readStore().history[0];reopenSession(h.id);assert.equal(active().id,h.id);assert.equal(active().clock.start,null);
  assert.equal(readStore().history.length,2);finishSession(h.id,{userNotes:'검토'});assert.equal(readStore().history.length,3);
});
test('backup validates nested schema, de-duplicates, preserves running session and snapshots previous state',()=>{
  const a=start('B');const p=select(a,'fore');record(a,p,{side:'both',durationSec:20,notes:'=FORMULA',rpeActual:5.5});finishSession(a.id,{},80_000);
  updatePrefs({timeBudget:50,readiness:['무릎 불편']});toggleFavorite('tgu');markViewed('tgu');
  const raw=rawBackup(),bad=JSON.parse(raw);bad.history[0].steps[0].exerciseId='unknown';
  assert.throws(()=>importBackup(JSON.stringify(bad)));assert.equal(rawBackup(),raw);
  clearLocal();const ongoing=start('A');assert.equal(importBackup(raw),1);assert.equal(active().id,ongoing.id);assert.ok(preImportBackup());
  assert.equal(importBackup(raw),0);assert.equal(readStore().prefs.timeBudget,50);assert.deepEqual(readStore().favorites,['tgu']);
  assert.match(exportCsv(),/"'=FORMULA"/);
  const log=readStore().history[0].setLogs[0];updateHistory(a.id,{logId:log.id,rpeActual:6,durationSec:24});
  assert.equal(readStore().history[0].setLogs[0].durationSec,24);
});
test('legacy snapshots preserve visible notes and choices without inventing sessions; corrupt input is recoverable',()=>{
  const earlier={weights:{pull:'보조 2 kg'},chosen:{A1:'halo'},done:{A1:true}};
  localStorage.setItem('climblab-v1',JSON.stringify(earlier));
  assert.equal(readStore().legacy.weights.pull,'보조 2 kg');assert.equal(readStore().history.length,0);
  updatePrefs({timeBudget:50});assert.deepEqual(JSON.parse(rawBackup()).legacy,earlier);
  const valid=rawBackup();localStorage.setItem('climblab-athlete-v2','BROKEN');
  assert.equal(readStore().history.length,0);assert.ok(storageWarning());assert.throws(()=>updatePrefs({timeBudget:40}));assert.equal(rawBackup(),'BROKEN');
  importBackup(valid);assert.equal(preImportBackup(),'BROKEN');assert.equal(readStore().prefs.timeBudget,50);
});
test('substitution after logging a later circuit set yields unique steps',()=>{
  const a=start('A'),p=select(a,'reverse',2);
  record(a,p,{reps:12});
  const choices={'a-accessory':'wrist'};
  const requested=buildPlan('A',{choices});
  replaceBlock(a.id,requested,'a-accessory');
  const keys=active().steps.map(stepKey);assert.equal(new Set(keys).size,keys.length);assert.equal(doneCount(active()),1);
});

test('exercise notes and optional reference URLs migrate, round-trip, merge by exercise and clear independently',()=>{
  const legacy=readStore();delete legacy.exerciseNotes;
  importBackup(JSON.stringify(legacy));
  saveExerciseNote('halo','  숨을 길게  ','https://videos.example.edu/watch?clip=1&t=5');
  saveExerciseNote('rdl','바를 몸에 가깝게','');
  const backup=rawBackup();clearLocal();importBackup(backup);
  assert.deepEqual(readStore().exerciseNotes.halo,{note:'숨을 길게',url:'https://videos.example.edu/watch?clip=1&t=5'});
  saveExerciseNote('halo','새 메모','');
  importBackup(backup);importBackup(JSON.stringify(legacy));
  assert.equal(readStore().exerciseNotes.halo.note,'새 메모');
  assert.equal(readStore().exerciseNotes.halo.url,'');
  saveExerciseNote('halo','','');
  assert.equal(readStore().exerciseNotes.halo,undefined);
  assert.ok(readStore().exerciseNotes.rdl);
});
test('invalid reference URLs are rejected on both save and backup import without modifying existing notes',()=>{
  saveExerciseNote('pogo','촬영본 찾기','https://coach.example.org/pogo');
  const original=rawBackup();
  for(const bad of ['javascript:alert(1)','data:text/plain,sample','ftp://example.org/a','https://user:pass@example.org/video']){
    assert.throws(()=>saveExerciseNote('pogo','',bad));
    const incoming=JSON.parse(original);incoming.exerciseNotes.pogo.url=bad;
    assert.throws(()=>importBackup(JSON.stringify(incoming)));
    assert.equal(rawBackup(),original);
  }
  assert.throws(()=>saveExerciseNote('__proto__','', 'https://example.org'));
});
