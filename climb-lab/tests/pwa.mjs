import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium,webkit} from 'playwright';
import {readFile,stat} from 'node:fs/promises';
import {mediaById} from '../src/media.js';
import {requiredIds} from '../src/domain.js';
const preview=process.env.CLIMB_PWA_URL||'http://127.0.0.1:4173/';
const clips=Object.values(mediaById).filter(m=>m.src);
assert.deepEqual(Object.keys(mediaById).sort(),[...requiredIds].sort());
for(const m of Object.values(mediaById)){
 if(!m.src){assert.equal(m.status,'pending');continue;}
 assert.equal((await stat('dist/'+m.src)).size,m.fileSize);
 assert.ok((await stat('dist/'+m.poster)).size>0 && m.phases.length>1);
 assert.equal(m.phases.at(-1).end,m.duration);
 for(const [i,ph] of m.phases.entries()){assert.equal(ph.start,i?m.phases[i-1].end:0);assert.ok(ph.end>ph.start);}
 const buf=await readFile('dist/'+m.src);assert.ok(buf.indexOf('moov')<buf.indexOf('mdat'));
}
for(const engine of [chromium,webkit]){
 // WPE's offline protocol switch aborts navigation before dispatching to the service worker.
 // Stop the isolated HTTP origin instead to verify that WebKit has no available network response.
 let origin;
 const base=engine===webkit?'http://127.0.0.1:4198/':preview;
 if(engine===webkit){
  origin=spawn(process.execPath,['scripts/serve.mjs','--preview','--port','4198'],{stdio:['ignore','pipe','inherit']});
  await once(origin.stdout,'data');
 }
 const b=await engine.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(base,async route=>{
   const response=await route.fetch();
   const setup=`<script type="module">
     const cache=await caches.open('climb-lab-exercise-media-v1');
     await cache.put('./media/exercises/tgu/demo.mp4',new Response('previous TGU'));
     await cache.put('./other-saved-media',new Response('preserve'));
     await import('./src/app.js');
   </script>`;
   await route.fulfill({response,body:(await response.text()).replace('<script type="module" src="./src/app.js"></script>',setup)});
 },{times:1});
 await page.goto(base);await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const migrated=await page.evaluate(async m=>{
   const cache=await caches.open('climb-lab-exercise-media-v1');
   const result=await Promise.all([m.src,m.fallbackSrc,m.poster].map(async url=>{const r=await cache.match(new URL(url,location.href));return r?(await r.blob()).size:0;}));
   if(result.includes(0))throw Error('Missing upgraded video: '+JSON.stringify((await cache.keys()).map(r=>r.url)));
   return {result,old:!!await cache.match('./media/exercises/tgu/demo.mp4'),other:await (await cache.match('./other-saved-media')).text()};
 },mediaById.tgu);
 assert.deepEqual(migrated,{result:[mediaById.tgu.fileSize,mediaById.tgu.fallbackSize,mediaById.tgu.posterSize],old:false,other:'preserve'});
 const core=await page.evaluate(async()=>{const name=(await caches.keys()).find(key=>key.includes('-core-'));return (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname);});
 assert.ok(core.length>10 && !core.some(p=>p.endsWith('.mp4')));
 await page.goto(base+'#settings');const clip=clips[0];const row=page.locator('.offline-row').nth(0);
 await row.getByRole('button',{name:'저장',exact:true}).click();
 await row.getByRole('button',{name:'저장 해제'}).waitFor();
 assert.equal(await page.evaluate(async src=>(await caches.match(src))?.status,clip.src),200);
 if(origin){const ended=once(origin,'exit');origin.kill();await ended;}else await ctx.setOffline(true);
 await page.reload();await row.getByRole('button',{name:'저장 해제'}).waitFor();
 await page.goto(base+'#calendar');await page.locator('[data-cal-action="add"]').click();
 await page.locator('dialog [name="title"]').fill('오프라인 달력 메모');
 await page.locator('dialog button[type="submit"]').click();
 await page.reload();await page.getByRole('heading',{name:'오프라인 달력 메모'}).waitFor();
 await page.goto(base+'#library');await page.locator('.library-results .exercise-card').first().waitFor();
 assert.equal(await page.locator('.library-results .exercise-card').count(),49);
 await page.locator('[data-axis="activity"]').click();await page.locator('[data-category="dynamic"]').click();
 assert.equal(await page.locator('.library-results [data-favorite]').getAttribute('data-favorite'),'warm');
 await page.goto(base+'#exercise/pull');
 await page.getByRole('heading',{name:'운동 강도별 추천 횟수'}).waitFor();
 assert.equal(await page.locator('.intensity-table tbody tr').count(),3);
 await page.locator('[data-level="moderate"]').click();
 await page.locator('dialog [name="weight"]').fill('0');await page.getByRole('button',{name:'내 설정 저장'}).click();
 await page.reload();await page.locator('.intensity-table').getByText('0 kg').waitFor();
 await page.locator('[data-edit-muscles]').click();
 await page.locator('dialog input[data-mm-role="primary"][value="forearms"]').check();
 await page.getByRole('button',{name:'내 설정 저장'}).click();
 await page.reload();await page.locator('[data-muscle-panel] [data-muscle="forearms"].mm-primary').first().waitFor();
 await page.goto(base+'#exercise/'+clip.exerciseId);await page.locator('video').waitFor();
 const range=await page.evaluate(async src=>{const r=await fetch(src,{headers:{Range:'bytes=0-99'}});return [r.status,r.headers.get('content-range'),(await r.arrayBuffer()).byteLength];},clip.src);
 assert.equal(range[0],206);assert.equal(range[2],100);
 assert.equal(await page.locator('video').evaluate(v=>v.paused),true);
 if(engine===chromium){
 await page.locator('[data-phase="1"]').click();await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1);
 await page.locator('.speed-select').selectOption('0.5');assert.equal(await page.locator('video').evaluate(v=>v.playbackRate),.5);
 await page.locator('[data-phase="1"]').click();await page.waitForFunction(()=>!document.querySelector('video').seeking);assert.ok(Math.abs(await page.locator('video').evaluate(v=>v.currentTime)-clip.phases[1].start)<.15);
 await page.locator('[data-flip]').click();assert.ok(await page.locator('video').evaluate(v=>v.classList.contains('mirrored')));
 await page.locator('[data-loop]').click();assert.equal(await page.locator('video').evaluate(v=>v.loop),false);
 await page.locator('[data-playing]').click();await page.waitForFunction(()=>!document.querySelector('video').paused);await page.locator('[data-playing]').click();
 }
 await page.goto(base+'#settings');await row.getByRole('button',{name:'저장 해제'}).click();await row.getByRole('button',{name:'저장',exact:true}).waitFor();
 assert.equal(await page.evaluate(async src=>!!(await caches.match(src)),clip.src),false);
 await page.goto(base+'#exercise/bench');
 await page.locator('[data-add-personal]').click();
 await page.locator('[name="groupName"]').fill('오프라인 근력');
 await page.locator('[data-save-custom]').click();
 await page.locator('[data-custom-start]').click();
 await page.locator('#set-input [name="reps"]').fill('7');
 await page.locator('[data-a="complete"]').click();
 await page.reload();
 await page.locator('[data-session-name]').waitFor();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('climblab-athlete-v2')).active.setLogs.at(-1).reps),7);
 assert.deepEqual(errors,[]);console.log(engine.name(),b.version(),core.length+' cached core resources, offline personal group/set log, MP4 range and removal passed');await ctx.close();
 }finally{await b.close();if(origin&&origin.exitCode===null&&!origin.killed)origin.kill();}
}
