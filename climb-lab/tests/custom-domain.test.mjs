import test,{beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {buildCustomPlan,validateCustomGroup} from '../src/custom-domain.js';
import {buildPlan,sequence,recommend} from '../src/domain.js';
import {applyProgramLoads} from '../src/planning.js';
import {programLoadKey} from '../src/load-targets.js';
import {
  beginSession,clearLocal,controlWod,deleteCustomGroup,elapsedMs,exportCsv,finishSession,importBackup,
  logSet,moveTo,rawBackup,readStore,saveCustomGroup,stepKey,toggleSession,updatePrefs
} from '../src/athlete.js';

const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)
}});
beforeEach(()=>{memory.clear();clearLocal();});

const rx=(exerciseId,overrides={})=>({
  exerciseId,countType:'rep',reps:8,durationSec:null,sideMode:'bilateral',rpe:null,targetLoad:null,...overrides
});
const ex=(type,value,unit='kg')=>({type,value,unit});
const block=(id,mode,rounds,exercises,restSec=0,timeCapSec=null)=>({id,mode,rounds,restSec,timeCapSec,exercises});
const template=()=>({
  id:'custom-home',name:'조용한 훈련',blocks:[
    block('main','reps',2,[rx('pull',{targetLoad:ex('added',2.5)})],90),
    block('hold','time',1,[rx('hollow',{countType:'time',reps:null,durationSec:25,targetLoad:ex('bodyweight',null)})]),
    block('pair','superset',2,[rx('tib',{rpe:6.5}),rx('calf',{targetLoad:ex('external',0)})],60),
    block('finish','wod',2,[rx('pallof',{sideMode:'perSide'}),rx('march',{countType:'time',durationSec:15})],10,45)
  ]
});
const active=()=>readStore().active;
function jump(session,id,set=1){
  const index=session.steps.findIndex(p=>p.exerciseId===id&&p.setNo===set);
  moveTo(session.id,index,2000);
  return session.steps[index];
}

test('mixed blocks compile honest independent targets, stable occurrences, and rest between rounds',()=>{
  const group=template(),plan=buildCustomPlan(group),steps=sequence(plan);
  assert.equal(plan.kind,'custom');assert.equal(plan.name,group.name);
  assert.equal(plan.blocks[3].timeCapSec,45);
  assert.deepEqual(steps.filter(p=>p.blockId==='pair').map(p=>[p.exerciseId,p.restAfterSec]),[['tib',0],['calf',60],['tib',0],['calf',0]]);
  assert.deepEqual(steps.filter(p=>p.blockId==='finish').map(p=>p.exerciseId),['pallof','march','pallof','march']);
  assert.equal(steps[0].targetLoad.value,2.5);assert.equal(steps[0].rpeMin,null);
  assert.equal(steps[2].durationSec,25);assert.equal(steps[2].targetLoad.type,'bodyweight');
  assert.equal(steps[3].rpeMin,6.5);assert.equal(steps[4].targetLoad.value,0);
  group.blocks[0].exercises[0].targetLoad.value=100;assert.equal(steps[0].targetLoad.value,2.5);
  assert.equal(new Set(steps.map(stepKey)).size,steps.length);
});

test('invalid conditional, malformed dose, negative load and oversized sequences are rejected',()=>{
  const group=template(),p=group.blocks[0].exercises[0];
  p.exerciseId='clean';assert.throws(()=>saveCustomGroup(group));p.safetyAcknowledged=true;
  assert.doesNotThrow(()=>validateCustomGroup(group));
  p.targetLoad.value=-1;assert.throws(()=>validateCustomGroup(group));p.targetLoad=ex('added',0,'lb');
  p.rpe=11;assert.throws(()=>validateCustomGroup(group));p.rpe=7;
  p.reps=0;assert.throws(()=>validateCustomGroup(group));p.reps=4;
  group.blocks[1].id='main';assert.throws(()=>validateCustomGroup(group));group.blocks[1].id='hold';
  group.blocks[2].exercises.pop();assert.throws(()=>validateCustomGroup(group));group.blocks[2].mode='circuit';
  group.blocks[0].exercises=Array.from({length:49},()=>rx('dip'));group.blocks[0].rounds=100;
  assert.throws(()=>saveCustomGroup(group));assert.equal(readStore().customGroups.length,0);
});

test('custom edits and deletion preserve session snapshots, actual unit and CSV history, including after backup restore',()=>{
  const first=saveCustomGroup(template());assert.equal(first.revision,1);
  const s=beginSession(buildCustomPlan(first),{},1000);
  logSet(s.id,stepKey(s.steps[0]),{loadType:'added',loadValue:5,loadUnit:'lb',reps:3,rpeActual:8},2000);
  const revised=saveCustomGroup({...first,name:'다음 달 그룹'});
  assert.equal(revised.revision,2);assert.throws(()=>saveCustomGroup(first));
  deleteCustomGroup(first.id);assert.equal(readStore().customGroups.length,0);
  assert.equal(active().plan.name,'조용한 훈련');
  const h=finishSession(s.id,{},4000);assert.equal(h.status,'partial');assert.equal(recommend([h]),'A');
  const backup=rawBackup();clearLocal();importBackup(backup);const log=readStore().history[0].setLogs[0];
  assert.equal(log.rpeActual,8);assert.equal(log.loadValue,5);assert.equal(log.loadUnit,'lb');
  assert.equal(log.prescription.targetLoad.value,2.5);assert.equal(log.prescription.targetLoad.unit,'kg');
  assert.match(exportCsv(),/조용한 훈련/);assert.match(exportCsv(),/"added","2.5","kg"/);
});

