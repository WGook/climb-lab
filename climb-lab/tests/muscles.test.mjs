import test from 'node:test';
import assert from 'node:assert/strict';
import {exercises,variants,exerciseById} from '../src/domain.js';
import {defaultMuscleTargets,muscleRegions,muscleTargetsFor,validateMuscleOverride} from '../src/data/muscles.js';
import {muscleMapSvg} from '../src/muscle-map.js';
import {clearLocal,importBackup,rawBackup,readStore,saveMuscleTargets} from '../src/athlete.js';

const mem=new Map();
Object.defineProperty(globalThis,'localStorage',{
  value:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},
  configurable:true
});
test.beforeEach(()=>{clearLocal();mem.clear();});

test('all 59 catalog exercises have valid non-overlapping anatomical targets matching reference table',()=>{
  const all=[...exercises,...variants];
  assert.equal(all.length,59);
  assert.ok(muscleRegions.some(r=>r.id==='cardio'));
  for(const ex of all){
    const targets=defaultMuscleTargets(ex.id);
    assert.deepEqual(validateMuscleOverride(ex.id,targets),targets);
    const svg=muscleMapSvg(targets);
    assert.match(svg,/viewBox="0 0 420 356"/);
  }
  // Key corrected exercises from the user's anatomical reference table
  assert.ok(defaultMuscleTargets('bike').primary.includes('cardio'));
  assert.deepEqual(defaultMuscleTargets('bike').primary,['cardio','glutes','quads','hamstrings']);
  assert.deepEqual(defaultMuscleTargets('pull'),{primary:['lats'],secondary:['mid_low_traps','biceps']});
  assert.deepEqual(defaultMuscleTargets('latpulldown'),{primary:['lats'],secondary:['biceps']});
  assert.deepEqual(defaultMuscleTargets('bench'),{primary:['chest'],secondary:['front_delts','triceps']});
  assert.deepEqual(defaultMuscleTargets('landpress'),{primary:['chest','front_delts'],secondary:['serratus','triceps','abs','obliques']});
  assert.deepEqual(defaultMuscleTargets('hipthrust'),{primary:['glutes'],secondary:['adductors','hamstrings']});
  assert.deepEqual(defaultMuscleTargets('legext'),{primary:['quads'],secondary:[]});
  assert.deepEqual(defaultMuscleTargets('tgu').primary,['obliques','glutes','quads']);
  assert.deepEqual(defaultMuscleTargets('back').primary,['erectors','glutes','hamstrings']);
  assert.deepEqual(exerciseById.hipthrust.primaryMuscles,['대둔근']);
  assert.deepEqual(exerciseById.landpress.primaryMuscles,['전면 삼각근','대흉근 상부']);
  // Heart overlay renders active for cardio and hidden for non-cardio
  assert.match(muscleMapSvg(defaultMuscleTargets('bike')),/class="mm-heart mm-primary"/);
  assert.match(muscleMapSvg(defaultMuscleTargets('warm')),/class="mm-heart mm-secondary"/);
  assert.match(muscleMapSvg(defaultMuscleTargets('pull')),/class="mm-heart mm-off"/);
});

test('custom muscle overrides persist, merge across backup/import, validate, and reset cleanly',()=>{
  const old=JSON.parse(rawBackup());
  delete old.muscleOverrides;
  const custom={primary:['lats','biceps'],secondary:['forearms','cardio']};
  saveMuscleTargets('pull',custom,null);
  const first=rawBackup();
  assert.throws(()=>saveMuscleTargets('pull',{primary:['chest'],secondary:[]},null),/다른 화면/);
  assert.equal(rawBackup(),first);
  assert.deepEqual(muscleTargetsFor('pull',readStore().muscleOverrides),{
    primary:['lats','biceps'],secondary:['cardio','forearms'],customized:true
  });
  clearLocal();
  importBackup(first);
  assert.equal(muscleTargetsFor('pull',readStore().muscleOverrides).customized,true);
  assert.ok(readStore().muscleOverrides.pull.secondary.includes('cardio'));
  // Local override wins on backup merge; older v2 backups without muscleOverrides remain valid.
  saveMuscleTargets('pull',{primary:['chest'],secondary:['triceps']});
  saveMuscleTargets('bench',{primary:['chest','triceps'],secondary:['front_delts']});
  importBackup(first);
  importBackup(JSON.stringify(old));
  assert.deepEqual(readStore().muscleOverrides.pull,{primary:['chest'],secondary:['triceps']});
  assert.deepEqual(readStore().muscleOverrides.bench,{primary:['chest','triceps'],secondary:['front_delts']});
  // Saving default removes override entry
  saveMuscleTargets('pull',defaultMuscleTargets('pull'));
  assert.equal(readStore().muscleOverrides.pull,undefined);
  assert.equal(muscleTargetsFor('pull',readStore().muscleOverrides).customized,false);
  // Reject malformed, unknown, duplicate, or primary+secondary overlap
  const raw=rawBackup();
  for(const [id,value] of [
    ['missing',{primary:['chest'],secondary:[]}],
    ['pull',{primary:['unknown'],secondary:[]}],
    ['pull',{primary:['lats','lats'],secondary:[]}],
    ['pull',{primary:['lats'],secondary:['lats']}],
    ['pull',{primary:['lats'],secondary:[],extra:true}]
  ]){
    const bad=JSON.parse(raw);
    bad.muscleOverrides[id]=value;
    assert.throws(()=>importBackup(JSON.stringify(bad)));
    assert.equal(rawBackup(),raw);
  }
});
