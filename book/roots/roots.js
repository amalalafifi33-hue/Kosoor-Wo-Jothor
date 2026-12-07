/* Finale extension: keeps quiz/certificate, station stamps and the rest of the journey independent. */
window.RootsGift = (() => {
  const items=window.RootsGiftData, storageKey='fractions-roots-treasures-v1';
  const byId=id=>items.find(x=>x.id===id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset=file=>window.BOOK_FILES?.[file]||file;
  const shop={
    key:['افتح القفل','ادفع الباب','فُتح باب الذكريات.'],
    olive:['ازرع الشتلة','اسقِ الشتلة','ظهرت أوراق زيتون جديدة.'],
    orange:['اقطف البرتقالة','اعثر على يافا','يافا مدينة ساحلية على البحر المتوسّط.'],
    soap:['أضف زيت الزيتون','صُبّ المزيج','قطّع القالب','هكذا يظهر الصابون بعد تقطيعه.'],
    tatreez:['ابدأ الغرزة','أكمل خطّها الثاني','تقاطعت الخيطان، فاكتملت الغرزة.'],
    dome:['ضع القبة الذهبية','أضئ ألوان الزخرفة','ظهر مجسّم قبّة الصخرة.'],
    ceramic:['شكّل الطين','زيّن الخزف','أصبح الطبق جاهزًا للعرض.'],
    wheat:['ازرع حبّة','احصد السنبلة','كبر القمح وصار جاهزًا للحصاد.'],
    keffiyeh:['ابدأ خطّ النسيج','أكمل الزخرفة','اكتمل نمط الكوفية.'],
    boat:['ادفع القارب إلى الماء','ألقِ الشبكة','طفا القارب وبقيت الشبكة في الماء.']
  };
  const farewell='يا حبايب القلب، تعلّمنا اليوم أن الأجزاء الصغيرة تصنع شيئًا كاملًا، وأن حكاياتنا الصغيرة تصنع ذاكرة وطننا الكبير. لا تنسوا أن لكم في فلسطين حكاية.';
  const fullTree='كما تنمو شجرة الزيتون بجذورها الراسخة في الأرض، تنمو معرفتك بوطنك مع كل حكاية تحفظها في قلبك.';
  const opening='يا فرحة قلبي! واليوم أهديك كنزًا من جذورنا. لكل هدية حكاية من حكايات وطننا. افتح هديتك، واحفظ حكايتها في قلبك، واحكها لمن تحب.';
  const praise='بارك الله فيك! أصبحت هذه الحكاية الآن جزءًا من ذاكرتك وجذورك.';
  const art=id=>window.RootsGiftArt.icon(id);
  const giftPhotos={
    key:['key-story-key.webp','مفتاح قديم فوق قماش فلسطيني مطرّز'],
    olive:['gift-olive.webp','غصن زيتون بأوراق فضية وحبّات خضراء وبنفسجية'],
    orange:['gift-orange.webp','برتقال يافا، ومنه نصف برتقالة يُظهر اللبّ'],
    soap:['gift-soap.webp','قطع صابون نابلسي بجانب غصن زيتون'],
    tatreez:['gift-tatreez.webp','غرز تطريز فلسطيني حمراء على قماش داخل طارة خشبية'],
    dome:['gift-dome.webp','رسم واقعي لِقبّة الصخرة الذهبية وجدرانها الزرقاء في القدس'],
    ceramic:['gift-ceramic.webp','طبق خزفي مزخرف بنقوش نباتية زرقاء'],
    wheat:['gift-wheat.webp','حزمة سنابل قمح ذهبية'],
    keffiyeh:['gift-keffiyeh.webp','كوفية فلسطينية بيضاء وسوداء مزخرفة وذات أهداب'],
    boat:['gift-boat.webp','قارب صيد خشبي وشبكة قرب شاطئ البحر']
  };
  function giftPhoto(id, thumbnail=false){
    const photo=giftPhotos[id];
    if(!photo)return art(id);
    const [file,description]=photo;
    return '<img class="rg-gift-photo'+(thumbnail?' rg-gift-thumb':'')+'" src="'+esc(asset('book/roots/'+file))+'" alt="'+esc(thumbnail?'':description)+'" width="'+(id==='key'?780:480)+'" height="'+(id==='key'?520:320)+'" decoding="async" loading="lazy">';
  }
  const giftModel=id=>'<div class="rg-model rg-model--photo">'+giftPhoto(id)+'</div>';
  let data={gifts:[],learned:[]}, activeId=null, live={page:'box',step:0}, archive={page:'story',step:0}, viewing=null, timer=0, raf=0, audioKey=null, forceStop=false;
  let voice=new Audio(), music=new Audio(), resumeAfterPraise=false;
  voice.preload='none'; music.preload='none'; music.volume=.16; music.loop=true;
  function load(){try { const saved=JSON.parse(localStorage.getItem(storageKey)); for (const k of ['gifts','learned']) if(Array.isArray(saved?.[k])) data[k]=[...new Set(saved[k].filter(byId))]; data.learned=data.learned.filter(id=>data.gifts.includes(id)); }catch(_){}}
  load();
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(data));}catch(_){}}
  const reduce=()=>access.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originals={olive:0,soap:2};
  const voices=()=>({...window.RootsGiftVoices,...Object.fromEntries(Object.entries(originals).map(([id,index])=>['review-'+id,{path:'audio/hotspot-'+index+'.mp3',mouth:window.ISLAND_MOUTHS?.[index],offset:1.8}]))});
  function review(x){
    const index=originals[x.id];if(index===undefined)return '';
    return '<div class="rg-extra-review"><button type="button" class="rg-small" data-rg="voice:review-'+x.id+'">🔊 مراجعة الكسور بصوت الجدة</button><details><summary>نص تسجيل المراجعة من جزيرة الكسور</summary>'+esc(HOTSPOTS[index].speech)+'</details></div>';
  }
  function voiceButton(key,text='🔊 استماع للجدة'){return voices()[key]?'<button type="button" class="rg-small" data-rg="voice:'+key+'">'+text+'</button>':'';}
  function musicButton(){return '<button type="button" class="rg-small" data-rg="music" aria-pressed="'+!music.paused+'">♫ الموسيقى</button>';}
  function portrait(){return '<div class="rg-portrait" role="img" aria-label="الجدة الفلسطينية بعكازها">'+IslandGuide.giftPortrait()+'</div>';}
  function box(){return '<span class="rg-chest" aria-hidden="true"><span class="rg-chest-lid"></span><span class="rg-chest-front"><span>✥ ◇ ✥ ◇ ✥</span><i></i></span></span>';}
  const button=(action,text,extra='')=>'<button type="button" class="rg-button '+extra+'" data-rg="'+action+'">'+text+'</button>';
  function tree(){
    const n=data.learned.length;
    let branches='',leaves='',fruit='';
    for(let i=0;i<10;i++){
      if(i>=n)break;
      const sign=i%2===0?1:-1,r=Math.floor(i/2),x=128+sign*(37+r*7), y=108-r*13;
      branches+='<path d="M128 '+(153-r*12)+' Q'+(x-sign*12)+' '+(y+17)+' '+x+' '+y+'" fill="none" stroke="#786043" stroke-width="4" stroke-linecap="round"/>';
      leaves+='<g fill="'+(i%3?'#748448':'#567539')+'"><ellipse cx="'+(x+sign*10)+'" cy="'+(y-4)+'" rx="13" ry="5" transform="rotate('+(-sign*29)+' '+x+' '+y+')"/><ellipse cx="'+(x-sign*7)+'" cy="'+(y-8)+'" rx="10" ry="4" transform="rotate('+(sign*35)+' '+x+' '+y+')"/></g>';
      if(n===items.length && i%2===0)fruit+='<circle cx="'+x+'" cy="'+(y+6)+'" r="4" fill="#332a42"/>';
    }
    return '<svg class="rg-tree" viewBox="0 0 256 191" aria-hidden="true"><ellipse cx="128" cy="176" rx="57" ry="8" fill="#d5c69c"/>'+branches+'<path d="M121 174Q131 142 127 '+(n?52:134)+'Q143 143 136 174Z" fill="#806143"/><path d="M128 144Q119 126 107 126Q108 139 128 144M128 141Q138 124 150 128Q148 140 128 141" fill="#71834d"/>'+leaves+fruit+'</svg>';
  }
  function collection(){
    const n=data.gifts.length, learned=data.learned.length;
    return '<section class="rg-collection" dir="rtl"><header><p class="rg-kicker">صندوق الذكريات</p><h3>كنوز جذوري</h3><p>'+toArabic(n)+' من '+toArabic(items.length)+' كنوز · '+toArabic(learned)+' حكاية مكتشفة</p></header><div class="rg-collection-layout"><div><div class="rg-items">'+items.map(x=>data.gifts.includes(x.id)?
      '<button type="button" data-rg="archive:'+x.id+'" class="rg-shelf-item" aria-label="'+esc(x.title)+'، افتح الحكاية">'+giftPhoto(x.id,true)+'<span>'+esc(x.title)+'</span></button>':
      '<div class="rg-shelf-item rg-locked" data-rg-locked="'+esc(x.id)+'"><span class="rg-locked-art" aria-hidden="true">'+art(x.id)+
        '<svg class="rg-lock-mark" viewBox="0 0 20 20" focusable="false" aria-hidden="true"><path d="M7 9V6a3 3 0 0 1 6 0v3M10 12v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="5" y="9" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span>'+
        '<span>'+esc(x.title)+'<span class="rg-lock-status">، لم تُفتح بعد</span></span></div>').join('')+'</div>'+(n?'':'<p>أكمل التحدي النهائي لتفتح هديتك الأولى.</p>')+'</div>'+
      '<div class="rg-treecard">'+tree()+'<strong>شجرة حكايات التراث</strong><p>'+(learned===items.length?fullTree:'مع كل حكاية تكتشفها، ينمو غصن جديد.')+'</p>'+voiceButton(learned===items.length?'tree':'')+'</div></div></section>';
  }
  const toArabic=n=>String(n).replace(/\d/g,x=>'٠١٢٣٤٥٦٧٨٩'[+x]);
  function heading(name){return '<p class="rg-kicker">لكل هدية حكاية</p><h2 id="rg-finale-title" tabindex="-1">هدية من جذورنا</h2><p class="rg-invite">'+(name?'<strong>'+esc(name)+'،</strong> ':'')+'الجدة جابت لك هدية!</p>';}
  function finale(){
    if(!activeId)return '';
    const student=state.studentName.trim();
    return '<section id="rootsGiftFinale" class="rg-finale" aria-labelledby="rg-finale-title" dir="rtl">'+heading(student)+'<div data-rg-main>'+panel(byId(activeId),live,false)+'</div></section>';
  }
  let keyHouseSerial=0;
  function keyHouseScene(step,done){
    const scope='rgKeyHouse'+(++keyHouseSerial);
    const left='M580 630V324C580 255 625 207 694 203V630Z';
    const right='M694 203C759 204 809 251 811 320V630H694Z';
    const door='M580 630V324C580 254 627 203 694 203C759 203 809 251 811 320V630Z';
    const picture='<image href="'+esc(asset('book/roots/key-house.webp'))+'" width="1080" height="720"/>';
    const label=done?'باب البيت الفلسطيني مفتوح':step?'باب البيت الفلسطيني بعد فتح القفل':'باب خشبي مقفل في بيت فلسطيني قديم';
    const openDoor=done?
      '<path d="'+door+'" fill="url(#'+scope+'Light)"/>'+
      '<g class="rg-key-house-leaf rg-key-house-left"><g clip-path="url(#'+scope+'Left)">'+picture+'</g></g>'+
      '<g class="rg-key-house-leaf rg-key-house-right"><g clip-path="url(#'+scope+'Right)">'+picture+'</g></g>':
      '<g class="rg-key-house-lock" transform="translate(695 448)"><path d="M-13 -1v-10a13 13 0 0 1 26 0v10" fill="none" stroke="#ffe5a2" stroke-width="5" stroke-linecap="round"/><rect x="-21" y="-1" width="42" height="32" rx="6" fill="#754125" stroke="#ffe5a2" stroke-width="4"/><path d="M0 10v10" stroke="#ffe5a2" stroke-width="5" stroke-linecap="round"/></g>';
    return '<svg class="rg-key-house-art" viewBox="0 0 1080 720" role="img" aria-label="'+label+'"><defs>'+
      '<clipPath id="'+scope+'Left"><path d="'+left+'"/></clipPath>'+
      '<clipPath id="'+scope+'Right"><path d="'+right+'"/></clipPath>'+
      '<radialGradient id="'+scope+'Light" cx=".55" cy=".68" r=".70"><stop stop-color="#ffe9af"/><stop offset=".52" stop-color="#ca8850"/><stop offset="1" stop-color="#4d261b"/></radialGradient>'+
      '</defs>'+picture+openDoor+'</svg>';
  }
  let scenePaintSerial=0;
  const scenePaint={
    '#957450':['#c8a077','#694931'],'#78954c':['#adbd72','#456334'],
    '#ef8c29':['#ffc154','#bc4d17'],'#e7d4a2':['#fae8b8','#b38353'],
    '#6f4b39':['#b48260','#4c2e25'],'#d9a03b':['#ffdb74','#a76320'],
    '#e5bf7b':['#f6dca4','#b77840'],'#efdbab':['#fff4d2','#c2a273'],
    '#d2a43d':['#ffda72','#9b6818'],'#476c82':['#6b9eac','#2e475f'],
    '#ecd6ac':['#fff3cf','#b9966c'],'#d6a952':['#f7d67a','#ad743a'],
    '#f9f3e1':['#fffdf0','#d4c1a5'],'#88b8ba':['#afd3cc','#548f96'],
    '#98653f':['#bf9160','#6a412d'],'#382625':['#68443b','#22191b']
  };
  function texturedScene(svg){
    const ns='rgScenePaint'+(++scenePaintSerial);
    const fills=new Map();
    const drawing=svg.replace(/fill="(#[a-f0-9]{6})"/g,(match,color)=>{
      if(!Object.hasOwn(scenePaint,color))return match;
      if(!fills.has(color))fills.set(color,ns+'-'+fills.size);
      return 'fill="url(#'+fills.get(color)+')"';
    });
    const gradients=[...fills].map(([color,id])=>{
      const [highlight,shadow]=scenePaint[color];
      return '<linearGradient id="'+id+'" x1="0%" y1="0%" x2="85%" y2="100%"><stop stop-color="'+highlight+'"/><stop offset=".5" stop-color="'+color+'"/><stop offset="1" stop-color="'+shadow+'"/></linearGradient>';
    }).join('');
    return drawing.replace('aria-hidden="true">','aria-hidden="true"><defs>'+gradients+'</defs>');
  }
  function visual(id,step,max){
    const done=step>=max, cls='rg-scene rg-scene--'+id+' rg-step-'+step+(done?' rg-scene-done':'');
    const pictures={
      key:id==='key'?keyHouseScene(step,done):'',
      olive:'<svg viewBox="0 0 260 140" aria-hidden="true"><ellipse cx="130" cy="122" rx="61" ry="11" fill="#957450"/><g class="rg-sprout"><path d="M131 119q-8-31 0-61" stroke="#536333" stroke-width="5" fill="none"/><path d="M130 82q-30 6-37-19 31 0 37 19m0 14q28 0 34-20-29 1-34 20m1-31q6-27 28-27-4 21-28 27" fill="#78954c"/></g></svg>',
      orange:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M177 33 158 42 153 55 145 71 143 89 132 109 117 98 109 90 122 74 132 55 143 41 161 20Z" fill="#e7d4a2" stroke="#a78354"/><path d="M104 84q2-33 22-53" stroke="#78a6a6" fill="none" stroke-width="4"/><circle class="rg-jaffa" cx="134" cy="58" r="5" fill="#a23e38"/><path class="rg-fruit" d="M53 53q20-28 39-12" fill="none" stroke="#718048" stroke-width="7"/><circle class="rg-fruit" cx="71" cy="70" r="15" fill="#ef8c29"/></svg>',
      soap:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M69 84h122l-12 33H82Z" fill="#6f4b39"/><path class="rg-ingredient" d="M125 18q-17 24-17 31a17 17 0 0034 0q0-8-17-31Z" fill="#d9a03b"/><path class="rg-mix" d="M73 85h114l-6 10H79Z" fill="#e5bf7b"/><g class="rg-cubes" fill="#efdbab" stroke="#a58c53" stroke-width="2"><rect x="90" y="72" width="26" height="24" rx="2"/><rect x="117" y="72" width="26" height="24" rx="2"/><rect x="144" y="72" width="26" height="24" rx="2"/></g></svg>',
      dome:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M87 78h86l16 11-10 32H82l-12-32Z" fill="#476c82"/><path d="M88 96h84M91 109h78" stroke="#d8be82" stroke-width="3"/><path class="rg-ingredient" d="M94 79q5-23 36-46 31 23 36 46Z" fill="#d2a43d" stroke="#8c6633" stroke-width="2"/><g class="rg-cubes" fill="#f8df99"><path d="m104 104 8-5 8 5-8 5zm18 0 8-5 8 5-8 5zm18 0 8-5 8 5-8 5Z"/></g></svg>',
      ceramic:'<svg viewBox="0 0 260 140" aria-hidden="true"><ellipse cx="130" cy="96" rx="71" ry="18" fill="#dfc398"/><ellipse class="rg-ingredient" cx="130" cy="77" rx="55" ry="36" fill="#ecd6ac" stroke="#80624a" stroke-width="3"/><g class="rg-cubes" fill="none" stroke="#3a7091" stroke-width="4"><ellipse cx="130" cy="77" rx="46" ry="29"/><path d="M104 79Q129 49 156 79Q129 108 104 79M129 59Q151 77 130 96Q110 79 129 59"/></g></svg>',
      wheat:'<svg viewBox="0 0 260 140" aria-hidden="true"><ellipse cx="130" cy="122" rx="73" ry="10" fill="#ac8953"/><path class="rg-ingredient" d="M132 121Q119 85 130 60" fill="none" stroke="#a88340" stroke-width="4"/><g class="rg-cubes" fill="#d6a952"><path d="M130 71Q111 69 110 54Q123 53 130 71Zm0-12Q139 43 153 43Q150 55 130 59Zm-1-6Q116 45 124 33Q136 42 129 53Z"/><ellipse cx="154" cy="116" rx="6" ry="3"/><ellipse cx="168" cy="118" rx="6" ry="3"/></g></svg>',
      keffiyeh:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M72 37h117l-16 80H85Z" fill="#f9f3e1" stroke="#6c6257" stroke-width="2"/><path class="rg-linea" d="M79 56l98 48M78 70l88 44m-66-75 79 39m-54-40 57 28" stroke="#453e37" stroke-width="3"/><path class="rg-lineb" d="m84 102 86-62m-69 73 81-55M79 82l55-43m-31 1L77 61" stroke="#453e37" stroke-width="3"/></svg>',
      boat:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M22 99q17-11 36 0t36 0t36 0t36 0t36 0t36 0v33H22Z" fill="#88b8ba"/><g class="rg-ingredient"><path d="M81 91h98l-24 21H105Z" fill="#98653f" stroke="#553b2c" stroke-width="2"/><path d="M129 91V52l37 26h-37" fill="#faf0d8" stroke="#644c3c" stroke-width="2"/></g><path class="rg-cubes" d="M160 89q36 10 43 28m-24-9 20-4m-14 9 15-3m-10 7 16-3" fill="none" stroke="#665c4d" stroke-width="2"/></svg>',
      tatreez:'<svg viewBox="0 0 260 140" aria-hidden="true"><rect x="77" y="25" width="106" height="92" rx="12" fill="#382625" stroke="#977155" stroke-width="4"/><path d="M104 54h52m-52 18h52m-52 18h52m-44-44v54m18-54v54m18-54v54" stroke="#bfa284" opacity=".45"/><path class="rg-linea" d="M110 50l40 43" stroke="#f26761" stroke-width="5"/><path class="rg-lineb" d="M150 50l-40 43" stroke="#f26761" stroke-width="5"/></svg>'
    };
    const illustrated=id!=='key'&&Object.hasOwn(pictures,id);
    const backdrop=illustrated?'<img class="rg-scene-backdrop" src="'+esc(asset('book/roots/scene-'+id+'.webp'))+'" alt="" aria-hidden="true" width="480" height="320" decoding="async">':'';
    return '<div class="'+cls+(illustrated?' rg-scene--illustrated':'')+'" data-rg-scene data-label="'+esc(id==='orange'&&done?'يافا':'')+'">'+backdrop+(illustrated?texturedScene(pictures[id]):pictures[id]||'<div class="rg-scene-art">'+art(id)+'</div>')+'</div>';
  }
  function sourceLink(x){ return [x.source,x.extra].filter(pair=>pair?.[1]).map(pair=>'<a class="rg-source" rel="noopener noreferrer" target="_blank" href="'+esc(pair[1])+'">'+esc(pair[0])+' ↗</a>').join('');}
  function panel(x,s,fromArchive){
    const isBox=s.page==='box', last=s.page==='end', count=shop[x.id].length-1, title=isBox?'صندوق الجدة':last?'حكاية بتضلّ بالقلب':x.title;
    const unlocked=s.step>=count;
    let controls='';
    const latestKey=isBox?'intro':last?'outro':s.page==='quiz'?'q-'+x.id:x.id;
    if(isBox){
      controls='<p class="rg-story">'+opening+'</p><div class="rg-meta">'+voiceButton('intro')+musicButton()+'</div><button type="button" class="rg-open" data-rg="open">'+box()+'<strong>افتح الهدية</strong></button><button type="button" class="rg-text-button" data-rg="skip">تخطَّ المشهد</button>';
    }else if(last){
      controls='<p class="rg-story">'+(data.learned.length===items.length?fullTree+' ':'')+farewell+'</p><div class="rg-meta">'+voiceButton('outro')+voiceButton('tree','🔊 حكاية الشجرة')+'</div><p class="rg-motto">تدرّبتُ على الكسور وحملتُ في قلبي الجذور</p><p class="rg-tag">نتعلّم الكسور… ونحفظ الجذور</p>'+button('card','طباعة أو حفظ بطاقة الهدية')+(fromArchive?'':button('passport','كنوز جذوري','rg-secondary'));
    }else{
      controls='<div class="rg-reveal rg-reveal--'+s.page+'">'+giftModel(x.id)+'</div><p class="rg-story">'+esc(x.story)+'</p><div class="rg-meta">'+voiceButton(latestKey)+(s.page==='quiz'?voiceButton(x.id,'↺ إعادة الحكاية'):'')+sourceLink(x)+'</div>'+review(x);
      if(s.page==='story'){
        controls+=visual(x.id,s.step,count)+(unlocked?'<p class="rg-step-hint">'+esc(shop[x.id][count])+'</p>'+button('quiz','جاهز لسؤال الجدة'):(button('step',shop[x.id][s.step])+'<button type="button" class="rg-text-button" data-rg="quiz">انتقل للسؤال</button>'));
      }else{
        controls+='<section class="rg-question"><h4>'+esc(x.question)+'</h4><div class="rg-options">'+x.options.map((opt,i)=>button('answer:'+i,esc(opt),'rg-secondary')).join('')+'</div>'+
          (s.feedback?'<p role="status" class="rg-response">'+esc(s.feedback)+'</p>':'')+'</section>';
      }
    }
    return '<div class="rg-layout '+(isBox?'rg-intro':'')+'">'+portrait()+'<div class="rg-content"><h3 tabindex="-1" data-rg-focus>'+esc(title)+'</h3>'+controls+((!isBox&& !last)?'<button type="button" class="rg-text-button" data-rg="skip">تخطَّ المشهد</button>':'')+((audioKey||!music.paused)?'<button type="button" class="rg-text-button" data-rg="stop">إيقاف الصوت</button>':'')+'</div></div>';
  }
  function dialog(){
    let el=document.getElementById('rg-story-dialog');
    if(!el){el=document.createElement('dialog');el.id='rg-story-dialog';el.className='rg-dialog';el.dir='rtl';el.setAttribute('aria-labelledby','rg-dialog-label');
      el.addEventListener('close',()=>{const id=viewing;viewing=null;stop();const passport=document.getElementById('passportModal');if(passport&&!passport.classList.contains('hidden')){document.getElementById('passportContent').innerHTML=renderPassport(); passport.querySelector('[data-rg="archive:'+id+'"]')?.focus({preventScroll:true});}});document.body.append(el);}
    return el;
  }
  const getScene=()=>viewing?{id:viewing,s:archive,root:document.querySelector('#rg-story-dialog [data-rg-main]'),isArchive:true}:{id:activeId,s:live,root:document.querySelector('#rootsGiftFinale [data-rg-main]'),isArchive:false};
  function refresh(focus=true){FractionJourney.save();const {id,s,root,isArchive}=getScene();if(!id||!root)return;root.innerHTML=panel(byId(id),s,isArchive);if(focus)root.querySelector('[data-rg-focus]')?.focus({preventScroll:true});}
  function motion(){ cancelAnimationFrame(raf); const e=document.querySelector(viewing?'#rg-story-dialog .rg-portrait':'#rootsGiftFinale .rg-portrait'); if(e)IslandGuide.giftMouth(e,'',0); }
  function stop(){resumeAfterPraise=false;voice.pause();music.pause();voice.currentTime=0;audioKey=null;motion();document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','false'));document.querySelectorAll('[data-rg="stop"]').forEach(e=>e.hidden=true);}
  function animate(){
    const {root}=getScene(); const e=root?.querySelector('.rg-portrait'); if(!e||!audioKey||voice.paused||voice.ended||reduce()){motion();return;}
    IslandGuide.giftMouth(e,voices()[audioKey]?.mouth||'',voice.currentTime+(voices()[audioKey]?.offset||0));
    raf=requestAnimationFrame(animate);
  }
  voice.addEventListener('ended',()=>{const resume=resumeAfterPraise;resumeAfterPraise=false;audioKey=null;motion();if(resume&&getScene().root&&access.music&&soundEnabled)toggleMusic(true);if(music.paused)document.querySelectorAll('[data-rg="stop"]').forEach(e=>e.hidden=true);});
  function speak(key,manual=false,fromReward=false){
    if(!fromReward)resumeAfterPraise=false;
    if(!voices()[key]||!soundEnabled||(!manual&&(access.manualAudio||forceStop)))return;
    stopKasroonVoice(); voice.pause(); motion(); voice.src=asset(voices()[key].path||'book/roots/'+voices()[key].file);audioKey=key;voice.playbackRate=access.rate;
    const root=getScene().root;
    let control=root?.querySelector('[data-rg="stop"]');
    if(root&&!control){root.querySelector('.rg-content').insertAdjacentHTML('beforeend','<button type="button" class="rg-text-button" data-rg="stop">إيقاف الصوت</button>');control=root.querySelector('[data-rg="stop"]');}
    if(control)control.hidden=false;
    voice.play().then(()=>animate()).catch(()=>{audioKey=null;motion();if(control)control.hidden=true;});
  }
  function toggleMusic(force=false){
    if(!force&&resumeAfterPraise){resumeAfterPraise=false;return;}
    if(!access.music){if(!force)showToast('يمكنك تشغيل الموسيقى من رحلتي بطريقتي.');return;}
    if(!soundEnabled){showToast('فعّل الصوت من أدوات الرحلة أولًا.');return;}
    if(!music.paused){if(force)return;music.pause();document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','false'));return;}
    if(!music.getAttribute('src'))music.src=asset('book/roots/theme.mp3');
    music.play().then(()=>document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','true'))).catch(()=>{});
  }
  function award(){
    load();
    clearTimeout(timer);stop();forceStop=false;
    activeId=data.gifts.includes(activeId)?activeId:null;
    const choices=items.filter(x=>!data.gifts.includes(x.id));
    activeId=choices[choices.length===items.length?0:Math.floor(Math.random()*choices.length)]?.id||items[0].id;
    live={page:choices.length?'box':'end',step:0};
    if(choices.length)markGift(activeId);
  }
  function arrive(){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      const el=document.getElementById('rootsGiftFinale');if(state.currentStage!==9||!state.quizSubmitted||!el||getScene().s.page!=='box')return;
      el.classList.add('rg-arrived');
      if(!document.querySelector('[role="dialog"]:not(.hidden),dialog[open]') && !document.activeElement?.closest('#journeyCertificate, .embroidered-certificate, #rootsGiftFinale'))el.scrollIntoView({block:'nearest',behavior:reduce()?'instant':'smooth'});
      speak('intro');
      if(soundEnabled&&!access.manualAudio&&!forceStop)toggleMusic(true);
    },reduce()?350:3050);
  }
  function archiveOpen(id){
    if(!data.gifts.includes(id))return;
    stop();forceStop=false;viewing=id;archive={page:'story',step:0};
    const el=dialog();el.innerHTML='<header><h2 id="rg-dialog-label">من كنوز جذوري</h2><button class="rg-small" type="button" data-rg="close">إغلاق</button></header><div data-rg-main></div>';
    if(!el.open)el.showModal();refresh();speak(id,true);
  }
  function markGift(id){if(!data.gifts.includes(id)){data.gifts.push(id);save();}}
  function showCard(x){
    const old=document.getElementById('rg-print-card');old?.remove();
    const card=document.createElement('article');card.id='rg-print-card';card.dir='rtl';
    card.innerHTML='<div class="rg-print-inner"><p>كسور وجذور • كنوز جذوري</p><h1>'+esc(x.title)+'</h1>'+art(x.id)+'<strong>'+esc(state.studentName.trim()||'مستكشف الكسور')+'</strong><p>'+esc(x.fact||x.story)+'</p><footer>تدرّبتُ على الكسور وحملتُ في قلبي الجذور</footer></div>';
    document.body.append(card);document.body.classList.add('rg-printing');window.print();document.body.classList.remove('rg-printing');card.remove();
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-rg]');if(!el)return;
    const [op,arg]=el.dataset.rg.split(':');
    if(op==='voice'){forceStop=false;speak(arg,true);return;}
    if(op==='archive'){archiveOpen(arg);return;}
    if(op==='stop'){forceStop=true;stop();return;}
    if(op==='close'){dialog().close();return;}
    if(op==='music'){toggleMusic();return;}
    const {id,s,isArchive,root}=getScene(),x=byId(id);if(!x)return;
    if(op==='open'&&s.page==='box'&&!el.classList.contains('rg-unlatching')){
      el.classList.add('rg-unlatching');el.setAttribute('aria-disabled','true');
      if(soundEnabled&&!access.manualAudio&&!forceStop){playClickSound();toggleMusic(true);}
      setTimeout(()=>{if(!root.isConnected||s!==live||s.page!=='box'||!state.quizSubmitted)return;s.page='story';s.step=0;refresh();speak(id);},reduce()?0:720);
    }
    if(op==='step'){s.step=Math.min(s.step+1,shop[id].length-1);refresh(false);root.querySelector('[data-rg="step"],[data-rg="quiz"]')?.focus({preventScroll:true});}
    if(op==='quiz'){s.page='quiz';refresh();speak('q-'+id);}
    if(op==='answer'&&s.page==='quiz'){
      if(+arg===x.correct){if(!data.learned.includes(id)){data.learned.push(id);save();}s.page='end';s.feedback='';refresh();document.querySelector((isArchive?'#rg-story-dialog':'#rootsGiftFinale')+' .rg-content h3')?.insertAdjacentHTML('afterend','<p class="rg-praise" role="status">'+praise+'</p>');if(soundEnabled&&!access.manualAudio&&!forceStop&&state.encouragementEnabled){
        const key=data.learned.length===items.length&&voices().tree?'tree':voices().praise?'praise':null;
        if(key){const hadMusic=!music.paused;stopAllLearningAudio();resumeAfterPraise=hadMusic;speak(key,false,true);}
      }}
      else {s.feedback='ولا يهمّك. '+(x.fact||'تذكّر الحكاية وجرب مرّة ثانية.');refresh(false);root.querySelector('[data-rg="answer:'+arg+'"]')?.focus({preventScroll:true});speak(id);}
    }
    if(op==='skip'){stop();if(isArchive){dialog().close();return;}if(s.page==='box'){s.page='box';document.getElementById('journeyCertificate')?.scrollIntoView({block:'start',behavior:reduce()?'instant':'smooth'});return;}s.page='end';refresh();}
    if(op==='passport'){stop();openPassport();}
    if(op==='card')showCard(x);
  });
  function snapshot(){return activeId ? {activeId,live} : null;}
  function restore(saved){
    stop();
    activeId = byId(saved?.activeId) ? saved.activeId : null;
    live = activeId ? {...saved.live} : {page:'box',step:0};
  }
  function applyAudioPreferences(){
    voice.playbackRate=access.rate;
    if(!access.music && !music.paused){
      music.pause();
      document.querySelectorAll('[data-rg="music"]').forEach(button=>button.setAttribute('aria-pressed','false'));
    }
  }
  return {award,arrive,finale,collection,stop,snapshot,restore,applyAudioPreferences};
})();
