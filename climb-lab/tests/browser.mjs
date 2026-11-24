import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, webkit } from 'playwright';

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
      assert.deepEqual(errors,[]);
      console.log(name+' '+browser.version()+' · A/B/C sessions, persisted rest timer and drafts, gated choices, active swaps, side logs, search, playback controls and 5 viewports passed.');
    } catch(err) {
      if(errors.length)console.error(errors.join('\n'));
      throw err;
    } finally {await browser.close();}
  }
} finally {server?.kill();}
