import test from 'node:test';
import assert from 'node:assert/strict';
import {exercises,variants,exerciseById} from '../src/data/catalog.js';
import {libraryAxes,libraryTags,categoryLabels,libraryMatches,librarySections} from '../src/data/library-categories.js';

test('the catalog has valid body, equipment and activity categories independent of group membership',()=>{
 const catalog=[...exercises,...variants];
 for(const e of catalog){
  const tags=libraryTags(e.id);
  for(const axis of Object.keys(libraryAxes)){
   assert.ok(tags[axis].length,e.id+' '+axis);
   assert.equal(new Set(tags[axis]).size,tags[axis].length);
   for(const key of tags[axis])assert.ok(Object.hasOwn(categoryLabels[axis],key),e.id+' '+key);
   assert.ok(libraryMatches({...e,groups:[]},{[axis]:tags[axis][0]}));
  }
 }
 for(const axis of Object.keys(libraryAxes)){
  const all=librarySections(catalog,axis,'').flatMap(([,items])=>items.map(e=>e.id));
  assert.equal(all.length,catalog.length);
  assert.equal(new Set(all).size,catalog.length);
 }
});
test('secondary regions and each component of combined equipment can retrieve the same exercise',()=>{
 const match=(id,criteria,query)=>libraryMatches(exerciseById[id],criteria,query);
 assert.ok(match('boxsq',{tool:'box',region:'thighs'}));
 assert.ok(match('boxsq',{tool:'barbell',region:'hips'}));
 assert.ok(match('bench',{tool:'bench'}));
 assert.ok(match('bench',{tool:'dumbbell',region:'chest'},'덤벨 벤치'));
 assert.ok(match('drag',{tool:'mat'},'케틀벨 코어'));
 assert.ok(match('bottom',{region:'shoulders',tool:'kettlebell'}));
 assert.ok(!match('bottom',{region:'ankles',tool:'kettlebell'}));
 assert.ok(match('legext',{tool:'machine'}));
 assert.ok(match('bandrotation',{tool:'band',region:'shoulders'}));
});
test('warm-ups, mobility, dynamic stretching, static stretching and isometrics have distinct meanings',()=>{
 const ids=(activity)=>exercises.filter(e=>libraryMatches(e,{activity})).map(e=>e.id);
 assert.deepEqual(ids('dynamic'),['warm']);
 assert.deepEqual(ids('static'),[]);
 for(const id of ['bike','halo','raise','warm'])assert.ok(ids('warmup').includes(id));
 assert.deepEqual(ids('iso').sort(),['fore','hollow']);
 assert.ok(ids('mobility').includes('wind'));
 assert.ok(!ids('dynamic').includes('wind'));
 assert.ok(ids('coordination').includes('gtoh'));
});
