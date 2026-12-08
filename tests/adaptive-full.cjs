const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright-core');
global.window = globalThis;
require('../learning/engine.js');
require('../learning/content.js');
const {empty,track,mastered,status,recommendedLevel,growth} = FractionEngine;
const ids = Object.keys(FractionContent.concepts);
const port = Number(process.env.ADAPTIVE_FULL_PORT || 3929);
const url = 'http://127.0.0.1:'+port+'/';

function proofRules() {
  const model = empty();
  const add = (id,level = 1,correct = true,opts = {}) => track(model,{id,level,correct,...opts});
  model.mastered = true;
  model.items = Array.from({length:5},(_,i)=>({id:'old'+i,level:2,correct:true}));
  assert.equal(mastered(model),false);
  for (let i=0;i<10;i++) add('regular',1,true,{task:'same exact fraction'});
  add('renamed',2,true,{task:'same exact fraction'});
  assert.equal(model.items.filter(i=>i.task==='same exact fraction').length,1);
  assert.equal(mastered(model),false);
  track(model,{kind:'hint',id:'preview',task:'shown solution'});
  add('preview',2,true,{task:'shown solution'});
  add('b',1); add('c',1);
  assert.equal(recommendedLevel(model),2);
  add('failed',1,false); add('failed',1,true);
  assert.equal(model.items.find(i=>i.id==='failed').assisted,true);
  assert.equal(model.items.find(i=>i.id==='preview').assisted,true);
  assert.equal(mastered(model),false);
  add('d',2);
  assert.equal(mastered(model),false);
  add('e',2);
  assert.equal(mastered(model),true);
  assert.equal(growth({concepts:{terms:model}}),6);
  add('e',2); add('e',2);
  assert.equal(model.items.filter(i=>i.id==='e').length,1);
  add('s1','journey'); add('s2','support');
  assert.equal(mastered(model),true);
  add('f',2,false); add('g',2,false);
  assert.equal(status(model),0);
  assert.equal(mastered(model),false);
  assert.equal(growth({concepts:{terms:model}}),6);
  for (const id of ids) for (let level=0;level<=2;level++) {
    for (let i=0;i<FractionContent.performanceCount;i++) {
      const item = FractionContent.performance(id,level,i);
      const work = item.work;
      if (work.type === 'equal') assert.equal(work.total % work.groups,0);
      else if (work.type === 'order') {
        for (let j=1;j<work.ordered.length;j++) {
          const [n,d] = work.fractions[work.ordered[j-1]], [N,D] = work.fractions[work.ordered[j]];
          assert.ok(n*D < N*d);
        }
      } else assert.ok(work.target > 0 && work.target < work.total);
    }
  }
  console.log('PASS legacy milestones excluded from readiness; strict independent evidence; all 378 practical forms mathematically valid');
}

async function profile(page,name = 'طالبة أ') {
  return page.evaluate(name=>JSON.parse(localStorage.getItem('fractions-journey-v2:profile:'+name)),name);
}

async function openPractical(page,id) {
  await page.evaluate(id=>FractionJourney.open(id,1),id);
  await page.getByRole('button',{name:id==='representation'?'ابنِ كسرًا':'جرّب نشاطًا عمليًا',exact:true}).click();
  const active = await profile(page);
  return active.activity.row.question.work;
}

async function solve(page,work) {
  const button = i=>page.locator('.fj-performance [onclick^="FractionJourney.markWork('+i+',"]');
  if (work.type === 'equal') {
    for(let n=work.total/work.groups;n<work.total;n+=work.total/work.groups) {
      await button(n).focus();
      await page.keyboard.press('Space');
    }
  } else if (work.type === 'terms') {
    await page.getByLabel('البسط',{exact:true}).fill(String(work.target).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]));
    await page.getByLabel('المقام',{exact:true}).fill(String(work.total));
  } else if (work.type === 'order') {
    for(const i of work.ordered) await button(i).click();
    await page.locator('.fj-performance select').selectOption(String(work.reason));
  } else {
    for(let i=Math.min(work.initial || 0,work.target);i<Math.max(work.initial || 0,work.target);i++) await button(i).click();
  }
  await page.locator('.fj-performance [onclick="FractionJourney.checkWork()"]').click();
  assert.equal((await profile(page)).activity.correct,true);
}

