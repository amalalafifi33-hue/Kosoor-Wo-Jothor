'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
require('../learning/final-assessment.js');
global.window = globalThis;
require('../learning/content.js');
require('../learning/narration.js');

const dir = path.resolve(__dirname, '..');
const port = Number(process.env.CHOICE_ORDER_TEST_PORT || 44312);
const url = 'http://127.0.0.1:' + port;
const prefix = 'fractions-journey-v2:';
const sorted = values => [...values].sort((a,b)=>a-b);
const allIds = [0,1,2];
const visualDiagnostic = ['equal','representation','compare'];
const enumeratedDiagnostic = ['unit','terms'];
const correctedWithoutSafeClip = ['unit-2-1','representation-2-0'];
const optionPrefix = '#fractionActivity .fj-choices button';

function readOrdinaryClips() {
  return Object.keys(FractionNarration).filter(id=>/^(?:equal|unit|terms|representation|compare|equivalent|operations)-[0-2]-[0-1]$/.test(id));
}

function modelCheck() {
  for(const id of visualDiagnostic) {
    assert.doesNotMatch(FractionNarration['diagnostic-'+id],/الخيار|الخيارات/);
  }
  for(const id of [...enumeratedDiagnostic.map(id=>'diagnostic-'+id),'transfer-0','transfer-1']) {
    assert.match(FractionNarration[id],/الخيار الأول:[\s\S]*الخيار الثاني:[\s\S]*الخيار الثالث:/);
  }
  const ordinary = readOrdinaryClips();
  for(const id of ordinary) {
    const [concept,level,index] = id.split('-');
    assert.ok(FractionContent.sets[concept][level][index],id);
    assert.match(FractionNarration[id],/الخيار|الخيارات/,id);
    assert.ok(existsSync(path.join(dir,'audio','narrator',id+'.mp3')),id);
  }
  for(const id of correctedWithoutSafeClip) assert.ok(ordinary.includes(id),id);
  for(let seed=0;seed<200;seed++) {
    const first=FractionFinal.create(seed), next=FractionFinal.next(first);
    const initialItems=FractionFinal.questions(first), rerendered=FractionFinal.questions(JSON.parse(JSON.stringify(first)));
    assert.deepEqual(rerendered,initialItems);
    for(const [i,item] of FractionFinal.questions(next).entries()) {
      assert.notEqual(item.concept,initialItems[i].concept);
      const prior=initialItems.find(q=>q.concept===item.concept);
      if(item.kind==='choice') assert.notEqual(prior.correct,item.correct);
    }
  }
  console.log('PASS model: final stable current and rotated retake; authored choice narration inventory and protected titles.');
}

async function waitForServer() {
  for(let i=0;i<45;i++) {
    try { if((await fetch(url)).ok) return; } catch {}
    await new Promise(resolve=>setTimeout(resolve,85));
  }
  throw Error('Local test server did not start');
}

function orders(page) {
  return page.locator(optionPrefix).evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('onclick').match(/\((\d+)\)/)[1])));
}
function answer(page,id,diagnostic=false) {
  return page.locator(optionPrefix+'[onclick="FractionJourney.'+(diagnostic?'answerDiagnostic':'answer')+'('+id+')"]');
}
function narrator(page,id) {
  return page.locator('#fractionActivity [onclick="FractionJourney.narrate(\''+id+'\')"]');
}
function snapshot(page,name) {
  return page.evaluate(({prefix,name})=>JSON.parse(localStorage.getItem(prefix+'profile:'+name)),{prefix,name});
}
async function inspectVisualLabels(page,selector,expectedSort,raw) {
  const labels=await page.locator(selector).evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')).filter(Boolean));
  assert.ok(labels.length);
  for(const label of labels) {
    assert.doesNotMatch(label,/إجابة صحيحة|خطأ|متساوي(?:ان|تان|ة|تين)|الحل|مقام|بسط/);
    assert.match(label,raw);
  }
  if(expectedSort) assert.deepEqual(labels.map(label=>label.match(/[٠-٩]+/g).map(n=>Number(n.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))))),expectedSort);
}

