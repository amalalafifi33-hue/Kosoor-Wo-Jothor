const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {spawn} = require('node:child_process');
const path = require('node:path');
const vm = require('node:vm');
const {chromium} = require('playwright-core');

const port = Number(process.env.PROFILE_LOCK_PORT || 3938);
const url = 'http://127.0.0.1:' + port + '/';
const prefix = 'fractions-journey-v2:';
const nameA = 'أمل المختبِرة';
const nameB = 'ملف ثانٍ';

async function core() {
  const contents = readFileSync(path.join(__dirname,'../learning/profile-lock.js'),'utf8');
  const data = new Map();
  const localStorage = {getItem:key=>data.get(key) ?? null,setItem:(k,v)=>data.set(k,v),removeItem:key=>data.delete(key)};
  const active = vm.createContext({window:{},localStorage,crypto:webcrypto,TextEncoder});
  vm.runInContext(contents,active);
  const lock = active.window.FractionProfileLock;
  assert.equal(lock.normalize('٠1۲٣'),'0123');
  for (const code of ['123','123456789','12 34','1٢x3','0123\n',1234]) assert.equal(lock.normalize(code),null);
  assert.equal(lock.status(nameA).kind,'none');
  assert.equal((await lock.change(nameA,'٠١٢٣')).ok,true);
  assert.equal((await lock.change(nameB,'0123')).ok,true);
  const first = lock.status(nameA).value;
  const second = lock.status(nameB).value;
  assert.deepEqual(Object.keys(first).sort(),['algorithm','hash','iterations','salt','v']);
  assert.notEqual(first.salt,second.salt);
  assert.notEqual(first.hash,second.hash);
  assert.match(first.salt,/^[a-f0-9]{32}$/);
  assert.match(first.hash,/^[a-f0-9]{64}$/);
  assert.equal(first.algorithm,'PBKDF2-SHA256');
  assert.equal(first.iterations,600000);
  assert.equal((await lock.verify(nameA,'٠١٢٣')).ok,true);
  assert.equal((await lock.verify(nameA,'1023')).ok,false);
  assert.equal((await lock.change(nameA,null,'1234')).ok,false);
  assert.equal((await lock.change(nameA,null,'0123',()=>false)).ok,false);
  assert.deepEqual(lock.status(nameA).value,first);
  const unsupported = vm.createContext({window:{},localStorage,crypto:{},TextEncoder});
  vm.runInContext(contents,unsupported);
  assert.equal(unsupported.window.FractionProfileLock.available(),false);
  assert.equal((await unsupported.window.FractionProfileLock.verify(nameA,'0123')).ok,false);
  assert.equal((await unsupported.window.FractionProfileLock.change(nameA,null,'0123')).ok,false);
  data.set(lock.key('corrupt'),'{"salt":"not-a-salt"}');
  assert.equal(lock.status('corrupt').kind,'invalid');
  assert.equal((await lock.change('corrupt','1234')).ok,false);
  assert.equal((await lock.change(nameA,null,'0123')).ok,true);
  assert.equal(lock.status(nameA).kind,'none');
  assert.deepEqual(lock.status(nameB).value,second);
  console.log('PASS PBKDF2 600k local hashing, salts differ, digit normalization, safe failures and exact-current PIN removal');
}

