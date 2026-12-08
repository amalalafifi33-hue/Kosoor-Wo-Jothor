const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');
require('../learning/final-assessment.js');
const value = f => {
  const [n,d] = f.split('/').map(Number);
  assert.ok(n>0 && d>0);
  return n/d;
};
function verifyForms() {
  for(let seed=0;seed<300;seed++){
    let form = FractionFinal.create(seed);
    for(let i=0;i<25;i++){
      assert.ok(FractionFinal.valid(form));
      const qs = FractionFinal.questions(form);
      assert.deepEqual(FractionFinal.questions(JSON.parse(JSON.stringify(form))),qs);
      assert.equal(qs.length,6);
      for(const q of qs){
        assert.equal(q.options[q.correct],q.key);
        assert.equal(new Set(q.options).size,3);
        if(q.pattern!=='numerator') assert.equal(new Set(q.options.map(value)).size,3);
      }
      const [num,repr,eq,add,sub,cmp] = qs;
      const fractions = s => Array.from(s.matchAll(/\d+\/\d+/g),m=>value(m[0]));
      assert.equal(num.key,'البسط');
      assert.equal(value(repr.key),Number(repr.prompt.match(/منها (\d+)/)[1])/Number(repr.prompt.match(/عددها (\d+)/)[1]));
      assert.equal(value(eq.key),fractions(eq.prompt)[0]);
      assert.ok(Math.abs(value(add.key)-(fractions(add.prompt)[0]+fractions(add.prompt)[1])) < 1e-10);
      assert.ok(Math.abs(value(sub.key)-(fractions(sub.prompt)[0]-fractions(sub.prompt)[1])) < 1e-10);
      assert.ok(!Array.from({length:Number(sub.key.split('/')[0])-1},(_,j)=>j+2).some(d=>sub.key.split('/').every(n=>Number(n)%d===0)));
      assert.equal(value(cmp.key),Math.max(...cmp.options.map(value)));
      for(const score of [0,4,5,6]) {
        const result=FractionFinal.evaluate(form,qs.map((q,i)=>i<score?q.correct:(q.correct+1)%3));
        assert.equal(result.score,score); assert.equal(result.passed,score>=5);
      }
      assert.equal(FractionFinal.evaluate(form,[0,1,null,0,0,0]),null);
      const next=FractionFinal.next(form), newQuestions=FractionFinal.questions(next);
      newQuestions.forEach((q,j)=>{assert.equal(q.pattern,qs[j].pattern);assert.notEqual(q.prompt,qs[j].prompt);assert.notEqual(q.correct,qs[j].correct);});
      form=next;
    }
  }
  console.log('PASS 7,500 generated forms: arithmetic, stable choices, threshold, and next-attempt changes.');
}
const port = Number(process.env.FINAL_TEST_PORT || 43922), origin = 'http://127.0.0.1:'+port;
async function ready(){
  for(let i=0;i<35;i++){
    try { if((await fetch(origin)).ok)return; } catch {}
    await new Promise(r=>setTimeout(r,90));
  }
  throw Error('test server did not start');
}
async function runBrowser() {
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:require('node:path').resolve(__dirname,'..'),stdio:'ignore'});
  let browser;
  try {
    await ready();
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    const errors=[], bad=[], requests=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('/favicon.ico'))bad.push(r.url());});
    page.on('request',r=>requests.push(r.url()));
    await page.addInitScript(()=>{
      const play=HTMLMediaElement.prototype.play;
      window.testAudioCalls=[];
      HTMLMediaElement.prototype.play=function(){ window.testAudioCalls.push(this.currentSrc||this.src);return play.call(this);};
    });
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#studentWelcomeName').fill('متعلّم تجريبي');
    await page.locator('#welcomeStudentStep [type=submit]').click();
    await page.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
    for(const q of Object.values(await page.evaluate(()=>FractionContent.diagnostic))){
      await page.locator('#fractionActivity .fj-choices button').nth(q.answer).click();
    }
    await page.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
    await page.evaluate(()=>{goToStage(9); stopAllLearningAudio(); window.testAudioCalls.length=0;});
    let previous;
    for(const score of [0,4,5,6]){
      const form=await page.evaluate(()=>FractionFinal.questions(state.finalAssessment));
      if(previous) form.forEach((q,i)=>{assert.notEqual(q.correct,previous[i].correct);assert.notEqual(q.prompt,previous[i].prompt);});
      previous=form;
      const options=page.locator('#stageContainer [onclick^="selectQuizOption"]');
      for(const [i,question] of form.entries()){
        const answer=i<score?question.correct:(question.correct+1)%3;
        if(i===0){
          await options.nth(answer).focus();
          await page.keyboard.press('Enter');
        }else await options.nth(answer).click();
        assert.equal(await options.nth(answer).getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('#finalReviewHeading').count(),0);
        if(i<5)await page.getByRole('button',{name:'السؤال التالي',exact:true}).click();
      }
      assert.equal(await page.evaluate(()=>window.testAudioCalls.length),0);
      await page.getByRole('button',{name:'إرسال الإجابات',exact:true}).click();
      assert.equal(await page.locator('#finalReviewHeading').innerText(),'نتيجتك: '+String(score).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])+' من ٦');
      await page.locator('.final-answers summary').click();
      assert.equal(await page.locator('.final-answers li').count(),6);
      assert.ok(await page.locator('.final-answers .frac').count()>0);
      assert.equal(await page.locator('#passportModal').isVisible(),false);
      assert.equal(await page.locator('#journeyCertificate').isVisible(),false);
      assert.equal(await page.locator('#rootsGiftFinale').count(),score>=5?1:0);
      assert.equal(await page.evaluate(()=>state.completedTasks.has(9)),score>=5);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      if (score===0) {
        await page.reload({waitUntil:'domcontentloaded'});
        await page.evaluate(()=>{goToStage(9);stopAllLearningAudio();window.testAudioCalls.length=0;});
        assert.equal(await page.locator('#finalReviewHeading').innerText(),'نتيجتك: ٠ من ٦');
        await page.getByRole('button',{name:'تدرّب على تمثيل الكسور',exact:true}).click();
        assert.equal(await page.locator('#fractionActivity select').inputValue(),'representation');
        await page.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();
        await page.evaluate(()=>{stopAllLearningAudio();window.testAudioCalls.length=0;});
      }
      if(score===5){
        await page.getByRole('button',{name:'شاهد ختمك وشجرة الإنجاز',exact:true}).click();
        await page.locator('#passportNewSealNotice').waitFor({state:'visible'});
        await page.keyboard.press('Escape');
        await page.getByRole('button',{name:'فتح الشهادة في الجواز',exact:true}).click();
        assert.equal(await page.locator('#journeyCertificate').isVisible(),true);
        const dl=page.waitForEvent('download');
        await page.getByRole('button',{name:/حفظ الشهادة PNG/}).click();
        assert.match((await dl).suggestedFilename(),/\.png$/);
        await page.keyboard.press('Escape');
      }
      if(score<6){
        await page.getByRole('button',{name:score<5?'محاولة جديدة بأرقام مختلفة':/محاولة جديدة/}).click();
        await page.evaluate(()=>{stopAllLearningAudio();window.testAudioCalls.length=0;});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(bad,[]);
    assert.deepEqual(requests.filter(u=>!u.startsWith(origin)&&!u.startsWith('data:')&&!u.startsWith('blob:')),[]);
    console.log('PASS 390px Chromium: zero/missed/pass/perfect, no choice audio, stable after reload, retrain, no overflow, original certificate/gift and PNG.');
    const desktop=await browser.newPage({viewport:{width:1366,height:900}});
    await desktop.goto(origin,{waitUntil:'domcontentloaded'});
    await desktop.waitForFunction(()=>!!navigator.serviceWorker.controller);
    // A normal visit alone must not create a complete offline collection.
    await desktop.waitForFunction(()=>/اختياري|يمكنك/.test(document.getElementById('offlineStatus').textContent));
    await desktop.locator('#journeyExtras summary').click();
    await desktop.locator('#offlinePrepare').click();
    await desktop.waitForFunction(()=>document.getElementById('offlineStatus').textContent.includes('الرحلة جاهزة'),null,{timeout:90000});
    await desktop.context().setOffline(true);
    await desktop.reload({waitUntil:'domcontentloaded'});
    assert.equal(await desktop.locator('#studentWelcomeName').isVisible(),true);
    const offlineForm=await desktop.evaluate(()=>FractionFinal.questions(FractionFinal.create(99)).length);
    assert.equal(offlineForm,6);
    console.log('PASS desktop Chromium: optional download, then offline refresh with new generator.');
  } finally { await browser?.close();server.kill(); }
}
verifyForms();
if(!process.argv.includes('--logic-only')) runBrowser().catch(e=>{console.error(e);process.exitCode=1;});
