const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');

global.window = globalThis;
require('../learning/engine.js');
require('../learning/progression.js');
require('../learning/content.js');
const { concepts, diagnostic, sets, variation, variantCount } = FractionContent;
const urls = [];
const pageErrors = [];
const httpErrors = [];
const port = Number(process.env.JOURNEY_TEST_PORT || 3792);
const url = 'http://127.0.0.1:' + port + '/';
const chromiumOptions = { executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'] };

function verifyProgression() {
  const {stations,seals,bonuses,summary,completeStation} = JourneyProgress;
  assert.equal(stations.length,8);
  assert.equal(seals.length,8);
  assert.equal(bonuses.length,5);
  assert.equal(new Set(seals.map(seal=>seal.id)).size,seals.length);
  assert.equal(stations.some(station=>station.id===5),false);
  assert.equal(seals.find(seal=>seal.id===5).stationId,3);
  assert.equal(completeStation(3,new Set([3])),false);
  assert.equal(completeStation(3,new Set([3,5])),true);
  assert.deepEqual(summary(new Set([1,9,999])),{earnedSeals:1,earnedStars:1,nextSeal:seals[0]});
}

function verifyEngine() {
  const {empty,track,status,growth,recommendedLevel} = FractionEngine;
  const concept = empty();
  track(concept,{kind:'diagnostic',correct:true});
  assert.equal(status(concept),1);
  for (let i=0;i<5;i++) track(concept,{id:'a',correct:true,level:1});
  assert.equal(status(concept),1);
  track(concept,{id:'b',correct:true,level:1});
  assert.equal(recommendedLevel(concept),2);
  track(concept,{id:'c',correct:true,level:1});
  track(concept,{id:'d',correct:true,level:1});
  track(concept,{id:'station',correct:true,level:'journey'});
  track(concept,{id:'assisted-olive',correct:true,assisted:true,level:2});
  track(concept,{id:'reviewed-example',correct:true,level:'support'});
  assert.equal(status(concept),1);
  assert.equal(concept.mastered,false);
  track(concept,{id:'olive',correct:true,level:2});
  assert.equal(status(concept),2);
  assert.equal(concept.mastered,true);
  track(concept,{id:'wrong1',correct:false,level:2,error:'reversed'});
  track(concept,{id:'wrong2',correct:false,level:2,error:'reversed'});
  assert.equal(status(concept),0);
  assert.equal(concept.errors.reversed,2);
  assert.equal(concept.mastered,true);
  const restored = empty();
  track(restored,{id:'a',correct:false,level:0});
  for (const id of ['b','c','d']) track(restored,{id,correct:true,level:0});
  track(restored,{id:'a',correct:true,level:2});
  assert.equal(restored.items.find(item=>item.id==='a').assisted,true);
  assert.notEqual(status(restored),2);
  track(restored,{id:'new-olive',correct:true,level:2});
  assert.equal(status(restored),2);
  assert.equal(growth({concepts:{restored}}),6);
  console.log('PASS four independent items including an Olive challenge, excluding assisted and station evidence; earlier mastery milestones remain');
}

function verifyVariations() {
  let built = 0;
  for (const id of Object.keys(concepts)) {
    for (let level = 0; level <= 2; level++) {
      const pool = Array.from({length:variantCount}, (_,index) => variation(id,level,index));
      assert.ok(new Set(pool.map(JSON.stringify)).size >= 6, id + ' level ' + level);
      for (const item of pool) {
        if (item.build) {
          assert.ok(item.build.numerator > 0 && item.build.numerator < item.build.denominator);
          built++;
        } else {
          assert.equal(item.answer,0);
          assert.equal(new Set(item.options.map(option=>JSON.stringify(option))).size,item.options.length);
        }
      }
    }
  }
  assert.ok(built > 0);
  console.log('PASS differentiated numerical question generator, unique options and valid construction targets');
}

function watch(page) {
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('request',request=>urls.push(request.url()));
  page.on('response',response=>{ if(response.status() >= 400 && !response.url().endsWith('/favicon.ico')) httpErrors.push(response.url()); });
}

async function ready(page) {
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#studentWelcomeName').waitFor();
}

async function waitForOffline(page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller, {timeout:30000});
  assert.equal(await page.evaluate(()=>JourneyOffline.prepare()),true);
  assert.match(await page.locator('#offlineStatus').textContent(),/جاهزة/);
}

