/* Real, isolated offline regression with an in-place v112 -> current upgrade.
 * CHROMIUM_PATH=/path/to/chromium node tests/closeout-offline.cjs
 * CLOSEOUT_WEBKIT=1 runs the additional fresh opt-in smoke in Playwright WebKit.
 */
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const {chromium, webkit} = require('playwright-core');

const repo = path.resolve(__dirname,'..');
const v112 = process.env.CLOSEOUT_BASE || 'f2f77aee8edc27ecc8164513430d08f7a81dadac';
const name = 'مستكشف دون اتصال';
const mount = '/closeout/';
const ar = value => String(value).replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]);
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
const pageErrors = [];
const unexpected = [];
const beforeUpgrade = [];
const duringUpgrade = [];
const updateRequests = [];
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.mp4':'video/mp4','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const client = {viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',acceptDownloads:true};

function manifest(root) {
  const x={};
  vm.runInNewContext(fs.readFileSync(path.join(root,'learning/precache.js'),'utf8'),x);
  return x.JOURNEY_CACHE;
}

async function buildFixtures(temp) {
  const previous=path.join(temp,'previous'), current=path.join(temp,'current');
  await Promise.all([fsp.mkdir(previous),fsp.mkdir(current)]);
  const tar=execFileSync('git',['archive',v112],{cwd:repo,maxBuffer:100*1024*1024});
  execFileSync('tar',['-xf','-','-C',previous],{input:tar});
  for(const file of ['index.html','sw.js','learning','tools','audio','book','media','vendor']) await fsp.cp(path.join(repo,file),path.join(current,file),{recursive:true});
  execFileSync('python3',['tools/precache.py'],{cwd:current});
  assert.notEqual(manifest(previous).release,manifest(current).release,'run with an actual changed checkout');
  return {previous,current};
}

function serve(rootForRequest) {
  return http.createServer(async(req,res)=>{
    const filePath=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (filePath==='/favicon.ico') {res.writeHead(204).end();return;}
    if (!filePath.startsWith(mount)) {res.writeHead(404).end();return;}
    const root= rootForRequest();
    const relative=filePath.slice(mount.length)||'index.html';
    const file=path.resolve(root,relative);
    if (!file.startsWith(root+path.sep)) {res.writeHead(403).end();return;}
    try {
      const stats=await fsp.stat(file);
      assert.equal(stats.isFile(),true);
      const mime=types[path.extname(file)]||'application/octet-stream';
      if(process.env.CLOSEOUT_DEBUG==='1'&&['index.html','sw.js','learning/precache.js'].includes(relative))
        updateRequests.push([path.basename(root),relative]);
      res.setHeader('Cache-Control','no-cache');res.setHeader('Content-Type',mime);res.setHeader('Accept-Ranges','bytes');
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start=range?Number(range[1]):0;
      const end=range&&range[2]?Math.min(Number(range[2]),stats.size-1):stats.size-1;
      if (range && (start> end || start>=stats.size)) {res.writeHead(416,{'Content-Range':'bytes */'+stats.size}).end();return;}
      res.setHeader('Content-Length',end-start+1);
      if (range) {res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stats.size);}
      if(req.method==='HEAD') {res.end();return;}
      const stream=fs.createReadStream(file,{start,end});
      res.once('close',()=>stream.destroy());
      stream.on('error',()=>res.end()).pipe(res);
    } catch {res.writeHead(404).end();}
  });
}

async function watch(page,base) {
  page.setDefaultTimeout(14000);
  page.on('pageerror',e=>pageErrors.push(e.message));
  page.on('request',r=>{
    const url=new URL(r.url());
    if(url.origin!==base&&!['blob:','data:'].includes(url.protocol))unexpected.push(r.url());
  });
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))unexpected.push(r.status()+' '+r.url());});
  await page.addInitScript(()=>{
    // Fixture controls only playback preference, never seeds answers or achievements.
    if(!localStorage.getItem('fractions-accessibility'))localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
    const native=HTMLMediaElement.prototype.play;
    window.sampleAudio=[];
    HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')sampleAudio.push(this);return native.call(this);};
  });
}