async function diagnosticAndTransfer(browser) {
  const p=await browser.newPage({viewport:{width:390,height:850},reducedMotion:'reduce'});
  p.setDefaultTimeout(9000);
  const notes=[];
  p.on('pageerror',error=>notes.push(error.message));
  await p.addInitScript(()=>{
    Math.random=()=>0;
    localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
  });
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#studentWelcomeName').fill('اختبار مواضع');
  await p.locator('#welcomeStudentStep [type=submit]').click();
  await p.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
  const items=Object.entries(await p.evaluate(()=>FractionContent.diagnostic));
  for(const [id,q] of items) {
    const first=await orders(p);
    assert.deepEqual(sorted(first),allIds,id);
    if(enumeratedDiagnostic.includes(id)) assert.deepEqual(first,allIds,id+' audio stays authored');
    if(visualDiagnostic.includes(id)) {
      assert.notDeepEqual(first,allIds,id+' diagram order may shuffle without stale audio');
      await inspectVisualLabels(p,optionPrefix,null,/عروض الأجزاء|الأجزاء مرتّبة/);
    }
    assert.equal(await narrator(p,'diagnostic-'+id).count(),1,id+' existing audio still reachable');
    await p.evaluate(()=>FractionJourney.drawDiagnostic());
    assert.deepEqual(await orders(p),first,id+' redraw preserves order');
    if(id==='equal') {
      await p.reload({waitUntil:'domcontentloaded'});
      await p.evaluate(()=>goToStage(4));
      const intro=p.getByRole('button',{name:'هيا نبدأ',exact:true});
      if(await intro.isVisible()) await intro.click();
      assert.deepEqual(await orders(p),first,id+' reload preserves order');
    }
    await answer(p,q.answer,true).click();
    assert.equal((await snapshot(p,'اختبار مواضع')).concepts[id].diagnostic,true,id+' grading uses original ID');
  }
  const support=p.getByRole('button',{name:'العودة إلى المحطة',exact:true});
  await support.click();
  const authIds=await p.evaluate(()=>Object.keys(FractionContent.sets));
  // Each concept's first authored question keeps its original recorded ordering.
  for(const id of authIds) {
    await p.evaluate(id=>FractionJourney.open(id,0),id);
    const row=(await snapshot(p,'اختبار مواضع')).activity.row;
    if(row.generated || !row.question.options) continue;
    if(await narrator(p,id+'-'+row.level+'-'+row.index).count()) {
      assert.deepEqual(await orders(p),allIds,id+' adaptive narration order');
      assert.equal(row.order,null,id+' authored marker');
    }
  }
  await p.evaluate(()=>FractionJourney.open('compare',0));
  const base=(await snapshot(p,'اختبار مواضع')).activity.row;
  assert.equal(base.question.options[0],'1/8');
  assert.equal(base.question.answer,1);
  const baseOrder=await orders(p);
  await answer(p,0).click();
  assert.equal((await snapshot(p,'اختبار مواضع')).activity.phase,'compareModel');
  await p.getByRole('button',{name:'جرّب مقارنة جديدة',exact:true}).click();
  const check=await p.evaluate(()=>FractionContent.comparisonChecks[0]);
  const positioned=await orders(p);
  assert.deepEqual(sorted(positioned),allIds);
  assert.notEqual(positioned.indexOf(check.answer),baseOrder.indexOf(base.question.answer),'transfer rotates correct position');
  if(positioned.some((v,i)=>v!==i)) assert.equal(await narrator(p,'transfer-0').count(),0,'no audio that enumerates moved options');
  await answer(p,0).click();
  assert.equal((await snapshot(p,'اختبار مواضع')).activity.error,'largerDen','shuffled transfer wrong feedback uses original ID');
  assert.deepEqual(await orders(p),positioned,'wrong retry does not rotate choices on the same item');
  await answer(p,check.answer).click();
  const after=(await snapshot(p,'اختبار مواضع')).activity;
  assert.equal(after.correct,true);
  await p.close();
  assert.deepEqual(notes,[]);
  console.log('PASS browser diagnostic, raw accessible drawing alternatives, authored audio compatibility, specialized comparison and correct feedback.');
}