async function start(page,name,pattern) {
  const id = '#fractionActivity';
  await page.locator('#studentWelcomeName').fill(name);
  await page.locator('#welcomeStudentStep [type=submit]').click();
  await page.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
  for (const [i,q] of Object.values(diagnostic).entries()) {
    const selected = pattern[i] ? q.answer : (q.answer + 1) % q.options.length;
    await page.locator(id+' .fj-choices [onclick="FractionJourney.answerDiagnostic('+selected+')"]').click();
  }
  assert.equal(await page.locator(id+' select').isVisible(),true);
}

async function correctPracticePrompt(page) {
  const lesson = await readLesson(page);
  const item = lesson.supportItems?.[lesson.phase]?.question || lesson.row.question;
  if (item.work) {
    const w=item.work;
    if (w.type==='terms') {
      await page.locator('.fj-performance input').nth(0).fill(String(w.target));
      await page.locator('.fj-performance input').nth(1).fill(String(w.total));
    } else if (w.type==='order') {
      for(const i of w.ordered) await page.locator('.fj-performance .fj-build-row button').nth(i).click();
      await page.locator('.fj-performance select').selectOption(String(w.reason));
    } else if (w.type==='equal') {
      for(let i=1;i<w.groups;i++) await page.locator('.fj-performance .fj-build-row button').nth(i*w.total/w.groups-1).click();
    } else {
      for(let i=Math.min(w.target,w.initial||0);i<Math.max(w.target,w.initial||0);i++) await page.locator('.fj-performance .fj-build-row button').nth(i).click();
    }
    await page.locator('.fj-performance [onclick="FractionJourney.checkWork()"]').click();
  } else if (item.build) {
    for (let i=0;i<item.build.numerator;i++) await page.locator('.fj-build-row button').nth(i).click();
    await page.getByRole('button',{name:'تحقّق من الكسر',exact:true}).click();
  } else {
    await page.locator('#fractionActivity .fj-choices button[onclick="FractionJourney.answer('+item.answer+')"]').click();
  }
}

async function readLesson(page) {
  return page.evaluate(() => {
    const base = 'fractions-journey-v2:';
    const name = JSON.parse(localStorage.getItem(base + '@active'));
    return JSON.parse(localStorage.getItem(base + 'profile:' + name)).activity;
  });
}

async function chooseConcept(page,id) {
  await page.locator('#fractionActivity select').selectOption(id);
}

async function settings(page) {
  const target = page.locator('#btnAccessibility');
  if (!await target.isVisible()) await page.locator('#mobileJourneyMenu').click();
  await target.click();
  await page.locator('#accessibilityModal').waitFor();
}

async function a11y(page,label) {
  let axePath;
  try { axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js'); }
  catch { console.log('SKIP axe-core automated accessibility audit: dev dependency unavailable'); return []; }
  await page.addScriptTag({path:axePath});
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(() => axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));
  console.log('AXE',label,JSON.stringify(result.violations.map(item => ({id:item.id, nodes:item.nodes.map(node=>node.target)}))));
  return result.violations;
}

