/* Integration with the original journey, audio recordings and embroidered passport. */
window.FractionJourney = (() => {
  const { concepts, sets, errors, diagnostic, variation, variantCount, performance, performanceCount } = FractionContent;
  const ids = Object.keys(concepts);
  const diagnosticIds = Object.keys(diagnostic);
  const paths = ['البذرة', 'الغصن', 'الزيتونة'];
  const milestones = ['بذرة', 'نبتة صغيرة', 'جذور ممتدة', 'أغصان خضراء', 'أوراق مطرزة', 'ثمار زيتون', 'شجرة مكتملة'];
  const grandmotherWords = 'يا صغيري، لكل شجرة وقتها حتى تثمر، ولكل طفل طريقته حتى يتعلم، والمهم أن تبقى جذورك ثابتة وأغصانك تنمو';
  const baseKey = 'fractions-journey-v2:';
  const setFields = ['completedTasks', 'stars', 'visitedHotspots', 'mapSolved', 'openedCards', 'matchedIds', 'orderDone'];
  const fields = ['activeHotspot', 'mapFeedback', 'matchFeedback', 'readTab', 'readAnswers', 'labNum', 'labDen',
    'labTab', 'labAnswers', 'orderChallenge', 'orderPlaced', 'orderFeedback', 'listenTab', 'listenTranscriptOpen',
    'listeningFrame', 'listenAnswers', 'quizIndex', 'quizAnswers', 'quizSubmitted', 'finalAssessment', 'finalProof',
    'stationOptionSeed', 'matchingAttempt', 'encouragementEnabled', 'certificateName'];
  const initial = () => ({
    concepts: Object.fromEntries(ids.map(id => [id, FractionEngine.empty()])),
    stage:1, visited:[1], diagnosticVersion:2, diagnosticResults:{}, diagnosticIndex:0, diagnosticStarted:false, growth:0, activity:null, gift:null, book:null
  });
  let activeName = '';
  let profile = initial();
  let storageFailed = false;
  let newNameDraft = false;
  let selected = null;
  let lastAudio = null;
  let activityOpen = false;
  let authorization = null;
  let pendingUnlock = null;
  let accessRevision = 0;
  let explorerReview = null; // Reopening a completed exploration is a session-only review.
  const defaults = {};
  const ar = value => String(value).replace(/[0-9]/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);
  // Keep each complete equation in its own left-to-right span inside Arabic prose.
  const adaptiveFraction = /([٠-٩]+)\/([٠-٩]+)/g;
  const adaptiveOperation = /[٠-٩]+\/[٠-٩]+(?:[ \t]*[+−=–-][ \t]*[٠-٩]+\/[٠-٩]+)+/g;
  const stackAdaptive = text => escapeStudentText(text).replace(adaptiveFraction, (_, n, d) => fracHTML(n,d));
  function math(value) {
    const text = ar(value);
    let start = 0, out = '';
    for (const match of text.matchAll(adaptiveOperation)) {
      out += stackAdaptive(text.slice(start, match.index));
      const equation = match[0].replace(/[–-]/g,'−');
      if (equation.includes('−')) {
        // Explicit isolated tokens keep the minuend on the right, including with Arabic digits.
        const terms = equation.match(/[٠-٩]+\/[٠-٩]+|[+−=]/g);
        out += '<bdi dir="rtl" class="learning-math-inline learning-subtraction" data-math-display>' +
          terms.map(term => '<span dir="ltr">' + stackAdaptive(term) + '</span>').join('') + '</bdi>';
      } else {
        out += '<bdi dir="ltr" class="learning-math-inline" data-math-display>' + stackAdaptive(equation) + '</bdi>';
      }
      start = match.index + match[0].length;
    }
    return out + stackAdaptive(text.slice(start));
  }
  const asset = path => window.BOOK_FILES?.[path] || path;
  const audio = new Audio();

  function read(key) {
    try { return JSON.parse(localStorage.getItem(baseKey + key)); }
    catch { return null; }
  }

  const requestedName = () => cleanStudentName(state.studentName).trim();
  const pinStatus = name => window.FractionProfileLock?.status(name) || {kind:'unavailable'};
  const unusable = () => ({ok:false,error:'تعذّر التحقق من حماية الملف المحلي. لم نغيّر التقدّم.'});
  const notActive = () => ({ok:false,error:'افتح ملفك أولًا لتعديل الرقم السري.'});
  function authorized(name) {
    if (!name) return false;
    const record = pinStatus(name);
    return record.kind === 'none' || (record.kind === 'pin' &&
      authorization?.name === name && authorization.raw === record.raw);
  }
  const ownsActive = () => Boolean(activeName && activeName === requestedName() && authorized(activeName));

  function clearProfileView() {
    stopAllLearningAudio();
    selected = null;
    lastAudio = null;
    const activity = document.getElementById('fractionActivity');
    if (activity) {
      activity.hidden = true;
      activity.replaceChildren();
    }
    document.body.classList.remove('fj-overlay-activity');
    const passport = document.getElementById('passportModal');
    if (passport && !passport.classList.contains('hidden')) closeModal('passportModal');
    document.getElementById('passportContent')?.replaceChildren();
    // The welcome screen has no award contents; remove old lesson controls if leaving any other screen.
    if (state.currentStage !== 1) document.getElementById('stageContainer')?.replaceChildren();
  }

  function clearLoadedProfile({dropSession = false, signal = true} = {}) {
    const name = activeName;
    if (dropSession && name) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('fractions-student-profile') || 'null');
        if (cleanStudentName(saved?.name).trim() === name) sessionStorage.removeItem('fractions-student-profile');
      } catch {}
    }
    clearProfileView();
    load('',true);
    activityOpen = false;
    for (const id of ['privacyDialog','profilePinDialog']) {
      const dialog = document.getElementById(id);
      if (dialog?.open) dialog.close();
    }
    const privacyName = document.getElementById('privacyActiveName');
    if (privacyName) privacyName.textContent = '';
    if (signal) document.dispatchEvent(new Event('fraction-profile-lock'));
  }

  function requestUnlock(name,destination = 2,reason = 'start') {
    const record = pinStatus(name);
    if (authorized(name)) return true;
    pendingUnlock = {name,destination,reason};
    const available = record.kind === 'pin' && Boolean(window.FractionProfileLock?.available());
    const detail = {...pendingUnlock,available,error:available ? '' : unusable().error};
    if (typeof window.requestFractionProfileUnlock === 'function') window.requestFractionProfileUnlock(detail);
    else announceLearning(detail.error || 'هذا الملف محميّ برقم سرّي.');
    return false;
  }

  async function unlockProfile(name,pin) {
    if (typeof name !== 'string' || name !== cleanStudentName(name).trim() || !name || name !== requestedName()) return notActive();
    const revision = accessRevision;
    const lock = window.FractionProfileLock;
    if (!lock) return unusable();
    const result = await lock.verify(name,pin);
    if (!result.ok) return result;
    if (revision !== accessRevision || requestedName() !== name) {
      return {ok:false,error:'تغيّر الاسم أثناء التحقق. أعد فتح الملف الذي تريد استخدامه.'};
    }
    const target = pendingUnlock?.name === name ? pendingUnlock : null;
    authorization = {name,raw:result.raw};
    pendingUnlock = null;
    return {ok:true,destination:target?.destination ?? 2,reason:target?.reason ?? 'start'};
  }

  async function changeProfilePin(pin,currentPin,expectedName) {
    const name = activeName;
    if (!ownsActive() || (expectedName !== undefined && expectedName !== name)) return notActive();
    if (!window.FractionProfileLock) return unusable();
    const revision = accessRevision;
    const stillCurrent = () => activeName === name && ownsActive() && revision === accessRevision;
    const result = await window.FractionProfileLock.change(name,pin,currentPin,stillCurrent);
    if (!result.ok) return result;
    authorization = result.raw ? {name,raw:result.raw} : null;
    accessRevision++;
    return {ok:true};
  }

  const setProfilePin = (pin,currentPin = '',expectedName) => changeProfilePin(pin,currentPin,expectedName);
  const removeProfilePin = (currentPin,expectedName) => changeProfilePin(null,currentPin,expectedName);

  function lockProfile() {
    if (!activeName || pinStatus(activeName).kind !== 'pin' || !authorized(activeName)) return false;
    save();
    accessRevision++;
    authorization = null;
    pendingUnlock = null;
    clearLoadedProfile({dropSession:true,signal:false});
    return true;
  }

  function save() {
    if (!ownsActive() || newNameDraft) return;
    profile.original = Object.fromEntries([
      ...fields.map(name => [name, state[name]]),
      ...setFields.map(name => [name, [...state[name]]]),
      ['mapPieces', state.mapPieces.map(piece => [...piece])]
    ]);
    if (state.currentStage > 1) profile.stage = state.currentStage;
    if (state.currentStage === 3) profile.book = KasBook.snapshot();
    profile.activityOpen = activityOpen;
    profile.scaffolds = [...adaptiveMemory];
    profile.gift = RootsGift.snapshot();
    profile.growth = Math.max(profile.growth, FractionEngine.growth(profile));
    try {
      localStorage.setItem(baseKey + 'profile:' + activeName, JSON.stringify(profile));
      localStorage.setItem(baseKey + '@active', JSON.stringify(activeName));
    } catch {
      if (!storageFailed) announceLearning('لم يتوفر التخزين على هذا الجهاز. يمكنك متابعة الرحلة ما دامت الصفحة مفتوحة.');
      storageFailed = true;
    }
  }

  function load(name, fresh = false) {
    explorerReview = null;
    activeName = name;
    profile = (!fresh && read('profile:' + name)) || initial();
    profile.concepts = Object.fromEntries(ids.map(id => [id,{...FractionEngine.empty(),...profile.concepts?.[id]}]));
    if (!profile.diagnosticVersion) {
      profile.diagnosticVersion = 2;
      profile.diagnosticResults = {};
      for (const id of diagnosticIds.slice(0,Math.min(5,profile.diagnosticIndex)))
        profile.diagnosticResults[id] = profile.concepts[id].diagnostic;
      if (profile.diagnosticIndex >= 5) profile.diagnosticIndex = diagnosticIds.length;
      if (profile.diagnosticOrders) delete profile.diagnosticOrders.compare;
    }
    const original = profile.original || defaults;
    for (const field of fields) state[field] = structuredClone(Object.hasOwn(original, field) ? original[field] : defaults[field]);
    for (const field of setFields) state[field] = new Set(original[field]);
    state.mapPieces = original.mapPieces.map(piece => new Set(piece));
    state.selectedLeft = state.selectedRight = null;
    RootsGift.restore(profile.gift);
    KasBook.leave();
    adaptiveMemory.clear();
    for (const [key, item] of profile.scaffolds || []) adaptiveMemory.set(key,item);
    activityOpen = Boolean(profile.activityOpen);
    state.listenTranscriptOpen = access.transcript;
    newNameDraft = false;
    state.studentName = name;
  }

  function eraseCurrentProfile(expectedName = activeName) {
    const name = activeName;
    if (!name || expectedName !== name || !authorized(name)) return false;
    try {
      let currentSession;
      try { currentSession = JSON.parse(sessionStorage.getItem('fractions-student-profile') || 'null'); } catch {}
      const sessionName = typeof currentSession?.name === 'string' ? currentSession.name : '';
      if (cleanStudentName(sessionName).trim() === name) {
        sessionStorage.removeItem('kasroon-book:' + sessionName);
        sessionStorage.removeItem('fractions-student-profile');
      }
      sessionStorage.removeItem('kasroon-book:' + name);
      localStorage.removeItem(baseKey + 'profile:' + name);
      if (read('@active') === name) localStorage.removeItem(baseKey + '@active');
      if (pinStatus(name).kind === 'pin') localStorage.removeItem(window.FractionProfileLock.key(name));
    } catch { return false; }
    accessRevision++;
    authorization = null;
    pendingUnlock = null;
    clearLoadedProfile();
    return true;
  }

  function restore(legacyName) {
    for (const field of fields) defaults[field] = structuredClone(state[field]);
    for (const field of setFields) defaults[field] = [...state[field]];
    defaults.mapPieces = state.mapPieces.map(piece => [...piece]);
    const saved = read('@active');
    const name = cleanStudentName(saved || legacyName).trim();
    if (!name) return false;
    if (!authorized(name)) {
      // A reload must never load a protected profile or expose its rewards before verification.
      state.studentName = '';
      return false;
    }
    if (!saved) return false;
    load(name);
    if (!read('profile:' + name) && name === legacyName) KasBook.restore();
    return true;
  }

  function nameChanged(name) {
    const next = cleanStudentName(name).trim();
    if (next !== requestedName()) {
      accessRevision++;
      pendingUnlock = null;
    }
    if (activeName && activeName !== next && pinStatus(activeName).kind !== 'none') {
      authorization = null;
      clearLoadedProfile({dropSession:true});
    } else if (authorization && authorization.name !== next) {
      authorization = null;
    }
    newNameDraft = Boolean(activeName && activeName !== next);
  }

  function loadForStart(destination, reason) {
    const name = requestedName();
    if (!name) return false;
    if (!requestUnlock(name,destination,reason)) return false;
    if (name !== activeName) {
      const encouragement = state.encouragementEnabled;
      const first = !activeName;
      if (activeName) clearProfileView();
      if (authorization && authorization.name !== name) authorization = null;
      load(name);
      state.encouragementEnabled = encouragement;
      if (first && !read('profile:' + name)) KasBook.restore();
    }
    newNameDraft = false;
    return true;
  }

  function openExplorer() {
    const destination = state.currentStage > 1 ? state.currentStage : 2;
    if (!loadForStart(destination,'explorer')) return false;
    stopAllLearningAudio();
    lastAudio = null;
    if (profile.summaryPending) { showSummary(); return true; }
    if (profile.diagnosticIndex >= diagnosticIds.length) {
      explorerReview ||= { diagnosticIndex:0, diagnosticOrders:{} };
      if (explorerReview.diagnosticIndex >= diagnosticIds.length) showExplorerReviewEnd();
      else drawDiagnostic(explorerReview.diagnosticIndex === 0);
      return true;
    }
    profile.diagnosticStarted = true;
    profile.destination ||= destination;
    save();
    drawDiagnostic(profile.diagnosticIndex === 0);
    return true;
  }

  function start(destination = 2, reason = 'start') {
    if (!loadForStart(destination,reason)) return false;
    if (profile.summaryPending) { showSummary(); return false; }
    if (profile.diagnosticIndex >= diagnosticIds.length) return true;
    profile.diagnosticStarted = true;
    profile.destination = destination;
    stopAllLearningAudio();
    save();
    if (!document.getElementById('passportModal').classList.contains('hidden')) closeModal('passportModal');
    drawDiagnostic(profile.diagnosticIndex === 0);
    if (profile.diagnosticIndex === 0 && !access.manualAudio) playKasroonVoice('hello');
    return false;
  }

  const cardinal = [null,null,null,'ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة'];
  const feminine = [null,null,null,'ثلاث','أربع','خمس','ست','سبع','ثماني','تسع','عشر'];
  function totalParts(d) {
    if (d === 1) return 'جزء واحد';
    if (d === 2) return 'جزأين';
    return (cardinal[d] || ar(d)) + (d <= 10 ? ' أجزاء' : ' جزءًا');
  }
  function describe(n,d) {
    const marked = n === 0 ? 'لا أجزاء منقوشة' : n === 1 ? 'جزء واحد منقوش' :
      n === 2 ? 'جزآن منقوشان' : (cardinal[n] || ar(n)) + (n <= 10 ? ' أجزاء منقوشة' : ' جزءًا منقوشًا');
    return marked + ' من ' + totalParts(d);
  }
  function modelLabel(visual) {
    if (!visual.sizes) return describe(...visual.parts);
    const pieces = visual.sizes;
    const alike = pieces.every(piece => piece === pieces[0]);
    if (pieces.length === 2 && alike) return 'قطعتان متساويتان';
    const count = pieces.length === 2 ? 'قطعتان' : (feminine[pieces.length] || ar(pieces.length)) + ' قطع';
    if (alike) return count + ' متساوية';
    const sum = pieces.reduce((a,b) => a+b,0);
    return count + (pieces.length === 2 ? ' غير متساويتين' : ' غير متساوية') + '؛ نسب الأجزاء بدءًا من الأعلى، بالترتيب: ' +
      pieces.map(size => ar(Math.round(size/sum*100)) + '٪').join('، ');
  }

  function inspectableLabel(visual) {
    if (visual.sizes) return 'عروض الأجزاء مرتبةً: ' + visual.sizes.map(ar).join('، ');
    const [marked,total] = visual.parts;
    return 'الأجزاء مرتّبة: ' + Array.from({length:total},(_,i)=>i<marked?'منقوش':'فارغ').join('، ');
  }

  let diagramId = 0;
  function drawing(visual, revealDescription = true, inButton = false) {
    if (!visual) return '';
    const sizes = visual.sizes || Array(visual.parts[1]).fill(1);
    const selectedParts = visual.parts?.[0] || 0;
    const disc = visual.shape === 'bread' || visual.shape === 'orange';
    const label = modelLabel(visual).replace('بدءًا من الأعلى، بالترتيب',disc ? 'بدءًا من الأعلى وباتجاه عقارب الساعة' : 'من اليسار إلى اليمين');
    const semantics = inButton ? ' aria-hidden="true"' : ' role="img" aria-label="' +
      (revealDescription ? label : inspectableLabel(visual)) + '"';
    let graphic;
    if (disc) {
      const id = 'fj-grain-' + (++diagramId);
      const photo = visual.photo === 'manaqeesh';
      const photoLayer = photo ? '<clipPath id="' + id + '-rim"><circle cx="50" cy="50" r="45"/></clipPath>' +
        '</defs><g clip-path="url(#' + id + '-rim)"><circle cx="50" cy="50" r="45" fill="#d3934b"/><image href="' +
        asset('media/diagnostic-manaqeesh.webp') + '" x="4" y="4" width="92" height="92"/></g>' : '</defs>';
      const surface = sizes.reduce((a,b) => a+b,0);
      const edge = turn => [50+45*Math.sin(turn),50-45*Math.cos(turn)].map(n=>n.toFixed(3)).join(' ');
      let step = 0;
      const sectors = sizes.map((size,i) => {
        const start = step, end = step += 2*Math.PI*size/surface;
        const cls = i < selectedParts ? 'fj-disc-selected' : 'fj-disc-slice';
        if (sizes.length === 1) return '<circle class="' + cls + '" cx="50" cy="50" r="45"/>';
        const path = 'M50 50 L' + edge(start) + ' A45 45 0 ' + (end-start > Math.PI+1e-9 ? '1' : '0') + ' 1 ' + edge(end) + ' Z';
        if (photo) return '<path class="fj-photo-slice ' + (i < selectedParts ? 'fj-photo-marked' : 'fj-photo-unmarked') +
          '" d="' + path + '"' + (i < selectedParts ? ' fill="url(#' + id + ')"' : '') + '/>';
        return '<path class="' + cls + '" d="' + path + '"/>' +
          (i < selectedParts ? '<path fill="url(#' + id + ')" d="' + path + '"/>' : '');
      }).join('');
      graphic = '<svg class="fj-disc fj-disc-' + visual.shape + '" viewBox="0 0 100 100" focusable="false"' + semantics +
        '><defs><pattern id="' + id + '" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".64" fill="#fff1ce"/></pattern>' +
        photoLayer + sectors + '<circle class="fj-disc-rim" cx="50" cy="50" r="47" fill="none"/></svg>';
    } else {
      graphic = '<span class="fj-strip"' + semantics + '>' +
        sizes.map((size, index) => '<span class="' + (index < selectedParts ? 'fj-stitched' : '') +
          '" style="flex:' + size + '" aria-hidden="true"></span>').join('') + '</span>';
    }
    return graphic + (revealDescription ? '<span class="fj-caption" aria-hidden="true">' + label + '</span>' : '');
  }

  function narrationButton(key, label = 'استمع إلى السؤال والخيارات بصوت الراوية') {
    if (!Object.hasOwn(window.FractionNarration || {},key)) return '';
    return '<button type="button" onclick="FractionJourney.narrate(\'' + key + '\')">' + label + '</button>';
  }

  function questionHeading(question, hasAudio, exploreListen = '') {
    if (!hasAudio || !soundEnabled) {
      return '<h3 id="fj-question" tabindex="-1">' + math(question.text) + '</h3>' + (question.formula ? '<div class="fj-given">' + math(question.formula) + '</div>' : '');
    }
    const tokens = question.formula || (question.text.match(/[0-9٠-٩]+[/][0-9٠-٩]+(?:\s*[+−=–-]\s*[0-9٠-٩]+[/][0-9٠-٩]+)*/g) || []).join(' ، ');
    const given = tokens ? '<div class="fj-given">' + math(tokens) + '</div>' : '';
    const written = '<details class="fj-written-question"><summary>قراءة السؤال</summary><p>' + math(question.text) + '</p></details>';
    const title = '<h3 id="fj-question" tabindex="-1">استمع إلى السؤال ثم اختر إجابتك</h3>';
    return title + given + (exploreListen ? '<div class="fj-explore-reading"><div class="fj-explore-listen">' + exploreListen + '</div>' + written + '</div>' : written);
  }

  function narrate(key) {
    const transcript = window.FractionNarration?.[key];
    if (transcript) {
      if (selected?.id && key === 'example-' + selected.id) useQuestionHelp();
      return playRecording('audio/narrator/' + key + '.mp3', transcript, null);
    }
  }

  function choices(question, action, order = question.options.map((_,index) => index)) {
    return '<div class="fj-choices' + (question.options.some(o=>o && typeof o === 'object' && o.shape) ? ' fj-visual-choices' : '') + '">' +
      order.map(i => {
        const option = question.options[i];
        const isDrawing = typeof option !== 'string';
        const label = isDrawing ? inspectableLabel(option) : '';
        return '<button type="button"' + (isDrawing ? ' aria-label="' + label + '"' : '') + ' onclick="' +
          action + '(' + i + ')">' + (isDrawing ? drawing(option, false, true) : math(option)) + '</button>';
      }).join('') + '</div>';
  }

  function focusTitle() {
    document.querySelector('#fractionActivity h2')?.focus();
  }

  const diagnosticQuestionOnly = new Set(diagnosticIds);
  const diagnosticClips = {
    equal:'diagnostic-equal-lamia', unit:'diagnostic-unit-lamia', terms:'diagnostic-terms-lamia',
    representation:'diagnostic-representation-lamia', compare:'diagnostic-compare-question',
    equivalent:'diagnostic-equivalent', addition:'diagnostic-addition', subtraction:'diagnostic-subtraction'
  };
  function readDiagnostic() {
    stopAllLearningAudio();
    lastAudio=null;
    if (profile.summaryPending) {
      announceLearning(document.querySelector('.fj-explore--summary')?.textContent || 'اختر خطوتك التالية.');
      return;
    }
    if (document.querySelector('.fj-explore--cover')) return playKasroonVoice('hello');
    const id = diagnosticIds[(explorerReview || profile).diagnosticIndex];
    const item = diagnostic[id];
    if (!item) return;
    if (soundEnabled && Object.hasOwn(window.FractionNarration || {},diagnosticClips[id])) {
      return narrate(diagnosticClips[id]);
    }
    // In particular, never use the old comparison recording with the new drawing.
    const details=document.querySelector('.fj-written-question');
    if (details) details.open=true;
    announceLearning(ar(item.text));
    document.getElementById('fj-question')?.focus();
  }
  function promptButton(id) {
    if (!soundEnabled || !Object.hasOwn(window.FractionNarration || {}, diagnosticClips[id])) return '';
    return '<button type="button" onclick="FractionJourney.readDiagnostic()">استمع إلى السؤال بصوت الجدة</button>';
  }
  function diagnosticOrder(index) {
    const id = diagnosticIds[index];
    const question = diagnostic[id];
    if (!diagnosticQuestionOnly.has(id)) return undefined; // Numbered narration must match the printed order.
    const orders = (explorerReview || profile).diagnosticOrders ||= {};
    if (orders[id]?.length === question.options.length) return orders[id];
    const previous = diagnosticIds[index - 1];
    const previousPosition = previous ? (orders[previous]?.indexOf(diagnostic[previous].answer) ?? diagnostic[previous].answer) : -1;
    orders[id] = shuffledOrder(question,previousPosition);
    if (!explorerReview) save();
    return orders[id];
  }

  function exploreProgress(step, total = diagnosticIds.length) {
    const label = 'السؤال ' + ar(step + 1) + ' من ' + ar(total);
    return '<div class="fj-explore-progress"><p id="fj-explore-step">' + label + '</p>' +
      '<div class="fj-explore-stitches" aria-hidden="true">' + Array.from({length:total},(_,i)=>
        '<span' + (i < step ? ' class="is-stitched"' : i === step ? ' class="is-current"' : '') + '></span>').join('') + '</div></div>';
  }

  function exploreIntro() {
    return '<section class="fj-card fj-explore fj-explore--cover">' +
      '<div class="fj-intro fj-explore-cover">' +
      '<div class="fj-explore-portrait" aria-hidden="true"><img src="' + asset('book/kasroon.webp') + '" alt="" width="480" height="639"></div>' +
      '<div class="fj-explore-copy"><p class="fj-explore-kicker">دفتر المستكشف</p><h2 tabindex="-1">استكشف مع كسرون</h2>' +
      (explorerReview ? '<p>أكملت الاستكشاف من قبل. يمكنك مراجعة الأسئلة من دون تغيير تقدّمك المحفوظ.</p>' :
        '<p>أسئلة قصيرة بتساعدك تعرف من وين تبدأ رحلتك مع الكسور.</p>') +
      '<ul class="fj-explore-facts"><li>' + ar(diagnosticIds.length) + ' أسئلة</li><li>بدون وقت محدّد</li></ul>' +
      '<ol class="fj-explore-steps" aria-label="خطوات الاستكشاف"><li>استمع أو اقرأ</li><li>اختر إجابتك</li><li>اعرف خطوتك التالية</li></ol>' +
      '<div class="fj-actions fj-explore-actions"><button type="button" class="fj-explore-start" onclick="FractionJourney.drawDiagnostic()">ابدأ الاستكشاف</button>' +
      '<button type="button" onclick="playKasroonVoice(\'hello\')">استمع إلى كسرون</button>' +
      (explorerReview ? '<button type="button" onclick="FractionJourney.leaveExplorerReview()">العودة إلى الرحلة</button>' : '') + '</div>' +
      '</div></div></section>';
  }

  function drawDiagnostic(intro = false) {
    const host = document.getElementById('fractionActivity');
    host.hidden = false;
    document.body.classList.add('fj-overlay-activity');
    const caption = document.getElementById('kasroonVoiceCaption');
    if (caption) { caption.hidden = true; caption.textContent = ''; }
    const step = (explorerReview || profile).diagnosticIndex;
    const id = diagnosticIds[step];
    if (!id) return;
    const item = diagnostic[id];
    if (intro) {
      host.innerHTML = exploreIntro();
      focusTitle();
      return;
    }
    const listen = promptButton(id);
    const drawings = item.options.every(o=>typeof o === 'object');
    const taskMarkup = '<div class="fj-explore-task" role="group" aria-labelledby="fj-question">' +
      '<div class="fj-explore-prompt">' + questionHeading(item,listen,listen) + '</div>' +
      (item.visual ? '<div class="fj-explore-model">' + drawing(item.visual, false) + '</div>' : '') +
      '<div class="fj-explore-options' + (drawings && item.options.length === 2 ? ' fj-explore-pair' : '') +
      '" role="group" aria-labelledby="fj-explore-choice-label"><h4 id="fj-explore-choice-label">اختر إجابة واحدة</h4>' +
      choices(item, 'FractionJourney.answerDiagnostic',diagnosticOrder(step)) + '</div></div>';
    const current = host.querySelector('.fj-explore--question');
    const slot = current?.querySelector('.fj-explore-slot');
    const motion = !access.motion && !document.body.classList.contains('calm-journey') &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (slot) {
      current.querySelector('.fj-explore-progress').outerHTML = exploreProgress(step);
      if (motion) {
        slot.querySelector('.fj-explore-leaving')?.remove();
        const old = slot.querySelector('.fj-explore-task');
        if (old) {
          old.inert = true;
          old.setAttribute('aria-hidden','true');
          old.querySelectorAll('[id^="fj-explore-choice"],#fj-question').forEach(el=>el.removeAttribute('id'));
          old.classList.remove('fj-explore-entering');
          old.classList.add('fj-explore-leaving');
          old.addEventListener('animationend',()=>old.remove(),{once:true});
          setTimeout(()=>old.remove(),300);
        }
        slot.insertAdjacentHTML('beforeend',taskMarkup);
        slot.lastElementChild.classList.add('fj-explore-entering');
      } else slot.innerHTML = taskMarkup;
    } else {
      host.innerHTML = '<section class="fj-card fj-explore fj-explore--question">' +
        '<header class="fj-explore-mast"><div><p class="fj-explore-kicker">دفتر المستكشف</p><h2 tabindex="-1">استكشف مع كسرون</h2></div>' + exploreProgress(step) + '</header>' +
        '<div class="fj-explore-spread"><div class="fj-explore-slot">' + taskMarkup + '</div>' +
        (window.FractionExplorerScene?.render(asset) || '<figure class="fj-explore-scene" aria-hidden="true"><img src="' +
          asset('book/explorer/grandmother-circle.webp') + '" alt="" width="640" height="800"></figure>') + '</div>' +
        (explorerReview ? '<div class="fj-actions fj-explore-actions"><button type="button" onclick="FractionJourney.leaveExplorerReview()">العودة إلى الرحلة</button></div>' : '') +
        '</section>';
    }
    improveSemantics(host);
    const heading = document.getElementById('fj-question');
    heading?.setAttribute('aria-describedby','fj-explore-step');
    heading?.focus();
  }

  const skillOf = id => ['addition','subtraction'].includes(id) ? 'operations' : id;
  function answerDiagnostic(index) {
    const run = explorerReview || profile;
    const id = diagnosticIds[run.diagnosticIndex];
    if (!id || !Number.isInteger(index) || !diagnostic[id].options[index]) return;
    stopAllLearningAudio();
    lastAudio=null;
    if (explorerReview) {
      if (++run.diagnosticIndex === diagnosticIds.length) showExplorerReviewEnd();
      else drawDiagnostic();
      return;
    }
    const item = diagnostic[id];
    const results = profile.diagnosticResults;
    results[id] = index === item.answer;
    const model = profile.concepts[skillOf(id)];
    FractionEngine.track(model,{kind:'diagnostic',correct:results[id],error:item.mistakes[index]});
    if (id === 'subtraction') model.diagnostic = results.addition && results.subtraction;
    profile.summaryPending = ++profile.diagnosticIndex === diagnosticIds.length;
    save();
    if (profile.summaryPending) showSummary();
    else drawDiagnostic();
  }

  function plan() {
    const missed = diagnosticIds.filter(id=>profile.diagnosticResults[id] === false);
    const names = missed.map(id=>id==='addition'?'جمع الكسور':id==='subtraction'?'طرح الكسور':concepts[id].name);
    return {missed,names,score:diagnosticIds.length-missed.length};
  }
  function showSummary() {
    const {missed,names,score} = plan();
    const host=document.getElementById('fractionActivity');
    host.hidden=false;
    document.body.classList.add('fj-overlay-activity');
    const nextTitle = missed.length ? 'تدريب على ' + names[0] : 'تحدّي الزيتونة';
    host.innerHTML='<section class="fj-card fj-explore fj-explore--summary"><header class="fj-explore-result-mast">' +
      '<div><p class="fj-explore-kicker">نهاية الاستكشاف</p><h2 tabindex="-1">اقتراح كسرون لك</h2></div>' +
      '<p class="fj-explore-result"><span>نتيجتك</span> <strong>' + ar(score)+' من '+ar(diagnosticIds.length) + '</strong></p></header>' +
      '<div class="fj-explore-recommendation"><p class="fj-explore-kicker">خطوتك التالية</p><h3>' + nextTitle + '</h3><p>' +
      (missed.length ? 'تدرّب بأمثلة جديدة، خطوة خطوة.' : 'أجبت عن كل الأسئلة بشكل صحيح. جرّب سؤالًا يجمع أكثر من فكرة.') +
      '</p></div><div class="fj-actions fj-explore-actions"><button class="fj-explore-start" onclick="FractionJourney.followPlan()">' +
      (missed.length?'أتدرّب على '+names[0]:'أبدأ تحدّي الزيتونة') +
      '</button><button onclick="FractionJourney.followPlan(true)">أتابع رحلتي</button></div>' +
      (names.length>1?'<details class="fj-explore-later"><summary>مفاهيم أراجعها لاحقًا</summary><ul>' +
        names.slice(1).map(name=>'<li>'+name+'</li>').join('') + '</ul></details>':'') + '</section>';
    focusTitle();
  }
  function followPlan(skip=false) {
    if (!profile.summaryPending) return;
    const first=plan().missed[0];
    profile.summaryPending=false;
    close();
    goToStage(profile.destination || 2);
    if (!skip) open(first ? skillOf(first) : 'operations', first ? 0 : 2, '', first);
  }

  function showExplorerReviewEnd() {
    document.getElementById('fractionActivity').innerHTML =
      '<section class="fj-card fj-explore fj-explore--summary"><p class="fj-explore-kicker">دفتر المستكشف</p>' +
      '<h2 tabindex="-1">أكملت مراجعة الأسئلة</h2><p>تقدّمك ونتيجتك السابقة باقيان كما هما.</p>' +
      '<div class="fj-actions fj-explore-actions"><button type="button" class="fj-explore-start" ' +
      'onclick="FractionJourney.leaveExplorerReview()">العودة إلى الرحلة</button></div></section>';
    focusTitle();
  }

  function leaveExplorerReview() {
    if (!explorerReview) return;
    explorerReview = null;
    stopAllLearningAudio();
    lastAudio = null;
    if (activityOpen && selected) {
      drawPractice();
      focusTitle();
    } else {
      const host = document.getElementById('fractionActivity');
      host.hidden = true;
      host.replaceChildren();
      document.body.classList.remove('fj-overlay-activity');
      document.getElementById('mainLearning').focus();
    }
  }

  function close() {
    explorerReview = null;
    selected = null;
    activityOpen = false;
    if (state.currentStage > 1) save();
    stop();
    document.getElementById('fractionActivity').hidden = true;
    document.body.classList.remove('fj-overlay-activity');
    document.getElementById('mainLearning').focus();
  }

  function recommendation() {
    return ids.find(id => profile.concepts[id].diagnostic === false && !FractionEngine.mastered(profile.concepts[id])) ||
      ids.find(id => !FractionEngine.mastered(profile.concepts[id])) || 'compare';
  }

  function hasOriginalNarration(id, row) {
    // These two printed prompts were corrected; their older clips are preserved but not served here.
    const key = id + '-' + row.level + '-' + row.index;
    return !row.generated && !['unit-2-1','representation-2-0'].includes(key) &&
      Object.hasOwn(window.FractionNarration || {}, key) &&
      JSON.stringify(sets[id][row.level]?.[row.index]) === JSON.stringify(row.question);
  }

  function shuffledOrder(question, previousPosition) {
    if (!question.options) return null;
    const order = question.options.map((_,i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const nextPosition = order.indexOf(question.answer);
    if (order.length > 1 && nextPosition === previousPosition) {
      const j = (nextPosition + 1 + Math.floor(Math.random() * (order.length - 1))) % order.length;
      [order[nextPosition], order[j]] = [order[j], order[nextPosition]];
    }
    return order;
  }

  function choicePosition(row) {
    if (!row?.question?.options) return -1;
    return row.order ? row.order.indexOf(row.question.answer) : row.question.answer;
  }

  function taskSignature(question) {
    if (question.work?.type === 'order') {
      const values = question.work.fractions.map(pair=>pair.join('/')).sort();
      return JSON.stringify(['order',values,question.work.reason]);
    }
    if (question.work) return JSON.stringify(['work', question.work, question.visual ?? null]);
    if (question.build) return JSON.stringify(['build',question.build,question.text.replace(/^[^:]+: /,'')]);
    return JSON.stringify([question.text,question.visual || null,question.options.map(option=>JSON.stringify(option)).sort()]);
  }

  function performanceRow(id,level,index) {
    return { level,index,question:performance(id,level,index),generated:true,performance:true,
      key:'practice:' + id + ':' + level + ':performance:' + index };
  }

  function selectItem(id, desired, previous, strict) {
    const order = [desired, ...[0,1,2].filter(level => level !== desired)];
    const evidence = profile.concepts[id].items;
    const prior = profile.activity?.row;
    const recentQuestions = new Set();
    const rows = (strict ? [desired] : order).flatMap(level => {
      const fixed = sets[id][level].map((question, index) => ({
        level, index, question, key:'practice:' + id + ':' + level + ':' + index
      }));
      const generated = Array.from({length:variantCount}, (_,i) => ({
        level, index:i, question:variation(id,level,i), generated:true,
        key:'practice:' + id + ':' + level + ':variation:' + i
      }));
      if (level === 1 && id === 'representation') fixed.splice(1,0,generated.shift());
      const practical = Array.from({length:performanceCount},(_,index)=>performanceRow(id,level,index));
      if (level === 2) fixed.splice(1,0,practical.shift());
      return [...fixed,...practical,...generated].filter(row => {
        // Count precisely identical prompts only once, even when a generator reaches the same numbers twice.
        const signature = taskSignature(row.question);
        if (recentQuestions.has(signature)) return false;
        recentQuestions.add(signature);
        return true;
      });
    });
    const eligible = rows.filter(row => row.key !== previous && (!prior || taskSignature(row.question) !== taskSignature(prior.question)));
    const position = row => evidence.findIndex(item => item.id === row.key || item.task === taskSignature(row.question));
    const row = eligible.find(row => position(row) < 0) ||
      eligible.sort((a,b) => position(a) - position(b))[0] || rows[0];
    // Recorded questions name the options in order. Preserve that order for those clips only.
    // New numerical variants have no stale audio and can freely rotate their options.
    row.order = hasOriginalNarration(id,row) ? null : shuffledOrder(row.question,choicePosition(prior));
    return row;
  }

  function open(id = recommendation(), level = null, previous = '', focusSkill = '') {
    if (!ownsActive() && !start(state.currentStage === 1 ? 2 : state.currentStage,'open')) return;
    if (profile.summaryPending) return showSummary();
    if (profile.diagnosticIndex < diagnosticIds.length) {
      if (!start(state.currentStage === 1 ? 2 : state.currentStage,'open')) return;
    }
    if (!ids.includes(id)) id = recommendation();
    const model = profile.concepts[id];
    const desired = level ?? FractionEngine.recommendedLevel(model);
    const saved = profile.activity;
    const row = level === null && !previous && saved?.id === id
      ? saved.row : selectItem(id, desired, previous, level !== null && !previous);
    if (id === 'operations' && ['addition','subtraction'].includes(focusSkill)) {
      const index = focusSkill === 'subtraction' ? 1 : 0;
      Object.assign(row,{index,level:0,generated:false,performance:false,question:sets.operations[0][index],key:'practice:operations:0:'+index});
      if (!index) {
        row.question=variation('operations',0,2);
        row.generated=true; row.key='practice:operations:0:variation:2';
      }
      row.order=shuffledOrder(row.question,-1);
    }
    if (!row.generated && sets[id][row.level]?.[row.index]) row.question = sets[id][row.level][row.index];
    const resume = saved?.row?.key === row.key && level === null && !previous;
    selected = resume ? saved : { id, row, focusSkill, attempts:0, hints:0, error:'', correct:false, phase:'question', supportTries:0 };
    if (['foundation','verification'].includes(selected.phase)) supportItem(selected, selected.phase);
    profile.activity = selected;
    activityOpen = true;
    save();
    stopAllLearningAudio();
    drawPractice();
    focusTitle();
  }

  function next() {
    const {id,row} = selected;
    const model = profile.concepts[id];
    const destination = recommendation();
    if (FractionEngine.mastered(model) && destination !== id && !FractionEngine.mastered(profile.concepts[destination])) {
      open(destination, FractionEngine.recommendedLevel(profile.concepts[destination]), row.key);
      return;
    }
    open(id, FractionEngine.recommendedLevel(model), row.key);
  }

  function retrain(id) {
    open(id, 0, profile.activity?.row?.key || 'review');
  }

  function performancePractice() {
    if (!selected || selected.phase !== 'question') return;
    const {id,row:prior} = selected;
    const level = prior.level;
    const evidence = profile.concepts[id].items;
    const priorTask = taskSignature(prior.question);
    const rows = Array.from({length:performanceCount},(_,index)=>performanceRow(id,level,index))
      .filter(row => taskSignature(row.question) !== priorTask);
    const position = row => evidence.findIndex(item => item.id === row.key || item.task === taskSignature(row.question));
    const row = rows.find(row => position(row) < 0) || rows.sort((a,b)=>position(a)-position(b))[0];
    if (!row) return;
    selected = {id,row,attempts:0,hints:0,error:'',correct:false,phase:'question',supportTries:0};
    profile.activity = selected;
    save();
    stopAllLearningAudio();
    drawPractice();
    document.getElementById('fj-question')?.focus();
  }

  function supportItem(lesson, phase) {
    if (!lesson.supportItems) lesson.supportItems = {};
    if (lesson.supportItems[phase]) return lesson.supportItems[phase];
    const hash = [...lesson.row.key].reduce((n,ch) => (n * 31 + ch.charCodeAt(0)) >>> 0,0);
    const seed = (hash + (phase === 'verification' ? 11 : 0)) % variantCount;
    const used = phase === 'verification' ? lesson.supportItems.foundation?.question : null;
    let question;
    for (let i = 0; i < variantCount; i++) {
      const subtraction = lesson.id === 'operations' && lesson.focusSkill === 'subtraction';
      // Level-one odd variants are subtraction; the zero-level pool otherwise switches to addition.
      question = variation(lesson.id, subtraction ? 1 : 0, subtraction ? (seed + i)*2+1 : seed+i, phase);
      if (subtraction && phase === 'foundation') {
        const match = question.text.match(/([0-9]+)\/([0-9]+)\s*−/);
        if (match) question.visual={parts:[Number(match[1]),Number(match[2])]};
      }
      if (question.text.replace('لننظر إلى مثال آخر. ','') !== lesson.row.question.text &&
          question.text !== used?.text.replace('لننظر إلى مثال آخر. ','')) break;
    }
    return lesson.supportItems[phase] = { question, order:shuffledOrder(question,
      choicePosition(phase === 'verification' ? lesson.supportItems.foundation || lesson.row : lesson.row)) };
  }

  function comparisonDenominators(lesson) {
    return lesson.row.question.options
      .filter(option => typeof option === 'string' && /^1\/\d+$/.test(option))
      .map(option => Number(option.split('/')[1])).sort((a,b)=>a-b);
  }

  function comparisonCheck(lesson) {
    const denominators = comparisonDenominators(lesson);
    return denominators.includes(3) ? 1 : 0;
  }

  function compareStep(phase) {
    if (!selected || !['compareModel','compareCheck'].includes(selected.phase)) return;
    stop();
    selected.phase = phase;
    if (phase === 'compareCheck') comparisonCheckOrder(selected);
    save();
    drawPractice();
    document.getElementById('fj-question')?.focus();
  }

  function comparisonCheckOrder(lesson) {
    const check = FractionContent.comparisonChecks[comparisonCheck(lesson)];
    return lesson.compareCheckOrder ||= shuffledOrder(check,choicePosition(lesson.row));
  }

  function trainingHeading(title, badge) {
    return '<header class="fj-training-head">' +
      '<div class="fj-training-identity"><img class="fj-training-mascot" src="' + asset('book/kasroon.webp') +
      '" alt="" width="38" height="46"><div><p class="fj-training-label">تدرّب مع كسرون</p><h2 id="fj-activity-title" tabindex="-1">' + title + '</h2></div></div>' +
      '<div class="fj-training-meta"><span class="fj-training-badge">' + badge + '</span>' +
      '<button type="button" class="fj-training-back" onclick="FractionJourney.close()">العودة إلى المحطة</button></div></header>';
  }

  function trainingImage(text, contextual=false) {
    const image = /منقوشت[اي]ن|منقوشة (?:الزعتر|متساوية|كاملة)|نصف منقوشة|ربع منقوشة|من المنقوشة/.test(text) ? ['media/diagnostic-manaqeesh.webp','منقوشة الزعتر'] :
      /رغيف|أرغفة/.test(text) ? ['book/food/taboon-training.webp','خبز الطابون'] :
      contextual ? null :
      /برتقال/.test(text) ? ['book/roots/gift-orange.webp','برتقال يافا'] :
      /طرّز|طرز|تطرّز|غرز|قماش|نقش/.test(text) ? ['book/roots/gift-tatreez.webp','التطريز الفلسطيني'] :
      /صابون/.test(text) ? ['book/roots/gift-soap.webp','الصابون النابلسي'] : null;
    if (!image) return '';
    return '<figure class="fj-training-image" aria-hidden="true"><img src="' + asset(image[0]) +
      '" alt="" width="144" height="108" decoding="async"><figcaption>' + image[1] + '</figcaption></figure>';
  }

  function drawComparisonSupport(host, lesson) {
    const [small,large] = comparisonDenominators(lesson);
    const model = lesson.phase === 'compareModel';
    const checkIndex = comparisonCheck(lesson);
    const check = FractionContent.comparisonChecks[checkIndex];
    let checkOrder;
    if (!model) {
      const wasNew = !lesson.compareCheckOrder;
      checkOrder = comparisonCheckOrder(lesson);
      if (wasNew) save();
    }
    const recordedOrder = checkOrder?.every((index,position)=>index===position);
    const fraction = n => fracHTML(1,n);
    host.innerHTML = '<section class="fj-card fj-training" aria-labelledby="fj-activity-title">' +
      trainingHeading('مقارنة الكسور',model ? 'تدريب مبسّط' : 'جرّب بنفسك') +
      '<div class="fj-training-question" role="group" aria-labelledby="fj-question">' +
      (model ? '<h3 id="fj-question" tabindex="-1">قارن قطعتين من كلّين متساويين</h3>' +
        '<p>الشريطان بالحجم نفسه. في كل شريط قطعة واحدة منقوشة.</p>' +
        narrationButton('alignment','استمع إلى التعليمات بصوت الراوية') +
        '<div class="fj-compare-model">' + [small,large].map(den =>
          '<div class="fj-compare-row"><span>' + fraction(den) + '</span>' + drawing({parts:[1,den]},false) + '</div>'
        ).join('') + '</div>' +
        '<button type="button" aria-expanded="false" aria-controls="fj-comparison-aligned" onclick="FractionJourney.alignComparison(this)">حاذِ القطعتين</button>' +
        '<div id="fj-comparison-aligned" hidden><div class="fj-compare-overlay" aria-hidden="true">' +
        '<span style="width:' + 100/small + '%"></span><span style="width:' + 100/large + '%"></span></div>' +
        '<p role="status">' + fraction(small) + ' تمتد أبعد من ' + fraction(large) +
        '. عندما نقسّم الكل نفسه إلى أجزاء أكثر، تصغر القطعة الواحدة.</p></div>' +
        '<div class="fj-actions"><button class="fj-training-primary" onclick="FractionJourney.compareStep(\'compareCheck\')">جرّب مقارنة جديدة</button></div>' :
        '<p class="fj-feedback" role="status">' + (lesson.correct ? 'أحسنت! طبّقت الفكرة في موقف جديد.' :
          lesson.supportTries ? 'تخيّل الكلّين بالحجم نفسه قبل أن تختار.' : '') + '</p>' +
        questionHeading(check,recordedOrder && !lesson.correct) +
        (lesson.correct ? '<button onclick="FractionJourney.next()">تدريب آخر</button>' :
          (recordedOrder ? narrationButton('transfer-' + checkIndex) : '') + choices(check,'FractionJourney.answer',checkOrder) +
          '<button onclick="FractionJourney.compareStep(\'compareModel\')">ارجع إلى الرسم</button>')) + '</div></section>';
    improveSemantics(host);
  }

  function alignComparison(button) {
    button.setAttribute('aria-expanded','true');
    document.getElementById('fj-comparison-aligned').hidden = false;
  }

  const isSubtractionLesson = () => selected?.id === 'operations' && selected?.focusSkill === 'subtraction';
  const subtractionExample = 'على الطبق 7/9 من رغيف. أخذنا 2/9، فبقي 5/9. نطرح البسطين لأن القطع لها الحجم نفسه، ويبقى المقام ٩.';
  const subtractionHint = () => kasroonHintRecordings.find(clip => clip.id==='hint-LAB_EXERCISES-1');

  function quarterModel() {
    const pieces = ['M80 80V6A74 74 0 0 1 154 80Z','M80 80H154A74 74 0 0 1 80 154Z'];
    return '<div class="fj-quarter-model" style="text-align:center;margin-block:1rem">' +
      '<p>اضغط كلّ ربع لتضعه فوق النصف الذهبي. اضغطه مرة أخرى لإرجاعه.</p>' +
      '<svg aria-hidden="true" viewBox="0 0 160 160" width="160" height="160" style="display:block;max-width:100%;height:auto;margin:.5rem auto">' +
      '<circle cx="80" cy="80" r="74" fill="#fff8e8" stroke="#7e492b" stroke-width="3"/>' +
      '<path d="M80 6A74 74 0 0 1 80 154Z" fill="#efc878" stroke="#7e492b" stroke-width="2"/>' +
      pieces.map((path,i)=>'<path data-quarter="'+i+'" d="'+path+'" fill="transparent" stroke="#7e492b" stroke-dasharray="4 3" style="cursor:pointer" onclick="this.closest(\'.fj-quarter-model\').querySelectorAll(\'button\')['+i+'].click()"/>').join('') +
      '</svg><div class="fj-piece-row" style="justify-content:center">' +
      pieces.map((path,i)=>'<button type="button" aria-pressed="false" style="min-height:48px" onclick="FractionJourney.toggleQuarter(this,'+i+')">' +
        '<svg aria-hidden="true" width="32" height="32" style="display:inline-block;vertical-align:middle" viewBox="76 '+(i ? 76 : 2)+' 82 82"><path fill="'+(i ? '#97324b' : '#176859')+'" d="'+path+'"/></svg> ' +
        (i ? 'الربع الثاني' : 'الربع الأول') + '</button>').join('') +
      '</div><p role="status" class="fj-caption">كم ربعًا نحتاج لتغطية النصف؟</p></div>';
  }

  function toggleQuarter(button,i) {
    const model = button.closest('.fj-quarter-model');
    const placed = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed',String(placed));
    button.querySelector('svg').style.opacity = placed ? '.25' : '1';
    const piece = model.querySelectorAll('[data-quarter]')[i];
    piece.setAttribute('fill', placed ? (i ? '#97324b' : '#176859') : 'transparent');
    piece.setAttribute('stroke', placed ? '#fff8e8' : '#7e492b');
    piece.setAttribute('stroke-dasharray', placed ? 'none' : '4 3');
    model.querySelector('[role=status]').textContent = [
      'كم ربعًا نحتاج لتغطية النصف؟',
      'وضعتَ ربعًا واحدًا. بقي جزء ذهبي، جرّب الربع الآخر.',
      'أحسنت! غطّى الربعان النصف تمامًا. إذن النصف أكبر من الربع.'
    ][model.querySelectorAll('button[aria-pressed="true"]').length];
  }

  function drawPractice() {
    const host = document.getElementById('fractionActivity');
    const {id,row,attempts,hints,error,correct,phase,supportTries} = selected;
    const item = row.question;
    const concept = concepts[id];
    const help = Math.max(attempts, hints);
    host.hidden = false;
    document.body.classList.add('fj-overlay-activity');
    if (phase === 'compareModel' || phase === 'compareCheck') return drawComparisonSupport(host, selected);
    const foundation = phase === 'foundation';
    const verification = phase === 'verification';
    const choiceSet = foundation || verification ? supportItem(selected, phase) : row;
    const shown = choiceSet.question;
    const level = foundation || verification ? 0 : row.level;
    const questionAudio = !foundation && !verification && hasOriginalNarration(id,row)
      ? narrationButton(id + '-' + level + '-' + row.index, shown.options?.some(option => typeof option !== 'string')
        ? 'استمع إلى السؤال بصوت الراوية' : undefined) : '';
    const subtraction = isSubtractionLesson();
    const [n,d] = subtraction ? [5,9] : concept.model;
    const nowMastered = FractionEngine.mastered(profile.concepts[id]);
    const related = voiceFor(id);
    const phaseLabel = foundation ? 'تدريب مبسّط' : verification ? 'جرّب بنفسك' :
      (shown.work || shown.build ? 'نشاط عملي' : 'التمرين الحالي');
    const promptImage = trainingImage(shown.text,true);
    const exampleImage = trainingImage(subtraction ? subtractionExample : concept.example);
    const example = '<details class="fj-training-example" ' + (help >= 3 || foundation ? 'open' : '') +
      '><summary onclick="if(!this.parentElement.open) FractionJourney.useQuestionHelp()">مثال محلول وتمثيل بالأجزاء</summary>' +
      '<div class="fj-training-example-body"><div><p>' + math(subtraction ? subtractionExample : concept.example) + '</p>' +
      (subtraction ? '' : narrationButton('example-' + id,'استمع إلى المثال بصوت الراوية')) +
      (id === 'compare' ? quarterModel() : drawing({parts:[n,d],shape:concept.shape}) +
      '<div class="fj-compose"><p>اضغط القطع لتفكّ النموذج وتعيد تركيبه.</p><div class="fj-piece-row">' +
      Array.from({length:d}, (_,i) => '<button type="button" aria-label="القطعة ' + ar(i+1) + '" aria-pressed="true" onclick="FractionJourney.togglePiece(this)">✓</button>').join('') +
      '</div><p class="fj-caption" role="status">الأجزاء المركّبة: ' + ar(d) + ' من ' + ar(d) + '.</p></div>') + '</div>' + exampleImage + '</div></details>';
    // Each example recording is also the default explanation for its concept.
    const sharedExampleRecording = !subtraction && Object.hasOwn(window.FractionNarration || {},'example-' + id);
    const explanation = sharedExampleRecording ? '' : '<div class="fj-training-explanation"><button onclick="FractionJourney.readConcept(\'' + id + '\')">استمع إلى شرح المفهوم</button>' +
      ((concept.voice !== undefined || concept.recording) ? '<p id="fj-audio-caption" class="fj-caption" ' +
      (access.transcript ? '' : 'hidden') + '>' + math(subtraction ? (subtractionHint()?.spoken_text || subtractionExample) : transcript(id, related)) + '</p>' : '') + '</div>';
    const feedback = '<div role="status" class="fj-feedback">' +
      (correct ? (nowMastered ? 'أتقنت هذا المفهوم. يمكنك متابعة الخطوة التالية أو تجربة تحدٍ إثرائي.' : 'أحسنت! يمكنك تجربة سؤال مختلف.') :
        foundation ? (supportTries ? 'جرّب بالاستعانة بالمثال المحلول.' : 'لنعد إلى مثال قصير مع كسرون، ثم نجرّب سؤالًا مشابهًا.') :
        verification ? (supportTries ? 'انظر إلى الرسم قبل المحاولة مجددًا.' : 'الآن جرّب سؤالًا مشابهًا.') :
        help ? (attempts ? 'جرّب مرة أخرى. ' : '') + (errors[error] || errors[concept.error]) : '') + '</div>';
    const answerArea = correct ? '<div class="fj-training-answer">إجابتك: ' +
        (shown.work ? solvedWork(shown.work) : shown.build ? drawing({parts:[shown.build.numerator,shown.build.denominator]}) :
         typeof shown.options[shown.answer] === 'string' ? math(shown.options[shown.answer]) : drawing(shown.options[shown.answer])) +
        '</div><div class="fj-actions fj-training-actions"><button class="fj-training-primary" onclick="FractionJourney.next()">' +
        (nowMastered && recommendation() !== id && !FractionEngine.mastered(profile.concepts[recommendation()]) ? 'انتقل إلى مفهوم جديد' : 'تدريب آخر') +
        '</button><button onclick="FractionJourney.open()">اقتراح كسرون</button></div>' :
        (shown.work ? workControl(shown,selected) : shown.build ? buildControl(shown, selected) :
        '<div class="fj-training-options"><p class="fj-training-label">اختر إجابة واحدة</p>' +
        choices(shown,'FractionJourney.answer',choiceSet.order || undefined) + '</div>') +
        (!foundation && !verification ? '<div class="fj-actions fj-training-actions"><button onclick="FractionJourney.hint()">ساعدني يا كسرون</button></div>' : '');
    host.innerHTML = '<section class="fj-card fj-training" aria-labelledby="fj-activity-title">' +
      trainingHeading(concept.name, 'مسار ' + paths[row.level]) +
      (foundation ? '<div class="fj-training-support">' + feedback + example + explanation + '</div>' : '') +
      '<div class="fj-training-question" role="group" aria-labelledby="fj-question"><p class="fj-training-label">' + phaseLabel + '</p>' +
      '<div class="fj-training-prompt' + (promptImage ? ' has-training-image' : '') + '"><div class="fj-training-prompt-main">' +
      questionHeading(shown,questionAudio && !correct) +
      (questionAudio && !correct ? '<div class="fj-training-audio">' + questionAudio + '</div>' : '') + '</div>' +
      promptImage + '</div>' +
      (!foundation ? feedback : '') +
      (help >= 2 && !foundation && !verification && !item.visual && !item.build && !correct
        ? '<div class="fj-training-model">' + drawing({parts:[n,d],shape:concept.shape},false) + '</div>' : '') +
      (shown.visual ? '<div class="fj-training-model">' + drawing(shown.visual, level === 0 && !shown.work) + '</div>' : '') +
      answerArea + '</div>' +
      (!foundation ? '<div class="fj-training-support">' + example + explanation + '</div>' : '') +
      '<details class="fj-training-tools"><summary>أدوات التدريب</summary><div class="fj-actions">' +
      '<label>المفهوم <select onchange="FractionJourney.open(this.value)">' +
      ids.map(key => '<option value="' + key + '"' + (key === id ? ' selected' : '') + '>' + concepts[key].name + '</option>').join('') +
      '</select></label><button onclick="FractionJourney.open(\'' + id + '\',0)">شرح أبسط</button>' +
      '<button onclick="FractionJourney.open(\'' + id + '\',2)">جرّب تحديًا إثرائيًا</button>' +
      ((!shown.work || correct) && !foundation && !verification ? '<button type="button" onclick="FractionJourney.performancePractice()">' +
        (shown.work ? 'نشاط عملي آخر' : id === 'representation' ? 'ابنِ كسرًا' : 'جرّب نشاطًا عمليًا') + '</button>' : '') +
      '</div></details></section>';
    improveSemantics(host);
  }

  function buildPractice() {
    if (selected?.id !== 'representation') return;
    const prior = selected.row;
    const evidence = profile.concepts.representation.items;
    const level = Math.max(1,prior.level);
    const rows = Array.from({length:variantCount}, (_,index) => ({
      level,index,question:variation('representation',level,index),generated:true,order:null,
      key:'practice:representation:' + level + ':variation:' + index
    })).filter(row => row.key !== prior.key && JSON.stringify(row.question) !== JSON.stringify(prior.question));
    const row = rows.find(row => !evidence.some(item => item.id === row.key)) ||
      rows.sort((a,b) => evidence.findIndex(item => item.id === a.key) - evidence.findIndex(item => item.id === b.key))[0];
    selected = { id:'representation', row, attempts:0, hints:0, error:'', correct:false, phase:'question', supportTries:0 };
    profile.activity = selected;
    save();
    stopAllLearningAudio();
    drawPractice();
    document.getElementById('fj-question')?.focus();
  }

  function buildControl(question, lesson) {
    const total = question.build.denominator;
    const filled = lesson.buildParts || [];
    return '<div class="fj-build"><p>اضغط أيَّ جزء لتلوينه، واضغطه مرة أخرى لمسح لونه.</p>' +
      '<div class="fj-build-row">' +
      Array.from({length:total}, (_,i) => '<button type="button" aria-pressed="' + filled.includes(i) + '" aria-label="تلوين الجزء ' +
        ar(i+1) + '" onclick="FractionJourney.paintPart(' + i + ',this)">' + ar(i+1) + '</button>').join('') +
      '</div><p id="fj-build-count" class="fj-caption" role="status">' + buildStatus(filled,total) +
      '</p><button type="button" onclick="FractionJourney.checkBuild()">تحقّق من الكسر</button></div>';
  }

  const buildStatus = (filled,total) => 'عدد الأجزاء الملوّنة: ' + ar(filled.length) + ' من ' + ar(total) + '.';

  function paintPart(index, button) {
    const total = selected?.row?.question?.build?.denominator;
    if (!total || selected.phase !== 'question' || selected.correct || !Number.isInteger(index) || index < 0 || index >= total) return;
    const parts = new Set(selected.buildParts || []);
    if (parts.has(index)) parts.delete(index); else parts.add(index);
    const filled = selected.buildParts = [...parts];
    button.setAttribute('aria-pressed', String(parts.has(index)));
    document.getElementById('fj-build-count').textContent = buildStatus(filled,total);
    save();
  }

  function checkBuild() {
    const item = selected?.row?.question;
    if (!item?.build || selected.phase !== 'question' || selected.correct) return;
    answer((selected.buildParts || []).length);
  }

  function workData(lesson = selected) {
    const work = lesson?.row?.question?.work;
    if (!work) return null;
    lesson.workDraft ||= {
      marks:Array.from({length:work.initial || 0},(_,i)=>i),
      order:[], numerator:'', denominator:'', reason:''
    };
    return { work, draft:lesson.workDraft };
  }

  function workSummary(work,draft) {
    if (work.type === 'equal') {
      const lengths = cutLengths(work,draft);
      return 'عروض الأجزاء الحالية: ' + lengths.map(ar).join('، ') + '.';
    }
    if (work.type === 'order') return draft.order.length ? 'ترتيبك الآن: ' +
      draft.order.map(i=>fracHTML(...work.fractions[i])).join(' <span aria-hidden="true">،</span> ') : 'لم تضف أي كسر بعد.';
    return 'الأجزاء المنقوشة الآن: ' + ar(draft.marks.length) + ' من ' + ar(work.total) + '.';
  }

  function cutLengths(work,draft) {
    const stops = [0,...draft.marks.slice().sort((a,b)=>a-b),work.total];
    return stops.slice(1).map((end,i)=>end-stops[i]);
  }

  function workControl(question,lesson) {
    const {work,draft} = workData(lesson);
    let controls;
    if (work.type === 'terms') {
      controls = '<div class="fj-actions">' + [['numerator','البسط'],['denominator','المقام']].map(([key,label]) =>
        '<label>' + label + ' <input inputmode="numeric" maxlength="2" pattern="[0-9٠-٩۰-۹]{1,2}" dir="ltr" value="' +
        escapeStudentText(draft[key]) + '" oninput="FractionJourney.setWorkField(\'' + key + '\',this.value)"></label>').join('') + '</div>';
    } else if (work.type === 'order') {
      // Keep each displayed index tied to the underlying fraction for the complete attempt.
      const reasonOrder = [1,2,0].map(n=>(n + work.ordered[0]) % 3);
      controls = '<p>اضغط الكسور حسب الترتيب المطلوب. اضغط الكسر المختار مرة أخرى لإزالته.</p><div class="fj-build-row">' +
        work.fractions.map((pair,i)=>'<button type="button" aria-pressed="' + draft.order.includes(i) +
          '" onclick="FractionJourney.markWork(' + i + ',this)">' + fracHTML(...pair) + '</button>').join('') + '</div>' +
        '<p id="fj-work-status" class="fj-caption" role="status">' + workSummary(work,draft) + '</p>' +
        '<label>لماذا رتّبتها هكذا؟ <select onchange="FractionJourney.setWorkField(\'reason\',this.value)"><option value="">اختر وصفًا</option>' +
        reasonOrder.map(i=>'<option value="' + i + '"' + (draft.reason === String(i) ? ' selected' : '') + '>' + work.reasons[i] + '</option>').join('') +
        '</select></label>';
    } else {
      const cutting = work.type === 'equal';
      controls = '<p>' + (cutting ? 'كل رقم موضعٌ للقطع بعد وحدة قياس من يسار الشريط.' :
        'اضغط أيَّ جزء لتلوينه، واضغطه مرة أخرى لمسح نقش هذا الجزء.') + '</p><div class="fj-build-row" dir="ltr">' +
        Array.from({length: cutting ? work.total - 1 : work.total}, (_,i) => {
          const number = i + 1;
          const index = cutting ? number : i;
          return '<button type="button" aria-pressed="' + draft.marks.includes(index) + '" aria-label="' +
            (cutting ? 'موضع القطع بعد الوحدة ' : 'نقش الجزء ') + ar(number) +
            '" onclick="FractionJourney.markWork(' + index + ',this)">' + ar(number) + '</button>';
        }).join('') + '</div>' +
        (cutting ? '<div id="fj-work-guide">' + drawing({sizes:cutLengths(work,draft)},false) + '</div>' : '') +
        '<p id="fj-work-status" class="fj-caption" role="status">' + workSummary(work,draft) + '</p>';
    }
    return '<div class="fj-build fj-performance">' + controls + '<p id="fj-work-error" role="status"></p>' +
      '<button type="button" onclick="FractionJourney.checkWork()">' + (work.type === 'paint' ? 'تحقّق من الكسر' : 'تحقّق من عملك') + '</button></div>';
  }

  function markWork(index,button) {
    const data = workData();
    if (!data || selected.phase !== 'question' || selected.correct || !Number.isInteger(index)) return;
    const {work,draft} = data;
    const cutting = work.type === 'equal';
    const ordering = work.type === 'order';
    if (work.type === 'terms' || index < (cutting ? 1 : 0) || index >= (ordering ? work.fractions.length : work.total)) return;
    const values = ordering ? draft.order : draft.marks;
    const existing = values.indexOf(index);
    if (existing >= 0) values.splice(existing,1); else values.push(index);
    button.setAttribute('aria-pressed',String(existing < 0));
    document.getElementById('fj-work-status').innerHTML = workSummary(work,draft);
    if (cutting) document.getElementById('fj-work-guide').innerHTML = drawing({sizes:cutLengths(work,draft)},false);
    save();
  }

  function setWorkField(field,value) {
    const data = workData();
    if (!data || selected.phase !== 'question' || selected.correct) return;
    const {work,draft} = data;
    if (work.type === 'terms' && ['numerator','denominator'].includes(field)) {
      draft[field] = String(value).replace(/[^0-9٠-٩۰-۹]/g,'').slice(0,2);
    } else if (work.type === 'order' && field === 'reason' && ['','0','1','2'].includes(String(value))) {
      draft.reason = String(value);
    } else return;
    save();
  }

  function evaluateWork(work,draft) {
    const asNumber = raw => Number(String(raw).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    if (work.type === 'equal') {
      const parts = cutLengths(work,draft);
      return {correct:parts.length === work.groups && parts.every(n=>n === parts[0]),
        error:parts.length === work.groups ? 'uneven' : 'names'};
    }
    if (work.type === 'terms') {
      if (!draft.numerator || !draft.denominator) return {missing:'اكتب عددًا في خانة البسط وعددًا في خانة المقام.'};
      const n = asNumber(draft.numerator), d = asNumber(draft.denominator);
      return {correct:n === work.target && d === work.total,error:d !== work.total ? (d === work.target ? 'reversed' : 'whole') : 'selected'};
    }
    if (work.type === 'order') {
      if (draft.order.length !== work.fractions.length || draft.reason === '') return {missing:'رتّب الكسور الثلاثة واختر وصف العلاقة ثم تحقّق.'};
      const sorted = draft.order.every((n,i)=>n === work.ordered[i]);
      return {correct:sorted && Number(draft.reason) === work.reason,error:sorted ? 'reasoning' : work.reason === 1 ? 'largerDen' : 'largerNum'};
    }
    const marked = draft.marks.slice().sort((a,b)=>a-b);
    const standsTogether = !work.contiguous || marked.every((n,i)=>!i || n === marked[i-1] + 1);
    return {correct:marked.length === work.target && standsTogether,
      error:marked.length === work.target ? 'adjacent' : work.error};
  }

  function checkWork() {
    const data = workData();
    if (!data || selected.phase !== 'question' || selected.correct) return;
    const result = evaluateWork(data.work,data.draft);
    if (result.missing) {
      document.getElementById('fj-work-error').textContent = result.missing;
      return;
    }
    recordResult(selected,result.correct,result.error);
  }

  function solvedWork(work) {
    if (work.type === 'equal') return drawing({sizes:Array(work.groups).fill(work.total/work.groups)});
    if (work.type === 'terms') return fracHTML(work.target,work.total);
    if (work.type === 'order') return '<span dir="rtl">' + work.ordered.map(i=>fracHTML(...work.fractions[i])).join('، ') +
      '</span><p>' + work.reasons[work.reason] + '</p>';
    return drawing({parts:[work.target,work.total]});
  }

  function togglePiece(button) {
    const joined = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(joined));
    button.textContent = joined ? '✓' : '○';
    const parent = button.closest('.fj-compose');
    parent.querySelector('[role=status]').textContent = 'الأجزاء المركّبة: ' + ar(parent.querySelectorAll('[aria-pressed=true]').length) +
      ' من ' + ar(parent.querySelectorAll('button').length) + '.';
  }

  function answer(index) {
    const lesson = selected;
    if (!lesson || lesson.correct || lesson.phase === 'compareModel') return;
    const {row,phase} = lesson;
    const support = phase !== 'question';
    const item = phase === 'compareCheck' ? FractionContent.comparisonChecks[comparisonCheck(lesson)] :
      support ? supportItem(lesson,phase).question : row.question;
    if (item.work) return;
    if (!Number.isInteger(index) || index < 0 || index >= (item.build ? item.build.denominator + 1 : item.options.length)) return;
    const correct = (item.build ? item.build.numerator : item.answer) === index;
    recordResult(lesson,correct,item.mistakes?.[index] || (item.build ? 'selected' : ''));
  }

  function recordResult(lesson,correct,error) {
    stop();
    const {id,row,phase} = lesson;
    const support = phase !== 'question';
    lesson.error = correct ? '' : error;
    FractionEngine.track(profile.concepts[id], {
      id:support ? row.key + ':' + phase : row.key, correct, error:lesson.error,
      task:support ? row.key + ':' + phase : taskSignature(row.question),
      assisted:lesson.hints > 0 || lesson.attempts > 0 || support, level:support ? 'support' : row.level
    });
    if (support) {
      lesson.supportTries++;
      if (correct && phase === 'foundation') { lesson.phase = 'verification'; lesson.supportTries = 0; }
      else if (correct) lesson.correct = true;
    } else if (correct) lesson.correct = true;
    else {
      lesson.attempts++;
      if (id === 'compare' && row.question.options && lesson.error === 'largerDen' && comparisonDenominators(lesson).length === 2) {
        lesson.phase = 'compareModel';
      } else if (lesson.attempts >= 2) {
        lesson.phase = 'foundation';
      }
    }
    if (['foundation','verification'].includes(lesson.phase)) supportItem(lesson, lesson.phase);
    save();
    drawPractice();
    document.getElementById('fj-question')?.focus();
    const feedback = document.querySelector('#fractionActivity .fj-feedback')?.textContent;
    if (feedback) announceLearning(feedback);
    if (!access.manualAudio && !correct && lesson.phase === 'foundation' && !support) {
      readConcept(id);
    } else playQuestionRecording(correct);
  }

  function playPracticeHint(id) {
    // A help request replaces the question in both playback and replay.
    lastAudio = null;
    const clip = id === 'terms' || id === 'representation' ? 'hint-general-2' : 'hint';
    if (soundEnabled && !access.manualAudio) return playKasroonVoice(clip);
    stopAllLearningAudio();
    lastLearningAudio = { type:'kasroon', id:clip };
  }

  function hint() {
    if (!useQuestionHelp()) return;
    playPracticeHint(selected.id);
    drawPractice();
    document.querySelector('#fractionActivity [onclick="FractionJourney.hint()"]')?.focus();
  }

  function useQuestionHelp() {
    if (!selected || selected.correct || selected.phase !== 'question') return false;
    selected.hints++;
    FractionEngine.track(profile.concepts[selected.id], {kind:'hint', id:selected.row.key,task:taskSignature(selected.row.question)});
    save();
    return true;
  }

  function transcript(id, voice = concepts[id].voice) {
    if (window.FractionNarration?.['example-' + id]) return window.FractionNarration['example-' + id];
    if (voice !== undefined) return BOOK_VOICES[voice].text;
    if (concepts[id].recording?.startsWith('audio/narrator/example-')) {
      return window.FractionNarration?.['example-' + id] || concepts[id].example;
    }
    return generatedNarrationClips.find(clip => clip.source === concepts[id].recording)?.text ||
      (id === 'compare' ? ORDER_CHALLENGES[0].hint : LAB_EXERCISES[0].hint);
  }

  function playRecording(path, text, captionId = 'fj-audio-caption') {
    if (!soundEnabled) return showToast('فعّل الصوت من أدوات الرحلة أولًا.');
    stopAllLearningAudio();
    lastAudio = {path,text,captionId};
    lastLearningAudio = {type:'adaptive'};
    audio.src = asset(path);
    audio.playbackRate = access.rate;
    document.querySelector('.fj-written-question')?.removeAttribute('open');
    const caption = captionId && document.getElementById(captionId);
    if (caption) { caption.textContent = ar(text); caption.hidden = !access.transcript; }
    return audio.play().then(() => {
      if (lastAudio?.path===path && window.FractionJourney.isDiagnostic) window.FractionExplorerScene?.play(audio,path);
    }).catch(error => { if (error.name !== 'AbortError') showToast('تعذّر تشغيل التسجيل.'); });
  }

  function voiceFor(id) {
    return id === 'terms' && selected?.id === id && selected.error === 'reversed' ? 1 : concepts[id].voice;
  }

  function readConcept(id) {
    const concept = concepts[id];
    const exampleKey = 'example-' + id;
    if (selected?.id === id && soundEnabled) useQuestionHelp();
    if (id === 'operations' && isSubtractionLesson()) {
      const clip = subtractionHint();
      if (clip) return playRecording(clip.source,clip.spoken_text);
    }
    if (window.FractionNarration?.[exampleKey]) {
      return playRecording('audio/narrator/' + exampleKey + '.mp3', window.FractionNarration[exampleKey]);
    }
    const voice = voiceFor(id);
    const clip = voice === undefined ? null : BOOK_VOICES[voice];
    return playRecording(clip?.src || concept.recording, transcript(id, voice));
  }

  function stop() { audio.pause(); window.FractionExplorerScene?.stop(); }
  function rate() { audio.playbackRate = access.rate; }
  function replay() { if (lastAudio) return playRecording(lastAudio.path,lastAudio.text,lastAudio.captionId); }
  function entered(id) {
    if (!ownsActive()) return;
    if (!profile.visited.includes(id)) profile.visited.push(id);
    save();
  }

  function originalAnswer(id, key, correct, message, assisted = false) {
    if (!ownsActive() || !concepts[id]) return;
    FractionEngine.track(profile.concepts[id], { id:'journey:'+key, correct, level:'journey', error:correct ? '' : message || concepts[id].error, assisted });
    save();
  }

  function originalHint(id,key) {
    playPracticeHint(id);
    if (!ownsActive() || !concepts[id]) return;
    FractionEngine.track(profile.concepts[id], {kind:'hint',id:'journey:'+key,recordOnly:true});
    save();
  }

  function tree() {
    const level = Math.max(0,Math.min(6,Number(profile.growth) || 0));
    const oldGrowth = level > FractionEngine.growth(profile);
    const leaves = [[65,73,-26],[82,54,38],[99,38,70],[119,60,-42],[135,78,29],[107,82,42],[77,91,-19]];
    return '<figure class="fj-tree"><h3>شجرة جذوري</h3><p class="fj-caption">نمو الشجرة يقيس إتقان المفاهيم بالتدريب المتدرّج؛ أختام المحطات ونتيجة التحدّي النهائي تُسجَّل بشكل مستقل.</p><svg viewBox="0 0 200 200" role="img" aria-label="' + milestones[level] + '">' +
      '<defs><pattern id="fj-linen" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#faf0d9"/><path d="M0 3h6M3 0v6" stroke="#ddd0ae" stroke-width=".5"/></pattern></defs>' +
      '<circle cx="100" cy="100" r="94" fill="#926044" stroke="#593b29" stroke-width="3"/><circle cx="100" cy="100" r="84" fill="url(#fj-linen)" stroke="#b78c57" stroke-width="4"/>' +
      '<circle cx="100" cy="100" r="77" fill="none" stroke="#9a3448" stroke-width="2" stroke-dasharray="2 5"/>' +
      '<path d="M90 146q10-14 20 0q-10 18-20 0Z" fill="#606d36" stroke="#344322" stroke-width="2"/><path d="m96 144 8 6m0-6-8 6" stroke="#fbebc7" stroke-width="1.5"/>' +
      (level >= 1 ? '<path d="M100 143Q91 108 101 83" fill="none" stroke="#665039" stroke-width="5"/><path d="M100 99Q76 100 78 86Q91 82 100 99M99 111Q107 91 122 93Q120 108 99 111" fill="#5a7139"/>' : '') +
      (level >= 2 ? '<path d="M100 150q-18 0-28 14m28-14q15 0 27 14m-28-13-6 18m8-17 9 16" stroke="#765039" fill="none" stroke-width="2"/>' : '') +
      (level >= 3 ? '<path d="M100 133Q114 102 107 72L100 41m4 70Q87 85 64 73m41 32q14-20 33-27m-32 10Q91 72 83 57m23 36q3-22 14-36" stroke="#4a642e" fill="none" stroke-width="5" stroke-linecap="round"/>' : '') +
      (level >= 4 ? leaves.map(([x,y,a]) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')"><ellipse rx="12" ry="6" fill="#56713a"/><path d="m-6-2 4 4m0-4-4 4m6-4 4 4m0-4-4 4" stroke="#e5d8a2" fill="none"/></g>').join('') : '') +
      (level >= 5 ? '<g fill="#57344a" stroke="#f1ddb0" stroke-width="1.2"><ellipse cx="81" cy="83" rx="4" ry="7"/><ellipse cx="117" cy="75" rx="4" ry="7"/><ellipse cx="131" cy="93" rx="4" ry="7"/></g>' : '') +
      (level === 6 ? '<path d="m53 113 6 6-6 6-6-6Zm94 0 6 6-6 6-6-6Z" fill="#923a4f"/>' : '') +
      '</svg><figcaption>' + milestones[level] + '</figcaption>' +
      (oldGrowth ? '<p class="fj-caption">نحتفظ بنمو شجرتك من رحلتك السابقة، ونوثّق الإتقان الآن بالتدريب الجديد.</p>' : '') +
      (level === 6 ? '<img src="' + asset('book/island/grandmother.webp') + '" alt="الجدة الفلسطينية" width="72"><blockquote>' +
        grandmotherWords + '</blockquote>' + narrationButton('grandmother-quote','استمع إلى كلمات الجدة بصوت الراوية') +
        '<button onclick="FractionJourney.grandmother()">استمع إلى حكاية الشجرة بصوت الجدة</button>' : '') + '</figure>';
  }

  function grandmother() {
    return playRecording('book/roots/tree.mp3','كما تنمو شجرة الزيتون بجذورها الراسخة في الأرض، تنمو معرفتك بوطنك مع كل حكاية تحفظها في قلبك.');
  }

  function passport() {
    const visited = JourneyProgress.stations.filter(stage => profile.visited.includes(stage.id)).map(stage => stage.title);
    const {nextSeal} = JourneyProgress.summary(state.completedTasks);
    const list = ids.map(id => {
      const item = profile.concepts[id];
      const improved = FractionEngine.improved(item);
      return '<li><strong>' + concepts[id].name + '</strong><span>' +
        (FractionEngine.mastered(item) ? 'أتقنت هذا المفهوم' :
          item.mastered ? 'إنجاز سابق محفوظ · نراجع الإتقان الحالي' : 'نواصل التدريب معًا') +
        (improved ? ' · فهمت الآن ما جرّبناه في البداية' : '') +
        '</span></li>';
    }).join('');
    return '<section class="fj-card fj-passport"><h3>سجل تعلّمي</h3><p>زرت: ' + visited.join('، ') +
      '</p>' + (nextSeal ? '<p>الختم التالي: ' + nextSeal.title + '</p><button onclick="closeModal(\'passportModal\');goToStage(' +
        nextSeal.id + ')">تابع مهام الجواز</button>' : '<p>أكملت مهام جواز الرحلة.</p>') +
      '<ul>' + list + '</ul><p>تدريب يقترحه كسرون: '  + concepts[recommendation()].name + '</p>' +
      '<div class="fj-actions"><button onclick="closeModal(\'passportModal\');FractionJourney.open()">اتبع اقتراح كسرون</button>' +
      (profile.stage > 1 ? '<button onclick="closeModal(\'passportModal\');FractionJourney.resume()">استكمل من آخر محطة</button>' : '') +
      '</div>' + tree() + '</section>';
  }

  function resume() {
    if (!ownsActive() && !start(2,'resume')) return;
    if (profile.summaryPending) return showSummary();
    if (profile.diagnosticStarted && profile.diagnosticIndex < diagnosticIds.length) {
      drawDiagnostic(profile.diagnosticIndex === 0);
      return;
    }
    const book = profile.book;
    const activity = profile.activityOpen ? profile.activity : null;
    goToStage(profile.stage || 2);
    if (state.currentStage === 3) KasBook.resume(book);
    if (activity?.id) open(activity.id);
  }

  function handleProfileSecurityChange(event) {
    if (!activeName || event.storageArea !== localStorage) return;
    const profileKey = baseKey + 'profile:' + activeName;
    const gone = (event.key === profileKey && event.newValue === null) || (event.key === null && !read('profile:' + activeName));
    const grantStale = (event.key === null || event.key === window.FractionProfileLock?.key(activeName)) && !authorized(activeName);
    if (!gone && !grantStale) return;
    const name = activeName;
    accessRevision++;
    authorization = null;
    pendingUnlock = null;
    clearLoadedProfile({dropSession:true});
    if (typeof window.fractionProfileLocked === 'function') window.fractionProfileLocked({name,reason:gone?'deleted':'storage'});
    else goToStage(1);
  }
  window.addEventListener('storage', handleProfileSecurityChange);

  const withProfile = fn => (...args) => ownsActive() ? fn(...args) : false;
  const profileText = fn => (...args) => ownsActive() ? fn(...args) : '';
  return { ar, math, asset, restore, nameChanged, save, eraseCurrentProfile, start, entered, open, close, openExplorer,
    leaveExplorerReview:withProfile(leaveExplorerReview),
    unlockProfile, setProfilePin, removeProfilePin, lockProfile,
    profileNeedsPin(name) { return Boolean(name = cleanStudentName(name).trim()) && pinStatus(name).kind !== 'none'; },
    followPlan:withProfile(followPlan), readDiagnostic:withProfile(readDiagnostic),
    drawDiagnostic:withProfile(drawDiagnostic), answerDiagnostic:withProfile(answerDiagnostic), answer:withProfile(answer),
    hint:withProfile(hint), useQuestionHelp:withProfile(useQuestionHelp), next:withProfile(next), retrain,
    compareStep:withProfile(compareStep), alignComparison:withProfile(alignComparison), togglePiece:withProfile(togglePiece),
    toggleQuarter:withProfile(toggleQuarter),
    buildPractice:withProfile(buildPractice), paintPart:withProfile(paintPart), checkBuild:withProfile(checkBuild),
    performancePractice:withProfile(performancePractice), markWork:withProfile(markWork), setWorkField:withProfile(setWorkField), checkWork:withProfile(checkWork),
    readConcept:withProfile(readConcept), narrate:withProfile(narrate), playRecording:withProfile(playRecording),
    stop, rate, replay:withProfile(replay), originalAnswer, originalHint,
    passport:profileText(passport), tree:profileText(tree), grandmother:withProfile(grandmother), resume, drawing, transcript,
    readCurrent() { if (ownsActive() && selected) return readConcept(selected.id); },
    get isCurrentName() { return ownsActive(); },
    get activeProfileName() { return activeName; },
    get pinEnabled() { return Boolean(activeName && pinStatus(activeName).kind !== 'none'); },
    get pinUnlocked() { return this.pinEnabled && ownsActive(); },
    get profileProtectionAvailable() { return Boolean(window.FractionProfileLock?.available()); },
    get count() { return ownsActive() ? Object.values(profile.concepts).filter(FractionEngine.mastered).length : 0; },
    get growth() { return ownsActive() ? Math.max(0,Math.min(6,Number(profile.growth) || 0)) : 0; },
    get verifiedGrowth() { return ownsActive() ? FractionEngine.growth(profile) : 0; },
    get hasJourney() { return Boolean(ownsActive() && (profile.diagnosticStarted || profile.stage > 1)); },
    get isOpen() { return document.body.classList.contains('fj-overlay-activity'); },
    get isDiagnostic() { return this.isOpen && (Boolean(explorerReview) || profile.summaryPending || profile.diagnosticIndex < diagnosticIds.length); } };
})();
