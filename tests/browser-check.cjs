/* Run with Playwright installed and its Chromium browser downloaded. */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { cp, readFile, mkdtemp, rm } = require('node:fs/promises');
const { setTimeout: wait } = require('node:timers/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const assert = require('node:assert/strict');

const host='http://127.0.0.1:8765';
const click=(p,action,id)=>p.locator('[data-act="'+action+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();
const submit=p=>p.locator('#modal button[type=submit]').click();
const heading=(p,pattern)=>p.locator('h1').filter({hasText:pattern}).waitFor();
const sessionCount=p=>p.evaluate(()=>UI.s.attempts.length);
const navigate=(p,route)=>p.locator('#nav a[href="#'+route+'"]').click();
const saved=p=>p.locator('#modal').waitFor({state:'hidden'});

(async()=>{
  const scratch=await mkdtemp(join(tmpdir(),'studyflow-check-'));
  const webRoot=join(scratch,'public'),baseline=process.env.STUDYFLOW_BASELINE,current=resolve('public');
  await cp(baseline||current,webRoot,{recursive:true});
  const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory',webRoot],{stdio:'ignore'});
  let browser;
  try{
    for(let tries=0;tries<30;tries++){
      if(await fetch(host).then(r=>r.ok).catch(()=>false))break;
      if(tries===29)throw Error('Test site did not start.');
      await wait(150);
    }
    browser=await chromium.launch();
    if(baseline){
      const previous=await browser.newContext();
      let page=await previous.newPage();
      await page.goto(host+'/app.html#dashboard');
      await page.waitForFunction(()=>navigator.serviceWorker.controller&&UI.s);
      await page.evaluate(async()=>{
        await UI.save(s=>{
          const item=s.items.find(i=>i.id==='insurance');
          Study.recordAttempt(s,item,'100',Study.grade(item,'100'),{id:'legacy-check',session:'legacy-session',now:Date.now(),hinted:false,seconds:11});
        });
        const data=await Store.personal('migration-test-key');
        data.courses.push(Study.record({name:'Legacy private course',priority:2}));
        await Store.write(data);
      });
      await wait(1100);
      await cp(current,webRoot,{recursive:true});
      await page.evaluate(async()=>(await navigator.serviceWorker.getRegistration()).update());
      await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting));
      console.log('StudyFlow 1.1 installed. Closing the 1.0 tab to allow activation.');
      await page.close();
      page=await previous.newPage();
      await page.goto(host+'/app.html#dashboard',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(async()=>UI.s?.attempts.some(a=>a.id==='legacy-check')&&
        (await caches.keys()).includes('studyflow-shell-1.1.0')&&!(await caches.keys()).includes('studyflow-shell-1.0.0'));
      assert.equal(await page.evaluate(async()=>(await Store.personal('migration-test-key')).courses[0].name),'Legacy private course');
      await previous.close();
      console.log('Passed: real service worker update from 1.0 to 1.1 preserves guest review history and encrypted personal data.');
    }
    const dashboardContext=await browser.newContext({timezoneId:'UTC'});
    const dashboard=await dashboardContext.newPage();
    await dashboard.goto(host+'/app.html#dashboard');
    await heading(dashboard,/Dashboard/);
    await dashboard.evaluate(async()=>{
      await UI.save(s=>{
        s.prefs.start='00:00';s.prefs.end='23:59';s.prefs.bed='23:59';
        s.prefs.weekly.fill(60);
      });
      UI.render();
    });
    await click(dashboard,'start-block');
    await heading(dashboard,/Recall practice/);
    await dashboardContext.close();
    const context=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(host+'/');
    await page.getByRole('heading',{name:'Did it work?'}).waitFor();
    await page.getByRole('link',{name:'Open review'}).click();
    await heading(page,/Smart Review/);
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.locator('[name=kind]').selectOption('journal');
    await click(page,'start-review');
    await heading(page,/Recall practice/);
    assert.equal(await page.getByText('Answer key',{exact:true}).count(),0);
    const rows=page.locator('#journal-rows tr');
    await rows.nth(0).getByLabel('Account',{exact:true}).fill('Cash');
    await rows.nth(0).getByLabel('Debit',{exact:true}).fill('150');
    await rows.nth(1).getByLabel('Account',{exact:true}).fill('Service Revenue');
    await rows.nth(1).getByLabel('Credit',{exact:true}).fill('150');
    await click(page,'answer-item');
    await page.getByText('The accounts and their debit or credit sides are correct.',{exact:false}).waitFor();
    assert.equal(await page.locator('.answer-comparison').getByText('Incorrect amount',{exact:true}).count(),2);
    await click(page,'finish-review');
    await heading(page,/Session summary/);
    await navigate(page,'mistakes');
    await page.getByText('Unresolved',{exact:true}).last().waitFor();
    await click(page,'similar-question','cash-service');
    await heading(page,/Recall practice/);
    await click(page,'finish-review');
    assert.equal(await sessionCount(page),1);

    await context.setOffline(true);
    await page.close();
    const offline=await context.newPage();
    offline.on('pageerror',error=>errors.push(error.message));
    await offline.goto(host+'/app.html#planner');
    await heading(offline,/Smart Study Planner/);
    await click(offline,'day-budget');
    await offline.locator('#modal [name=minutes]').fill('0');
    await submit(offline);
    await saved(offline);
    await offline.getByRole('heading',{name:'0 min scheduled'}).waitFor();
    await navigate(offline,'review');
    await offline.locator('[name=kind]').selectOption('number');
    await click(offline,'start-review');
    await heading(offline,/Recall practice/);
    await offline.locator('#response input').fill('100');
    await click(offline,'answer-item');
    await offline.getByText('Answer key',{exact:true}).waitFor();
    await click(offline,'rate','Good');
    await offline.waitForFunction(()=>UI.s.attempts.at(-1).rating==='Good');
    await click(offline,'finish-review');
    await heading(offline,/Session summary/);
    assert.equal(await sessionCount(offline),2);

    await navigate(offline,'settings');
    const download=offline.waitForEvent('download');
    await click(offline,'export');
    const backup=join(scratch,'guest.json');
    await (await download).saveAs(backup);
    assert.equal(JSON.parse(await readFile(backup,'utf8')).data.attempts.length,2);
    await click(offline,'import');
    await offline.locator('#modal input[type=file]').setInputFiles(backup);
    await submit(offline);
    await offline.getByRole('heading',{name:'Replace workspace data?'}).waitFor();
    await submit(offline);
    await saved(offline);
    assert.equal(await sessionCount(offline),2);

    await offline.locator('#profile').click();
    await offline.locator('#modal [name=pass]').fill('browser-test-key');
    await offline.locator('#modal [name=confirm]').fill('browser-test-key');
    await submit(offline);
    await offline.getByRole('heading',{name:'Set up StudyFlow'}).waitFor();
    await offline.locator('#modal [name=course]').fill('Private browser test');
    await submit(offline);
    await saved(offline);
    assert.equal(await sessionCount(offline),0);
    await offline.locator('#profile').click();
    await offline.waitForFunction(()=>UI.s?.kind==='guest');
    assert.equal(await sessionCount(offline),2);
    assert.equal(await offline.evaluate(()=>UI.s.courses.some(c=>c.name==='Private browser test')),false);
    await offline.setViewportSize({width:390,height:844});
    await offline.locator('#menu').click();
    await navigate(offline,'analytics');
    await heading(offline,/Learning analytics/);
    assert.ok(await offline.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('Passed: Accounting feedback, review summary, offline reopen and navigation, planner edit, scheduled review, file backup and restore, private workspace isolation, and phone layout.');
  } finally {
    await browser?.close();
    if(server.exitCode===null&&server.pid){server.kill();await once(server,'exit');}
    await rm(scratch,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