(async () => {
  verifyProgression();
  verifyEngine();
  verifyVariations();
  const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});
  const temp = await mkdtemp(path.join(tmpdir(),'kasroon-test-'));
  let browser;
  let persistent;
  try {
    for(let i=0;i<30;i++){
      try {if((await fetch(url)).ok) break;} catch {}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    browser = await chromium.launch(chromiumOptions);
    async function scenario(viewport) {
      const page = await browser.newPage({viewport,reducedMotion:'reduce'});
      watch(page);
      await page.addInitScript(()=>{if(!localStorage.getItem('fractions-accessibility'))localStorage.setItem('fractions-accessibility','{"manualAudio":true}');});
      await ready(page);
      return page;
    }

    const narrated = await scenario({width:390,height:844});
    await narrated.locator('#studentWelcomeName').fill('اختبار الراوية');
    await narrated.locator('#welcomeStudentStep [type=submit]').click();
    await narrated.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
    for (const key of Object.keys(diagnostic)) {
      const response = narrated.waitForResponse(r=>r.url().endsWith('/audio/narrator/diagnostic-'+key+'.mp3'));
      const byDrawing = diagnostic[key].options.some(option=>typeof option !== 'string');
      await narrated.getByRole('button',{name:byDrawing ? 'استمع إلى السؤال بصوت الراوية' : 'استمع إلى السؤال والخيارات بصوت الراوية',exact:true}).click();
      assert.ok([200,206].includes((await response).status()));
      assert.equal(await narrated.locator('#fj-narration-diagnostic-'+key).count(),0);
      await narrated.locator('.fj-choices [onclick="FractionJourney.answerDiagnostic('+diagnostic[key].answer+')"]').click();
    }
    await chooseConcept(narrated,'compare');
    const practice = narrated.waitForResponse(r=>r.url().includes('/audio/narrator/compare-'));
    await narrated.getByRole('button',{name:'استمع إلى السؤال والخيارات بصوت الراوية',exact:true}).click();
    assert.ok([200,206].includes((await practice).status()));
    console.log('PASS Arabic narration for all five diagnostic questions and adaptive practice');

    const support = await scenario({width:390,height:844});
    await start(support,'طالب البذرة',[false,false,false,false,false]);
    assert.match(await support.locator('#fractionActivity').innerText(),/مسار البذرة/);
    const before = (await readLesson(support)).row.question.text;
    for(let i=1;i<=2;i++) {
      await support.locator('#fractionActivity .fj-choices button').nth(i).click();
      if(i===1) assert.match(await support.locator('.fj-feedback').innerText(),/قارن حجم القطع/);
    }
    const foundation = await readLesson(support);
    assert.equal(foundation.phase,'foundation');
    assert.notEqual(foundation.supportItems.foundation.question.text,before);
    assert.match(await support.locator('.fj-feedback').innerText(),/مثال قصير/);
    await correctPracticePrompt(support);
    assert.match(await support.locator('.fj-feedback').innerText(),/سؤالًا مشابهًا/);
    const verification = await readLesson(support);
    assert.equal(verification.phase,'verification');
    assert.notEqual(verification.supportItems.verification.question.text.replace('لننظر إلى مثال آخر. ',''),
      foundation.supportItems.foundation.question.text.replace('لننظر إلى مثال آخر. ',''));
    assert.notEqual(verification.supportItems.verification.order.indexOf(verification.supportItems.verification.question.answer),
      foundation.supportItems.foundation.order.indexOf(foundation.supportItems.foundation.question.answer));
    await correctPracticePrompt(support);
    assert.match(await support.locator('.fj-feedback').innerText(),/أحسنت/);
    assert.equal(await support.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    console.log('PASS 1 substantial learning gaps and targeted recovery at phone width');

    for (const id of ['equal','unit','representation']) {
      await chooseConcept(support,id);
      const expected = support.waitForResponse(r=>r.url().endsWith('/audio/narrator/example-'+id+'.mp3'));
      await support.getByRole('button',{name:'استمع إلى شرح المفهوم',exact:true}).click();
      assert.ok([200,206].includes((await expected).status()));
    }
    await support.getByRole('button',{name:'ابنِ كسرًا',exact:true}).click();
    const build = (await readLesson(support)).row.question.work || (await readLesson(support)).row.question.build;
    assert.ok(build);
    const part = support.locator('.fj-build-row button').first();
    await part.focus();
    await support.keyboard.press('Space');
    assert.equal(await part.getAttribute('aria-pressed'),'true');
    await support.keyboard.press('Space');
    assert.equal(await part.getAttribute('aria-pressed'),'false');
    await correctPracticePrompt(support);
    assert.match(await support.locator('.fj-feedback').innerText(),/أحسنت/);
    console.log('PASS concept-specific recording links and keyboard-accessible, scored fraction construction');

    const mixed = await scenario({width:768,height:1024});
    await start(mixed,'طالب الغصن',[true,false,true,false,true]);
    assert.equal(await mixed.locator('#fractionActivity select').inputValue(),'unit');
    assert.match(await mixed.locator('#fractionActivity').innerText(),/مسار البذرة/);
    await chooseConcept(mixed,'compare');
    assert.match(await mixed.locator('#fractionActivity').innerText(),/مسار الغصن/);
    await mixed.getByRole('button',{name:'شرح أبسط',exact:true}).click();
    assert.match(await mixed.locator('#fractionActivity').innerText(),/مسار البذرة/);
    assert.equal(await mixed.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    console.log('PASS 2 concept-specific placement and flexible switch on tablet viewport');

    await mixed.locator('#fractionActivity .fj-choices button').first().click();
    assert.equal(await mixed.locator('.fj-compare-row').count(),2);
    await mixed.getByRole('button',{name:'حاذِ القطعتين',exact:true}).click();
    assert.deepEqual(await mixed.locator('.fj-compare-overlay span').evaluateAll(spans=>spans.map(span=>span.style.width)),['25%','12.5%']);
    await mixed.getByRole('button',{name:'جرّب مقارنة جديدة',exact:true}).click();
    assert.equal(await mixed.locator('.fj-compare-overlay').count(),0);
    assert.match(await mixed.locator('#fractionActivity').innerText(),/أثلاث وأسْداس/);
    await mixed.locator('#fractionActivity .fj-choices [onclick="FractionJourney.answer(0)"]').click();
    assert.match(await mixed.locator('.fj-feedback').innerText(),/تخيّل الكلّين/);
    await mixed.locator('#fractionActivity .fj-choices [onclick="FractionJourney.answer(1)"]').click();
    assert.match(await mixed.locator('.fj-feedback').innerText(),/طبّقت الفكرة/);
    await mixed.getByRole('button',{name:'تدريب آخر',exact:true}).click();
    console.log('PASS denominator misconception: aligned quarter/eighth, fresh third/sixth check, retry and success');


    const advanced = await scenario({width:1440,height:950});
    await start(advanced,'طالب الزيتونة',[true,true,true,true,true]);
    for (const id of Object.keys(concepts)) {
      await chooseConcept(advanced,id);
      let mastered = false;
      for(let i=0;i<6;i++){
        await correctPracticePrompt(advanced);
        if ((await advanced.locator('.fj-feedback').innerText()).includes('أتقنت')) {mastered=true;break;}
        await advanced.getByRole('button',{name:'تدريب آخر',exact:true}).click();
      }
      assert.equal(mastered,true,id);
    }
    await advanced.getByRole('button',{name:'تدريب آخر',exact:true}).click();
    assert.match(await advanced.locator('#fractionActivity').innerText(),/مسار الزيتونة/);
    await advanced.locator('#journeyExtras summary').click();
    await advanced.locator('#journeyExtras button[onclick="openPassport()"]').click();
    assert.match(await advanced.locator('#passportContent').innerText(),/شجرة مكتملة/);
    assert.match(await advanced.locator('#passportContent blockquote').innerText(),/لكل شجرة وقتها/);
    await advanced.keyboard.press('Escape');
    await advanced.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    console.log('PASS 3 independent mastery on all concepts, complete tree and enrichment');

    await settings(mixed);
    await mixed.locator('#accessRate').selectOption('0.75');
    await mixed.locator('#accessTranscript').check();
    await mixed.locator('#accessMotion').check();
    await mixed.locator('#accessMusic').uncheck();
    await mixed.locator('#accessEffects').uncheck();
    await mixed.keyboard.press('Escape');
    const recordingRequest = mixed.waitForRequest(request=>request.url().endsWith('/audio/narrator/example-compare.mp3'));
    await mixed.getByRole('button',{name:'استمع إلى شرح المفهوم',exact:true}).click();
    await recordingRequest;
    await mixed.waitForFunction(()=>lastLearningAudio?.type==='adaptive');
    assert.equal(await mixed.locator('#fj-audio-caption').isVisible(),true);
    assert.equal(await mixed.evaluate(()=>access.rate),0.75);
    assert.ok(urls.some(url=>url.endsWith('/audio/narrator/example-compare.mp3')));
    console.log('PASS 4 recorded explanation, transcript and reduced speed');

    await settings(mixed);
    await mixed.locator('#accessContrast').check();
    await mixed.locator('#accessFont').selectOption('24');
    assert.equal(await mixed.locator('body').evaluate(body=>body.classList.contains('high-contrast')),true);
    assert.equal(await mixed.locator('html').evaluate(html=>getComputedStyle(html).fontSize),'24px');
    await mixed.keyboard.press('Escape');
    assert.equal(await mixed.locator('#fractionActivity :is(.fj-strip,.fj-disc)[aria-label]').count()>0,true);
    console.log('PASS 5 high contrast, text sizing and non-color representations');

    const pieces = await scenario({width:390,height:844});
    await settings(pieces);
    await pieces.locator('#accessClick').check();
    await pieces.keyboard.press('Escape');
    const piece = pieces.locator('#welcomePuzzleCanvas [data-piece]').first();
    const old = await piece.getAttribute('aria-pressed');
    await piece.focus();
    await pieces.keyboard.press('Enter');
    assert.notEqual(await piece.getAttribute('aria-pressed'),old);
    const changed = await piece.getAttribute('aria-pressed');
    await piece.click();
    assert.notEqual(await piece.getAttribute('aria-pressed'),changed);
    console.log('PASS 6 original puzzle supports both keyboard and click-only setting');

    persistent=await chromium.launchPersistentContext(temp,{...chromiumOptions, viewport:{width:390,height:844}});
    let offline = persistent.pages()[0];
    watch(offline);
    await ready(offline);
    await waitForOffline(offline);
    const cached = await offline.evaluate(async () => {
      const counts = await Promise.all((await caches.keys()).filter(key=>key.includes(':part')).map(async key =>
        (await (await caches.open(key)).keys()).length));
      return counts.reduce((sum,size)=>sum+size,0);
    });
    assert.equal(cached,await offline.evaluate(()=>Object.keys(JOURNEY_CACHE.files).length+1));
    await start(offline,'طالب دون إنترنت',[true,true,true,true,true]);
    await offline.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    await offline.evaluate(()=>{goToStage(6);answerLab(LAB_EXERCISES[0].correct);});
    await persistent.setOffline(true);
    await offline.locator('#fjLaunch').click();
    await offline.close();
    await persistent.close();
    persistent=await chromium.launchPersistentContext(temp,{...chromiumOptions,viewport:{width:390,height:844},offline:true});
    offline = persistent.pages()[0];
    watch(offline);
    await ready(offline);
    await offline.locator('#welcomeStudentStep [type=submit]').click();
    assert.equal(await offline.locator('#fractionActivity select').isVisible(),true);
    await offline.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    assert.equal(await offline.locator('#stageContainer').getAttribute('data-stage'),'6');
    assert.equal(await offline.evaluate(()=>state.labAnswers[0]===LAB_EXERCISES[0].correct),true);
    await offline.evaluate(()=>goToStage(3));
    assert.equal(await offline.locator('#kas-book').isVisible(),true);
    assert.equal(await offline.evaluate(()=>document.fonts.check('400 16px Cairo','كسور')),true);
    const range = await offline.evaluate(async()=>{
      const response=await fetch('book/quarter.mp4',{headers:{Range:'bytes=0-127'}});
      return [response.status,(await response.arrayBuffer()).byteLength];
    });
    assert.deepEqual(range,[206,128]);
    console.log('PASS 7 cold browser process reopened offline, saved station/answer, cache '+cached+', font, book and media seeking');

    await settings(pieces);
    const choices = pieces.locator('#accessibilityModal button:visible');
    const last = choices.last();
    await last.focus();
    await pieces.keyboard.press('Tab');
    assert.match(await pieces.evaluate(()=>document.activeElement.getAttribute('aria-label')),/إغلاق/);
    await pieces.keyboard.press('Escape');
    assert.ok(['btnAccessibility','mainLearning'].includes(await pieces.evaluate(()=>document.activeElement.id)));
    await a11y(pieces,'welcome');
    await a11y(mixed,'adaptive');
    await settings(pieces);
    await a11y(pieces,'settings');
    await pieces.keyboard.press('Escape');
    console.log('PASS 8 keyboard focus trap, Escape, focus restoration, Arabic accessible names');

    for (const [page,device] of [[pieces,'phone'],[advanced,'desktop']]) {
      await page.evaluate(()=>goToStage(1));
      await page.locator('.journey-guide > summary:visible').click();
      await page.getByRole('button',{name:/استمع إلى دليل الرحلة/}).click();
      await page.waitForFunction(() => kasroonVoiceAudio.currentTime > 0.15 && !kasroonVoiceAudio.paused);
      assert.match(await page.evaluate(()=>kasroonVoiceAudio.currentSrc),/audio\/journey\/guide-stamps\.mp3$/);
      await page.getByRole('button',{name:'إيقاف التسجيل',exact:true}).click();
      assert.equal(await page.evaluate(()=>kasroonVoiceAudio.paused),true);
      const width = await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      assert.ok(width[0]<=width[1],device);
      console.log('PASS '+device+' guide audio plays and stops, responsive layout');
    }

    // Isolate real seal-trigger tests on the phone profile.
    await start(pieces,'اختبار الأختام',[true,true,true,true,true]);
    await pieces.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    if (!await pieces.locator('#journeyExtras > summary').isVisible()) await pieces.locator('#mobileJourneyMenu').click();
    await pieces.locator('#journeyExtras > summary').click();
    await pieces.locator('#journeyExtras [onclick="openPassport()"]').click();
    const stampGrid = pieces.locator('.passport-grid');
    assert.equal(await stampGrid.locator('.passport-stamp').count(),8);
    await stampGrid.getByRole('button',{name:/أسئلة الكتاب/}).click();
    assert.equal(await pieces.locator('#stageContainer').getAttribute('data-stage'),'3');
    assert.match(await pieces.locator('#calmStageCount').innerText(),/٣ من ٨/);
    await pieces.evaluate(()=>READ_TABS.forEach((tab,i)=>{setReadTab(i);answerRead(tab.correct);}));
    assert.deepEqual(await pieces.evaluate(()=>[...state.completedTasks]),[5]);
    assert.match(await pieces.locator('#starCountText').textContent(),/٠ من ٥/);
    await pieces.evaluate(()=>{KasBook.openReading(false);for(const c of CONCEPTS){KasBook.turn(c.id);KasBook.answer(true);}});
    assert.match(await pieces.locator('#progressCounter').textContent(),/٢ من ٨/);
    assert.match(await pieces.locator('#starCountText').textContent(),/١ من ٥/);
    assert.equal(await pieces.evaluate(()=>JourneyProgress.completeStation(3,state.completedTasks)),true);
    console.log('PASS book route, two valid seals, one book star and eight passport entries');

    assert.ok(await advanced.evaluate(()=>FractionJourney.count>=5));
    await advanced.evaluate(()=>{goToStage(9);state.quizAnswers=FractionFinal.questions(state.finalAssessment).map(FractionFinal.correctAnswer);submitQuiz();});
    assert.match(await advanced.locator('#finalReviewHeading').textContent(),/٧ من ٧/);
    await advanced.getByRole('button',{name:'فتح الشهادة في الجواز',exact:true}).click();
    assert.equal(await advanced.locator('#journeyCertificate').isVisible(),true);
    assert.match(await advanced.locator('#journeyCertificate').textContent(),/مثابرتك/);
    assert.match(await advanced.locator('#journeyCertificate').textContent(),/١ من ٨/);
    assert.deepEqual(await advanced.evaluate(()=>[...state.stars]),['challenge']);
    assert.doesNotMatch(await advanced.locator('#journeyCertificate').textContent(),/الرابع|نتيجة التحدّي/);
    const download = advanced.waitForEvent('download');
    await advanced.getByRole('button',{name:/حفظ الشهادة PNG/}).click();
    const certificate = await download;
    const png = await readFile(await certificate.path());
    assert.equal(png.subarray(1,4).toString(),'PNG');
    await advanced.evaluate(()=>{window.print = ()=>{window.printCalled = true;};});
    await advanced.getByRole('button',{name:/طباعة أو حفظ PDF/}).click();
    await advanced.waitForFunction(()=>window.printCalled);
    await advanced.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await advanced.keyboard.press('Escape');
    assert.equal(await advanced.locator('#rootsGiftFinale [data-rg=open]').isVisible(),true);
    await advanced.locator('#rootsGiftFinale [data-rg=open]').click();
    await advanced.waitForSelector('#rootsGiftFinale [data-rg=step]');
    console.log('PASS certificate PNG, print invocation, existing grandmother gift');
    assert.deepEqual(pageErrors,[]);
    assert.deepEqual(httpErrors,[]);
    assert.ok(urls.every(value=>value.startsWith('blob:')||value.startsWith('data:')||new URL(value).origin===new URL(url).origin));
    console.log('PASS no JavaScript errors, missing resources or external runtime requests');
  } finally {
    await persistent?.close();
    await browser?.close();
    server.kill();
    await rm(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);console.error({pageErrors,httpErrors});process.exitCode=1;});