const button=(p,command)=>p.locator('button[onclick="'+command+'"]:visible').first();
const status=p=>p.locator('#offlineStatus');
async function ready(p,url) {
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#studentWelcomeName').waitFor();
}
async function tools(p) {
  const details=p.locator('#journeyExtras');
  if(!await details.locator('summary').isVisible()) await p.locator('#mobileJourneyMenu').click();
  if(await details.getAttribute('open')===null) await details.locator('summary').click();
}
async function section(p,id) {
  const target=p.locator('#journeyNav [onclick="goToStage('+id+')"]');
  if(!await target.isVisible()) {
    if(!await p.locator('#calmMapToggle').isVisible()) await p.locator('#mobileJourneyMenu').click();
    await p.locator('#calmMapToggle').click();
  }
  await target.click();
  await p.waitForFunction(id=>document.querySelector('#stageContainer').dataset.stage===String(id),id);
}
async function prepare(p) {
  await p.waitForFunction(()=>navigator.serviceWorker.controller&&!document.querySelector('#offlinePrepare').hidden);
  assert.deepEqual(await p.evaluate(()=>caches.keys()),[],'no bulk cache on fresh visit');
  assert.match(await status(p).textContent(),/اختياري/);
  await tools(p);
  await p.locator('#offlinePrepare').click();
  await p.waitForFunction(()=>document.querySelector('#offlineStatus').textContent.includes('الرحلة جاهزة'),null,{timeout:90000});
  assert.equal(await p.evaluate(async()=>{
    const keys=(await caches.keys()).filter(key=>key.includes(':part'));
    const counts=await Promise.all(keys.map(async key=>(await (await caches.open(key)).keys()).length));
    return counts.reduce((sum,n)=>sum+n,0)===Object.keys(JOURNEY_CACHE.files).length+1;
  }),true,'complete prepared package');
}
async function start(p) {
  await p.locator('#studentWelcomeName').fill(name);
  await p.locator('#welcomeStudentStep [type=submit]').click();
  await p.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
  for(const q of Object.values(await p.evaluate(()=>FractionContent.diagnostic))) {
    await button(p,'FractionJourney.answerDiagnostic('+((q.answer+1)%q.options.length)+')').click();
  }
  await p.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
}
async function heard(p,pattern) {
  await p.waitForFunction(pattern=>sampleAudio.some(audio=>!audio.paused&&audio.currentTime>.1&&new RegExp(pattern).test(audio.currentSrc)),pattern);
}
async function lesson(p) {
  return p.evaluate(()=>JSON.parse(localStorage.getItem('fractions-journey-v2:profile:'+state.studentName)).activity);
}
async function correctLesson(p) {
  const l=await lesson(p), q=l.supportItems?.[l.phase]?.question||l.row.question;
  if(q.work){
    const w=q.work;
    if(w.type==='terms'){
      await p.locator('.fj-performance input').nth(0).fill(String(w.target));await p.locator('.fj-performance input').nth(1).fill(String(w.total));
    }else if(w.type==='order'){
      for(const n of w.ordered)await p.locator('.fj-performance .fj-build-row button').nth(n).click();
      await p.locator('.fj-performance select').selectOption(String(w.reason));
    }else if(w.type==='equal'){
      for(let i=1;i<w.groups;i++)await p.locator('.fj-performance .fj-build-row button').nth(i*w.total/w.groups-1).click();
    }else{
      for(let i=Math.min(w.target,w.initial||0);i<Math.max(w.target,w.initial||0);i++)await p.locator('.fj-performance .fj-build-row button').nth(i).click();
    }
    await button(p,'FractionJourney.checkWork()').click();
  }else if(q.build){
    for(let i=0;i<q.build.numerator;i++)await p.locator('.fj-build-row button').nth(i).click();
    await p.getByRole('button',{name:'تحقّق من الكسر',exact:true}).click();
  }else await button(p,'FractionJourney.answer('+q.answer+')').click();
}