async function staticActivities(p) {
  const inStage = sel => p.locator('#stageContainer '+sel);
  const matcher = side => inStage('[onclick^="pickMatch'+side+'("]').evaluateAll(nodes=>
    nodes.map(node=>node.getAttribute('onclick').match(/'(m\d)'/)[1]));
  await p.evaluate(()=>{goToStage(4);state.stationOptionSeed=34567;renderStage();});
  const l=await matcher('Left'), r=await matcher('Right');
  assert.deepEqual([...l].sort(),['m1','m2','m3','m4']);
  assert.deepEqual([...r].sort(),['m1','m2','m3','m4']);
  await p.evaluate(()=>renderStage());
  assert.deepEqual(await matcher('Left'),l);
  assert.deepEqual(await matcher('Right'),r);
  await inStage('[onclick="resetMatch()"]').click();
  const left=await matcher('Left'), right=await matcher('Right');
  assert.ok(left.every((id,i)=>id!==l[i]));
  assert.ok(right.every((id,i)=>id!==r[i]));
  await inStage(`[onclick="pickMatchRight('m2')"]`).click();
  await inStage(`[onclick="pickMatchLeft('m3')"]`).click();
  assert.match(await inStage('#matchFeedback').textContent(),/المقام|البسط/);
  await inStage(`[onclick="pickMatchLeft('m2')"]`).click();
  assert.equal(await p.evaluate(()=>state.matchedIds.has('m2')),true);
  assert.deepEqual(await matcher('Left'),left);
  assert.deepEqual(await matcher('Right'),right);
  for (const [kind,stage,table,select,method,field] of [
    ['read',3,'READ_TABS','setReadTab','answerRead','readAnswers'],
    ['lab',6,'LAB_EXERCISES','setLabTab','answerLab','labAnswers'],
    ['listening',8,'LISTEN_TABS','setListenTab','answerListen','listenAnswers']
  ]) {
    await p.evaluate(stage=>{goToStage(stage);if(stage===3)KasBook.openReading(true);},stage);
    for(let i=0;i<2;i++) {
      await p.evaluate(({i,select,kind})=>{
        window[select](i);
        if(kind==='read' || kind==='listening') focusLessonStep(kind==='read'?'read':'listen',true);
      },{i,select,kind});
      const keep=inStage('[onclick^="'+method+'("]');
      const ids=()=>keep.evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('onclick').match(/\((\d+)\)/)[1])));
      const current=await ids();
      const wanted=await p.evaluate(({table,i,kind})=>{
        const q={READ_TABS,LAB_EXERCISES,LISTEN_TABS}[table][i];
        return {order:stationOptionOrder(kind+'-'+i,q.options).map(row=>row.index),correct:q.correct};
      },{table,i,kind});
      assert.deepEqual(sorted(current),[0,1,2]);
      assert.deepEqual(current,wanted.order);
      if(kind!=='lab') assert.deepEqual(await keep.evaluateAll(nodes=>nodes.map(n=>n.firstElementChild.textContent)),['أ','ب','ج']);
      await p.evaluate(()=>renderStage());
      assert.deepEqual(await ids(),current);
      const press=id=>inStage('[onclick="'+method+'('+id+')"]').click();
      const wrong=(wanted.correct+1)%3;
      await press(wrong);
      assert.equal(await p.evaluate(({field,i})=>state[field][i],{field,i}),wrong);
      assert.deepEqual(await ids(),current);
      await press(wanted.correct);
      assert.equal(await p.evaluate(({field,i})=>state[field][i],{field,i}),wanted.correct);
    }
  }
  console.log('PASS browser matching redraw/retake and original IDs; Reading, Lab, Listening stable option order, display letters and grading.');
}

