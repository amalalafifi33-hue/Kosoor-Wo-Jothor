// Read-only audio asset, spoken-model binding, and lip-clock audit. No online calls.
// Usage: node tests/media-audit.cjs [--decode-all]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const ctx = vm.createContext({});
vm.runInContext('window=globalThis',ctx);
for (const name of ['book/voices.js','book/roots/data.js','book/roots/voices.js',
  'book/island/mouth.js','learning/content.js','learning/narration.js','learning/precache.js']) {
  vm.runInContext(read(name),ctx,{filename:name});
}
const html = read('index.html');
const literal = (name, src = html) => {
  const match = src.match(new RegExp('const\\s+'+name+'\\s*=\\s*(\\[[\\s\\S]*?\\]);'));
  assert.ok(match, 'missing declarations: '+name);
  return vm.runInContext('('+match[1]+')',ctx,{filename:name});
};
const scripts = ['index.html','book/voices.js','book/book.js','book/roots/voices.js',
  'book/roots/roots.js','book/island/island.js','learning/journey.js','learning/content.js'];
const localReferences = new Set(scripts.flatMap(name => [
  ...read(name).matchAll(/\b(?:audio|media|book)\/[\w./-]+\.mp3\b/g)
].map(m=>m[0])));
for (const key of Object.keys(ctx.FractionNarration)) localReferences.add('audio/narrator/'+key+'.mp3');
for (let i=0;i<3;i++) localReferences.add('book/island/arrival-'+i+'.mp3');
const packageFiles = ctx.JOURNEY_CACHE.files;
for (const f of localReferences) {
  const full = path.join(root,f);
  assert.ok(fs.statSync(full).size > 500, 'empty audio: '+f);
  assert.equal(packageFiles[f],fs.statSync(full).size,'stale offline manifest for '+f);
}
const probe = f => Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration',
  '-of','default=noprint_wrappers=1:nokey=1',path.join(root,f)],{encoding:'utf8'}).trim());
const clocks = [];
function lipClock(file, seq, step, drift=0.12, alphabet=/^[0-9]+$/) {
  assert.match(seq,alphabet,'invalid mouth level sequence for '+file);
  const duration = probe(file);
  const diff = Math.abs(seq.length*step-duration);
  assert.ok(Number.isFinite(duration) && duration>0.1,file);
  assert.ok(diff<=drift, 'audio-clock drift '+file+': '+diff.toFixed(3)+' s');
  clocks.push({file,diff});
}
for (const voice of Object.values(ctx.BOOK_VOICES)) if (voice.src) lipClock(voice.src,voice.mouth,0.05);
for (const voice of Object.values(ctx.RootsGiftVoices)) {
  lipClock(voice.path,voice.mouth,0.03,0.12,/^[0-4]+$/);
}
ctx.ISLAND_MOUTHS.forEach((m,i)=>lipClock('book/island/arrival-'+i+'.mp3',m,0.03,0.12,/^[0-4]+$/));
const dialogue = literal('DIALOGUE_SCENES'), dialogueClocks = literal('dialogueMouthLevels');
assert.equal(dialogue.length,dialogueClocks.length);
dialogue.forEach((turn,i)=>lipClock(turn.audio,dialogueClocks[i],0.04,0.12,/^[0-3]+$/));
const {diagnostic,sets,concepts} = ctx.FractionContent;
const narration = ctx.FractionNarration;
for (const key of Object.keys(diagnostic)) assert.ok(narration['diagnostic-'+key],key);
for (const key of ['equal','unit','representation']) {
  const recording = 'audio/narrator/example-'+key+'.mp3';
  assert.equal(concepts[key].recording,recording,'mismatched core explanation '+key);
  assert.ok(narration['example-'+key],recording);
}
const authored = Object.entries(sets).flatMap(([id,lvls])=>lvls.flatMap((rows,level)=>
  rows.map((_,i)=>id+'-'+level+'-'+i)));
const missing = authored.filter(key=>!narration[key]);
const quizzes = ctx.RootsGiftData.filter(gift=>!ctx.RootsGiftVoices['q-'+gift.id]).map(gift=>gift.id);
assert.ok(ctx.RootsGiftData.every(gift=>ctx.RootsGiftVoices[gift.id]),'an original story lost its approved audio');
const filesToDecode = Object.keys(packageFiles).filter(f=>f.endsWith('.mp3'));
if (process.argv.includes('--decode-all')) {
  for (const f of filesToDecode) execFileSync('ffmpeg',['-v','error','-xerror','-i',path.join(root,f),'-f','null','-'],
    {stdio:['ignore','ignore','pipe']});
}
const published = [...clocks].sort((a,b)=>b.diff-a.diff);
const report = {
  packagedMp3s:filesToDecode.length, activeOrDeclaredLocalPaths:localReferences.size,
  checkedLipClocks:clocks.length, largestClockDifferenceSeconds:Number(published[0].diff.toFixed(3)),
  largestClockDifferenceFile:published[0].file, unrecordedAuthoredQuestions:missing,
  unrecordedGiftQuestions:quizzes, hasGiftFarewell:Boolean(ctx.RootsGiftVoices.outro),
  decodedAll:process.argv.includes('--decode-all'),
};
console.log('PASS local audio integrity and mouth clock checks (not an audio transcription or physical-device test).');
console.log(JSON.stringify(report,null,2));

