import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlan, sequence, recommend, readinessAdvice, searchExercises, validateDomain,
  requiredIds, exercises, exerciseById, gateMessages, routines
} from '../src/domain.js';

const getBlock=(p,id)=>p.blocks.find(b=>b.id===id);
const prescription=(plan,block)=>getBlock(plan,block).prescriptions[0];
const exerciseIds=plan=>plan.blocks.flatMap(b=>b.prescriptions.map(p=>p.exerciseId));

test('49 unique core IDs, 48 individual exercises and one warmup complex; all links are valid',()=>{
  assert.deepEqual(validateDomain(),[]);
  assert.equal(exercises.length,49);
  assert.deepEqual(new Set(exercises.map(e=>e.id)),new Set(requiredIds));
  assert.equal(exercises.filter(e=>e.kind==='exercise').length,48);
  assert.equal(exercises.filter(e=>e.kind==='warmup-complex').length,1);
  assert.equal(exerciseById.skip,undefined);
  for(const e of Object.values(exerciseById)) {
    assert.ok(e.cues.length>=3 && e.cues.length<=8,e.id);
    assert.ok(e.nameKo && e.nameEn);
    for(const id of e.alternativeIds) assert.ok(exerciseById[id],e.id+' → '+id);
  }
});

test('session budgets are contiguous and same-minute paired exercises consume a single block',()=>{
  for(const id of ['A','B','C']) {
    for(const budget of [40,50,60]) {
      const p=buildPlan(id,{budget});
      assert.equal(p.plannedMinutes,Math.min(routines[id].targetMinutes,budget));
      let last=0;
      for(const b of p.blocks) {
        assert.equal(b.startMin,last);
        assert.ok(b.endMin>b.startMin);
        last=b.endMin;
      }
      assert.equal(last,p.plannedMinutes);
      assert.equal(new Set(p.blocks.flatMap(b=>b.prescriptions.map(r=>r.occurrenceId))).size,p.blocks.flatMap(b=>b.prescriptions).length);
    }
  }
  const c=buildPlan('C');
  assert.deepEqual(getBlock(c,'c-core').prescriptions.map(p=>p.exerciseId),['back','side','crunch']);
  assert.equal(getBlock(c,'c-core').endMin-getBlock(c,'c-core').startMin,8);
});
test('group-specific prescriptions preserve direction, repeated cycle occurrences and count units',()=>{
  const a=buildPlan('A'),b=buildPlan('B'),c=buildPlan('C');
  assert.deepEqual([prescription(a,'a-halo').sets,prescription(a,'a-halo').repMin],[2,6]);
  assert.deepEqual([prescription(b,'b-halo').sets,prescription(b,'b-halo').repMin],[1,8]);
  assert.equal(prescription(b,'b-halo').sideMode,'perDirection');
  assert.equal(prescription(a,'a-bike').durationSec,240);
  assert.equal(prescription(c,'c-warm').durationSec,300);
  assert.equal(prescription(c,'c-cardio').durationSec,900);
  assert.notEqual(prescription(c,'c-cardio').occurrenceId,prescription(c,'c-warm').occurrenceId);
  assert.equal(prescription(c,'c-tantrum').sideMode,'alternatingTotal');
  assert.equal(prescription(b,'b-ankle').durationMaxSec,30);
  assert.equal(prescription(b,'b-ankle').sideMode,'perSide');
});
test('readiness and safety gates select conservative defaults; acknowledgment enables alternatives',()=>{
  const b=buildPlan('B');
  assert.equal(getBlock(b,'b-reactive').selectedOptionId,'skip');
  assert.deepEqual([prescription(b,'b-reactive').durationSec,prescription(b,'b-reactive').rpeMin],[300,3]);
  for(const [group,block,choice,fallback] of [
    ['B','b-reactive','pogo','skip'],['B','b-reactive','seatedjump','skip'],
    ['B','b-power','clean','swing'],['C','c-knee','boxsq','legext']]){
    const choices={[block]:choice};
    const gates={[choice]:true};
    assert.ok(gateMessages[choice]);
    assert.equal(getBlock(buildPlan(group,{choices}),block).selectedOptionId,fallback);
    assert.equal(getBlock(buildPlan(group,{choices,gates}),block).selectedOptionId,choice);
    assert.equal(getBlock(buildPlan(group,{choices,gates,readiness:['무릎 불편']}),block).selectedOptionId,fallback);
  }
  const p=buildPlan('A',{readiness:['무릎 불편','전완·이두 피로']});
  assert.ok(!exerciseIds(p).includes('roll') && !exerciseIds(p).includes('reverse'));
  assert.equal(prescription(buildPlan('B',{readiness:['무릎 불편']}),'b-stability').exerciseId,'half');
  assert.ok(readinessAdvice(['수면 부족·전신 피로']).some(x=>x.includes('쉬어')));
});
test('a replacement stays in its slot, paired forearm rotations exchange together, snapshots remain independent',()=>{
  const base=buildPlan('A');
  const replacement=buildPlan('A',{choices:{'a-pull':'row','a-accessory':'wrist'}});
  assert.equal(prescription(replacement,'a-pull').exerciseId,'row');
  assert.equal(prescription(replacement,'a-pull').occurrenceId,prescription(base,'a-pull').occurrenceId);
  assert.ok(exerciseIds(base).includes('pull')&&exerciseIds(base).includes('pron')&&exerciseIds(base).includes('sup'));
  assert.ok(!exerciseIds(replacement).includes('pull')&&!exerciseIds(replacement).includes('pron')&&!exerciseIds(replacement).includes('sup'));
  assert.ok(exerciseIds(replacement).includes('wrist'));
  const b=buildPlan('B',{choices:{'b-power':'oneswing','b-stability':'wind'}});
  assert.deepEqual([prescription(b,'b-power').sets,prescription(b,'b-power').repMin,prescription(b,'b-power').sideMode],[3,6,'perSide']);
  assert.equal(getBlock(b,'b-stability').minutes,7);
  assert.ok(!exerciseIds(b).includes('tgu'));
  assert.equal(prescription(b,'b-stability').rpeType,'quality');
});
test('every replacement at each budget preserves valid prescriptions, time caps and stable base plan',()=>{
  for(const group of ['A','B','C']) {
    const base=buildPlan(group);
    for(const block of base.blocks) {
      for(const option of block.options) {
        for(const budget of [40,50,60]) {
          const p=buildPlan(group,{budget,choices:{[block.id]:option.id},gates:{[option.id]:true}});
          assert.ok(p.plannedMinutes<=budget,group+' / '+option.id+' / '+budget);
          assert.equal(p.blocks.at(-1).endMin,p.plannedMinutes);
          assert.ok(sequence(p).every(step=>exerciseById[step.exerciseId] && step.sets>=1));
        }
      }
    }
    assert.deepEqual(buildPlan(group),base);
  }
  assert.deepEqual(buildPlan('B',{choices:{'b-power':'missing'}}).choices,buildPlan('B').choices);
});
test('short modes trim accessory volume, preserve heavy rests, and explain adjustments',()=>{
  for(const group of ['A','B','C']) {
    const full=buildPlan(group);
    const short=buildPlan(group,{budget:40});
    assert.ok(sequence(short).length<sequence(full).length);
    assert.ok(short.adjustments.length>0);
    for(const b of short.blocks) {
      const base=getBlock(full,b.id);
      for(const p of b.prescriptions) {
        const original=base.prescriptions.find(r=>r.exerciseId===p.exerciseId);
        assert.equal(p.restMinSec,original.restMinSec);
        assert.equal(p.restMaxSec,original.restMaxSec);
      }
    }
    assert.equal(buildPlan(group,{readiness:['다음 날 강한 클라이밍']}).plannedMinutes,40);
  }
  assert.equal(getBlock(buildPlan('C',{budget:40}),'c-core').rounds,1);
});
test('supersets and circuits alternate in order and rest after a full round; straight mode groups like sets',()=>{
  const c=buildPlan('C');
  const paired=sequence(c).filter(s=>s.blockId==='c-hip');
  assert.deepEqual(paired.map(s=>[s.exerciseId,s.setNo,s.restAfterSec]),[
    ['abduct',1,0],['adduct',1,60],['abduct',2,0],['adduct',2,60]]);
  const core=sequence(c).filter(s=>s.blockId==='c-core');
  assert.deepEqual(core.map(s=>s.exerciseId),['back','side','crunch','back','side','crunch']);
  assert.deepEqual(core.map(s=>s.restAfterSec),[0,0,60,0,0,60]);
  const straight=sequence(buildPlan('C',{straightBlocks:['c-hip']})).filter(s=>s.blockId==='c-hip');
  assert.deepEqual(straight.map(s=>s.exerciseId),['abduct','abduct','adduct','adduct']);
  assert.ok(straight.every(s=>s.restAfterSec===60));
  assert.equal(buildPlan('C',{order:['c-warm','c-tantrum','c-knee']}).blocks[1].id,'c-tantrum');
});
test('recommend the next group from most recent completed or adjusted session across dates and manual switches',()=>{
  assert.equal(recommend([]),'A');
  const history=[{routineId:'A',status:'completed',endAt:'2025-05-03T13:00:00Z'},{routineId:'B',status:'partial',endAt:'2025-05-05T13:00:00Z'}];
  assert.equal(recommend(history),'B');
  history.unshift({routineId:'C',status:'adjusted',endAt:'2025-05-03T14:00:00Z'});
  assert.equal(recommend(history),'A');
  assert.equal(recommend(history,['전완·이두 피로']),'C');
  history.push({routineId:'B',status:'completed',endAt:'2025-07-01T14:00:00Z'});
  assert.equal(recommend(history),'C');
});
test('library aliases match only real entries and conditional movements retain verification status',()=>{
  for(const [term,id] of [['TGU','tgu'],['GTOH','gtoh'],['RDL','rdl'],['ISO','fore'],['포고','pogo'],['회내','pron'],['회외','sup'],['원암 스윙','oneswing']]){
    assert.ok(searchExercises(term).some(e=>e.id===id));
  }
  for(const id of ['pogo','seatedjump','fore','tantrum']) assert.equal(exerciseById[id].evidenceStatus,'원본 동작 미확인');
});
