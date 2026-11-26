import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, webkit } from 'playwright';
import {mediaById} from '../src/media.js';

const base=process.env.CLIMB_TEST_URL||'http://127.0.0.1:5173/';
const engines={chromium,webkit};
const wanted=(process.env.CLIMB_TEST_BROWSERS||'chromium,webkit').split(',');
const storeKey='climblab-athlete-v2';

// Exercise the actual controls in isolated temporary browser contexts. Only read application storage for assertions.
const store=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storeKey);
const current=async page=>{const a=(await store(page)).active;return a.steps[a.cursor];};
const action=(page,id)=>page.locator('[data-a="'+id+'"]').click();
const input=(page,name)=>page.locator('#set-input [name="'+name+'"]');
async function route(page,path) {
  const url=new URL(base);
  url.hash=path;
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.locator('#content').waitFor();
}
async function layout(page) {
  const dims=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);
  assert.ok(dims[1]<=dims[0]+1,'Horizontal overflow at '+page.url()+' · '+dims.join(' / '));
}
async function moreFields(page) {
  const details=page.locator('.w-extra');
  if(!(await details.evaluate(el=>el.open))) await details.locator('summary').click();
}
async function confirmStart(page,sameDay) {
  if(sameDay) await page.locator('[data-begin]').click();
  await page.locator('.w-current h2').waitFor();
}
async function chooseOption(page,exercise,label,confirm=false) {
  const block=page.locator('.time-block').filter({has:page.locator('.rx-name strong',{hasText:exercise})});
  await block.locator('[data-options]').click();
  await page.locator('dialog [data-pick]').filter({has:page.locator('strong',{hasText:label})}).click();
  if(confirm) {
    assert.ok(await page.locator('[data-confirm]').isDisabled());
    await page.locator('[data-ack]').check();
    await page.locator('[data-confirm]').click();
  }
}
async function groupA(page,p) {
  if(p.exerciseId!=='pull'||p.setNo!==1)return;
  await input(page,'loadType').selectOption('added');
  await input(page,'loadValue').fill('7.5');
  await input(page,'reps').fill('4');
  await input(page,'rpeActual').fill('7.5');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await input(page,'loadValue').inputValue(),'7.5');
  await action(page,'complete');
  const s=(await store(page)).active;
  const l=s.setLogs.at(-1);
  assert.deepEqual([l.exerciseId,l.loadType,l.loadValue,l.reps,l.rpeActual],['pull','added',7.5,4,7.5]);
  assert.equal(s.rest.target,120);
  await action(page,'rest-15');
  await action(page,'rest-30');
  await action(page,'pause');
  const paused=(await store(page)).active;
  assert.equal(paused.clock.start,null);
  assert.equal(paused.rest.target,165);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.w-current h2').waitFor();
  assert.deepEqual((await store(page)).active.clock,paused.clock);
  await route(page,'home');
  assert.match(await page.locator('#heroStart').innerText(),/이어가기/);
  await page.locator('#heroStart').click();
  await action(page,'pause');
  const restored=(await store(page)).active;
  assert.equal(restored.id,paused.id);
  assert.ok(restored.rest.clock.start!==null);
  const initial=await page.locator('[data-time="rest"]').textContent();
  await page.waitForFunction(value=>document.querySelector('[data-time="rest"]')?.textContent!==value,initial,{timeout:4000});
  await action(page,'rest-skip');
  assert.equal((await store(page)).active.rest.shown,false);
}
async function groupB(page,p) {
  if(p.blockId==='b-power'&&p.exerciseId==='swing'&&p.setNo===1){
    await action(page,'replace');
    await page.locator('dialog select[name="choice"]').selectOption('oneswing');
    await page.locator('dialog form button[type="submit"], dialog form .w-primary').click();
    const step=await current(page);
    assert.equal(step.exerciseId,'oneswing');
    assert.equal(step.repMin,6);
    assert.equal(step.sideMode,'perSide');
    assert.equal((await store(page)).active.changes.at(-1).from,'swing');
    await input(page,'side').selectOption('left');
    await input(page,'reps').fill('6');
    await input(page,'rpeActual').fill('6.5');
    await action(page,'complete');
    assert.equal(await input(page,'side').inputValue(),'right');
    await input(page,'reps').fill('6');
    await input(page,'rpeActual').fill('6');
    await action(page,'complete');
    assert.deepEqual((await store(page)).active.setLogs.filter(l=>l.exerciseId==='oneswing').map(l=>l.side),['left','right']);
  }
}
async function groupC(page,p) {
  if(p.blockId==='c-cardio') {
    assert.equal(p.durationSec,900);
    await moreFields(page);
    await input(page,'watts').fill('75');
    await input(page,'durationSec').fill('900');
    await input(page,'rpeActual').fill('3.5');
  }
}
async function finishFull(page,group,perSet) {
  const a=(await store(page)).active;
  assert.equal(a.routineId,group);
  assert.equal(a.cursor,0);
  const observed=[];
  for(let i=0;i<100;i++){
    const p=await current(page);
    assert.ok(await page.locator('.w-current h2').textContent());
    observed.push(p.exerciseId);
    await perSet(page,p);
    if(await page.locator('#set-input').count())await action(page,'complete');
    const s=(await store(page)).active;
    assert.ok(!await page.locator('#set-input').count(),'Form still open after set '+p.exerciseId);
    if(s.cursor===s.steps.length-1)break;
    await action(page,'next');
    assert.equal((await store(page)).active.cursor,s.cursor+1);
  }
  if(group==='C'){
    const hip=observed.indexOf('abduct'),ankle=observed.indexOf('calf'),core=observed.indexOf('back');
    assert.deepEqual(observed.slice(hip,hip+4),['abduct','adduct','abduct','adduct']);
    assert.deepEqual(observed.slice(ankle,ankle+4),['calf','tib','calf','tib']);
    assert.deepEqual(observed.slice(core,core+6),['back','side','crunch','back','side','crunch']);
    assert.ok(observed.includes('legext')&&!observed.includes('boxsq'));
    assert.equal(observed[0],'bike');assert.equal(observed.at(-1),'bike');
  }
  await action(page,'finish');
  await page.locator('dialog [data-cancel]').click();
  assert.equal((await store(page)).active.id,a.id);
  await action(page,'finish');
  await page.locator('dialog [name="sessionRpe"]').fill('6.5');
  await page.locator('dialog button[type="submit"]').click();
  await page.waitForURL('**/#history');
  await page.locator('#content h1').waitFor();
  const data=await store(page);
  assert.equal(data.active,null);
  const h=data.history.find(s=>s.id===a.id);
  assert.ok(h && ['completed','adjusted'].includes(h.status));
  assert.equal(h.sessionRpe,6.5);
  if(group==='C')assert.equal(h.setLogs.at(-1).metrics.watts,75);
  assert.equal(data.history.filter(s=>s.id===h.id).length,1);
}
async function checkLibrary(page) {
  await route(page,'library');
  const search=page.locator('#ex-search');
  const axis=key=>page.locator('[data-axis="'+key+'"]');
  const category=key=>page.locator('[data-category="'+key+'"]');
  const count=()=>page.locator('.library-results .exercise-card').count();
  await axis('region').waitFor();
  assert.equal(await count(),49);
  assert.equal(await page.locator('.library-browser [data-group]').count(),0);
  await category('shoulders').click();await axis('tool').click();
  await page.locator('[data-tool]').selectOption('kettlebell');
  const ids=await page.locator('.library-results [data-favorite]').evaluateAll(buttons=>buttons.map(b=>b.dataset.favorite));
  assert.ok(ids.includes('bottom') && ids.includes('tgu') && !ids.includes('swing'));
  await page.locator('.library-results a[href="#exercise/bottom"]').first().click();
  await page.locator('[data-return]').click();
  assert.equal(await page.locator('[data-tool]').inputValue(),'kettlebell');
  assert.equal(await count(),ids.length);
  await page.locator('[data-remove-filter="region"]').click();
  await page.locator('[data-tool]').selectOption('');
  await axis('activity').click();await category('warmup').click();
  assert.equal(await count(),4);
  await category('dynamic').click();assert.equal(await count(),1);
  assert.equal(await page.locator('.library-results [data-favorite]').getAttribute('data-favorite'),'warm');
  await category('static').click();await page.getByRole('heading',{name:'등록된 정적 스트레칭이 없습니다'}).waitFor();
  await page.locator('[data-reset]').click();
  await page.locator('[data-filters]').click();await page.locator('[data-variants]').check();await page.locator('[data-apply]').click();
  assert.equal(await count(),59);
  await page.locator('[data-remove-filter="includeVariants"]').click();assert.equal(await count(),49);
  await axis('region').click();
  await layout(page);
  await search.fill('TGU');
  assert.equal(await page.locator('.result-count').innerText(),'2개 운동');
  assert.equal(await page.locator('.library-results [data-favorite="half"]').count(),1);
  await page.locator('.library-results [data-favorite="tgu"]').click();
  await page.locator('.library-results a[href="#exercise/tgu"]').first().click();
  await page.locator('.detail-lead h1').waitFor();
  assert.match(await page.locator('.detail-lead h1').innerText(),/터키시 겟업/);
  await layout(page);
  const video=page.locator('video');
  assert.equal(await video.evaluate(v=>v.paused),true);
  await page.locator('.big-play').click();
  await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.15,null,{timeout:7000});
  await page.locator('[data-playing]').click();
  await page.locator('.speed-select').selectOption('0.5');
  await page.locator('[data-phase="2"]').click();
  await page.locator('[data-flip]').click();
  await page.locator('[data-loop]').click();
  assert.ok(await video.evaluate(v=>v.paused && v.currentTime>0 && v.playbackRate===0.5 && !v.loop && v.classList.contains('mirrored')));
  await page.locator('[data-phase="0"]').click();
  assert.ok(await video.evaluate(v=>v.currentTime<.1));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.detail-lead h1').waitFor();
  assert.ok((await store(page)).favorites.includes('tgu'));
}
async function checkIntensityGuide(page) {
  await route(page,'exercise/pull');
  const table=page.locator('.intensity-table');
  await table.waitFor();
  assert.deepEqual(await table.locator('tbody th').allTextContents(),['낮은 강도','중간 강도','높은 강도']);
  assert.match(await table.locator('tbody tr').last().innerText(),/3–5회/);
  const heavy=table.locator('[data-level="heavy"]');
  await heavy.click();
  const dialog=page.locator('dialog[open]'),field=name=>dialog.locator('[name="'+name+'"]');
  await field('amountMin').fill('7');await field('amountMax').fill('6');
  await dialog.getByText('내 설정 저장').click();await dialog.getByText('끝값은 시작값과 같거나 커야 합니다.').waitFor();
  await field('amountMax').fill('');await field('effortMin').fill('7.5');
  await field('setsMin').fill('2');await field('loadType').selectOption('assisted');await field('weight').fill('2.5');
  await field('unit').selectOption('lb');await layout(page);
  await dialog.getByText('내 설정 저장').click();await page.reload();
  const row=table.locator('tbody tr').last();
  await row.waitFor();
  assert.deepEqual(await row.locator('td').allTextContents(),['7.5','보조 2.5 lb','7회','2']);
  await page.locator('[data-add-personal]').click();await page.locator('[data-use-level]').click();
  await page.locator('[data-copy-tier]').click();
  assert.equal(await page.locator('[data-ex-field="rpe"]').inputValue(),'7.5');
  assert.equal(await page.locator('[data-ex-field="reps"]').inputValue(),'7');
  assert.equal(await page.locator('[data-block-field="rounds"]').inputValue(),'2');
  assert.equal(await page.locator('[data-ex-field="loadValue"]').inputValue(),'2.5');
  await page.locator('[data-discard]').click();await page.getByRole('button',{name:'변경 내용 버리기'}).click();
  await route(page,'exercise/pull');await heavy.click();await dialog.locator('[data-default]').click();
  await dialog.getByRole('button',{name:'닫기'}).click();assert.match(await row.innerText(),/2.5 lb/);
  await heavy.click();await dialog.locator('[data-default]').click();await dialog.getByText('내 설정 저장').click();
  assert.deepEqual(await row.locator('td').allTextContents(),['8','미지정','3–5회','3']);
  await route(page,'program/C');
  await page.locator('.rx-row').filter({hasText:'사이클'}).last().click();
  assert.match(await page.locator('.prescription-big').innerText(),/15분/);
  const comparison=page.locator('details[data-intensity-guide]');
  assert.equal(await comparison.evaluate(el=>el.open),false);
  await comparison.locator('summary').click();
  assert.deepEqual(await table.locator('td strong').allTextContents(),['4–5분','15분']);
  assert.match(await page.locator('.prescription-big').innerText(),/15분/);
  await layout(page);
  await route(page,'exercise/bandrotation');
  await table.waitFor();
  assert.match(await table.locator('caption').innerText(),/한쪽당/);
  await route(page,'exercise/bike');
  await page.locator('section[data-intensity-guide] tbody tr').first().waitFor();
  assert.equal(await page.locator('.prescription-big').count(),0);
  // Verify anatomical muscle map: cardio bike shows translucent primary heart, custom edit updates SVG & persists.
  const musclePanel=page.locator('[data-muscle-panel]');
  await musclePanel.locator('.mm-heart.mm-primary').waitFor();
  assert.equal(await musclePanel.locator('[data-muscle="quads"].mm-primary').count(),1);
  await route(page,'exercise/pull');
  await musclePanel.locator('[data-muscle="lats"].mm-primary').waitFor();
  assert.equal(await musclePanel.locator('[data-muscle="biceps"].mm-secondary').count(),1);
  assert.equal(await musclePanel.locator('.mm-heart.mm-off').count(),1);
  await musclePanel.locator('[data-edit-muscles]').click();
  const mDialog=page.locator('dialog[open]');
  await mDialog.locator('input[data-mm-role="primary"][value="biceps"]').check();
  await mDialog.locator('input[data-mm-role="secondary"][value="cardio"]').check();
  await mDialog.locator('.mm-preview .mm-heart.mm-secondary').waitFor();
  await layout(page);
  await mDialog.getByText('내 설정 저장').click();
  await page.reload();
  await musclePanel.locator('[data-muscle="biceps"].mm-primary').waitFor();
  await musclePanel.locator('.mm-heart.mm-secondary').waitFor();
  assert.match(await musclePanel.innerText(),/내 설정/);
  await musclePanel.locator('[data-edit-muscles]').click();
  await mDialog.locator('[data-muscle-default]').click();
  await mDialog.getByText('내 설정 저장').click();
  await musclePanel.locator('[data-muscle="biceps"].mm-secondary').waitFor();
  assert.equal(await musclePanel.locator('.mm-heart.mm-off').count(),1);
}
async function allMedia(page) {
  const pending=[];
  for(const media of Object.values(mediaById)){
    await route(page,'exercise/'+media.exerciseId);
    await page.locator('section[data-intensity-guide] tbody tr').first().waitFor();
    const video=page.locator('.player video');
    if(!media.src){
      await page.locator('.player.pending').waitFor();
      assert.equal(await video.count(),0);
      await page.locator('[data-edit-note]').waitFor();
      pending.push(media.exerciseId);
      continue;
    }
    await video.waitFor();
    assert.equal(await video.locator('source').first().getAttribute('src'),media.src);
    await page.locator('[data-phase="1"]').click();
    await page.waitForFunction(time=>{
      const v=document.querySelector('.player video');
      return v && v.videoWidth===576 && v.videoHeight===720 && !v.seeking && v.readyState>=2 && Math.abs(v.currentTime-time)<.15;
    },media.phases[1].start,{timeout:10000});
  }
  assert.deepEqual(pending.sort(),['pogo','seatedjump','tantrum']);
}
async function referenceNotes(page) {
  const url='https://video.example.org/demo/6?t=20&repeat=1';
  await route(page,'exercise/halo');
  await page.locator('[data-edit-note]').click();
  const form=page.locator('.journal-form');
  await form.locator('[name=note]').fill('케이블 높이 <나의 메모>');
  await form.locator('[name=videoUrl]').fill(url);
  await form.getByRole('button',{name:'저장',exact:true}).click();
  await page.reload();
  assert.match(await page.locator('.journal-text').innerText(),/<나의 메모>/);
  assert.equal(await page.locator('.player .reference-badge').getAttribute('href'),url);
  await route(page,'home');
  const card=page.locator('.exercise-card').filter({has:page.locator('[data-favorite="halo"]')});
  await card.locator('.reference-badge').waitFor();
  assert.equal(await card.locator('.reference-badge').getAttribute('href'),url);
  await page.context().route('https://video.example.org/**',r=>r.fulfill({status:200,body:'Reference'}));
  const popupPromise=page.waitForEvent('popup');
  await card.locator('.reference-badge').click();
  const popup=await popupPromise;
  await popup.waitForLoadState();
  assert.equal(popup.url(),url);
  assert.equal(await popup.evaluate(()=>window.opener===null),true);
  await popup.close();
  await route(page,'program/A');
  assert.equal(await page.locator('.rx-holder .reference-badge').getAttribute('href'),url);
  await route(page,'library');
  await page.locator('#ex-search').fill('헤일로');
  await page.locator('.library-results .reference-badge').waitFor();
  await page.locator('.exercise-preview[href="#exercise/halo"]').click();
  await page.locator('[data-edit-note]').click();
  await form.locator('[name=videoUrl]').fill('');
  await form.getByRole('button',{name:'저장',exact:true}).click();
  await form.waitFor({state:'hidden'});
  assert.equal(await page.locator('.player .reference-badge').count(),0);
  assert.match(await page.locator('.journal-text').innerText(),/메모/);
}
async function exerciseFlow(page) {
  await route(page,'home');
  assert.match(await page.locator('.hero-kicker').innerText(),/GROUP A/);
  await page.locator('[data-budget="40"]').click();
  assert.match(await page.locator('.hero-actions').innerText(),/40분/);
  await page.locator('[data-budget="60"]').click();
  assert.match(await page.locator('.hero-actions').innerText(),/55분/);
  await layout(page);
  await page.locator('#heroStart').click();
  await confirmStart(page,false);
  await finishFull(page,'A',groupA);
  await route(page,'home');
  assert.match(await page.locator('.hero-kicker').innerText(),/GROUP B/);
  await route(page,'program/B');
  const extra=page.locator('.time-block').filter({has:page.locator('[data-ex="3,0"]')});
  assert.match(await extra.innerText(),/5분/);
  // First observe the safety acknowledgement, then return to the conservative no-jump selection.
  await extra.locator('[data-options]').click();
  await page.locator('dialog [data-pick]').filter({hasText:'박스 포고 점프'}).click();
  assert.ok(await page.locator('[data-confirm]').isDisabled());
  await page.locator('dialog [data-close]').click();
  await extra.locator('[data-options]').click();
  await page.locator('dialog [data-pick]').filter({hasText:'박스 포고 점프'}).click();
  await page.locator('[data-ack]').check();
  await page.locator('[data-confirm]').click();
  assert.match(await extra.innerText(),/박스 포고 점프/);
  await chooseOption(page,'박스 포고 점프','추가 워밍업');
  await chooseOption(page,'터키시 겟업','하프 닐링 케틀벨 윈드밀');
  await page.locator('[data-start]').click();
  await confirmStart(page,true);
  const b=(await store(page)).active;
  assert.equal(b.choices['b-reactive'],'skip');
  assert.equal(b.choices['b-stability'],'wind');
  assert.deepEqual(b.steps.filter(p=>p.exerciseId==='wind').map(p=>p.repMin),[5,5]);
  await finishFull(page,'B',groupB);
  await route(page,'home');
  assert.match(await page.locator('.hero-kicker').innerText(),/GROUP C/);
  await route(page,'program/C');
  assert.match(await page.locator('.timeline').innerText(),/레그 익스텐션/);
  await page.locator('[data-start]').click();
  await confirmStart(page,true);
  await finishFull(page,'C',groupC);
  await route(page,'home');
  assert.match(await page.locator('.hero-kicker').innerText(),/GROUP A/);
  assert.deepEqual((await store(page)).history.map(s=>s.routineId),['C','B','A']);
  await checkLibrary(page);
  const saved=await page.context().storageState();
  // Each size represents a different device. Reusing one mobile WebKit page after
  // setViewportSize retains its pinch-zoom scale and distorts viewport measurements.
  for(const size of [{width:375,height:667},{width:390,height:844},{width:430,height:932},{width:844,height:390},{width:1280,height:800}]) {
    const mobile=size.width<1000;
    const device=await page.context().browser().newContext({viewport:size,storageState:saved,locale:'ko-KR',
      hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    try {
      const screen=await device.newPage();
      await route(screen,'home');
      await screen.locator('.hero h2').waitFor();
      await layout(screen);
    } finally {await device.close();}
  }
}
async function probe() {
  try{return (await fetch(base,{signal:AbortSignal.timeout(2000)})).ok;}catch{return false;}
}
let server;
try {
  if(!(await probe())) {
    if(process.env.CLIMB_TEST_URL)throw new Error('Test server unavailable at '+base);
    server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:new URL('../',import.meta.url),stdio:'ignore'});
    for(let i=0;i<30&&!await probe();i++)await delay(100);
    assert.ok(await probe(),'Local app server did not start.');
  }
  for(const name of wanted){
    assert.ok(engines[name],'Unsupported CLIMB_TEST_BROWSERS value '+name);
    // Headless Linux WPE uses a software video sink because the test host has no display/GPU.
    const scanner='/usr/lib/x86_64-linux-gnu/gstreamer1.0/gstreamer-1.0/gst-plugin-scanner';
    const env=name==='webkit' && process.platform==='linux' ? {...process.env,
      WEBKIT_GST_DISABLE_GL_SINK:'1',WEBKIT_GST_DMABUF_SINK_DISABLED:'1',
      ...(existsSync(scanner)?{GST_PLUGIN_SCANNER:scanner}:{})} : process.env;
    const browser=await engines[name].launch({env});
    const errors=[];
    try{
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
      const page=await context.newPage();
      page.setDefaultTimeout(7000);
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
      page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
      await exerciseFlow(page);
      await referenceNotes(page);
      await checkIntensityGuide(page);
      await allMedia(page);
      assert.deepEqual(errors,[]);
      console.log(name+' '+browser.version()+' · A/B/C sessions, persisted rest timer and drafts, gated choices, active swaps, side logs, search, 46 video seeks, exercise notes/reference links and 5 viewports passed.');
    } catch(err) {
      if(errors.length)console.error(errors.join('\n'));
      throw err;
    } finally {await browser.close();}
  }
} finally {server?.kill();}
