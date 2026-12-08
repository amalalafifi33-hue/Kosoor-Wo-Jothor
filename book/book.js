/* The book uses the journey's original concept IDs, stamp and star. */
window.KasBook = (() => {
  const title = 'كتاب حكايات الكسور';
  const bookIntro = {"src": "book/kasroon-book-intro.mp3", "text": "هيّا نفتح كتاب حكايات الكسور ونكتشف أسرارها معًا!", "mouth": "00000004999788206244062896625427788468246279998000038972209569295522799997899745442000000"};
  const kasroonBookHints = {"hint-0":{"src":"book/hints/hint-0.mp3","text":"البسط فوق الخط. في ثلاثة أرباع، أخذنا ثلاثة أجزاء.","mouth":"000000595193007227505621200000000000000009707687091444434654320000023198899822676334254331621000000"},"hint-1":{"src":"book/hints/hint-1.mp3","text":"المقام تحت الخط. عُدّ جميع الأجزاء المتساوية، حتى الجزء غير الملوّن.","mouth":"00000008872026851220152158000000000000696593999976734111652677323127644453000000145008936930682787655654322211000000"},"hint-2":{"src":"book/hints/hint-2.mp3","text":"الخط الأفقي بين العددين يعني أن البسط مقسوم على المقام.","mouth":"00000046206108735124068374456543333336799820000027659952676532510057601129998535555520242110000000"}};
  const entryFor = key => key==='intro'||key==='instructions'?bookIntro:(kasroonBookHints[key]||BOOK_VOICES[key]);
  const digits = n => n.toLocaleString('ar-EG');
  const name = () => escapeStudentText(state.studentName.trim());
  const root = () => document.getElementById('kas-book');
  const player = new Audio();
  player.preload = 'none';
  let page = -1, key = null, sequence = 0, frame = 0, transition = 0;
  let ready = false, practice = false, reading = false, volume = .85, effects = true;
  const found = new Set();
  const file = name => window.BOOK_FILES?.[name] || 'book/' + name;
  const kasroonBlink = '<g class="character-blink"><path fill="#f79a27" d="M63 113Q64 94 83 96Q99 96 104 112Q97 124 66 130Z M126 106Q126 88 143 88Q158 88 160 104Q154 117 128 119Z"/><path d="M66 116q14 6 32-5m32-5q11 5 25-3" fill="none" stroke="#723519" stroke-width="3.4" stroke-linecap="round"/></g>';
  const mascot = (cl='') => '<svg class="bk-kas '+cl+'" viewBox="0 0 240 320" role="img" aria-label="كسرون، برتقالة يافا"><image href="'+file('kasroon.webp')+'" width="240" height="320"/>'+kasroonBlink+'</svg>';
  function speaker(){
    return '<div class="bk-kas-guide" hidden>'+
      '<svg class="bk-kas-guide-face" viewBox="0 0 240 320" role="img" aria-label="كسرون، برتقالة يافا">'+
      '<image href="'+file('kasroon.webp')+'" x="0" y="0" width="240" height="320"/>'+kasroonBlink+
      '<path class="bk-kas-guide-jaw" d="M101 136Q117 145 132 132Q131 153 118 156Q108 156 101 136Z" fill="#6e291c"/>'+
      '<path class="bk-kas-guide-lip" d="M106 145Q118 139 128 145Q124 153 118 153Q110 153 106 145Z" fill="#f08467"/>'+
      '</svg></div>';
  }
  const guide = () => root()?.querySelector('.bk-kas-guide');
  function instruction(){ return 'افتح الكتاب، واستمع إلى الحكاية. جرّب النموذج، ثم حلّ التحدّي لتضيف غرزة إلى لوحتك.'; }
  function thread(full=false) {
    const count = state.openedCards.size;
    // Pixel embroidery on a regular, countable cross-stitch grid.
    const groups = Array.from({length:9},()=>({}));
    for(let y=0;y<19;y++) for(let x=0;x<49;x++){
      let c='', dx=x-24,dy=y-10;
      if(dx*dx+(dy*1.04)**2<45)c=(dx+dy<0?'#e88d26':'#be5921');
      if((dx-2)**2+(dy+6)**2<9 && dy<-5)c='#476142';
      const side=Math.abs(dx), stem=13-(side-7)*.48;
      if(side>7 && side<22 && (Math.abs(y-stem)<.65 || (side%5<3 && (Math.abs(y-stem-2)<1.2||Math.abs(y-stem+2)<1.2))))c='#546c41';
      if((x+y)%6===0 && (y===0||y===18))c='#922f3e';
      if(!c)continue;
      const g=groups[Math.min(8,Math.floor(x*9/49))];g[c]=(g[c]||'')+'M'+(x*4)+' '+(y*4)+'l3 3m0 -3l-3 3';
    }
    const orders=[...state.openedCards];
    return '<div class="bk-thread '+(full?'bk-full':'')+'"><svg viewBox="-3 -3 202 82" aria-hidden="true">'+groups.map((g,i)=>Object.entries(g).map(([c,d])=>'<path d="'+d+'" stroke="'+(i<orders.length?c:'#d6cbb4')+'" stroke-width="1.15" fill="none"/>').join('')).join('')+(full?'<text x="8" y="32" fill="#802f39" font-size="9">½</text><text x="188" y="63" fill="#802f39" font-size="9">¼</text>':'')+'</svg><span>خيط المعرفة <b>'+digits(count)+' / ٩</b></span></div>';
  }
  function controls(){if(calm){const label=page===9?'أعد التهنئة':'استمع إلى الحكاية';return '<div class="bk-audio calm-book-audio"><button type="button" onclick="KasBook.toggle()" data-bk-play data-idle-label="'+label+'">'+label+'</button></div><p class="bk-caption" hidden></p>';}return '<div class="bk-audio"><button type="button" onclick="KasBook.toggle()" data-bk-play>استمع</button><button type="button" onclick="KasBook.replay()">إعادة</button><label>الصوت <input type="range" min="0" max="100" value="'+Math.round(volume*100)+'" aria-label="مستوى صوت الكتاب" oninput="KasBook.volume(this.value)"></label><button type="button" aria-pressed="'+effects+'" onclick="KasBook.effects(this)">المؤثرات '+(effects?'مفعّلة':'متوقفة')+'</button></div><p class="bk-caption" hidden></p>';}
  function cover(){
    return '<div class="bk-front"><button class="bk-cover" onclick="KasBook.open()" aria-label="افتح '+title+'"><img src="'+file('cover.webp')+'" alt=""><span class="bk-cover-title">'+title+'</span></button><div class="bk-invite"><h2>'+title+'</h2><button class="bk-primary" onclick="KasBook.open()">افتح الكتاب</button></div></div>';
  }
  const extensionStory = id => [2,3,4,5].includes(id);
  const coreStoriesDone = () => CONCEPTS.every(c=>extensionStory(c.id)||state.openedCards.has(c.id));
  function nav(){
    return '<nav class="bk-nav" aria-label="فهرس الحكايات"><label>فهرس الحكايات <select aria-label="انتقل إلى حكاية" onchange="KasBook.turn(Number(this.value))">'+CONCEPTS.map((c,i)=>'<option value="'+i+'" '+(page===i?'selected':'')+'>'+digits(i+1)+' · '+c.title+(extensionStory(c.id)?' · إثراء اختياري':'')+(state.openedCards.has(i)?' ✓':found.has(i)?' · اكتُشفت':'')+'</option>').join('')+(state.openedCards.size===9?'<option value="9" '+(page===9?'selected':'')+'>لوحة الإنجاز</option>':'')+'</select></label>'+thread()+'</nav>';
  }
  function spread(){
    const c=CONCEPTS[page];
    const enrichment = extensionStory(c.id)
      ? '<p class="bk-enrichment">إثراء اختياري · '+(c.id===2?'معنى خطّ الكسر بوصفه قسمة ليس من متطلبات التحدّي.':'هذه الحكاية ليست من متطلبات التحدّي.')+'</p>'
      : c.id===7 ? '<p class="bk-enrichment">المفهوم الأساسي: تبسيط الكسر بتجميع الأجزاء. استخدام القاسم المشترك الأكبر طريقة إثرائية اختيارية.</p>' : '';
    return nav()+enrichment+(calm?'<h2 id="bk-heading" class="calm-book-heading" tabindex="-1">'+c.title+'</h2><div class="calm-step"><span>الحكاية '+digits(page+1)+' من ٩ · '+(practice?'جرّب':'اكتشف')+'</span><button type="button" class="'+(practice?'calm-link':'bk-primary')+'" onclick="KasBook.switchStep('+(!practice)+')">'+(practice?'ارجع إلى الحكاية':'جرّب بنفسك')+'</button></div>':'')+'<div class="bk-spread '+(calm?(practice?'bk-focus-practice':'bk-focus-story'):'')+'"><article class="bk-leaf bk-text" '+(calm&&practice?'hidden':'')+'><small>الحكاية '+digits(page+1)+' من ٩</small>'+(!calm?'<h2 tabindex="-1" id="bk-heading">'+c.title+'</h2>':'')+'<p class="bk-story">'+escapeStudentText(BOOK_STORIES[page])+'</p>'+controls()+(calm&&page===0?'<details class="calm-mini-video"><summary>شاهد: كيف يظهر الربع؟</summary><video controls playsinline preload="none" poster="'+file('quarter-poster.webp')+'" aria-label="مشهد صامت: ربع برتقالة يافا"><source src="'+file('quarter.mp4')+'" type="video/mp4"></video><p>برتقالة كاملة مقسّمة إلى أربعة أجزاء متساوية. الجزء الملوّن واحد من أربعة، أي ربع البرتقالة.</p></details>':'')+(!calm?'<button class="bk-skip" onclick="KasBook.skip()">انتقل إلى التحدّي</button>':'')+' <div class="bk-page-no">'+digits(page*2+1)+'</div></article><section class="bk-leaf bk-picture" aria-label="مسرح الحكاية">'+(calm&&!practice?'<div class="calm-model-preview" inert>'+BookScenes.render(page)+'</div>':BookScenes.render(page))+'<div class="bk-page-no">'+digits(page*2+2)+'</div></section></div><section class="bk-challenge" '+((calm?practice:ready)?'':'hidden')+'><h3 tabindex="-1">هيا أرني ما تعلمته</h3>'+BookScenes.challenge(page)+'<div class="bk-answer" role="status"></div></section><div class="bk-turns"><button onclick="KasBook.turn('+ (page-1) +')">'+(page?'الحكاية السابقة':'الغلاف')+'</button>'+(page<8||state.openedCards.size===9?'<button onclick="KasBook.turn('+ (page+1) +')">'+(page===8?'لوحة الإنجاز':'الحكاية التالية')+'</button>':'')+'</div>';
  }
  function finale(){
    return nav()+'<section class="bk-finale"><div class="bk-family">'+CONCEPTS.map(c=>BookScenes.portrait(c.id)).join('')+'</div>'+mascot()+'<h2 tabindex="-1" id="bk-heading">اكتملت لوحة '+(name()||'المعرفة')+'</h2>'+thread(true)+'<p>من خيوط تراثنا نسجنا المعرفة، ومن أجزاء صغيرة صنعنا إنجازًا كبيرًا</p>'+controls()+'<button class="bk-primary" onclick="goToStage(4)">انتقل إلى محطة صِل الكسر بالرسم</button></section>';
  }
  function readingTab(){
    return '<div class="bk-reading-bookmark"><button type="button" class="bk-reading-open" onclick="KasBook.openReading(true)"><span aria-hidden="true">✦</span> أسئلة الكتاب</button></div>';
  }
  function render(){return '<section id="kas-book" class="'+(effects?'':'bk-still')+'" dir="rtl">'+speaker()+(reading?'<section class="bk-reading-leaf" aria-labelledby="bk-reading-title">'+renderBookReading()+'</section>':readingTab()+(page<0?cover():page===9?finale():spread()))+'</section>';}
  function openReading(next){
    clearTimeout(transition);
    stopAllLearningAudio();
    reading=next;calmRead=false;
    document.getElementById('kasroonHintReadout').hidden=true;
    renderStage();
    const anchor=root()?.querySelector(next?'#bk-reading-title':'.bk-reading-open');
    anchor?.focus();
  }
  function redraw(){const el=root();if(el){el.outerHTML=render();updatePlay();}}
  function stop(){
    ++sequence;cancelAnimationFrame(frame);player.pause();key=null;
    root()?.classList.remove('bk-speaking','bk-character-talking','bk-kas-talking');
    if(guide())guide().hidden=true;updatePlay();
  }
  function leave(){ clearTimeout(transition);stop();page=-1;reading=false; }
  function reveal(focus=false){ready=true;if(calm&&!practice)return;const box=root()?.querySelector('.bk-challenge');if(box){BookScenes.beginChallenge();box.hidden=false;if(focus)box.querySelector('h3').focus();}}
  function updatePlay(){
    const btn=root()?.querySelector('[data-bk-play]');
    if(btn)btn.textContent=(player.paused||key==='instructions')?(btn.dataset.idleLabel||'استمع'):'إيقاف مؤقت';
    const caption=root()?.querySelector('.bk-caption');
    if(caption){
      const spoken=access.transcript && typeof key==='number' && !player.paused && !player.ended && player.readyState>=2
        ? (entryFor(key)?.text || '') : '';
      caption.textContent=spoken;
      caption.hidden=!spoken;
    }
  }
  function animate(){
    const el=root();
    if(!el||player.paused)return;
    const envelope=entryFor(key)?.mouth;
    if(envelope)el.style.setProperty('--bk-mouth',(Number(envelope[Math.floor(player.currentTime*20)])||0)/9);
    if(typeof key==='number' && player.duration>0)el.dataset.phase=player.currentTime/player.duration<.5?'first':'second';
    frame=requestAnimationFrame(animate);
  }
  function current(){return page<0?'intro':page===9?'ending':page;}
  async function play(k=current()){
    stopAllLearningAudio();const token=sequence;
    if(!soundEnabled){if(typeof k==='number')reveal();showToast('الصوت مكتوم. يمكنك قراءة الحكاية أو تفعيل الصوت.');return;}
    const entry=entryFor(k);if(!entry?.src){if(typeof k==='number')reveal();return;}
    key=k;lastLearningAudio={type:'book',key:k};player.src=window.BOOK_FILES?.[entry.src]||entry.src;player.volume=volume;player.playbackRate=access.rate;
    try{await player.play();}catch{if(sequence===token&&typeof k==='number')reveal();}
  }
  player.onplaying=()=>{if(key===null)return;if(guide())guide().hidden=typeof key==='number';root()?.classList.toggle('bk-speaking',typeof key==='number');root()?.classList.toggle('bk-character-talking',typeof key==='number');root()?.classList.toggle('bk-kas-talking',typeof key!=='number');updatePlay();cancelAnimationFrame(frame);animate();};
  player.onpause=()=>{if(guide())guide().hidden=true;root()?.classList.remove('bk-speaking','bk-character-talking','bk-kas-talking');updatePlay();};
  player.onended=()=>{if(guide())guide().hidden=true;if(typeof key==='number')reveal();key=null;root()?.classList.remove('bk-speaking','bk-character-talking','bk-kas-talking');updatePlay();};
  player.onerror=()=>{if(typeof key==='number')reveal();updatePlay();};
  function toggle(){if(key==='instructions')return play();if(key!==null&&!player.ended){if(player.paused)player.play().catch(()=>reveal());else player.pause();}else play();}
  function rustle(){
    if(calm||!effects||!soundEnabled||!access.effects||access.quiet)return;
    try{const ctx=getAudioCtx(),buf=ctx.createBuffer(1,ctx.sampleRate*.22,ctx.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.sin(i/a.length*Math.PI)**2*.18*volume;
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1900;s.buffer=buf;s.connect(f);f.connect(ctx.destination);s.start();}catch{}
  }
  function turn(i){
    if(i< -1||i>9||i===9&&state.openedCards.size!==9)return;
    clearTimeout(transition);stopAllLearningAudio();rustle();const old=page;page=i;practice=false;
    if(i>=0&&i<9){BookScenes.reset(i);found.add(i);}
    ready=calm||access.manualAudio||!soundEnabled||state.openedCards.has(i);
    redraw();
    FractionJourney.save();
    if(!calm&&ready&&i>=0&&i<9)BookScenes.beginChallenge();
    const book = root();
    book?.classList.add(old<i?'bk-forward':'bk-back');
    if(i>=0&&i<9&&old!==i&&effects&&!access.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches && book){
      const paper=book.querySelector('.bks-paper-lift');
      if(paper){
        book.classList.add('bk-paper-opening');
        const settle=(event)=>{
          if(event.target!==paper||event.animationName!=='paper-lift')return;
          book.classList.remove('bk-paper-opening');
          paper.removeEventListener('animationend',settle);paper.removeEventListener('animationcancel',settle);
        };
        paper.addEventListener('animationend',settle);
        paper.addEventListener('animationcancel',settle);
      }
    }
    book?.querySelector('#bk-heading')?.focus({preventScroll:true});
    if((!calm||i===-1)&&!access.manualAudio&&soundEnabled)play();
  }
  function open(){clearTimeout(transition);if(page!==-1)return;root()?.classList.add('bk-opening');transition=setTimeout(()=>turn(0),calm||access.motion?0:460);}
  function restore(){
    try{const ids=JSON.parse(sessionStorage.getItem('kasroon-book:'+state.studentName)||'[]');for(const id of ids)if(Number.isInteger(id)&&id>=0&&id<9)state.openedCards.add(id);if(coreStoriesDone()&&!state.completedTasks.has(3))markTaskComplete(3,{quietTour:true});}catch{}
  }
  function answer(correct,hint){
    if(page<0||page>8)return;
    const box=root().querySelector('.bk-answer');stopAllLearningAudio();
    const concepts=['terms','terms','equal','representation','representation','representation','equivalent','equivalent','unit'];
    FractionJourney.originalAnswer(concepts[page],'book:'+page,correct,hint);
    if(!correct){
      const hintKey='hint-'+page;
      const hasRecording=kasroonBookHints[hintKey]?.text===hint && Boolean(hint);
      box.textContent=(hint||CONCEPTS[page].text)+' أعد المحاولة، لا تستسلم، فأنت تستطيع!';
      if(hasRecording){
        const repeat=document.createElement('button');
        repeat.type='button';
        repeat.className='bk-primary';
        repeat.textContent='استمع إلى تلميح كسرون';
        repeat.addEventListener('click',()=>play(hintKey));
        box.append(' ',repeat);
      }
      if(!calm&&!access.manualAudio)play(hasRecording?hintKey:'retry');
      return;
    }
    const first=!state.openedCards.has(page);state.openedCards.add(page);
    try{sessionStorage.setItem('kasroon-book:'+state.studentName,JSON.stringify([...state.openedCards]));}catch{}
    if(coreStoriesDone()&&!state.completedTasks.has(3))markTaskComplete(3);
    FractionJourney.save();
    root().querySelector('.bk-nav').outerHTML=nav();
    box.innerHTML=mascot('bk-cheer')+'<strong>أحسنت'+(name()?' يا '+name():'')+'! '+(first?'أضفت غرزة إلى لوحة معرفتك.':'أتقنت هذه الحكاية.')+'</strong> '+(state.openedCards.size===9?'<button class="bk-primary" onclick="KasBook.turn(9)">شاهد لوحتك المكتملة</button>':'');
    playQuestionRecording(true);
  }
  function exportPage(){ return JourneyOffline.exportPage(); }
  function switchStep(next){stopAllLearningAudio();practice=next;redraw();if(next){BookScenes.beginChallenge();root()?.querySelector('.bk-challenge h3')?.focus();}else root()?.querySelector('#bk-heading')?.focus();}
  function snapshot(){return {page,reading,practice};}
  function resume(saved){
    if (!saved) return;
    if (saved.reading) openReading(true);
    else if (saved.page >= 0) {
      turn(saved.page);
      if (saved.practice && saved.page < 9) switchStep(true);
    }
  }
  return {snapshot,resume,applyRate(){player.playbackRate=access.rate;updatePlay();},switchStep,openReading,get isReading(){return reading;},exportPage,restore,render,open,turn,stop,leave,play,toggle,answer,instruction,arrive(){if(!access.manualAudio&&soundEnabled)play('intro');},skip(){stop();reveal(true);},replay(){play();},volume(n){volume=n/100;player.volume=volume;},effects(btn){effects=!effects;root()?.classList.toggle('bk-still',!effects);btn.setAttribute('aria-pressed',effects);btn.textContent='المؤثرات '+(effects?'مفعّلة':'متوقفة');},get effectsEnabled(){return effects;}};
})();
window.bookAnswer = KasBook.answer;

/* One continuous intro recording keeps the same voices and needs only one browser
   playback permission. This runs before the page's DOMContentLoaded initializer. */
(() => {
  const seenKey = 'fractions-welcome-sequence-heard-v2';
  const audioPath = 'audio/journey/welcome-sequence.mp3';
  const sectionStarts = [33.00263, 40.94385];
  const razanPath = 'audio/journey/razan-instructions.mp3';
  const startInstructions = typeof generatedNarrationClips !== 'undefined'
    && generatedNarrationClips.find(item => item.id === 'instruction-1');
  if (startInstructions) {
    startInstructions.text = 'اكتب اسمك، ثم استكشف الجزيرة أو افتح كتاب حكايات الكسور. يمكنك تعديل سهولة الاستخدام من أعلى الصفحة.';
    startInstructions.source = window.BOOK_FILES?.[razanPath] || razanPath;
  }
  const sectionLabels = ['١ / ٣ · رسالة الترحيب', '٢ / ٣ · تعليمات البداية', '٣ / ٣ · كسرون يعرّف بنفسه'];
  const enabledStores = () => [() => window.localStorage, () => window.sessionStorage];
  let heardThisPage = false;
  let retryArmed = false;
  function retryOnWelcomeTap(event) {
    if (!event.isTrusted ||
        !event.target.closest?.('#stageContainer [data-first-welcome-tap], #studentWelcomeName, .journey-welcome-title h2')) return;
    clearFirstWelcomeRetry();
    if (isFirstSiteVisit()) void startIntroSequence(true);
  }
  clearFirstWelcomeRetry = () => {
    if (!retryArmed) return;
    document.removeEventListener('click', retryOnWelcomeTap, true);
    retryArmed = false;
  };
  function armFirstWelcomeRetry() {
    if (retryArmed || !isFirstSiteVisit()) return;
    retryArmed = true;
    document.addEventListener('click', retryOnWelcomeTap, true);
  }
  function markHeard() {
    heardThisPage = true;
    for (const open of enabledStores()) {
      try { open().setItem(seenKey, '1'); break; } catch (_) {}
    }
  }
  function updateSection() {
    if (!introSequenceActive || introSequenceAudio.paused) return;
    const now = introSequenceAudio.currentTime;
    const step = now >= sectionStarts[1] ? 2 : now >= sectionStarts[0] ? 1 : 0;
    if (step === introSequenceStep) return;
    introSequenceStep = step;
    introSequenceStatus = sectionLabels[step];
    updateIntroSequenceControls();
    updateKasroonSpeakingAnimation();
  }
  introSequenceAudio.addEventListener('timeupdate', updateSection);
  isFirstSiteVisit = function () {
    if (heardThisPage) return false;
    for (const open of enabledStores()) {
      try { if (open().getItem(seenKey) === '1') return false; } catch (_) {}
    }
    return true;
  };
  startIntroSequence = async function (automatic = false) {
    clearFirstWelcomeRetry();
    if (automatic && (access.manualAudio || !soundEnabled || state.currentStage !== 1)) return;
    if (!soundEnabled) { showToast('فعّل الصوت أولًا'); return; }
    stopAllLearningAudio();
    introSequenceStep = 0;
    introSequenceActive = true;
    introSequenceStatus = sectionLabels[0];
    const request = ++introSequenceRequest;
    introSequenceAudio.src = window.BOOK_FILES?.[audioPath] || audioPath;
    introSequenceAudio.playbackRate = access.rate;
    const fail = blocked => {
      if (request !== introSequenceRequest || !introSequenceActive) return;
      introSequenceActive = false;
      introSequenceStep = -1;
      introSequenceStatus = blocked
        ? 'اضغط «تشغيل الترحيب» مرة واحدة، وبعدها بتشتغل التعليمات ثم كسرون لحالهم.'
        : 'تعذّر تشغيل جولة الترحيب. اضغط «تشغيل الترحيب» للمحاولة مجددًا.';
      updateIntroSequenceControls();
      updateKasroonSpeakingAnimation();
    };
    introSequenceAudio.onended = () => {
      if (request !== introSequenceRequest || !introSequenceActive) return;
      introSequenceActive = false;
      introSequenceStep = 3;
      kasroonGreeted = true;
      introSequenceStatus = 'انتهت جولة الترحيب. أهلًا بك في رحلة الكسور!';
      updateIntroSequenceControls();
      updateKasroonSpeakingAnimation();
    };
    introSequenceAudio.onerror = () => fail(false);
    updateIntroSequenceControls();
    try {
      await introSequenceAudio.play();
      if (request === introSequenceRequest && introSequenceActive) markHeard();
    } catch (error) {
      const blocked = error.name === 'NotAllowedError' &&
        request === introSequenceRequest && introSequenceActive;
      fail(blocked);
      if (blocked && automatic && state.currentStage === 1 && soundEnabled && !access.manualAudio)
        armFirstWelcomeRetry();
    }
  };
})();


/* A self-contained certificate, shared by the on-screen, print and PNG views. */
if (typeof certificateArtwork === 'function') certificateArtwork = function embroideredJourneyCertificate() {
  const raw = (state.certificateName ?? state.studentName).trim() || 'مستكشف الكسور';
  const ctx = document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = 'bold 118px Arial';
  const font = Math.min(118, Math.floor(118 * 1170 / Math.max(1, ctx?.measureText(raw).width || raw.length * 85)));
  const digits = n => n.toLocaleString('ar-EG');
  const cross = (x,y,c) => `<path d="M${x-4} ${y-4}l8 8m0-8l-8 8" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`;
  const motif = (x,y) => Array.from({length:9},(_,j)=>Array.from({length:9},(_,i)=>{
    const d=Math.abs(i-4)+Math.abs(j-4);
    return (d===4||d===2||d===0)?cross(x+i*11,y+j*11,d===2?'#846527':'#982b45'):'';
  }).join('')).join('');
  const stitch = Array.from({length:69},(_,i)=>cross(120+i*20,59,i%4===0?'#72845c':'#a95762')+cross(120+i*20,941,i%4===0?'#72845c':'#a95762')).join('');
  const metric = (x,label,value) => `<rect x="${x}" y="710" width="274" height="99" rx="22" fill="#f3f1e3" stroke="#dcd5bf"/><text x="${x+137}" y="750" font-size="29" font-weight="bold" direction="rtl">${label}</text><text x="${x+137}" y="789" font-size="27" direction="rtl">${value}</text>`;
  const mascot = document.querySelector('#kasroonButton image')?.getAttribute('href');
  const badge = mascot?.startsWith('data:image/')
    ? `<image href="${mascot}" x="741" y="96" width="118" height="130" preserveAspectRatio="xMidYMid meet"/>`
    : '<circle cx="800" cy="157" r="44" fill="#f2953e"/><path d="M798 113q18-25 42-14q-12 20-42 19" fill="#56794b"/><circle cx="785" cy="154" r="4" fill="#4f3123"/><circle cx="816" cy="154" r="4" fill="#4f3123"/><path d="M788 169q12 14 24 0" fill="none" stroke="#4f3123" stroke-width="4" stroke-linecap="round"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000" role="img" lang="ar" aria-labelledby="embroideredCertificateTitle">
    <title id="gradeFourCertificateTitle">شهادة مستكشف الكسور: ${escapeStudentText(raw)}</title>
    <defs><pattern id="embroideredNameThread" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#86263f"/><path d="M0 0l10 10m0-10L0 10" stroke="#ae4860" stroke-width="1.5"/></pattern></defs>
    <rect width="1600" height="1000" fill="#fffaf0"/>
    <rect x="34" y="34" width="1532" height="932" rx="34" fill="none" stroke="#842b42" stroke-width="5"/>
    <rect x="77" y="78" width="1446" height="844" rx="26" fill="#fffdf6" stroke="#d1b786" stroke-width="2"/>
    <g aria-hidden="true">${stitch}${motif(113,108)}${motif(1399,108)}${motif(113,799)}${motif(1399,799)}
    <path d="M751 174l-10 89 58-25 59 25-10-89Z" fill="#8c2e49"/>
    <circle cx="800" cy="159" r="82" fill="#f9e0a7" stroke="#a77530" stroke-width="6"/>
    <circle cx="800" cy="159" r="70" fill="#fff2cb" stroke="#c39451" stroke-width="2" stroke-dasharray="5 5"/>
    ${badge}</g>
    <g font-family="Arial,sans-serif" text-anchor="middle" fill="#2c4839">
      <text x="800" y="299" font-size="31" font-weight="bold" direction="rtl">كسور وجذور</text>
      <text x="800" y="380" font-size="69" font-weight="bold" fill="#69263a" direction="rtl">شهادة مستكشف الكسور</text>
      <text x="800" y="436" font-size="34" direction="rtl">يقدّم كسرون هذه الشهادة إلى</text>
      <text x="800" y="566" font-size="${font}" font-weight="bold" fill="url(#embroideredNameThread)" direction="rtl">${escapeStudentText(raw)}</text>
      <path d="M458 602h684" stroke="#ad754b" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 9"/>
      <text x="800" y="665" font-size="37" font-weight="bold" direction="rtl">تقديرًا لتعلّمك ومثابرتك في رحلة الكسور</text>
      ${metric(989,'مفاهيم أتقنتها',digits(FractionJourney.count))}
      ${metric(663,'ثابرت وتعلّمت','خطوة بخطوة')}
      ${metric(337,'أختام رحلتك',countProgress(JourneyProgress.summary(state.completedTasks).earnedSeals,JourneyProgress.seals.length))}
      <text x="800" y="856" font-size="27" direction="rtl">إعداد أ. أمل عبدالله العفيفي</text>
      <text x="800" y="892" font-size="25" direction="rtl">إشراف أ.د. مجدي سعيد عقل</text>
    </g>
  </svg>`;
};

/* Localize display, not the stored state, answer keys or audio transcripts used for lookup. */
(() => {
  const glyphs = '٠١٢٣٤٥٦٧٨٩';
  const digits = value => value.replace(/[0-9۰-۹]/g, ch => glyphs[ch.charCodeAt(0) - (ch <= '9' ? 48 : 1776)]);
  const n = '[0-9٠-٩۰-۹]+';
  const fraction = n + '[\/⁄]' + n;
  const number = n + '(?:[.٫]' + n + ')?';
  const term = '(?:' + fraction + '|' + number + ')';
  const math = new RegExp('(?<![0-9٠-٩۰-۹/.⁄])' + term + '(?:[ \\t]*[+=−–×÷<>≤≥-][ \\t]*' + term + ')*(?![0-9٠-٩۰-۹/⁄])', 'g');
  const pair = new RegExp('^(' + n + ')[\/⁄](' + n + ')$');
  const vulgar = {'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅕':'1/5','⅖':'2/5','⅗':'3/5','⅘':'4/5','⅙':'1/6','⅚':'5/6','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
  const labels = ['aria-label','aria-valuetext','title','alt','placeholder'];
  const omit = 'script,style,noscript,textarea,code,pre,[contenteditable="true"],[data-math-display]';
  const countOnly = '#starCountText,#progressCounter,#pageIndicator,#sceneCounter,#welcomePuzzleCount,.map-passport,.frac,.bks-fraction';
  const textName = /https?:\/\/|www\.|@/i;
  function localizeLabels(el) {
    for (const key of labels) {
      const old = el.getAttribute(key);
      if (!old || textName.test(old)) continue;
      const next = digits(old).replace(new RegExp('(' + n + ')[\/⁄](' + n + ')','g'),'$1 على $2');
      if(next !== old) el.setAttribute(key,next);
    }
  }
  function viewFraction(top,bottom) {
    const el=document.createElement('span');
    el.className='learning-stacked-fraction';
    el.setAttribute('role','img');
    el.setAttribute('aria-label',digits(top)+' على '+digits(bottom));
    for (const [className,value] of [['learning-numerator',top],['learning-readable-slash','/'],['learning-denominator',bottom]]) {
      const child=document.createElement('span');
      child.className=className;
      child.setAttribute('aria-hidden','true');
      child.textContent=digits(value);
      el.append(child);
    }
    return el;
  }
  function localizeText(node) {
    const old=node.data, parent=node.parentElement;
    if (!parent || !/[0-9٠-٩۰-۹½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(old) || textName.test(old)) return;
    if (parent.namespaceURI !== 'http://www.w3.org/1999/xhtml' || parent.closest(countOnly)) {
      const next=digits(old); if (next!==old) node.data=next;
      return;
    }
    const source=old.replace(/[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g,ch=>vulgar[ch]);
    let last=0, result=null;
    for (const m of source.matchAll(math)) {
      if (!m[0].includes('/') && !m[0].includes('⁄') && !/[+=−×÷]|[ \t][–-][ \t]/.test(m[0])) continue;
      result ||= document.createDocumentFragment();
      result.append(digits(source.slice(last,m.index)));
      const group=document.createElement('bdi');
      const subtract = /[−–-]/.test(m[0]) && (m[0].includes('/') || m[0].includes('⁄') || /−|[ \t][–-][ \t]/.test(m[0]));
      group.dir=subtract?'rtl':'ltr';
      group.className='learning-math-inline'+(subtract?' learning-subtraction':'');
      group.dataset.mathDisplay='';
      const tokens = new RegExp(subtract ? fraction + '|' + number + '|[+=−–×÷<>≤≥-]' : fraction + '|.', 'gu');
      for(const part of m[0].match(tokens) || []) {
        const p=part.match(pair);
        const content = p ? viewFraction(p[1],p[2]) : (/^[–-]$/.test(part) ? '−' : digits(part));
        if (!subtract || p) group.append(content);
        else {
          const token=document.createElement('bdi');
          token.dir='ltr';
          token.textContent=content;
          group.append(token);
        }
      }
      result.append(group);
      last=m.index+m[0].length;
    }
    if(result) { result.append(digits(source.slice(last))); node.replaceWith(result); }
    else { const next=digits(old); if(next!==old) node.data=next; }
  }
  function localize(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (!root.parentElement?.closest(omit)) localizeText(root);
      return;
    }
    if (root.nodeType!==Node.ELEMENT_NODE || root.closest(omit)) return;
    localizeLabels(root);
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
      acceptNode: node => node.nodeType===Node.ELEMENT_NODE && node.matches(omit) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const textNodes=[];
    for(let node=walk.nextNode();node;node=walk.nextNode()) {
      if(node.nodeType===Node.TEXT_NODE) textNodes.push(node);
      else localizeLabels(node);
    }
    textNodes.forEach(localizeText);
  }
  if(!document.getElementById('learning-number-style')) {
    const style=document.createElement('style');
    style.id='learning-number-style';
    style.textContent=`
      .learning-math-inline{unicode-bidi:isolate;display:inline-block;vertical-align:baseline;white-space:normal;max-width:100%}
      .learning-math-inline.learning-subtraction{display:inline-flex;flex-flow:row nowrap;align-items:center;direction:rtl;column-gap:.3em;vertical-align:middle;white-space:nowrap}
      .learning-stacked-fraction{display:inline-grid;grid-template-rows:auto auto;justify-items:stretch;min-inline-size:1.12em;text-align:center;vertical-align:-.48em;line-height:1.05;margin-inline:.11em;font-variant-numeric:tabular-nums;font-weight:inherit}
      .learning-stacked-fraction .learning-numerator{border-bottom:.095em solid currentColor;padding:0 .16em .08em}
      .learning-stacked-fraction .learning-denominator{padding:.08em .16em 0}
      .learning-stacked-fraction .learning-readable-slash{display:none}
      .frac[data-denominator] .num{border-bottom-style:solid}
    `;
    document.head.append(style);
  }
  const run=()=>{
    localize(document.body);
    new MutationObserver(records=>{
      const roots=new Set();
      for (const record of records) {
        if(record.type==='attributes') { if(!record.target.closest(omit)) localizeLabels(record.target); }
        else if(record.type==='characterData') roots.add(record.target);
        else for(const item of record.addedNodes) roots.add(item);
      }
      for(const root of roots) if(root.isConnected && ![...roots].some(other=>other!==root && other.contains(root))) localize(root);
    }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:labels});
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run,{once:true}); else run();
})();

/* Illustrated cutouts for the second listening story; keep its original frame/audio controller. */
(() => {
  if (typeof renderListeningStory !== 'function' || typeof storyChild !== 'function') return;
  const illustration = name => {
    const path = `book/listening/${name}.webp`;
    return window.BOOK_FILES?.[path] || path;
  };
  const flatChild = storyChild;
  storyChild = function(x,y,name,shirt,hair) {
    const character = name === 'زيد' ? 'zaid-listening' : name === 'خالد' ? 'khaled-listening' : null;
    if (state.listenTab !== 1 || !character) return flatChild(x,y,name,shirt,hair);
    return `<g transform="translate(${x} 218)">
      <g class="listening-head-sway story-${name === 'زيد' ? 'salma' : 'ahmad'}">
        <image href="${illustration(character)}" x="-55" y="-191" width="110" height="191" preserveAspectRatio="xMidYMax meet"/>
      </g>
      <text x="0" y="24" text-anchor="middle" font-family="Cairo,Arial" font-size="14" font-weight="800" fill="#802839">${name}</text>
    </g>`;
  };

  const baseScene = renderListeningStory;
  renderListeningStory = function() {
    const scene = baseScene();
    if (state.listenTab !== 1) return scene;
    const tray = '<rect x="241" y="103" width="158" height="110" rx="14" fill="#C5D5C3"/>';
    return scene.replace(tray, `<g aria-hidden="true">
      <rect x="233" y="94" width="174" height="118" rx="14" fill="#FBF7EC" stroke="#BDCCBB" stroke-width="2"/>
      ${Array.from({length:6},(_,i)=>`<rect x="${239+(i%3)*54}" y="${100+Math.floor(i/3)*53}" width="51" height="50" rx="7" fill="#E9DCC9" stroke="#D6C5AE" stroke-width="1"/>`).join('')}
    </g>`).replace(/<rect id="storyPiece([0-5])" class="story-chocolate-piece"[^>]*\/>/g, (_,i) =>
      `<g id="storyPiece${i}" class="story-chocolate-piece"><image href="${illustration('chocolate-piece')}" x="${239+(i%3)*54}" y="${100+Math.floor(i/3)*53}" width="51" height="50" preserveAspectRatio="xMidYMid meet"/></g>`);
  };
})();

/* The gift ends the story; the finished certificate is an optional passport document. */
(() => {
  const originalChallenge = renderStage9;
  renderStage9 = function() {
    const result = finishedFinalResult();
    if (!hasJourneyCertificate() || (!result?.passed && !state.quizSubmitted)) {
      return originalChallenge().replace('إنهاء وإصدار الشهادة 🏆','إنهاء التحدّي');
    }
    const gift = RootsGift.finale();
    return `<div class="space-y-5">
      ${result ? renderFinalReview(result) : ''}
      ${gift || '<div class="journey-finish-note"><h2>أكملت التحدّي النهائي!</h2><p>بتلاقي هدايا الجدة في «كنوز جذوري» داخل جواز رحلتك.</p><button type="button" onclick="openPassport()" class="px-4 py-2 rounded-xl border bg-white text-sm font-bold">جواز رحلتي</button></div>'}
      <div id="journeyFinalChoices" class="journey-finish-note space-y-2" aria-label="خيارات بعد الختام">
        <p>شهادتك محفوظة في جواز رحلتك.</p>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="openPassportCertificate()" class="px-4 py-2 rounded-xl border bg-white text-sm font-bold">فتح الشهادة في الجواز</button>
          <button type="button" onclick="resetQuiz()" class="px-4 py-2 rounded-xl border bg-white text-sm font-bold">محاولة جديدة</button>
        </div>
      </div>
    </div>`;
  };

  const originalPassport = renderPassport;
  renderPassport = function() {
    const pages = originalPassport();
    if (!hasJourneyCertificate()) return pages;
    return pages + `<details id="passportCertificate" class="welcome-options space-y-3">
      <summary>شهادة مستكشف الكسور</summary>
      <label class="block text-sm font-bold text-[#0F3D3E]">الاسم على الشهادة<input type="text" maxlength="40" value="${escapeStudentText(state.certificateName ?? state.studentName)}" oninput="updateCertificateName(this.value)" class="block w-full mt-2 p-3 border rounded-xl" placeholder="اكتب اسمك هنا..."></label>
      <article id="journeyCertificate" class="embroidered-certificate" aria-label="شهادة إنجاز">${certificateArtwork()}</article>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="saveJourneyCertificate()" class="px-4 py-2 border bg-white rounded-xl text-sm font-bold">حفظ الشهادة PNG</button>
        <button type="button" onclick="printJourneyCertificate()" class="px-4 py-2 border bg-white rounded-xl text-sm font-bold">طباعة أو حفظ PDF</button>
      </div>
    </details>`;
  };

  window.openPassportCertificate = function() {
    if (!hasJourneyCertificate()) return;
    stopAllLearningAudio();
    document.getElementById('passportContent').innerHTML = renderPassport();
    openModal('passportModal');
    const details = document.getElementById('passportCertificate');
    if (!details) return;
    details.open = true;
    requestAnimationFrame(() => {
      if (!details.isConnected || document.getElementById('passportModal').classList.contains('hidden')) return;
      details.scrollIntoView({block:'start',behavior:'instant'});
      details.querySelector('summary')?.focus({preventScroll:true});
    });
  };

  // Keep the certificate outside the modal's scroll box while the browser prints it.
  const printCertificate = printJourneyCertificate;
  printJourneyCertificate = function() {
    if (!hasJourneyCertificate() || document.body.classList.contains('printing-certificate')) return;
    const sheet = document.getElementById('journeyCertificate');
    if (!sheet) return;
    const marker = document.createComment('certificate position');
    sheet.before(marker);
    sheet.classList.add('journey-print-sheet');
    document.body.append(sheet);
    window.addEventListener('afterprint',() => {
      if (marker.isConnected) marker.replaceWith(sheet);
      else sheet.remove();
      sheet.classList.remove('journey-print-sheet');
    }, {once:true});
    printCertificate();
  };
  if (!document.getElementById('gift-first-styles')) {
    const style = document.createElement('style');
    style.id = 'gift-first-styles';
    style.textContent = `
      body > .journey-print-sheet{display:none;}
      #passportCertificate .embroidered-certificate, #passportCertificate .embroidered-certificate svg{min-width:0;width:100%;height:auto;}
      @media print {
        body.printing-certificate > :not(.journey-print-sheet){display:none!important;}
        body.printing-certificate > .journey-print-sheet{display:block!important;}
      }
    `;
    document.head.append(style);
  }

  // A single welcome from the grandmother, rather than a separate certificate celebration.
  celebrateGraduation = () => stopAllLearningAudio();
  RootsGift.arrive = function() {
    if (!hasJourneyCertificate()) return;
    FractionJourney.save();
    const gift = document.getElementById('rootsGiftFinale');
    if (!gift) return;
    gift.classList.add('rg-arrived');
    gift.querySelector('#rg-finale-title')?.focus({preventScroll:true});
    gift.scrollIntoView({block:'start',behavior:access.motion?'instant':'smooth'});
    if (soundEnabled && !access.manualAudio) gift.querySelector('[data-rg="voice:intro"]')?.click();
  };

  // Skipping the gift intro still leads somewhere now that the certificate is in the passport.
  document.addEventListener('click',event => {
    const skip = event.target.closest('#rootsGiftFinale .rg-intro [data-rg="skip"]');
    if (!skip) return;
    event.stopPropagation();
    RootsGift.stop();
    const choices = document.getElementById('journeyFinalChoices');
    choices?.scrollIntoView({block:'nearest',behavior:access.motion?'instant':'smooth'});
    choices?.querySelector('button')?.focus({preventScroll:true});
  }, true);
})();

/* Seals wait in a quiet queue. Only the learner opens the passport or follows the tree link. */
(() => {
  const artFor = level => level === 0 ? 'olive-seed' : level < 2 ? 'olive-sprout' : level < 4 ? 'olive-sapling' : 'olive-tree';
  const sizeFor = level => [.32,.48,.62,.72,.83,.91,1][Math.max(0,Math.min(6,level))];
  const asset = name => { const path = 'book/passport/' + name + '.webp'; return window.BOOK_FILES?.[path] || path; };
  const prefersStill = () => access.motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const evidenceLevel = () => Math.max(0,Math.min(6,FractionJourney.growth || 0));
  const levelBefore = new Map();
  const levelRevealed = new Map();
  const currentStudent = () => state.studentName.trim();
  const authorizedStudent = () => window.FractionJourney?.isCurrentName && FractionJourney.activeProfileName===currentStudent()?currentStudent():'';
  const relevant = job => Boolean(authorizedStudent() && job.student===authorizedStudent() &&
    state.completedTasks.has(job.id) && (job.id!==9 || hasJourneyCertificate()));
  const modal = () => document.getElementById('passportModal');
  const pending=[];
  let active=null, timer=0, displayedStudent='';
  const visibleJobs=()=>pending.filter(relevant);

  function rewardBadge(){
    let container=document.getElementById('sealRewardQueue');
    if(container)return container;
    const footer=document.getElementById('stagePagination');
    if(!footer)return null;
    container=document.createElement('aside');
    container.id='sealRewardQueue';
    container.className='seal-reward-queue';
    container.setAttribute('aria-label','أختام الجواز الجديدة');
    container.hidden=true;
    const count=document.createElement('strong');count.id='sealRewardQueueCount';
    const open=document.createElement('button');
    open.type='button';open.id='openQueuedSeals';open.textContent='عرض في جواز رحلتي';
    open.setAttribute('aria-describedby',count.id);
    open.setAttribute('aria-haspopup','dialog');
    open.addEventListener('click',()=>present());
    container.append(count,open);
    footer.before(container);
    return container;
  }
  function syncRewardBadge(){
    const banner=rewardBadge();if(!banner)return;
    const count=visibleJobs().length;
    banner.hidden=!count;
    const label=banner.querySelector('#sealRewardQueueCount');
    const message=count===1?'ختم جديد في جوازك':'الأختام الجديدة: '+String(count).replace(/\d/g,ch=>'٠١٢٣٤٥٦٧٨٩'[+ch]);
    if(count && label.textContent!==message)label.textContent=message;
    if(!count && label.textContent)label.textContent='';
  }
  function scrubPassport(){
    clearTimeout(timer);timer=0;
    const host=modal();
    if(host&&!host.classList.contains('hidden'))closeModal('passportModal');
    active=null;
    document.getElementById('passportContent')?.replaceChildren();
  }
  const originalChrome=updateChrome;
  updateChrome=function(...args){
    const result=originalChrome(...args), student=authorizedStudent();
    if(displayedStudent && displayedStudent!==student)scrubPassport();
    displayedStudent=student;
    syncRewardBadge();
    return result;
  };
  document.addEventListener('fraction-profile-lock',()=>{
    displayedStudent='';
    scrubPassport();
    syncRewardBadge();
  });

  function treeImages(from,to) {
    const first=artFor(from), next=artFor(to), change=first!==next;
    return `<div class="passport-olive-landscape" aria-hidden="true" data-olive-count="${from}" style="--olive-before:${sizeFor(from)};--olive-after:${sizeFor(to)}">
      ${change?`<img class="passport-olive-layer passport-olive-old" src="${asset(first)}" alt="">`:''}
      <img class="passport-olive-layer passport-olive-new${change?' passport-olive-reveal':''}" src="${asset(next)}" alt="">
    </div>`;
  }
  const originalPassport = renderPassport;
  renderPassport = function() {
    const markup=originalPassport(), level=evidenceLevel();
    const touring=active && relevant(active);
    const before=touring && !active.grown ? Math.min(Math.max(active.from,levelRevealed.get(active.student)||0),level) : level;
    levelBefore.set(currentStudent(),level);
    if(!touring)levelRevealed.set(currentStudent(),level);
    return markup.replace(/<figure class="fj-tree"><h3>شجرة جذوري<\/h3><p class="fj-caption">[^<]*<\/p><svg\b[\s\S]*?<\/svg><figcaption>/,
      `<figure class="fj-tree passport-olive-tree" id="passportAchievementTree" aria-labelledby="passportAchievementTitle">
        <h3 id="passportAchievementTitle" tabindex="-1">شجرة جذوري · شجرة الإنجاز</h3>
        <p class="fj-caption">تنمو زيتونتك مع أدلة الفهم والتحسّن. وتتابع الأختام إنجاز المحطات.</p>
        ${treeImages(before,level)}
        <p class="passport-olive-count">مرحلة النمو: ${countProgress(before,6)}</p>
        ${touring?`<button type="button" class="px-4 py-2 rounded-xl border bg-white text-sm font-bold" onclick="${active.id===9&&state.currentStage===9&&state.quizSubmitted?"closeModal('passportModal');visitFinalGift()":"closeModal('passportModal')"}">${active.id===9&&state.currentStage===9&&state.quizSubmitted?'تابع إلى هدية الجدة':'تابع رحلتك'}</button>`:''}
        <figcaption>تقدّمك في فهم الكسور: `);
  };

  const sheetOf = element => element.closest('#passportModal > div');
  function scrollInside(element,mode='instant') {
    const sheet=sheetOf(element);
    if (!sheet) return;
    const target=element.getBoundingClientRect(), panel=sheet.getBoundingClientRect();
    sheet.scrollTo({top:Math.max(0,sheet.scrollTop+target.top-panel.top-80),behavior:mode});
  }

  function grow(job) {
    if (active!==job || !relevant(job) || modal().classList.contains('hidden')) return;
    const tree=document.getElementById('passportAchievementTree');
    if (!tree) return;
    job.grown=true;
    levelRevealed.set(job.student,evidenceLevel());
    const art=tree.querySelector('.passport-olive-landscape');
    art?.classList.add('olive-grown');
    if(art)art.dataset.oliveCount=String(evidenceLevel());
    const counter=tree.querySelector('.passport-olive-count');
    if(counter)counter.textContent='مرحلة النمو: '+countProgress(evidenceLevel(),6);
  }
  function showTree(job) {
    if (active!==job || !relevant(job) || modal().classList.contains('hidden')) return;
    clearTimeout(timer);
    const tree=document.getElementById('passportAchievementTree');
    if (!tree) return;
    const still=prefersStill();
    scrollInside(tree,still?'instant':'smooth');
    tree.querySelector('h3')?.focus({preventScroll:true});
    timer=setTimeout(()=>{timer=0;grow(job);},still?0:530);
  }
  function present(preferredId) {
    if(document.querySelector('[role="dialog"]:not(.hidden):not(dialog):not(#passportModal),dialog[open]'))return false;
    const index=pending.findIndex(job=>relevant(job)&&(preferredId===undefined||job.id===preferredId));
    if(index<0)return false;
    clearTimeout(timer);timer=0;
    const job=pending[index];
    const host=modal(), content=document.getElementById('passportContent');
    if(!host || !content)return false;
    const alreadyOpen=!host.classList.contains('hidden');
    active=job;
    content.innerHTML=renderPassport();
    const order=JourneyProgress.seals.findIndex(seal=>seal.id===job.id);
    const stamp=content.querySelectorAll('.passport-grid .passport-stamp')[order];
    if (!stamp) { active=null;return false; }
    pending.splice(index,1);
    stamp.classList.add('passport-fresh-seal');
    const message=document.createElement('div');
    message.className='passport-new-seal-notice';
    message.id='passportNewSealNotice';
    message.tabIndex=-1;
    const title=document.createElement('p');
    title.textContent='انضاف ختم جديد لجوازك: '+JourneyProgress.seals[order].title;
    const jump=document.createElement('button');
    jump.type='button';jump.textContent='إلى شجرة جذوري';
    jump.addEventListener('click',()=>showTree(job));
    message.append(title,jump);
    if(visibleJobs().length){
      const next=document.createElement('button');
      next.type='button';next.textContent='شاهد الختم التالي';
      next.addEventListener('click',()=>present());
      message.append(next);
    }
    stamp.before(message);
    if(!alreadyOpen)openModal('passportModal');
    else improveSemantics(host);
    host.classList.add('seal-tour-open');
    syncRewardBadge();
    requestAnimationFrame(()=>{
      if(active!==job||!relevant(job)||host.classList.contains('hidden'))return;
      scrollInside(message);
      message.focus({preventScroll:true});
    });
    return true;
  }

  const originalComplete=markTaskComplete;
  markTaskComplete=function(id, options={}) {
    if(id===9 && !hasJourneyCertificate())return false;
    const fresh=Boolean(JourneyProgress.seal(id) && !state.completedTasks.has(id));
    const student=currentStudent(), from=levelBefore.get(student) ?? evidenceLevel();
    const result=originalComplete(id,{...options,keepPassportView:!modal()?.classList.contains('hidden')});
    if(fresh && state.completedTasks.has(id) && !options.quietTour){
      const job={id,from,grown:false,student};
      if(relevant(job)&&!pending.some(waiting=>waiting.id===id&&waiting.student===student))pending.push(job);
      syncRewardBadge();
    }
    return result;
  };
  window.openQueuedSealTour=()=>present();
  window.openFinalSealTour=function() {
    if(!hasJourneyCertificate())return;
    if(!present(9)&&!active&&!document.querySelector('[role="dialog"]:not(.hidden):not(dialog):not(#passportModal),dialog[open]'))openPassport();
  };
  const originalClose=closeModal;
  closeModal=function(id, ...args) {
    if (id==='passportModal' && active) {
      clearTimeout(timer);timer=0;
      active=null;
      modal().classList.remove('seal-tour-open');
    }
    syncRewardBadge();
    return originalClose(id,...args);
  };
  // Scrolling manually or touching the dialog cancels the automatic scroll, not the new stamp.
  for (const event of ['wheel','touchstart']) {
    modal().addEventListener(event,e=>{
      if(active && timer && !e.target.closest('#passportNewSealNotice button')){
        clearTimeout(timer);timer=0;
        grow(active);
      }
    },{passive:true});
  }

  const style=document.createElement('style');
  style.textContent=`
    .seal-reward-queue[hidden]{display:none!important}
    .seal-reward-queue{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.25rem .65rem;border:1px solid #d4bd8b;border-radius:.75rem;padding:.2rem .6rem;background:#fffaed;color:#39321e;font-size:.84rem}
    .seal-reward-queue button{min-height:44px;padding:.32rem .4rem;font-weight:700;text-decoration:underline;text-underline-offset:.16em;color:#433c19}
    .seal-reward-queue button:focus-visible{outline:2px solid #0f3d3e;outline-offset:2px;border-radius:.35rem}
    #passportModal.seal-tour-open > div > div:first-child{position:sticky;top:-1.25rem;z-index:2;background:#fffdf4;margin-top:-.45rem;padding-block:.45rem;border-bottom:1px solid #e6d4b5}
    .passport-new-seal-notice{grid-column:1/-1;border:2px solid #a97b36;border-radius:.8rem;background:#fff4d8;color:#483321;padding:.7rem .9rem;font-weight:800}
    .passport-new-seal-notice button{font-size:.82rem;text-decoration:underline;min-height:44px;margin-inline-end:.55rem}
    #passportModal .passport-stamp.passport-fresh-seal{outline:2px solid #a97b36;outline-offset:2px}
    .passport-olive-tree{border:1px solid #dccba7;border-radius:1rem;padding:.7rem .55rem;background:#fffcf0}
    .passport-olive-landscape{position:relative;overflow:hidden;isolation:isolate;width:min(100%,23rem);aspect-ratio:4/3;margin:.5rem auto;border-radius:.85rem;background:radial-gradient(ellipse at 51% 38%,#fbf2d5,#f6e5c4 54%,#e8d7ad 100%);border:1px solid #ddcaa0}
    .passport-olive-landscape::after{content:"";position:absolute;bottom:4%;left:20%;right:20%;height:9%;z-index:-1;border-radius:50%;background:#917a52;filter:blur(13px);opacity:.12}
    #passportModal .passport-olive-landscape .passport-olive-layer{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center 90%;margin:0;padding:.35rem .65rem .65rem;transform-origin:center 90%;transition:transform 1s cubic-bezier(.18,.7,.28,1),opacity .65s ease}
    .passport-olive-old{transform:scale(var(--olive-before))}
    .passport-olive-new{transform:scale(var(--olive-before))}
    .passport-olive-reveal{opacity:0}
    .olive-grown .passport-olive-old{opacity:0;transform:scale(var(--olive-after))}
    .olive-grown .passport-olive-new{opacity:1;transform:scale(var(--olive-after))}
    .passport-olive-count{font-weight:800;color:#345733;margin-block:.5rem}
    body.reduce-motion #passportModal .passport-olive-layer{transition:none}
    @media(prefers-reduced-motion:reduce){#passportModal .passport-olive-layer{transition:none}}
  `;
  document.head.append(style);
  syncRewardBadge();
})();
