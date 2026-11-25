import test from 'node:test';
import assert from 'node:assert/strict';
import {exerciseById,gateMessages,templateDosesFor,buildPlan} from '../src/domain.js';
import {intensityGuide} from '../src/data/intensity.js';

test('all library and alternative exercises have bounded, exercise-specific levels and units',()=>{
  for(const id of Object.keys(exerciseById)){
    const g=intensityGuide(id),base=templateDosesFor(id)[0];
    assert.ok(g.cue && g.rest && g.title,id);
    assert.equal(g.sideMode,base.sideMode,id);
    assert.ok(g.levels.length>=1,id);
    assert.equal(g.unit==='회',base.countType==='rep',id);
    const cap=Math.max(...templateDosesFor(id).map(p=>p.rpeMax));
    for(const row of g.levels){
      for(const [lo,hi] of [row.amount,row.sets,row.effort])assert.ok(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>0&&lo<=hi,id);
      assert.ok(row.effort[1]<=cap,id);
    }
    assert.equal(g.condition,gateMessages[id]||'');
  }
  assert.equal(intensityGuide('skip'),null);
});
test('strength rows pair RPE, work per set and set count without changing the selected program',()=>{
  const plan=buildPlan('A'),before=JSON.stringify(plan);
  assert.deepEqual(intensityGuide('pull').levels.map(l=>[l.effort,l.amount,l.sets]),[
    [[5,6],[5,6],[1,2]],[[7,7],[4,6],[2,2]],[[8,8],[3,5],[3,3]]
  ]);
  assert.equal(intensityGuide('pull').rest,'2–3분');
  assert.equal(JSON.stringify(buildPlan('A')),before);
  assert.equal(intensityGuide('reverse').levels.at(-1).effort[1],6);
  assert.equal(intensityGuide('clean').levels.at(-1).amount[1],2);
});
test('holds, cardio and directional or alternating exercises use their own dose and limits',()=>{
  assert.deepEqual(intensityGuide('bike').levels.map(x=>x.amount),[[4,5],[15,15]]);
  assert.equal(intensityGuide('bike').unit,'분');
  assert.deepEqual(intensityGuide('warm').levels.map(x=>x.amount),[[3,3],[5,5]]);
  for(const id of ['fore','hollow','march'])assert.equal(intensityGuide(id).unit,'초');
  assert.equal(intensityGuide('fore').sideMode,'perSide');
  assert.equal(intensityGuide('halo').sideMode,'perDirection');
  assert.equal(intensityGuide('tantrum').sideMode,'alternatingTotal');
  for(const id of ['pogo','seatedjump','tantrum'])assert.equal(intensityGuide(id).levels.length,1);
});
