const assert=require('node:assert/strict'), {spawn}=require('node:child_process');
const {chromium}=require('playwright-core');
const port=Number(process.env.FINAL_TEST_PORT||43922), url='http://127.0.0.1:'+port;
const ar=x=>String(x).replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]);
async function ready(){for(let i=0;i<50;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,80));}throw Error('Server did not start');}
const closePassport=p=>p.keyboard.press('Escape');
(async()=>{
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:require('node:path').resolve(__dirname,'..'),stdio:'ignore'});
  let browser;
  try{
    await ready();
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const ctx=await browser.newContext({viewport:{width:360,height:820},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const p=await ctx.newPage();p.setDefaultTimeout(14000);
    const errors=[], bad=[], external=new Set;
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))bad.push(r.url());});
    p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.add(r.url());});
    await p.addInitScript(()=>{
      const play=HTMLMediaElement.prototype.play;
      window.seenAudio=[];
      HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')window.seenAudio.push(this);return play.call(this);};
    });
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.locator('#studentWelcomeName').fill('رحلة اختبار');
    await p.locator('#welcomeStudentStep [type=submit]').click();
    await p.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
    for (const q of Object.values(await p.evaluate(()=>FractionContent.diagnostic))){
      await p.locator('#fractionActivity .fj-choices [onclick="FractionJourney.answerDiagnostic('+q.answer+')"]').click();
    }
    await p.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    await p.evaluate(()=>{goToStage(9);markTaskComplete(9);RootsGift.award();});
    assert.equal(await p.locator('#finalLockedTitle').isVisible(),true);
    assert.deepEqual(await p.evaluate(()=>[hasJourneyCertificate(),state.completedTasks.has(9),Boolean(RootsGift.finale())]),[false,false,false]);
    await p.evaluate(()=>{state.completedTasks=new Set([2,3,5,4]);renderStage();});
    assert.equal(await p.evaluate(()=>finalEligibility().stations),3);
    assert.equal(await p.locator('#finalLockedTitle').isVisible(),true);
    await p.evaluate(()=>{state.completedTasks.add(6);renderStage();FractionJourney.save();});
    assert.equal(await p.evaluate(()=>finalEligibility().stations),4);
    await p.locator('#finalQuestionPrompt').waitFor();
    let prev;
    for(const score of [0,5,6,7]){
      const items=await p.evaluate(()=>FractionFinal.questions(state.finalAssessment).map(q=>{
        const correct=FractionFinal.correctAnswer(q);
        let wrong=q.kind==='choice'?(correct+1)%q.options.length:
          q.kind==='construct'?Array.from({length:q.target===1?2:1},(_,i)=>i):
          q.fields.map((f,i)=>i===0 ? String(Number(correct[i])>f.min?f.min:f.min+1) : correct[i]);
        return {...q,rightValue:correct,wrongValue:wrong};
      }));
      if(prev) {
        items.forEach((q,i)=>assert.notEqual(q.pattern,prev[i].pattern));
        for(const q of items){const prior=prev.find(item=>item.pattern===q.pattern);assert.notEqual(prior.prompt,q.prompt);if(q.kind==='choice')assert.notEqual(q.correct,prior.correct);}
      }
      prev=items;
      await p.evaluate(()=>{stopAllLearningAudio();window.seenAudio.length=0;});
      for(const [i,q] of items.entries()){
        const answer=i<score?q.rightValue:q.wrongValue;
        if(q.kind==='choice'){
          const target=p.locator('.final-choice').nth(answer);
          if(i===0){await target.focus();await p.keyboard.press('Enter');}else await target.click();
          assert.equal(await target.getAttribute('aria-pressed'),'true');
        }else if(q.kind==='number'){
          for(const [j,value] of answer.entries())await p.locator('#finalField'+j).fill(ar(value));
        }else{
          for(const j of answer)await p.locator('.final-piece').nth(j).click();
          assert.equal(await p.locator('.final-piece[aria-pressed=true]').count(),answer.length);
        }
        if(i<6)await p.getByRole('button',{name:'السؤال التالي',exact:true}).click();
      }
      assert.equal(await p.evaluate(()=>seenAudio.length),0);
      assert.equal(await p.locator('#finalReviewHeading').count(),0);
      await p.getByRole('button',{name:'إرسال الإجابات',exact:true}).click();
      assert.equal(await p.locator('#finalReviewHeading').innerText(),'نتيجتك: '+ar(score)+' من ٧');
      await p.locator('.final-answers summary').click();
      assert.equal(await p.locator('.final-answers li').count(),7);
      assert.equal(await p.locator('.final-percentage').isVisible(),true);
      assert.equal(await p.locator('#rootsGiftFinale').count(),score>=6?1:0);
      assert.equal(await p.evaluate(()=>hasJourneyCertificate()&&state.completedTasks.has(9)),score>=6);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(score===0){
        await p.reload({waitUntil:'domcontentloaded'});
        await p.evaluate(()=>goToStage(9));
        assert.equal(await p.locator('#finalReviewHeading').innerText(),'نتيجتك: ٠ من ٧');
        await p.getByRole('button',{name:'تدرّب على تمثيل الكسور',exact:true}).click();
        assert.equal(await p.locator('#fractionActivity select').inputValue(),'representation');
        await p.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
      }
      if(score===6){
        await p.getByRole('button',{name:'شاهد ختمك وشجرة الإنجاز',exact:true}).click();
        await p.locator('#passportNewSealNotice').waitFor({state:'visible'});
        await closePassport(p);
        await p.getByRole('button',{name:'فتح الشهادة في الجواز',exact:true}).click();
        await p.locator('#journeyCertificate').waitFor({state:'visible'});
        const download=p.waitForEvent('download');
        await p.getByRole('button',{name:/حفظ الشهادة PNG/}).click();
        assert.match((await download).suggestedFilename(),/\.png$/);
        await closePassport(p);
      }
      if(score<7)await p.getByRole('button',{name:score<6?'محاولة جديدة بأرقام مختلفة':/محاولة جديدة/}).click();
    }
    console.log('PASS 360px mixed-response final, four real stations, 0/5 denied, 6/7 and 7/7, true retake, formative recovery, PNG and optional seal tour');

    await p.evaluate(()=>{
      const prefix='fractions-journey-v2:', src=JSON.parse(localStorage.getItem(prefix+'profile:رحلة اختبار'));
      for(const [name,original] of [['قديم بلا إثبات',[2,0,1,0,1,0]],['قديم ناجح',[1,2,0,1,0,2]]]){
        const copy=structuredClone(src);
        copy.original={...copy.original,finalProof:null,finalAssessment:null,quizSubmitted:true,quizAnswers:original,completedTasks:[2,3,5,4,6,9],stars:['challenge']};
        localStorage.setItem(prefix+'profile:'+name,JSON.stringify(copy));
      }
      localStorage.setItem(prefix+'@active',JSON.stringify('قديم بلا إثبات'));
    });
    await p.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await p.evaluate(()=>[hasJourneyCertificate(),state.completedTasks.has(2),state.completedTasks.has(9)]),[false,true,false]);
    await p.evaluate(()=>{openPassport();openPassportCertificate();RootsGift.award();});
    assert.equal(await p.locator('#journeyCertificate').count(),0);
    assert.ok(!(await p.evaluate(()=>RootsGift.finale())));
    await closePassport(p);
    await p.evaluate(()=>localStorage.setItem('fractions-journey-v2:@active',JSON.stringify('قديم ناجح')));
    await p.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await p.evaluate(()=>[hasJourneyCertificate(),state.completedTasks.has(9),state.finalProof.kind]),[true,true,'v111-answers']);
    await p.evaluate(()=>openPassportCertificate());
    await p.locator('#journeyCertificate').waitFor({state:'visible'});
    await closePassport(p);
    await p.locator('#studentWelcomeName').fill('اسم آخر');
    await p.evaluate(()=>openPassport());
    assert.equal(await p.locator('#journeyCertificate').count(),0);
    await closePassport(p);
    await p.locator('#studentWelcomeName').fill('قديم ناجح');
    await p.evaluate(()=>openProfilePrivacy());
    await p.getByRole('button',{name:'مسح بيانات هذا الملف',exact:true}).click();
    await p.getByRole('button',{name:'إلغاء المسح',exact:true}).click();
    assert.equal(await p.evaluate(()=>!!localStorage.getItem('fractions-journey-v2:profile:قديم ناجح')),true);
    await p.getByRole('button',{name:'مسح بيانات هذا الملف',exact:true}).click();
    await p.getByRole('button',{name:'أؤكّد مسح هذا الملف',exact:true}).click();
    assert.deepEqual(await p.evaluate(()=>['قديم ناجح','قديم بلا إثبات','رحلة اختبار'].map(n=>!!localStorage.getItem('fractions-journey-v2:profile:'+n))),[false,true,true]);
    console.log('PASS validated v111 graduation migration, false old seal denied, cross-profile draft isolation, confirm/cancel named deletion');
    await p.evaluate(()=>localStorage.setItem('fractions-journey-v2:@active',JSON.stringify('رحلة اختبار')));
    await p.reload({waitUntil:'domcontentloaded'});
    await p.evaluate(()=>{setAccess('manualAudio',false);goToStage(8);});
    await p.evaluate(()=>playKasroonVoice('hello'));
    await p.waitForFunction(()=>!kasroonVoiceAudio.paused);
    await p.evaluate(()=>playDialogueAudio());
    await p.waitForFunction(()=>!voicePlayer.paused);
    assert.equal(await p.evaluate(()=>kasroonVoiceAudio.paused),true);
    const playNarration=p.evaluate(()=>speakArabic(LISTEN_TABS[0].transcript));
    await playNarration;
    assert.equal(await p.evaluate(()=>voicePlayer.paused && !generatedNarrationAudio.paused),true);
    await p.evaluate(()=>goToStage(9));
    assert.equal(await p.evaluate(()=>[...new Set(window.seenAudio)].filter(a=>!a.paused).length),0);
    console.log('PASS switching character dialogue and listening narration never overlaps; station change stops prior audio');


    const desktopCtx=await browser.newContext({viewport:{width:1366,height:920},reducedMotion:'no-preference'});
    const d=await desktopCtx.newPage();
    await d.goto(url,{waitUntil:'domcontentloaded'});
    await d.waitForFunction(()=>navigator.serviceWorker.controller && /اختياري|يمكنك/.test(document.getElementById('offlineStatus').textContent));
    await d.locator('#journeyExtras summary').click();
    await d.locator('#offlinePrepare').click();
    await d.waitForFunction(()=>document.getElementById('offlineStatus').textContent.includes('الرحلة جاهزة'),null,{timeout:90000});
    await desktopCtx.setOffline(true);await d.reload({waitUntil:'domcontentloaded'});
    assert.equal(await d.locator('#studentWelcomeName').isVisible(),true);
    assert.equal(await d.evaluate(()=>FractionFinal.count),7);
    console.log('PASS desktop optional download, cold offline load and final model present');
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual([...external],[]);
  }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