test('optional v2 migration and merge preserve local group revisions, old history and running plans',()=>{
  const first=saveCustomGroup(template()),backup=rawBackup();
  const old=JSON.parse(backup);delete old.customGroups;
  clearLocal();importBackup(JSON.stringify(old));assert.deepEqual(readStore().customGroups,[]);
  importBackup(backup);saveCustomGroup({...first,name:'기기 편집본'});
  saveCustomGroup({...template(),id:'custom-other'});const before=readStore().customGroups;
  importBackup(backup);assert.deepEqual(readStore().customGroups,before);
  const bad=JSON.parse(backup);bad.customGroups[0].blocks[0].exercises[0].targetLoad.unit='oz';
  assert.throws(()=>importBackup(JSON.stringify(bad)));assert.deepEqual(readStore().customGroups,before);
});

test('For Time clock pauses with the session, survives reload, excludes other blocks, and cap alone never completes a set',()=>{
  const s=beginSession(buildCustomPlan(template()),{},1000);
  const p=jump(s,'pallof');controlWod(s.id,'finish','start',3000);
  toggleSession(s.id,8000);toggleSession(s.id,12000);
  assert.equal(elapsedMs(active().wodClocks.finish.clock,13000),6000);
  const saved=rawBackup();clearLocal();importBackup(saved);
  assert.equal(elapsedMs(active().wodClocks.finish.clock,70000),63000);
  assert.equal(active().setLogs.length,0);assert.equal(active().wodClocks.finish.finishedAt,null);
  moveTo(s.id,0,75000);assert.equal(elapsedMs(active().wodClocks.finish.clock,90000),68000);
  const first=s.steps.findIndex(st=>stepKey(st)===stepKey(p));moveTo(s.id,first,100000);
  controlWod(s.id,'finish','start',101000);
  for(let i=first;i<s.steps.length;i++){
    moveTo(s.id,i,102000+i*100);logSet(s.id,stepKey(s.steps[i]),{},102050+i*100);
  }
  const timer=active().wodClocks.finish;
  assert.equal(timer.clock.start,null);assert.equal(timer.finishedAt,102050+(s.steps.length-1)*100);
  assert.throws(()=>controlWod(s.id,'finish','start',110000));
  const h=finishSession(s.id,{},112000);assert.equal(h.wodClocks.finish.finishedAt,timer.finishedAt);
  assert.equal(h.status,'partial');assert.doesNotThrow(()=>importBackup(rawBackup()));
});

test('manual WOD finish pauses time and leaves incomplete rounds available to resume',()=>{
  const s=beginSession(buildCustomPlan(template()),{},1000);jump(s,'pallof');
  controlWod(s.id,'finish','start',5000);controlWod(s.id,'finish','finish',15000);
  assert.equal(active().setLogs.length,0);assert.equal(active().wodClocks.finish.clock.elapsed,10000);
  controlWod(s.id,'finish','start',20000);assert.equal(active().wodClocks.finish.finishedAt,null);
  controlWod(s.id,'finish','pause',22500);assert.equal(active().wodClocks.finish.clock.elapsed,12500);
});

test('a catalog alternative can be saved, run, and restored; completed personal sessions preserve the starter rotation',()=>{
  const next=saveCustomGroup({id:'custom-assisted',name:'보조 훈련',blocks:[
    block('main','reps',1,[rx('assistpull',{targetLoad:ex('assisted',7.5)})])
  ]});
  assert.throws(()=>saveCustomGroup({...next,revision:undefined,name:'충돌'}));
  const s=beginSession(buildCustomPlan(next),{},1000);
  logSet(s.id,stepKey(s.steps[0]),{loadType:'assisted',loadValue:5,rpeActual:6},2000);
  const h=finishSession(s.id,{},3000);
  assert.equal(h.status,'completed');
  assert.equal(recommend([h,{routineId:'B',status:'completed',endAt:500}]),'C');
  const backup=rawBackup();clearLocal();importBackup(backup);
  assert.equal(readStore().history[0].steps[0].exerciseId,'assistpull');
  assert.throws(()=>validateCustomGroup({...next,blocks:[block('empty','reps',1,[rx('skip')])]}));
});

test('corrupt custom snapshots cannot replace active data or change a planned weight during restore',()=>{
  beginSession(buildCustomPlan(saveCustomGroup(template())),{},1000);
  const saved=rawBackup();
  for(const corrupt of [
    a=>{a.plan.blocks[0].rounds=-3;},
    a=>{a.plan.blocks[0].prescriptions[0].sets=0;},
    a=>{a.steps[0].targetLoad.value=200;},
    a=>{a.steps.reverse();}
  ]){
    const bad=JSON.parse(saved);corrupt(bad.active);
    assert.throws(()=>importBackup(JSON.stringify(bad)));assert.equal(rawBackup(),saved);
  }
});

test('starter load targets are per occurrence and choice, allow zero, and survive import of an older backup',()=>{
  const baseline=rawBackup();
  const initial=buildPlan('A'),pull=initial.blocks.find(b=>b.id==='a-pull').prescriptions[0];
  const programLoads={[programLoadKey(pull)]:ex('added',0,'lb')};
  updatePrefs({programLoads});
  const alternate=applyProgramLoads(buildPlan('A',{choices:{'a-pull':'row'}}),readStore().prefs);
  assert.equal(alternate.blocks.find(b=>b.id==='a-pull').prescriptions[0].targetLoad,undefined);
  importBackup(baseline);
  assert.deepEqual(readStore().prefs.programLoads,programLoads);
  const p=sequence(applyProgramLoads(buildPlan('A'),readStore().prefs)).find(s=>s.exerciseId==='pull');
  assert.deepEqual(p.targetLoad,ex('added',0,'lb'));assert.equal(p.rpeMin,pull.rpeMin);
  assert.equal(pull.targetLoad,undefined);
});