if (process.argv.includes('--browser')) auditBrowser().catch(e=>{console.error(e);process.exitCode=1;});

async function auditBrowser() {
  const {spawn} = require('node:child_process');
  const {chromium} = require('playwright-core');
  const port = Number(process.env.MEDIA_TEST_PORT || 49317);
  const origin = 'http://127.0.0.1:'+port;
  const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
  let browser;
  try {
    for (let i=0;i<40;i++) {
      try {if ((await fetch(origin)).ok) break;} catch {}
      await new Promise(r=>setTimeout(r,75));
    }
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
      args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
    page.setDefaultTimeout(11000);
    const mediaErrors=[];
    page.on('pageerror',error=>mediaErrors.push(error.message));
    await page.addInitScript(()=>{
      window.checkedAudio = new Set();
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        if (this.tagName==='AUDIO') checkedAudio.add(this);
        return play.apply(this,arguments);
      };
    });
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#studentWelcomeName').fill('اختبار الصوت');
    await page.locator('#welcomeStudentStep [type=submit]').click();
    await page.getByRole('button',{name:'هيا نبدأ',exact:true}).click();
    for (const q of Object.values(diagnostic)) {
      await page.locator('.fj-choices [onclick="FractionJourney.answerDiagnostic('+q.answer+')"]').click();
    }
    await page.getByRole('button',{name:'العودة إلى المحطة',exact:true}).click();

    const only = async desired => {
      await page.waitForFunction(s=>{
        const active=[...checkedAudio].filter(a=>!a.paused&&!a.ended&&a.readyState>=2);
        return active.length===1&&active[0].currentSrc.endsWith(s)&&active[0].currentTime>0.15;
      },desired);
    };
    await page.evaluate(()=>{goToStage(2);IslandGuide.replay();});
    const islandPath = await page.evaluate(()=>new URL(HOTSPOTS[0].speech.startsWith('في مزرعة') ?
      generatedNarrationClips.find(c=>c.text===HOTSPOTS[0].speech).source :
      generatedNarrationClips.find(c=>c.id==='hotspot-0').source,location.href).pathname);
    await only(islandPath);
    await page.waitForFunction(()=>Number(document.querySelector('[data-island-grandmother] .grand-mouth')?.getAttribute('opacity'))>0);
    await page.evaluate(()=>{goToStage(3);KasBook.turn(0);stopAllLearningAudio();});
    const bookCaption=page.locator('#kas-book .bk-caption');
    assert.equal(await bookCaption.isVisible(),false);
    await page.evaluate(()=>{setAccess('transcript',true);KasBook.play(0);});
    await only('/book/voices/concept-0.mp3');
    await page.waitForFunction(()=>Number(document.querySelector('#kas-book')?.style.getPropertyValue('--bk-mouth'))>0);
    assert.equal(await bookCaption.isVisible(),true);
    assert.match(await bookCaption.textContent(),/ثلاثة أرباع/);
    await page.evaluate(()=>setAccess('transcript',false));
    assert.equal(await bookCaption.isVisible(),false);
    await page.evaluate(()=>setAccess('transcript',true));
    assert.equal(await bookCaption.isVisible(),true);
    const conceptPath = await page.evaluate(()=>{playConceptAudio(1);return '/'+conceptRecordings[1];});
    await only(conceptPath);
    const dialoguePath = await page.evaluate(()=>{openDialogueModal();playDialogueAudio();return '/'+DIALOGUE_SCENES[state.dialogueIndex].audio;});
    await only(dialoguePath);
    const listeningPath = await page.evaluate(()=>{
      closeModal('dialogueModal');goToStage(8);stopAllLearningAudio();toggleListenAudio();
      return '/'+generatedNarrationClips.find(c=>c.id==='listening-0').source;
    });
    await only(listeningPath);
    const praisePath = await page.evaluate(()=>{playQuestionRecording(true);return feedbackRecordings.success.map(x=>'/'+x);});
    await page.waitForFunction(paths=>{
      const active=[...checkedAudio].filter(a=>!a.paused&&!a.ended&&a.readyState>=2);
      return active.length===1&&paths.some(s=>active[0].currentSrc.endsWith(s))&&active[0].currentTime>0.15;
    },praisePath);
    await page.evaluate(()=>stopAllLearningAudio());
    assert.equal(await page.evaluate(()=>[...checkedAudio].every(a=>a.paused||a.ended)),true);
    assert.deepEqual(mediaErrors,[]);
    console.log('PASS Chromium 390 px: island and book mouth activity; calm-mode captions respect the transcript setting; stage transfer and concept/dialogue/listening/praise audio were mutually exclusive.');
  } finally {
    await browser?.close();
    server.kill();
  }
}
