const assert=require('node:assert/strict'), {spawn}=require('node:child_process');
const { chromium }=require('playwright-core');
const port=Number(process.env.PIN_TEST_PORT||4939), origin='http://127.0.0.1:'+port;
async function waitServer(){for(let i=0;i<40;i++){try{if((await fetch(origin)).ok)return;}catch{}await new Promise(r=>setTimeout(r,75));}throw Error('Server unavailable');}
(async()=>{
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:require('node:path').resolve(__dirname,'..'),stdio:'ignore'});
  let browser;
  try{
    await waitServer();
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const p=await browser.newPage({viewport:{width:390,height:840},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(10000);
    const errors=[], external=new Set, missing=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.add(r.url());});
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))missing.push(r.url());});
    await p.addInitScript(()=>{
      const prefix='fractions-journey-v2:';
      if(localStorage.getItem('pin-test-fixture'))return;
      localStorage.setItem('pin-test-fixture','1');
      localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
      const learner={ stage:4,visited:[1,2,4],diagnosticIndex:5,diagnosticStarted:true };
      localStorage.setItem(prefix+'profile:زيتون',JSON.stringify(learner));
      localStorage.setItem(prefix+'profile:برتقال',JSON.stringify(learner));
    });
    await p.goto(origin,{waitUntil:'domcontentloaded'});
    const dialog=p.locator('#profilePinDialog');
    async function enter(name) {
      await p.locator('#studentWelcomeName').fill(name);
      await p.locator('#welcomeStudentStep [type=submit]').click();
    }
    async function pin(name,hold) {
      await p.locator('#profilePinCurrent').fill(name);
      await p.locator('#profilePinSubmit').click();
      if(hold)await dialog.waitFor({state:'visible'}); else await dialog.waitFor({state:'hidden'});
    }
    await enter('زيتون');
    await p.locator('#stageContainer[data-stage="2"],#stageContainer[data-stage="4"]').waitFor();
    await p.evaluate(()=>{state.completedTasks.add(2);FractionJourney.save();openProfilePrivacy();});
    await p.locator('#profilePinManage').click();
    await p.locator('#profilePinNew').fill('٤٩٣٦');
    await p.locator('#profilePinRepeat').fill('٤٩٣٦');
    await p.locator('#profilePinSubmit').click();
    await dialog.waitFor({state:'hidden'});
    assert.equal(await p.evaluate(()=>FractionJourney.pinEnabled),true);
    await p.locator('#profilePinLock').click();
    await p.locator('#studentWelcomeName').waitFor();
    assert.equal(await p.evaluate(()=>FractionJourney.isCurrentName&&!!FractionJourney.activeProfileName),false);
    await p.evaluate(()=>openPassport());
    assert.equal(await p.locator('.passport-stamp').count(),0);
    await p.keyboard.press('Escape');
    await enter('زيتون');
    await dialog.waitFor({state:'visible'});
    await pin('0000',true);
    await p.waitForFunction(()=>document.getElementById('profilePinError').textContent!=='جارٍ التحقق…');
    assert.equal(await dialog.isVisible(),true);
    await pin('4936',false);
    assert.deepEqual(await p.evaluate(()=>[FractionJourney.activeProfileName,state.completedTasks.has(2)]),['زيتون',true]);
    await p.reload({waitUntil:'domcontentloaded'});
    assert.equal(await p.evaluate(()=>!!FractionJourney.activeProfileName),false);
    await enter('زيتون');
    await dialog.waitFor({state:'visible'});
    await pin('٤٩٣٦',false);
    assert.equal(await p.evaluate(()=>state.completedTasks.has(2)),true);
    await p.evaluate(()=>openProfilePrivacy());
    await p.locator('#profilePinManage').click();
    await p.locator('#profilePinCurrent').fill('4936');
    await p.locator('#profilePinNew').fill('٨٤٢١');
    await p.locator('#profilePinRepeat').fill('٨٤٢١');
    await p.locator('#profilePinSubmit').click();
    await dialog.waitFor({state:'hidden'});
    await p.locator('#profilePinLock').click();
    await enter('زيتون');
    await dialog.waitFor({state:'visible'});
    await pin('8421',false);
    await p.evaluate(()=>openProfilePrivacy());
    await p.locator('#profilePinRemove').click();
    await pin('8421',false);
    await p.waitForFunction(()=>!FractionJourney.pinEnabled);
    await p.reload({waitUntil:'domcontentloaded'});
    assert.equal(await p.evaluate(()=>FractionJourney.activeProfileName),'زيتون');
    await p.evaluate(()=>openProfilePrivacy());
    await p.locator('#privacyDeleteChoose').click();
    await p.locator('#privacyDeleteConfirm').click();
    await p.waitForFunction(()=>!localStorage.getItem('fractions-journey-v2:profile:زيتون'));
    assert.equal(await p.evaluate(()=>Boolean(localStorage.getItem('fractions-journey-v2:profile:برتقال'))),true);
    await enter('برتقال');
    assert.equal(await dialog.count(),1);
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await p.evaluate(()=>FractionJourney.activeProfileName),'برتقال');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual([...external],[]);
    console.log('PASS optional setup, Arabic digits, disallowed wrong PIN, UI lock/reload, isolated restoration, change/remove, targeted deletion; no request outside the site');
  } finally {await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
