const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {resolve}=require('node:path');
const {chromium}=require('playwright-core');
const port=Number(process.env.REWARD_TEST_PORT||43971);
const url='http://127.0.0.1:'+port;

async function ready(){
  for(let i=0;i<40;i++){
    try{if((await fetch(url)).ok)return;}catch{}
    await new Promise(r=>setTimeout(r,80));
  }
  throw Error('Local test server did not start');
}

(async()=>{
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:resolve(__dirname,'..'),stdio:'ignore'});
  let browser;
  try{
    await ready();
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const p=await browser.newPage({viewport:{width:360,height:820},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.locator('#studentWelcomeName').fill('اسم اختبار الأختام');
    await p.locator('#welcomeStudentStep [type=submit]').click();
    await p.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
    for(const item of Object.values(await p.evaluate(()=>FractionContent.diagnostic))){
      await p.locator('#fractionActivity .fj-choices button').nth(item.answer).click();
    }
    await p.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    const banner=p.locator('#sealRewardQueue'), passport=p.locator('#passportModal'), notice=p.locator('#passportNewSealNotice');
    assert.equal(await banner.isVisible(),false);
    await p.locator('#fjLaunch').focus();
    const effects=await p.evaluate(()=>{
      const focus=document.activeElement, stage=document.getElementById('stageContainer'), top=stage.getBoundingClientRect().top;
      markTaskComplete(2);markTaskComplete(3);markTaskComplete(3);
      return {sameFocus:document.activeElement===focus,sameStageTop:stage.getBoundingClientRect().top===top};
    });
    assert.deepEqual(effects,{sameFocus:true,sameStageTop:true});
    await banner.waitFor({state:'visible'});
    assert.equal(await banner.count(),1);
    assert.match(await banner.innerText(),/الأختام الجديدة: ٢/);
    assert.equal(await passport.isVisible(),false);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);

    // Temporarily entering a different name must not display the prior learner's queue.
    await p.evaluate(()=>setStudentName('اسم اختبار آخر'));
    assert.equal(await banner.isVisible(),false);
    await p.evaluate(()=>setStudentName('اسم اختبار الأختام'));
    assert.equal(await banner.isVisible(),true);

    await banner.getByRole('button',{name:'عرض في جواز رحلتي',exact:true}).click();
    await notice.waitFor({state:'visible'});
    assert.match(await notice.innerText(),/استكشاف الجزيرة/);
    await p.waitForFunction(()=>document.activeElement?.id==='passportNewSealNotice');
    // The explicit first click opens the stamp, not the tree or any next reward.
    assert.equal(await p.locator('.passport-olive-landscape.olive-grown').count(),0);
    await notice.getByRole('button',{name:'إلى شجرة جذوري',exact:true}).click();
    await p.waitForFunction(()=>document.activeElement?.id==='passportAchievementTitle');
    await p.locator('.passport-olive-landscape.olive-grown').waitFor();
    await p.evaluate(()=>markTaskComplete(4));
    assert.match(await notice.innerText(),/استكشاف الجزيرة/,'a queued reward must not replace the current tour');
    assert.equal(await p.evaluate(()=>document.activeElement?.id),'passportAchievementTitle');
    await notice.getByRole('button',{name:'شاهد الختم التالي',exact:true}).click();
    assert.match(await notice.innerText(),/كتاب حكايات الكسور/);
    await p.keyboard.press('Escape');
    assert.equal(await passport.isVisible(),false);
    assert.match(await banner.innerText(),/ختم جديد/);

    // A final pass earns a queued stamp without interrupting the result. Its CTA opens
    // the final seal specifically even if an earlier station stamp is still queued.
    await p.evaluate(()=>{
      state.completedTasks.add(5);state.completedTasks.add(6);goToStage(9);
      state.quizAnswers=FractionFinal.questions(state.finalAssessment).map(FractionFinal.correctAnswer);
      submitQuiz();
    });
    await p.locator('#finalReviewHeading').waitFor({state:'visible'});
    await p.locator('#rootsGiftFinale .rg-portrait').waitFor();
    await p.getByRole('button',{name:'افتح الهدية',exact:true}).click();
    const photo=p.locator('#rootsGiftFinale .rg-gift-photo');
    await photo.waitFor();
    assert.match(await photo.getAttribute('src'),/^book\/roots\/.*\.webp$/,'original photographic gift assets remain available');
    assert.equal(await passport.isVisible(),false);
    await p.getByRole('button',{name:'شاهد ختمك وشجرة الإنجاز',exact:true}).click();
    await notice.waitFor({state:'visible'});
    assert.match(await notice.innerText(),/التحدّي النهائي/);
    await p.keyboard.press('Escape');
    assert.equal(await passport.isVisible(),false);
    assert.match(await banner.innerText(),/ختم جديد/);
    await p.getByRole('button',{name:'فتح الشهادة في الجواز',exact:true}).click();
    await p.locator('#journeyCertificate').waitFor({state:'visible'});
    await p.keyboard.press('Escape');

    const locked=await p.evaluate(async()=>{
      const pin=await FractionJourney.setProfilePin('١٢٣٤');
      if(!pin.ok)return pin;
      lockActiveProfile();
      return {ok:!FractionJourney.isCurrentName};
    });
    assert.equal(locked.ok,true,JSON.stringify(locked));
    assert.equal(await banner.isVisible(),false);
    assert.equal(await passport.isVisible(),false);
    assert.equal(await p.locator('#passportContent').textContent(),'');
    assert.equal(await p.evaluate(()=>Boolean(hasJourneyCertificate())),false);
    assert.deepEqual(errors,[]);
    console.log('PASS quiet grouped seal queue; explicit stamp and tree; final priority, reward and certificate; draft/lock hide and scrub private display.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
