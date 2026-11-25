import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium, webkit} from 'playwright';

const base = process.env.CLIMB_TEST_URL || 'http://127.0.0.1:4173/';
const engines = {chromium, webkit};
const groupName = '토요일 <근력 & 코어>';
const target = {type:'added', value:5, unit:'kg'};
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('climblab-athlete-v2')));
const block = (page, i) => page.locator('[data-block-index="'+i+'"]');
const exercise = (b, i, key) => b.locator('[data-ex-index="'+i+'"] [data-ex-field="'+key+'"]');
const field = (b, key) => b.locator('[data-block-field="'+key+'"]');
const actual = (page, key) => page.locator('#set-input [name="'+key+'"]');
const act = (page, key) => page.locator('[data-a="'+key+'"]').click();
async function route(page, path) {
  const url = new URL(base);
  url.hash = path;
  await page.goto(url.href, {waitUntil:'domcontentloaded'});
}
async function layout(page) {
  const widths = await page.evaluate(() => [document.documentElement.clientWidth,document.documentElement.scrollWidth]);
  assert.ok(widths[1] <= widths[0]+1,'Horizontal overflow at '+page.url()+' · '+widths);
}
async function pick(page, b, id, query) {
  await b.locator('[data-add-exercise]').click();
  await page.locator('[data-search-exercises]').fill(query);
  await page.locator('[data-pick-exercise="'+id+'"]').click();
}
async function setUp(page) {
  await route(page,'program/mine');
  await page.locator('.section-heading [href="#custom/new"]').click();
  await page.locator('[name="groupName"]').fill(groupName);
  const reps=block(page,0);
  await pick(page,reps,'pull','풀업');
  await exercise(reps,0,'reps').fill('5');
  await exercise(reps,0,'rpe').fill('7.5');
  await exercise(reps,0,'loadType').selectOption('added');
  await exercise(reps,0,'loadValue').fill('5');
  await field(reps,'restSec').fill('0');
  await page.reload();
  assert.equal(await page.locator('[name="groupName"]').inputValue(),groupName);
  assert.equal(await exercise(reps,0,'loadValue').inputValue(),'5');

  await page.locator('[data-add-block]').click();
  const timed=block(page,1);
  await timed.locator('[data-block-mode]').selectOption('time');
  await pick(page,timed,'bike','사이클');
  await exercise(timed,0,'durationSec').fill('75');
  await page.locator('[data-add-block]').click();
  const pair=block(page,2);
  await pair.locator('[data-block-mode]').selectOption('superset');
  await field(pair,'rounds').fill('2');
  await field(pair,'restSec').fill('45');
  await pick(page,pair,'deadbug','데드버그');
  await pick(page,pair,'hollow','할로우');
  await exercise(pair,1,'durationSec').fill('20');
  await page.locator('[data-add-block]').click();
  const wod=block(page,3);
  await wod.locator('[data-block-mode]').selectOption('wod');
  await field(wod,'rounds').fill('2');
  await field(wod,'restSec').fill('0');
  await field(wod,'timeCapSec').fill('1');
  await pick(page,wod,'swing','스윙');
  await exercise(wod,0,'loadType').selectOption('external');
  await exercise(wod,0,'loadValue').fill('0');
  await layout(page);
  await page.locator('[data-save-custom]').click();
  await page.locator('[data-custom-start]').waitFor();
  assert.equal(await page.locator('#content h1').innerText(),groupName);
  assert.equal(await page.locator('.cg-plan-block').count(),4);
  const group=(await state(page)).customGroups[0];
  assert.deepEqual(group.blocks.map(b=>b.mode),['reps','time','superset','wod']);
  return group.id;
}
async function workout(page,id) {
  await page.locator('[data-custom-start]').click();
  assert.equal(await page.locator('[data-session-name]').innerText(),groupName);
  const initial=(await state(page)).active;
  assert.equal(initial.routineId,id);
  assert.deepEqual(initial.steps.map(p=>p.exerciseId),['pull','bike','deadbug','hollow','deadbug','hollow','swing','swing']);
  assert.equal(await page.locator('[data-target-load]').innerText(),'가중 5 kg');
  assert.equal(await actual(page,'loadType').inputValue(),'none');
  await act(page,'use-target-load');
  assert.equal(await actual(page,'loadValue').inputValue(),'5');
  await actual(page,'loadValue').fill('4.5');
  await actual(page,'loadUnit').selectOption('lb');
  await actual(page,'reps').fill('4');
  await actual(page,'rpeActual').fill('8');
  await act(page,'complete');
  const logged=(await state(page)).active.setLogs[0];
  assert.deepEqual(logged.prescription.targetLoad,target);
  assert.deepEqual([logged.prescription.rpeMin,logged.reps,logged.loadValue,logged.loadUnit,logged.rpeActual],[7.5,4,4.5,'lb',8]);
  await act(page,'next');
  assert.match(await page.locator('[data-time="workNote"]').innerText(),/01:15/);
  await page.locator('.w-extra summary').click();
  await actual(page,'durationSec').fill('73');
  await act(page,'complete');
  assert.equal((await state(page)).active.setLogs.at(-1).durationSec,73);
  for(let i=0;i<4;i++) {
    await act(page,'next');
    await act(page,'complete');
    if(i===1)assert.equal((await state(page)).active.rest.target,45);
  }
  await act(page,'next');
  assert.equal(await page.locator('[data-target-load]').innerText(),'0 kg');
  assert.match(await page.locator('[data-target-rpe]').innerText(),/미지정/);
  await act(page,'wod-start');
  await page.waitForFunction(()=>document.querySelector('[data-time="wod"]')?.textContent==='00:01',null,{timeout:6000});
  assert.match(await page.locator('[data-time="wodNote"]').innerText(),/타임캡/);
  await act(page,'pause');
  const paused=(await state(page)).active;
  const blockId=paused.steps[paused.cursor].blockId;
  assert.equal(paused.wodClocks[blockId].clock.start,null);
  await route(page,'home');
  assert.match(await page.locator('#heroStart').innerText(),/이어가기/);
  await page.reload();
  await page.locator('#heroStart').click();
  await page.locator('[data-wod]').waitFor();
  assert.deepEqual((await state(page)).active.wodClocks[blockId],paused.wodClocks[blockId]);
  await act(page,'pause');
  await act(page,'wod-pause');
  assert.equal((await state(page)).active.wodClocks[blockId].clock.start,null);
  await act(page,'wod-start');
  await act(page,'complete');
  await act(page,'next');
  await act(page,'complete');
  const clock=(await state(page)).active.wodClocks[blockId];
  assert.ok(clock.finishedAt && clock.clock.elapsed>=1000 && clock.clock.start===null);
  await act(page,'finish');
  await page.locator('dialog button[type="submit"]').click();
  await page.locator('.w-history-item').waitFor();
  assert.equal((await state(page)).history[0].status,'completed');
}
async function checkSnapshots(page,id) {
  await route(page,'custom/'+id);
  await page.locator('[data-custom-edit]').click();
  await page.locator('[name="groupName"]').fill('다음 주 루틴');
  await exercise(block(page,0),0,'loadValue').fill('10');
  await page.locator('[data-save-custom]').click();
  await page.locator('[data-custom-delete]').click();
  await page.locator('[data-confirm-custom]').click();
  await page.locator('.personal-empty').waitFor();
  await route(page,'history');
  await page.locator('[data-group]').selectOption(id);
  await page.locator('.w-history-item').click();
  assert.match(await page.locator('[data-wod-result]').innerText(),/전 라운드 완료/);
  const log=await page.locator('.w-logs li').first().innerText();
  assert.match(log,/가중 5 kg/);
  assert.match(log,/4\.5\s?lb/);
  assert.match(log,/RPE 7\.5/);
  assert.match(log,/RPE 8/);
  const snapshot=(await state(page)).history[0];
  assert.equal(snapshot.plan.name,groupName);
  assert.deepEqual(snapshot.setLogs[0].prescription.targetLoad,target);
  await page.locator('dialog [data-close]').click();
  await route(page,'home');
  assert.match(await page.locator('.hero-kicker').innerText(),/GROUP A/);
}
async function checkOtherEntries(page) {
  await route(page,'program/A');
  await page.locator('[data-edit-load]').click();
  const form=page.locator('.program-load-form');
  const pull=form.locator('[name="targetExercise"] option').filter({hasText:'풀업'});
  await form.locator('[name="targetExercise"]').selectOption(await pull.getAttribute('value'));
  await form.locator('[name="targetType"]').selectOption('assisted');
  await form.locator('[name="weight"]').fill('0');
  await form.locator('[name="unit"]').selectOption('lb');
  await form.locator('[type="submit"]').click();
  await page.locator('dialog').waitFor({state:'hidden'});
  await page.reload();
  const row=page.locator('.time-block').filter({hasText:'가중 풀업'});
  assert.match(await row.innerText(),/보조 0 lb/);
  assert.match(await row.innerText(),/8 RPE/);
  await route(page,'exercise/bench');
  await page.locator('[data-add-personal]').click();
  assert.match(await block(page,0).locator('[data-ex-index="0"] strong').innerText(),/덤벨 벤치프레스/);
  assert.equal((await state(page)).customGroups.length,0);
}

for(const name of (process.env.CLIMB_TEST_BROWSERS || 'chromium,webkit').split(',')) {
  assert.ok(engines[name],'Unknown browser '+name);
  const scanner='/usr/lib/x86_64-linux-gnu/gstreamer1.0/gstreamer-1.0/gst-plugin-scanner';
  const env=name==='webkit' && process.platform==='linux' ? {...process.env,
    WEBKIT_GST_DISABLE_GL_SINK:'1',WEBKIT_GST_DMABUF_SINK_DISABLED:'1',
    ...(existsSync(scanner)?{GST_PLUGIN_SCANNER:scanner}:{})} : process.env;
  const browser=await engines[name].launch({env});
  try {
    const context=await browser.newContext({viewport:{width:name==='webkit'?375:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
    const page=await context.newPage();
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    const id=await setUp(page);
    await workout(page,id);
    await checkSnapshots(page,id);
    await checkOtherEntries(page);
    assert.deepEqual(errors,[]);
    console.log(name+' '+browser.version()+' · personal group builder, session, WOD clock, history, template loads and library entry passed.');
  } finally {
    await browser.close();
  }
}