async function learningOffline(p) {
  await section(p,1);
  const puzzle=p.locator('#welcomePuzzleCanvas [data-piece]').first();
  const initial=await puzzle.getAttribute('aria-pressed');
  await puzzle.focus();await p.keyboard.press('Enter');
  assert.notEqual(await puzzle.getAttribute('aria-pressed'),initial);
  await button(p,'resetWelcomePuzzle()').click();
  assert.equal(await puzzle.getAttribute('aria-pressed'),initial);
  console.log('PASS offline welcome puzzle changes and reassembles from keyboard');

  await section(p,2);
  const stations=await p.evaluate(()=>HOTSPOTS.map(h=>h.fraction));
  for(const [i,[num,den]] of stations.entries()){
    await button(p,'selectHotspot('+i+')').click();
    assert.equal(await p.locator('.harvest-slot').count(),den);
    await button(p,'IslandGuide.replay()').click();
    await p.waitForFunction(()=>lastLearningAudio?.type==='generated' && lastLearningAudio.text===HOTSPOTS[state.activeHotspot].speech &&
      !generatedNarrationAudio.paused && generatedNarrationAudio.currentTime>.1);
    await p.locator('.harvest-slot').first().click();
    assert.equal(await p.locator('.harvest-slot[aria-pressed=true]').count(),1);
    await p.locator('.harvest-slot').first().click();
    assert.equal(await p.locator('.harvest-slot[aria-pressed=true]').count(),0);
    for(let j=0;j<num;j++)await p.locator('.harvest-slot').nth(j).click();
    await button(p,'checkMapMission()').click();
    assert.equal(await p.locator('.map-passport .done').count(),i+1);
  }
  assert.equal(await p.locator('.island-certificate').isVisible(),true);
  console.log('PASS offline olive farm, oil press and soap factory: add/undo, audio and all three mission checks');

  await section(p,3);
  await p.getByRole('button',{name:'افتح الكتاب',exact:true}).click();
  await p.locator('#kas-book [data-bk-play]').click();
  await heard(p,'(?:book/voices/|media/)');
  await p.getByRole('button',{name:'جرّب بنفسك',exact:true}).click();
  await p.locator('#kas-book [data-bks-part=top]').click();
  assert.match(await p.locator('.bk-answer').textContent(),/أحسنت/);
  await p.locator('#kas-book select').selectOption('6');
  assert.match(await p.locator('#bk-heading').textContent(),/متكافئة/);
  const media=await p.evaluate(async()=>{const r=await fetch('book/quarter.mp4',{headers:{Range:'bytes=0-127'}});return [r.status,(await r.arrayBuffer()).byteLength];});
  assert.deepEqual(media,[206,128]);
  console.log('PASS offline story book narration, numerator challenge, page navigation and real cached video seek');

  await section(p,4);
  for(const id of ['m1','m2','m3','m4']){
    await button(p,'pickMatchRight(\''+id+'\')').click();await button(p,'pickMatchLeft(\''+id+'\')').click();
  }
  assert.equal(await p.evaluate(()=>state.completedTasks.has(4)),true);
  await section(p,6);
  const range=p.locator('#stageContainer input[type=range]').first();
  const n=await range.inputValue(); await range.focus();await p.keyboard.press('Home');
  if(n==='0'){await range.focus();await p.keyboard.press('End');}
  assert.notEqual(await range.inputValue(),n);
  for(const [i,a] of (await p.evaluate(()=>LAB_EXERCISES.map(q=>q.correct))).entries()){
    await button(p,'setLabTab('+i+')').click();await button(p,'answerLab('+a+')').click();
  }
  assert.equal(await p.evaluate(()=>state.completedTasks.has(6)),true);
  await section(p,7);
  for(const [i,order] of (await p.evaluate(()=>ORDER_CHALLENGES.map(q=>q.solution))).entries()){
    await button(p,'setOrderChallenge('+i+')').click();
    for(const id of order)await button(p,'addOrderTile(\''+id+'\')').click();
    await button(p,'checkOrder()').click();
  }
  assert.equal(await p.evaluate(()=>state.completedTasks.has(7)),true);
  console.log('PASS offline all four matching pairs, interactive lab and both arithmetic exercises, both ordering exercises');

  await p.locator('#fjLaunch').click();
  await p.locator('#fractionActivity select').selectOption('representation');
  const first=(await lesson(p)).row.question;
  const errors=first.options.map((_,i)=>i).filter(i=>i!==first.answer);
  assert.ok(errors.length>=2);
  for(const i of errors.slice(0,2))await button(p,'FractionJourney.answer('+i+')').click();
  const foundation=await lesson(p);
  assert.equal(foundation.phase,'foundation');
  assert.notEqual(foundation.supportItems.foundation.question.text,first.text);
  await correctLesson(p);
  assert.equal((await lesson(p)).phase,'verification');
  await correctLesson(p);
  assert.match(await p.locator('.fj-feedback').textContent(),/أحسنت/);
  await p.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
  console.log('PASS offline adaptive practice: deliberately wrong twice, different foundation and verification, actual answers');

  await section(p,8);
  for(const [i,a] of (await p.evaluate(()=>LISTEN_TABS.map(q=>q.correct))).entries()){
    await button(p,'setListenTab('+i+')').click();
    await button(p,'toggleListenAudio()').click();
    await p.waitForFunction(()=>lastLearningAudio?.type==='generated' && lastLearningAudio.text===LISTEN_TABS[state.listenTab].transcript &&
      !generatedNarrationAudio.paused && generatedNarrationAudio.currentTime>.1);
    if(await button(p,"focusLessonStep('listen',true)").isVisible())await button(p,"focusLessonStep('listen',true)").click();
    await button(p,'answerListen('+a+')').click();
  }
  assert.equal(await p.evaluate(()=>state.completedTasks.has(8)),true);
  await tools(p);await p.locator('#btnDialogue').click();
  await p.locator('#dlgSpeakBtn').click();
  await p.waitForFunction(()=>!voicePlayer.paused&&voicePlayer.currentTime>.1);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>voicePlayer.paused),true);
  console.log('PASS offline both recorded word problems with real answers and dialogue playback/pause');
}