async function generatedAndFinal(browser) {
  const p=await browser.newPage({viewport:{width:360,height:820},reducedMotion:'reduce'});
  p.setDefaultTimeout(9000);
  const audio=[];
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('request',request=>{if(/\.mp3(?:$|\?)/.test(request.url()))audio.push(request.url());});
  const student='اختبار خيارات جديدة';
  await p.addInitScript(({prefix,student})=>{
    Math.random=()=>0;
    if(localStorage.getItem(prefix+'@active')) return;
    localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
    localStorage.setItem(prefix+'@active',JSON.stringify(student));
    const visited= [1,2,3,4,6];
    const used=[0,1].map(i=>({id:'practice:unit:0:'+i,level:0,correct:false}));
    for(let i=0;i<18;i++) used.push({id:'practice:unit:0:performance:'+i,level:0,correct:false});
    localStorage.setItem(prefix+'profile:'+student,JSON.stringify({
      concepts:{unit:{items:used}},diagnosticIndex:5,diagnosticStarted:true,stage:4,visited,growth:0,
      original:{completedTasks:[2,3,4,5,6],mapPieces:[[],[],[]]}
    }));
  },{prefix,student});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{goToStage(4);FractionJourney.open('unit',0);});
  const first=(await snapshot(p,student)).activity.row;
  assert.ok(first.generated && !first.performance,first.key);
  assert.match(first.key,/variation/);
  const firstOrder=await orders(p);
  assert.deepEqual(firstOrder,first.order);
  assert.notDeepEqual(firstOrder,allIds);
  assert.equal(await narrator(p,'unit-0-0').count(),0);
  assert.equal(await p.locator('#fractionActivity [onclick^="FractionJourney.narrate(\'unit-"]').count(),0);
  await p.evaluate(()=>FractionJourney.open('unit'));
  assert.deepEqual(await orders(p),firstOrder,'resuming generated question preserves its display order');
  const bad=first.question.mistakes.findIndex(Boolean);
  await answer(p,bad).click();
  assert.equal((await snapshot(p,student)).activity.error,first.question.mistakes[bad]);
  assert.deepEqual(await orders(p),firstOrder,'wrong attempt keeps displayed options fixed');
  await answer(p,first.question.answer).click();
  assert.equal((await snapshot(p,student)).activity.correct,true);
  await p.evaluate(()=>FractionJourney.next());
  const second=(await snapshot(p,student)).activity.row;
  const secondOrder=await orders(p);
  assert.match(second.key,/variation/);
  assert.notEqual(second.question.text,first.question.text);
  assert.notEqual(secondOrder.indexOf(second.question.answer),firstOrder.indexOf(first.question.answer));
  await p.evaluate(()=>FractionJourney.close());
  await staticActivities(p);
  await p.evaluate(()=>{goToStage(9);state.quizIndex=FractionFinal.questions(state.finalAssessment).findIndex(q=>q.concept==='equal');renderStage();});
  assert.equal(await p.locator('#finalLockedTitle').count(),0);
  const correct=await p.evaluate(()=>FractionFinal.questions(state.finalAssessment)[state.quizIndex]);
  const opts=p.locator('.final-choice');
  assert.equal(await opts.count(),3);
  await inspectVisualLabels(p,'.final-choice',correct.diagrams,/عروض الأجزاء/);
  const attrs=await opts.evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('aria-label'),n.textContent.trim(),n.getAttribute('aria-pressed')]));
  assert.ok(attrs.every(row=>row[2]==='false'));
  await p.evaluate(()=>renderStage());
  assert.deepEqual(await opts.evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('aria-label'),n.textContent.trim(),n.getAttribute('aria-pressed')])),attrs);
  const n=audio.length;
  await opts.nth((correct.correct+1)%3).click();
  await opts.nth(correct.correct).click();
  assert.equal(audio.length,n,'final selection itself plays no correctness audio');
  assert.equal(await p.locator('#finalReviewHeading').count(),0);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('PASS browser generated numeric changes, stable options, original mistake mapping, accessible final diagram, silent independent choices.');
}

async function main(){
  modelCheck();
  if(process.argv.includes('--logic-only')) return;
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:dir,stdio:'ignore'});
  let browser;
  try{
    await waitForServer();
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    await diagnosticAndTransfer(browser);
    await generatedAndFinal(browser);
  } finally {
    await browser?.close();
    server.kill();
  }
}
main().catch(error=>{ console.error(error); process.exitCode=1; });
