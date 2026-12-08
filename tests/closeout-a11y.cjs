// Browser/axe closeout regressions. This cannot certify WCAG or replace a device/screen-reader test.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {existsSync} = require('node:fs');
const path = require('node:path');
const {chromium, webkit} = require('playwright-core');
const port = Number(process.env.CLOSEOUT_A11Y_PORT || 43928);
const url = `http://127.0.0.1:${port}/`;
const stages = [1, 2, 3, 4, 6, 7, 8, 9];
const sizes = (process.env.CLOSEOUT_A11Y_WIDTHS || '360,390,430,820,1280').split(',').map(Number);
const getAxe = () => process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const engines = (process.env.CLOSEOUT_A11Y_ENGINES || 'chromium').split(',');
function launch(engine) {
  const configured = process.env[engine === 'webkit' ? 'WEBKIT_PATH' : 'CHROMIUM_PATH'];
  const systemChromium = engine === 'chromium' && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined;
  const binary = configured || (engine === 'chromium' && !existsSync(chromium.executablePath()) ? systemChromium : undefined);
  const selected = {chromium, webkit}[engine];
  assert.ok(selected, `Unknown engine ${engine}`);
  return selected.launch({...(binary ? {executablePath: binary} : {}), ...(engine === 'chromium' ? {args: ['--no-sandbox']} : {})});
}
async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 75));
  }
  throw Error('Test server failed to start');
}
async function audit(page, label) {
  const violations = await page.evaluate(async () => {
    await document.fonts.ready;
    const result = await window.axe.run({runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}});
    assertRuns(result);
    return result.violations.map(rule => [rule.id, ...rule.nodes.map(node => node.target.join(' '))]);
    function assertRuns(result) { if (!result.passes.length) throw Error('axe ran no applicable rules'); }
  });
  console.log(`AXE ${label}: ${violations.length ? JSON.stringify(violations) : '0 violations'}`);
  return violations.length ? [[label, violations]] : [];
}
async function go(page, id) {
  await page.evaluate(id => goToStage(id), id);
  assert.equal(await page.locator('#stageContainer').getAttribute('data-stage'), String(id), `reached stage ${id}`);
  assert.ok(await page.locator('#stageContainer').isVisible(), `stage ${id} rendered`);
}
async function noOverflow(page, label) {
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert.ok(widths[0] <= widths[1] + 1, `${label}: page overflows (${widths.join(' > ')})`);
}
async function namedLearning(page) {
  await page.locator('#studentWelcomeName').fill('فحص الإتاحة');
  await page.locator('#welcomeStudentStep [type=submit]').click();
  await page.getByRole('button', {name: 'هيا نبدأ', exact: true}).click();
}
async function keyboardNormal(page) {
  const menu = page.locator('#mobileJourneyMenu');
  const focus = page.locator('#calmToggle');
  await menu.focus();
  await page.keyboard.press('Enter');
  assert.equal(await menu.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Tab');
  assert.equal(await focus.evaluate(el => el === document.activeElement), true, 'mobile menu first keyboard action');
  assert.equal(await focus.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'), true, 'visible focus indicator');
  await page.keyboard.press('Space');
  assert.equal(await focus.getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('Space');
  assert.equal(await focus.getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  assert.equal(await menu.evaluate(el => el === document.activeElement), true, 'Escape restores keyboard focus');
  await page.keyboard.press('Enter');
  await page.locator('#calmMapToggle').focus();
  await page.keyboard.press('Enter');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  const nav = page.locator('#journeyNav button');
  assert.equal(await nav.count(), 8);
  assert.equal(await nav.first().evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#stageContainer').getAttribute('data-stage'), '2');
  assert.equal(await page.locator('#mainLearning').evaluate(el => el === document.activeElement), true);
  assert.equal(await nav.nth(1).getAttribute('aria-current'), 'step');
}
async function settings(page) {
  await page.locator('#mobileJourneyMenu').click();
  await page.locator('#btnAccessibility').click();
  assert.ok(await page.getByRole('dialog', {name: 'رحلتي بطريقتي'}).isVisible());
  await page.locator('#accessFont').selectOption('24');
  if (!await page.locator('#accessContrast').isChecked()) await page.locator('#accessContrast').check();
  if (!await page.locator('#accessMotion').isChecked()) await page.locator('#accessMotion').check();
  if (!await page.locator('#accessTranscript').isChecked()) await page.locator('#accessTranscript').check();
  if (!await page.locator('#accessClick').isChecked()) await page.locator('#accessClick').check();
  await page.locator('#accessRate').selectOption('0.75');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), '24px');
  assert.equal(await page.evaluate(() => document.body.classList.contains('high-contrast')), true);
  return page.getByRole('dialog', {name: 'رحلتي بطريقتي'});
}
async function keyboardActivities(page) {
  await go(page, 1);
  if (!await page.locator('#welcomePuzzleStep').isVisible()) {
    await page.evaluate(() => showWelcomeStep('welcomePuzzleStep'));
  }
  const piece = page.locator('#welcomePuzzleCanvas [role="button"]').first();
  await piece.focus();
  const joined = await piece.getAttribute('aria-pressed');
  assert.match(await piece.getAttribute('aria-label'), /الجزء/);
  await page.keyboard.press('Enter');
  assert.notEqual(await piece.getAttribute('aria-pressed'), joined, 'keyboard disconnects/reconnects puzzle piece');
  await page.keyboard.press('Space');
  assert.equal(await piece.getAttribute('aria-pressed'), joined);
  await piece.tap();
  assert.notEqual(await piece.getAttribute('aria-pressed'), joined, 'tap works with click-only alternative');
  await piece.tap();
  assert.equal(await piece.getAttribute('aria-pressed'), joined);
  await go(page, 4);
  const math = page.locator('#stageContainer button .frac').first();
  assert.match(await math.getAttribute('aria-label'), /[٠-٩]+ على [٠-٩]+/, 'stacked fraction has pronunciable math name');
  await page.locator('#stageContainer button[onclick^="pickMatchRight"]').first().focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#stageContainer button[onclick^="pickMatchRight"]').first().getAttribute('aria-pressed'), 'true');
  const descriptions = await page.locator('#stageContainer button[onclick^="pickMatchLeft"]').evaluateAll(list => list.map(el => el.getAttribute('aria-label')));
  assert.ok(descriptions.every(text => /مظلّل/.test(text) && !/يمثل|الإجابة/.test(text)), 'neutral visual descriptions, not answer keys');
  await go(page, 6);
  const slider = page.getByRole('slider', {name: 'المقام'});
  await slider.focus();
  const before = Number(await slider.inputValue());
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert.equal(await slider.evaluate(el => el === document.activeElement), true, 'lab range focus survives two redraws');
  assert.equal(Number(await slider.inputValue()), before + 2);
  await go(page, 7);
  const tile = page.locator('#stageContainer button[onclick^="addOrderTile"]').first();
  await tile.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#stageContainer button[onclick^="removeOrderTile"]').count(), 1);
  await page.keyboard.press('Enter');
  assert.ok(await page.locator('#stageContainer button[onclick^="removeOrderTile"]').count() >= 1, 'sort accessible without drag');
}
async function pointerPuzzle(context, page, engine) {
  await go(page, 1);
  await page.locator('#welcomePuzzleCanvas').scrollIntoViewIfNeeded();
  const point = await page.evaluate(() => {
    resetWelcomePuzzle();
    const piece = document.querySelector('#welcomePuzzleCanvas [data-piece]');
    const {top,right,bottom,left} = piece.getBoundingClientRect();
    for (let y = Math.ceil(top+2); y < bottom-2; y++) for (let x = Math.ceil(left+2); x < right-2; x++) {
      if (document.elementFromPoint(x,y)?.closest('[data-piece]') === piece) return {x,y,id:piece.dataset.piece};
    }
    return null;
  });
  assert.ok(point, 'puzzle piece can be reached by a pointer');
  const target = page.locator(`[data-piece="${point.id}"]`);
  const touchSession = engine === 'chromium' ? await context.newCDPSession(page) : null;
  const drag = async (x, y, dx, dy) => {
    if (touchSession) {
      await touchSession.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
      for (let i=1; i<=8; i++) await touchSession.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});
      await touchSession.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+dx,y+dy,{steps:8}); await page.mouse.up();
    }
  };
  assert.equal(await target.getAttribute('aria-pressed'), 'true');
  await drag(point.x, point.y, -31, 37);
  assert.equal(await target.getAttribute('aria-pressed'), 'false', 'pointer drag detaches the piece');
  await drag(point.x-31,point.y+37,31,-37);
  assert.equal(await target.getAttribute('aria-pressed'), 'true', 'piece snaps back when dragged to its starting point');
  console.log(`PASS ${engine} ${touchSession ? 'emulated touch' : 'mouse pointer'} drag and snap`);
}
async function keyboardAssessment(page) {
  await page.evaluate(() => { state.completedTasks=new Set([2,3,5,4,6]); FractionJourney.save(); });
  await go(page, 9);
  const visibleInQuestion = await page.evaluate(() => {
    const qs = FractionFinal.questions(state.finalAssessment);
    const i = qs.findIndex(q => q.diagrams?.length);
    if (i < 0) throw Error('Did not find a visual final question');
    state.quizIndex = i; renderStage(); return true;
  });
  if (visibleInQuestion) {
    const options = await page.locator('.final-choice').evaluateAll(items => items.map(el => [el.getAttribute('aria-label'), el.querySelector('.final-choice-body')?.textContent.trim()]));
    assert.ok(options.length >= 2 && options.every(([name, label]) => label && name && /عروض الأجزاء/.test(name) && !/الإجابة الصحيحة|غير متساوية|أجزاء متساوية/.test(name) && name.includes(label)), 'visual exam choices use neutral measurements, with the visible label in the accessible name');
  }
}
async function runCase(browser, engine, width) {
  const phone = width < 600;
  const viewport = {width, height: phone ? 832 : 920};
  const context = await browser.newContext({viewport, isMobile:phone, hasTouch:phone, reducedMotion:'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const label = `${engine} ${width}px`;
  const jsErrors = [];
  const missingResources = new Set();
  page.on('pageerror', error => jsErrors.push(error.message));
  page.on('response', response => { if (response.status() >= 400 && !response.url().endsWith('favicon.ico')) missingResources.add(response.url()); });
  const out = [];
  try {
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await page.addScriptTag({path:getAxe()});
    out.push(...await audit(page, `${label} welcome (before name)`));
    await namedLearning(page);
    if (width === 360) out.push(...await audit(page, `${label} diagnostic`));
    for (let i=0; i<5; i++) await page.locator('#fractionActivity .fj-choices button').first().click();
    await page.getByRole('button', {name:'العودة إلى المحطة', exact:true}).click();
    if (phone) {
      assert.ok(await page.locator('#mobileJourneyMenu').isVisible());
      await keyboardNormal(page);
    }
    for (const id of stages) {
      await go(page, id);
      assert.equal(await page.locator('#mainLearning').evaluate(el => el === document.activeElement), true, 'navigating sets focus on learning activity');
      await noOverflow(page, `${label} station ${id}`);
      assert.equal(await page.locator('#kasroonDock').evaluate(el => getComputedStyle(el).display !== 'none' && getComputedStyle(el).position === 'fixed'), false, 'assistant cannot overlay questions');
      if (width === 360 || width === 1280) out.push(...await audit(page, `${label} station ${id}`));
    }
    await keyboardAssessment(page);
    if (width === 360 || width === 1280) out.push(...await audit(page, `${label} available final question`));
    if (width === 390) await pointerPuzzle(context,page,engine);
    if (phone) {
      const dialog = await settings(page);
      if (width === 360) out.push(...await audit(page, `${label} accessibility dialog at 24px and high contrast`));
      await page.keyboard.press('Escape');
      assert.equal(await dialog.isVisible(), false);
      for (const id of stages) { await go(page, id); await noOverflow(page, `${label} large font and high contrast, station ${id}`); }
      await keyboardActivities(page);
      await go(page, 8);
      const audio = page.locator('#stageContainer button[onclick="toggleListenAudio()"]');
      assert.equal(await audio.getAttribute('aria-label'), 'تشغيل المسألة الصوتية');
      assert.ok((await audio.boundingBox()).height >= 44, 'listening controls are large enough to tap');
    }
    if (width === 360) {
      await page.evaluate(() => { if (calm) toggleCalm(); });
      for (const id of stages) { await go(page, id); await noOverflow(page, `${label} large font without focus mode, station ${id}`); }
      await page.evaluate(() => { if (!calm) toggleCalm(); });
    }
    if (width === 360 || width === 1280) {
      await page.evaluate(() => openDialogueModal());
      assert.ok(await page.locator('#dialogueModal').isVisible());
      out.push(...await audit(page, `${label} dialogue`));
      await page.keyboard.press('Escape');
      await page.evaluate(() => openPassport());
      assert.ok(await page.locator('#passportModal').isVisible());
      out.push(...await audit(page, `${label} passport`));
      await page.keyboard.press('Escape');
      await page.evaluate(() => openProfilePrivacy());
      const privacy = page.getByRole('dialog', {name: 'خصوصية رحلة التعلّم'});
      assert.ok(await privacy.isVisible());
      out.push(...await audit(page, `${label} privacy`));
      await page.locator('#profilePinManage').click();
      const pin = page.getByRole('dialog', {name: 'حماية ملف التقدّم'});
      await pin.waitFor();
      assert.ok(await pin.getByLabel('الرمز الجديد', {exact:true}).isVisible());
      assert.ok(await pin.getByLabel('أعد كتابة الرمز الجديد', {exact:true}).isVisible());
      out.push(...await audit(page, `${label} PIN setup`));
      await page.keyboard.press('Escape');
      assert.equal(await pin.isVisible(), false);
    }
    assert.deepEqual(jsErrors, []);
    assert.deepEqual([...missingResources], []);
    console.log(`PASS ${label}: all eight stations, no horizontal overflow, no overlapping fixed mascot`);
    return out;
  } finally { await context.close(); }
}
(async () => {
  const server = spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'], {cwd:path.join(__dirname,'..'),stdio:'ignore'});
  try {
    await waitForServer();
    const violations = [];
    for (const engine of engines) {
      const browser = await launch(engine);
      try {
        console.log(`${engine} ${browser.version()}`);
        for (const width of sizes) violations.push(...await runCase(browser, engine, width));
      } finally { await browser.close(); }
    }
    assert.deepEqual(violations, [], 'automated accessibility violations');
    console.log('PASS keyboard participation, visible focus, mobile menu, high contrast and font, and Arabic accessible math; physical devices and assistive technology require separate testing');
  } finally { server.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