async function journey() {
  if (process.env.PROFILE_LOCK_UNIT_ONLY==='1') return;
  const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});
  let browser;
  try {
    for(let i=0;i<30;i++){
      try {if((await fetch(url)).ok) break;} catch {}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const context = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await context.addInitScript(({prefix,nameA,nameB})=>{
      if (localStorage.getItem('pin-test-fixtures-loaded')) return;
      localStorage.setItem('pin-test-fixtures-loaded','1');
      localStorage.setItem(prefix+'@active',JSON.stringify(nameA));
      for (const name of [nameA,nameB]) localStorage.setItem(prefix+'profile:'+name,
        JSON.stringify({concepts:{},diagnosticIndex:5,diagnosticStarted:true,stage:2,visited:[1,2],growth:0}));
      localStorage.setItem('fractions-accessibility','{"manualAudio":true}');
    },{prefix,nameA,nameB});
    const page = await context.newPage();
    const browserErrors = [];
    page.on('pageerror',e=>browserErrors.push(e.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{goToStage(2);state.completedTasks.add(2);state.certificateName='خاص بملف أ';FractionJourney.save();});
    assert.equal(await page.evaluate(()=>FractionJourney.isCurrentName),true);
    await page.evaluate(()=>openProfilePrivacy());
    await page.locator('#profilePinManage').click();
    await page.locator('#profilePinNew').fill('٠١٢٣');
    await page.locator('#profilePinRepeat').fill('0123');
    await page.locator('#profilePinSubmit').click();
    await page.waitForFunction(()=>FractionJourney.pinEnabled && FractionJourney.pinUnlocked);
    await page.locator('#privacyDialog').waitFor({state:'visible'});
    await page.locator('#profilePinLock').click();
    assert.equal(await page.evaluate(()=>state.currentStage===1 && FractionJourney.activeProfileName==='' && state.completedTasks.size===0),true);
    assert.equal(await page.evaluate(name=>FractionJourney.eraseCurrentProfile(name),nameA),false);
    const snapshot = await page.evaluate(({prefix,nameA})=>localStorage.getItem(prefix+'profile:'+nameA),{prefix,nameA});
    assert.ok(JSON.parse(snapshot).original.completedTasks.includes(2));
    assert.ok(await page.evaluate(({prefix,nameB})=>localStorage.getItem(prefix+'profile:'+nameB),{prefix,nameB}));

    async function enterName() {
      await page.locator('#studentWelcomeName').fill(nameA);
      await page.locator('#welcomeStudentStep [type=submit]').click();
      await page.locator('#profilePinDialog').waitFor({state:'visible'});
    }
    await enterName();
    await page.locator('#profilePinCurrent').fill('٠٠٠٠');
    await page.locator('#profilePinSubmit').click();
    await page.waitForFunction(()=>document.getElementById('profilePinError').textContent.includes('غير صحيح'));
    assert.equal(await page.evaluate(()=>FractionJourney.hasJourney || FractionJourney.count>0 || state.completedTasks.size>0),false);
    assert.equal(await page.evaluate(()=>FractionJourney.passport()),'');
    await page.evaluate(()=>{FractionJourney.save();FractionJourney.originalAnswer('equal','should-not-write',true);});
    assert.equal(await page.evaluate(({prefix,nameA})=>localStorage.getItem(prefix+'profile:'+nameA),{prefix,nameA}),snapshot);
    await page.locator('#profilePinCurrent').fill('٠١٢٣');
    await page.locator('#profilePinSubmit').click();
    await page.waitForFunction(()=>FractionJourney.isCurrentName && state.completedTasks.has(2));
    assert.equal(await page.evaluate(()=>state.certificateName),'خاص بملف أ');
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.evaluate(()=>FractionJourney.activeProfileName==='' && !FractionJourney.hasJourney && state.completedTasks.size===0),true);
    await enterName();
    await page.locator('#profilePinCurrent').fill('0123');
    await page.locator('#profilePinSubmit').click();
    await page.waitForFunction(()=>FractionJourney.isCurrentName && state.completedTasks.has(2));
    console.log('PASS 390px browser PIN add, explicit lock, wrong PIN denies rewards and writes, correct restore, reload protects again');

    await page.evaluate(()=>goToStage(1));
    await page.locator('#studentWelcomeName').fill(nameB);
    assert.equal(await page.evaluate(()=>FractionJourney.activeProfileName==='' && !FractionJourney.isCurrentName && state.completedTasks.size===0),true);
    await page.locator('#welcomeStudentStep [type=submit]').click();
    await page.waitForFunction(name=>FractionJourney.activeProfileName===name,nameB);
    assert.equal(await page.evaluate(()=>!FractionJourney.pinEnabled && state.completedTasks.size===0),true);
    await page.evaluate(()=>goToStage(1));
    await enterName();
    const staleAttemptRejected = await page.evaluate(async ({nameA,nameB})=>{
      const result = FractionJourney.unlockProfile(nameA,'0123');
      setStudentName(nameB);
      return !(await result).ok;
    },{nameA,nameB});
    assert.equal(staleAttemptRejected,true);
    await page.locator('#profilePinCancel').click();
    await enterName();
    await page.locator('#profilePinCurrent').fill('0123');
    await page.locator('#profilePinSubmit').click();
    await page.waitForFunction(()=>FractionJourney.isCurrentName && state.completedTasks.has(2));
    const changed = await page.evaluate(async name=>{
      if ((await FractionJourney.setProfilePin('٩٨٧٦','0000',name)).ok) return false;
      return (await FractionJourney.setProfilePin('٩٨٧٦','0123',name)).ok;
    },nameA);
    assert.equal(changed,true);
    const removal = await page.evaluate(async name=>{
      return {wrong:(await FractionJourney.removeProfilePin('0123',name)).ok,ok:(await FractionJourney.removeProfilePin('9876',name)).ok};
    },nameA);
    assert.deepEqual(removal,{wrong:false,ok:true});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>FractionJourney.isCurrentName && state.completedTasks.has(2));
    assert.equal(await page.evaluate(()=>FractionJourney.pinEnabled),false);
    assert.equal(await page.evaluate(async()=> (await FractionJourney.setProfilePin('0101')).ok),true);
    const otherTab = await context.newPage();
    otherTab.on('pageerror',e=>browserErrors.push(e.message));
    await otherTab.goto(url,{waitUntil:'domcontentloaded'});
    const auth = (page,code) => page.evaluate(async ({nameA,code})=>{
      setStudentName(nameA);
      return (await FractionJourney.unlockProfile(nameA,code)).ok && FractionJourney.start(2);
    },{nameA,code});
    assert.equal(await auth(otherTab,'0101'),true);
    assert.equal(await otherTab.evaluate(async()=> (await FractionJourney.setProfilePin('0202','0101')).ok),true);
    await page.waitForFunction(()=>FractionJourney.activeProfileName==='' && state.completedTasks.size===0);
    assert.equal(await auth(page,'0202'),true);
    const erased = await otherTab.evaluate(({prefix,nameA,nameB})=>{
      sessionStorage.setItem('kasroon-book:'+nameB,'[1]');
      return {ok:FractionJourney.eraseCurrentProfile(nameA),own:localStorage.getItem(prefix+'profile:'+nameA),
        pin:localStorage.getItem(prefix+'pin:'+nameA),other:!!localStorage.getItem(prefix+'profile:'+nameB),
        book:sessionStorage.getItem('kasroon-book:'+nameB)};
    },{prefix,nameA,nameB});
    assert.deepEqual(erased,{ok:true,own:null,pin:null,other:true,book:'[1]'});
    await page.waitForFunction(()=>FractionJourney.activeProfileName==='' && state.completedTasks.size===0);
    assert.equal(await page.evaluate(({prefix,nameA})=>{
      FractionJourney.save();
      return localStorage.getItem(prefix+'profile:'+nameA);
    },{prefix,nameA}),null);
    assert.deepEqual(browserErrors,[]);
    console.log('PASS learner switch revokes grant, stale verification fails, reset/remove require current PIN, cross-tab update/erase revokes loaded grants, other learner untouched; no browser errors');
  } finally {await browser?.close();server.kill();}
}

(async()=>{await core();await journey();})().catch(error=>{console.error(error);process.exitCode=1;});