async function finalQuestions(p,score) {
  const questions=await p.evaluate(()=>FractionFinal.questions(state.finalAssessment).map(q=>{
    const right=FractionFinal.correctAnswer(q);
    const wrong=q.kind==='choice'?(right+1)%q.options.length:q.kind==='construct'?
      Array.from({length:q.target===1?2:1},(_,i)=>i):
      q.fields.map((f,i)=>i===0?String(Number(right[i])>f.min?f.min:f.min+1):right[i]);
    return {...q,right,wrong};
  }));
  for(const [i,q] of questions.entries()){
    const answer=i<score?q.right:q.wrong;
    if(q.kind==='choice')await p.locator('.final-choice').nth(answer).click();
    else if(q.kind==='number')for(const [j,value] of answer.entries())await p.locator('#finalField'+j).fill(ar(value));
    else for(const j of answer)await p.locator('.final-piece').nth(j).click();
    if(i<questions.length-1)await p.getByRole('button',{name:'السؤال التالي',exact:true}).click();
  }
  await p.getByRole('button',{name:'إرسال الإجابات',exact:true}).click();
  assert.equal(await p.locator('#finalReviewHeading').innerText(),'نتيجتك: '+ar(score)+' من '+ar(questions.length));
  return questions;
}

async function rewardsOffline(p) {
  await tools(p);await p.locator('#journeyExtras [onclick="openPassport()"]').click();
  assert.equal(await p.locator('.passport-stamp').count(),8);
  assert.ok(await p.locator('.passport-stamp.earned').count()>=4);
  assert.match(await p.locator('.fj-tree').textContent(),/شجرة جذوري/);
  assert.match(await p.locator('.rg-treecard').textContent(),/شجرة حكايات التراث/);
  await p.keyboard.press('Escape');
  await section(p,9);
  const first=await finalQuestions(p,0);
  assert.equal(await p.locator('#rootsGiftFinale').count(),0);
  assert.equal(await p.evaluate(()=>hasJourneyCertificate()),false);
  await p.getByRole('button',{name:'محاولة جديدة بأرقام مختلفة',exact:true}).click();
  const again=await finalQuestions(p,6);
  for(const q of again)assert.notEqual(q.prompt,first.find(o=>o.pattern===q.pattern).prompt);
  assert.equal(await p.evaluate(()=>hasJourneyCertificate()&&state.completedTasks.has(9)),true);
  await p.getByRole('button',{name:'فتح الشهادة في الجواز',exact:true}).click();
  assert.match(await p.locator('#journeyCertificate').textContent(),new RegExp(name));
  const save=p.waitForEvent('download');
  await p.getByRole('button',{name:/حفظ الشهادة PNG/}).click();
  assert.equal((await fsp.readFile(await (await save).path())).subarray(1,4).toString(),'PNG');
  await p.evaluate(()=>{window.print=()=>{window.qaPrint=document.body.classList.contains('printing-certificate');};});
  await p.getByRole('button',{name:/طباعة أو حفظ PDF/}).click();
  await p.waitForFunction(()=>window.qaPrint===true);
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await p.keyboard.press('Escape');
  const gift=p.locator('#rootsGiftFinale');
  await gift.locator('[data-rg=open]').click();
  await gift.locator('[data-rg=step]').waitFor();
  const id=await p.evaluate(()=>RootsGift.snapshot().activeId);
  await gift.locator('[data-rg="voice:'+id+'"]').click();
  await heard(p,'book/roots/'+id+'\\.mp3(?:$|\\?)');
  for(let i=0;i<8&&await gift.locator('[data-rg=step]').count();i++)await gift.locator('[data-rg=step]').click();
  await gift.locator('[data-rg=quiz]').click();
  const correct=await p.evaluate(id=>RootsGiftData.find(g=>g.id===id).correct,id);
  await gift.locator('[data-rg="answer:'+correct+'"]').click();
  assert.ok(await p.evaluate(id=>RootsGift.snapshot().learned.includes(id),id));
  await gift.locator('[data-rg=passport]').click();
  assert.equal(await p.locator('#passportContent [data-rg="archive:'+id+'"]').count(),1);
  assert.match(await p.locator('.rg-treecard').textContent(),/شجرة حكايات التراث/);
  await p.keyboard.press('Escape');
  console.log('PASS offline passport/two trees, all-wrong denial, 6/7 true retake, certificate PNG/print hook and real gift craft+quiz+archive',id);
  return id;
}