(async()=>{
  proofRules();
  const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});
  let browser;
  try {
    for(let i=0;i<30;i++){
      try {if((await fetch(url)).ok) break;} catch {}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const page = await browser.newPage({viewport:{width:390,height:850},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      const key='fractions-journey-v2:';
      if(localStorage.getItem(key+'@active'))return;
      localStorage.setItem(key+'@active','"طالبة أ"');
      localStorage.setItem(key+'profile:طالبة أ',JSON.stringify({concepts:{},diagnosticIndex:5,diagnosticStarted:true,stage:4,visited:[1,2,4],growth:0}));
      localStorage.setItem(key+'profile:طالب ب','{"growth":3}');
      sessionStorage.setItem('kasroon-book:طالب ب','[1,2]');
      localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>goToStage(4));
    await page.evaluate(()=>{state.finalProof={run:5};FractionJourney.save();});
    assert.equal((await profile(page)).original.finalProof.run,5);
    for(const id of ids) {
      const work = await openPractical(page,id);
      assert.ok(work,id);
      await solve(page,work);
      const evidence = (await profile(page)).concepts[id].items.at(-1);
      assert.equal(evidence.correct,true,id);
      assert.equal(evidence.assisted,false,id);
      assert.equal(evidence.proof,FractionEngine.proofVersion,id);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,id);
    }
    console.log('PASS seven assessed practical exercises by click/keyboard at phone width, alternate digit entry and no horizontal overflow');
    for (const id of ids) {
      await page.evaluate(id=>FractionJourney.open(id,0),id);
      const response = page.waitForResponse(r=>r.url().endsWith('/audio/narrator/example-'+id+'.mp3'));
      await page.getByRole('button',{name:'استمع إلى شرح المفهوم',exact:true}).click();
      assert.ok([200,206].includes((await response).status()),id);
    }
    const last = await profile(page);
    assert.equal(last.activity.hints,1);
    const q = last.activity.row.question;
    await page.locator('.fj-choices [onclick="FractionJourney.answer('+q.answer+')"]').click();
    assert.equal((await profile(page)).concepts.operations.items.at(-1).assisted,true);
    console.log('PASS all seven correct real explanation clips; hearing a worked explanation marks the answer assisted');
    const work = await openPractical(page,'terms');
    const existing = (await profile(page)).activity.row.question.text;
    for(let i=0;i<2;i++) {
      await page.getByLabel('البسط',{exact:true}).fill('٠');
      await page.getByLabel('المقام',{exact:true}).fill('١');
      await page.locator('.fj-performance [onclick="FractionJourney.checkWork()"]').click();
    }
    assert.ok(work.target>0);
    let lesson = (await profile(page)).activity;
    assert.equal(lesson.phase,'foundation');
    assert.notEqual(lesson.supportItems.foundation.question.text,existing);
    const fixed = lesson.supportItems.foundation;
    await page.locator('.fj-choices [onclick="FractionJourney.answer('+fixed.question.answer+')"]').click();
    lesson = (await profile(page)).activity;
    const verified = lesson.supportItems.verification;
    assert.equal(lesson.phase,'verification');
    assert.notEqual(verified.question.text,fixed.question.text.replace('لننظر إلى مثال آخر. ',''));
    assert.notEqual(verified.order.indexOf(verified.question.answer),fixed.order.indexOf(fixed.question.answer));
    await page.locator('.fj-choices [onclick="FractionJourney.answer('+verified.question.answer+')"]').click();
    assert.equal((await profile(page)).activity.correct,true);
    console.log('PASS practical two-error remediation, different question and answer position for recovery');
    const deletion = await page.evaluate(()=>{
      const key='fractions-journey-v2:';
      sessionStorage.setItem('kasroon-book:طالبة أ','[3,4]');
      setStudentName('مسودة غير محفوظة');
      return {
        active:FractionJourney.activeProfileName, refused:!FractionJourney.eraseCurrentProfile('طالب ب'),
        deleted:FractionJourney.eraseCurrentProfile('طالبة أ'), noActive:FractionJourney.activeProfileName==='',
        own:localStorage.getItem(key+'profile:طالبة أ'), other:localStorage.getItem(key+'profile:طالب ب'),
        book:sessionStorage.getItem('kasroon-book:طالبة أ'), otherBook:sessionStorage.getItem('kasroon-book:طالب ب')
      };
    });
    assert.deepEqual(deletion,{active:'طالبة أ',refused:true,deleted:true,noActive:true,own:null,other:'{"growth":3}',book:null,otherBook:'[1,2]'});
    assert.deepEqual(errors,[]);
    console.log('PASS per-learner deletion preserves another learner and rejects wrong confirmation name; no JS errors');
  } finally {await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
