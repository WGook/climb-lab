import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,webkit} from 'playwright';

const base=process.env.CLIMB_TEST_URL||'http://127.0.0.1:4173/';
const scanner='/usr/lib/x86_64-linux-gnu/gstreamer1.0/gstreamer-1.0/gst-plugin-scanner';
for(const [name,engine] of Object.entries({chromium,webkit})){
  const env=name==='webkit' && process.platform==='linux' ? {...process.env,
    WEBKIT_GST_DISABLE_GL_SINK:'1',WEBKIT_GST_DMABUF_SINK_DISABLED:'1',
    ...(existsSync(scanner)?{GST_PLUGIN_SCANNER:scanner}:{})} : process.env;
  const browser=await engine.launch({env});
  try{
    const context=await browser.newContext({locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:{width:name==='webkit'?375:390,height:750},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(8000);
    const cal=op=>page.locator('[data-cal-action="'+op+'"]');
    const form=page.locator('dialog form');
    const input=id=>form.locator('[name="'+id+'"]');
    const save=()=>form.getByRole('button',{name:'저장',exact:true}).click();
    await page.goto(base);
    await page.locator('.mobile-nav [href="#calendar"]').click();
    await page.locator('.cal-grid').waitFor();
    const [yesterday,today,tomorrow]=await page.evaluate(async()=>{
      const {localDay}=await import('./src/calendar-domain.js');
      return [-1,0,1].map(n=>{const d=new Date();d.setDate(d.getDate()+n);return localDay(d);});
    });
    const gotoDay=async day=>{
      await page.goto(base+'#calendar/'+day);
      await page.locator('[data-day="'+day+'"][aria-pressed="true"]').waitFor();
    };
    await cal('next').click();await cal('prev').click();await cal('today').click();
    const todayCell=page.locator('[data-day="'+today+'"]');
    await todayCell.focus();await page.keyboard.press('ArrowLeft');
    await page.waitForURL('**/#calendar/'+yesterday);
    await cal('add').click();
    assert.equal(await input('status').inputValue(),'done');
    await input('title').fill('저녁 볼더링 <기록>');
    await input('pick').selectOption('pull');await input('pick').selectOption('halo');
    await input('notes').fill('지난 운동 메모');
    await save();assert.match(await page.locator('.cal-item').innerText(),/수행[\s\S]*저녁 볼더링 <기록>[\s\S]*플레이트 헤일로/);
    await cal('edit').click();await form.locator('[data-unpick="halo"]').click();
    await save();assert.doesNotMatch(await page.locator('.cal-item').innerText(),/헤일로/);
    await page.getByLabel('날짜로 이동').fill(tomorrow);
    await page.waitForURL('**/#calendar/'+tomorrow);await cal('add').click();
    await input('routine').selectOption('A');
    assert.equal(await input('date').inputValue(),tomorrow);
    assert.equal(await input('status').locator('[value="done"]').evaluate(o=>o.disabled),true);
    await input('notes').fill('저녁 훈련');await save();await page.reload();await page.locator('.cal-item').waitFor();
    assert.equal(await cal('start').count(),0);
    await page.goto(base+'#home');await page.locator('.calendar-next').click();
    await cal('edit').click();await input('date').fill(today);await save();
    await cal('start').click();await page.locator('#set-input').waitFor();
    await page.locator('[data-a="complete"]').click();await page.locator('[data-a="finish"]').click();
    await page.locator('dialog button[type="submit"]').click();
    await gotoDay(today);
    assert.equal(await page.locator('.cal-item').count(),1);
    assert.match(await page.locator('.cal-item').innerText(),/부분 수행[\s\S]*사이클/);
    await cal('detail').click();await page.locator('.w-logs li').first().waitFor();
    await page.locator('dialog [data-close]').click();
    await gotoDay(yesterday);await cal('remove').click();await cal('cancel').click();
    assert.equal(await page.locator('.cal-item').count(),1);
    await cal('remove').click();await cal('delete').click();await page.locator('.cal-empty').waitFor();
    await gotoDay(tomorrow);await cal('add').click();await input('title').fill('산책');await save();
    await gotoDay(today);await cal('add').click();await input('title').fill('이완 운동');await save();
    await cal('done').click();await input('notes').fill('산책 후 스트레칭');await save();
    assert.match(await page.locator('.cal-item').last().innerText(),/수행[\s\S]*산책 후 스트레칭/);
    // Attach a separately started session and check that the agenda counts it once.
    await page.evaluate(async()=>{
      const {beginSession,finishSession}=await import('./src/athlete.js');
      const {buildPlan}=await import('./src/domain.js');
      const session=beginSession(buildPlan('B'));finishSession(session.id);
    });
    await page.reload();await cal('add').click();await input('routine').selectOption('B');await save();
    await cal('link').click();await page.locator('dialog [data-match="0"]').click();
    assert.equal(await page.locator('.cal-item').count(),3);
    assert.equal(await cal('link').count(),0);
    const storageState=await context.storageState();
    for(const width of [375,390,430,844,1280]){
      const mobile=width<1000;
      const device=await browser.newContext({storageState,viewport:{width,height:width===844?390:800},isMobile:mobile,hasTouch:mobile});
      try{
        const screen=await device.newPage();await screen.goto(base+'#calendar/'+today);
        await screen.locator('.cal-item').first().waitFor();
        const sizes=await screen.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
        assert.ok(sizes[0]<=sizes[1]+1,'화면 너비 '+width+' · '+sizes);
      }finally{await device.close();}
    }
    assert.deepEqual(errors,[]);
    console.log(name+' '+browser.version()+' · 일정 추가·이동·수정·삭제, 달력 훈련 시작, 부분 수행 기록, 모바일·데스크톱 화면 통과');
  }finally{await browser.close();}
}