(async()=>{
  const temp=await fsp.mkdtemp(path.join(os.tmpdir(),'fractions-closeout-offline-'));
  let server,context,browser;
  try {
    const {previous,current}=await buildFixtures(temp);
    const old=manifest(previous).release, next=manifest(current).release;
    let app=previous;
    server=serve(()=>app);
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port, url=base+mount;
    if(process.env.CLOSEOUT_WEBKIT==='1'){
      app=current;
      browser=await webkit.launch();context=await browser.newContext(client);
      const p=await context.newPage();await watch(p,base);await ready(p,url);await prepare(p);
      console.log('PASS Linux Playwright WebKit fresh visit has no bulk, explicit preparation has full cache');
      // A stopped origin is a real connection failure, not the WebKit debugging
      // protocol's global offline switch (which can abort navigation itself).
      await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});server=null;
      assert.equal(await p.evaluate(async()=>(await fetch('learning/final-assessment.js')).ok),true);
      await p.reload({waitUntil:'domcontentloaded'});
      await p.locator('#studentWelcomeName').waitFor();
      assert.equal(await p.evaluate(()=>JOURNEY_CACHE.release),next);
      assert.deepEqual(pageErrors,[]);assert.deepEqual(unexpected,[]);
      console.log('PASS desktop Linux Playwright WebKit engine: opt-in and offline reload; not native Safari/iOS');return;
    }
    const launch={...client,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']};
    const profile=path.join(temp,'profile');
    context=await chromium.launchPersistentContext(profile,launch);
    let p=context.pages()[0];await watch(p,base);await ready(p,url);await prepare(p);
    assert.equal(await p.evaluate(()=>JOURNEY_CACHE.release),old);
    await start(p);await section(p,6);
    const priorAnswer=await p.evaluate(()=>LAB_EXERCISES[0].correct);
    await button(p,'answerLab('+priorAnswer+')').click();
    beforeUpgrade.push(...await p.evaluate(()=>caches.keys()));
    assert.ok(beforeUpgrade.some(k=>k.includes(old+':part')));
    console.log('PASS v112 fresh no bulk, explicit full cache, real saved diagnostic and lab answer',old);

    app=current;
    await p.evaluate(async()=>{window.qaRegistration=await navigator.serviceWorker.ready;await qaRegistration.update();});
    await p.waitForFunction(()=>Boolean(window.qaRegistration.waiting),null,{timeout:90000});
    duringUpgrade.push(...await p.evaluate(()=>caches.keys()));
    if(process.env.CLOSEOUT_DEBUG==='1') console.log({old,next,updateRequests,waiting:await p.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      return new Promise(resolve=>{const ch=new MessageChannel();setTimeout(()=>resolve('no reply'),1000);
        ch.port1.onmessage=e=>resolve([reg.updateViaCache,e.data]);reg.waiting.postMessage({type:'journey-offline-status'},[ch.port2]);});
    })});
    assert.ok(duringUpgrade.some(k=>k.includes(old+':part'))&&duringUpgrade.some(k=>k.includes(next+':part')));
    assert.equal(await p.evaluate(()=>JOURNEY_CACHE.release),old);
    await p.close();
    p=await context.newPage();await watch(p,base);await ready(p,url);
    for(let i=0;i<8&&await p.evaluate(()=>JOURNEY_CACHE.release)!==next;i++){
      await delay(200);await p.reload({waitUntil:'domcontentloaded'});
    }
    assert.equal(await p.evaluate(()=>JOURNEY_CACHE.release),next);
    await p.waitForFunction(()=>document.querySelector('#offlineStatus').textContent.includes('الرحلة جاهزة'));
    assert.ok((await p.evaluate(()=>caches.keys())).every(k=>!k.includes(old+':part')));
    assert.deepEqual(await p.evaluate(()=>[state.studentName,state.labAnswers[0]]),[name,priorAnswer]);
    console.log('PASS same origin/profile real upgrade retained old caches until activation and preserved actual learner progress',next);

    // An independent first visit to the newly served version should remain opt-in.
    browser=await chromium.launch({executablePath:launch.executablePath,args:launch.args});
    const fresh=await browser.newPage(client);await watch(fresh,base);await ready(fresh,url);
    await fresh.waitForFunction(()=>navigator.serviceWorker.controller&&!document.querySelector('#offlinePrepare').hidden);
    assert.deepEqual(await fresh.evaluate(()=>caches.keys()),[]);await browser.close();browser=null;
    console.log('PASS updated-version fresh profile also has no bulk preparation');

    await context.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.querySelector('#offlineStatus').textContent.includes('الرحلة جاهزة'));
    assert.equal(await p.evaluate(()=>navigator.onLine),false);
    await learningOffline(p);
    const gift=await rewardsOffline(p);
    await context.close();context=null;
    await new Promise(resolve=>server.close(resolve));server=null;
    context=await chromium.launchPersistentContext(profile,{...launch,offline:true});
    p=context.pages()[0];await watch(p,base);await ready(p,url);
    assert.deepEqual(await p.evaluate(gift=>[state.studentName,state.labAnswers[0],state.mapSolved.size,hasJourneyCertificate(),RootsGift.snapshot().learned.includes(gift)],gift),[name,priorAnswer,3,true,true]);
    assert.equal(await p.evaluate(()=>document.fonts.check('400 16px Cairo','كسور')),true);
    assert.deepEqual(pageErrors,[]);assert.deepEqual(unexpected,[]);
    console.log('PASS cold offline browser restart with server stopped restored prior learner, progress, certificate, gift and local font; no external requests or JS errors');
  } finally {
    await context?.close();await browser?.close();
    if(server)await new Promise(resolve=>server.close(resolve));
    await fsp.rm(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);console.error({pageErrors,unexpected,beforeUpgrade,duringUpgrade});process.exitCode=1;});
