/* Finale extension: keeps quiz/certificate, station stamps and the rest of the journey independent. */
window.RootsGift = (() => {
  const items=window.RootsGiftData, storageKey='fractions-roots-treasures-v1';
  const byId=id=>items.find(x=>x.id===id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset=file=>window.BOOK_FILES?.[file]||file;
  const shop={
    key:['افتح القفل','ادفع الباب','فُتح باب الذكريات.'],
    olive:['ازرع شجرة الزيتون','اسقِ الغرسة','كبرت شجرة الزيتون وأثمرت.'],
    orange:['اقطف البرتقالة','اعثر على يافا','يافا مدينة ساحلية على البحر المتوسّط.'],
    soap:['أضف زيت الزيتون','صُبّ المزيج','قطّع القالب','هكذا يظهر الصابون بعد تقطيعه.'],
    tatreez:['ابدأ الغرزة','أكمل خطّها الثاني','تقاطعت الخيطان، فاكتملت الغرزة.'],
    dome:['ضع القبة الذهبية','أضئ ألوان الزخرفة','ظهر مجسّم قبّة الصخرة.'],
    ceramic:['شكّل الطين','زيّن الخزف','أصبح الطبق جاهزًا للعرض.'],
    wheat:['ازرع حبّة','احصد السنبلة','حصدت السنابل بعد أن نضج القمح.'],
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
  let data={gifts:[],learned:[]}, activeId=null, live={page:'box',step:0}, archive={page:'story',step:0}, viewing=null, timer=0, raf=0, audioKey=null, forceStop=false, awardAttempt=null;
  let voice=new Audio(), music=new Audio(), resumeMusicAfterVoice=false, voiceSequence=0;
  voice.preload='none'; music.preload='none'; music.volume=.16; music.loop=true;
  const ids = list => Array.isArray(list) ? [...new Set(list.filter(byId))] : [];
  const canOpenTreasures = () => hasJourneyCertificate();
  const save = () => FractionJourney.save();
  const reduce=()=>access.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originals={olive:0,soap:2};
  const voices=()=>({...window.RootsGiftVoices,...Object.fromEntries(Object.entries(originals).map(([id,index])=>['review-'+id,{path:'audio/hotspot-'+index+'.mp3',mouth:window.ISLAND_MOUTHS?.[index],offset:1.8}]))});
  function review(x){
    const index=originals[x.id];if(index===undefined)return '';
    return '<div class="rg-extra-review"><button type="button" class="rg-small" data-rg="voice:review-'+x.id+'">🔊 مراجعة الكسور بصوت الجدة</button><details><summary>نص تسجيل المراجعة من جزيرة الكسور</summary>'+esc(HOTSPOTS[index].speech)+'</details></div>';
  }
  function voiceButton(key,text='🔊 استماع للجدة'){return voices()[key]?'<button type="button" class="rg-small" data-rg="voice:'+key+'">'+text+'</button>':'';}
  function musicButton(){return '<button type="button" class="rg-small" data-rg="music" aria-pressed="'+(!music.paused||resumeMusicAfterVoice)+'">♫ الموسيقى</button>';}
  function portrait(){return '<div class="rg-portrait" role="img" aria-label="الجدة الفلسطينية بعكازها">'+IslandGuide.giftPortrait()+'</div>';}
  function box(){return '<span class="rg-chest" aria-hidden="true"><span class="rg-chest-lid"></span><span class="rg-chest-front"><span>✥ ◇ ✥ ◇ ✥</span><i></i></span></span>';}
  const button=(action,text,extra='')=>'<button type="button" class="rg-button '+extra+'" data-rg="'+action+'">'+text+'</button>';
  function tree(n){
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
    const allowed=canOpenTreasures(), n=allowed?data.gifts.length:0, learned=allowed?data.learned.length:0;
    return '<section class="rg-collection" dir="rtl"><header><p class="rg-kicker">صندوق الذكريات</p><h3>كنوز جذوري</h3><p>'+toArabic(n)+' من '+toArabic(items.length)+' كنوز · '+toArabic(learned)+' حكاية مكتشفة</p></header><div class="rg-collection-layout"><div><div class="rg-items">'+items.map(x=>allowed&&data.gifts.includes(x.id)?
      '<button type="button" data-rg="archive:'+x.id+'" class="rg-shelf-item" aria-label="'+esc(x.title)+'، افتح الحكاية">'+giftPhoto(x.id,true)+'<span>'+esc(x.title)+'</span></button>':
      '<div class="rg-shelf-item rg-locked" data-rg-locked="'+esc(x.id)+'"><span class="rg-locked-art" aria-hidden="true">'+art(x.id)+
        '<svg class="rg-lock-mark" viewBox="0 0 20 20" focusable="false" aria-hidden="true"><path d="M7 9V6a3 3 0 0 1 6 0v3M10 12v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="5" y="9" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span>'+
        '<span>'+esc(x.title)+'<span class="rg-lock-status">، لم تُفتح بعد</span></span></div>').join('')+'</div>'+(n?'':'<p>اجتز التحدي النهائي لتحصل على هديتك الأولى.</p>')+'</div>'+
      '<div class="rg-treecard">'+tree(learned)+'<strong>شجرة حكايات التراث</strong><p>'+(learned===items.length?fullTree:'مع كل حكاية تكتشفها، ينمو غصن جديد.')+'</p>'+voiceButton(learned===items.length?'tree':'')+'</div></div></section>';
  }
  const toArabic=n=>String(n).replace(/\d/g,x=>'٠١٢٣٤٥٦٧٨٩'[+x]);
  function heading(name){return '<p class="rg-kicker">لكل هدية حكاية</p><h2 id="rg-finale-title" tabindex="-1">هدية من جذورنا</h2><p class="rg-invite">'+(name?'<strong>'+esc(name)+'،</strong> ':'')+'الجدة جابت لك هدية!</p>';}
  function finale(){
    if(!activeId||!canOpenTreasures())return '';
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
  /* Outline and waters: GeoMOLG, HistoricalPalestine_02, layer 3 (WGS84).
     Jaffa point: GeoNames 293253, 32.05043 N, 34.75224 E. */
  function orangeStoryScene(step,done){
    if(done) return '<figure class="rg-jaffa-map" data-rg-scene><figcaption>يافا على خريطة فلسطين التاريخية</figcaption>'+'<svg class="rg-jaffa-map-art" viewBox="0 0 440 342" role="img" aria-label="خريطة تعليمية لفلسطين التاريخية؛ يافا على الساحل الغربي للبحر المتوسّط" lang="ar"><rect width="440" height="342" rx="10" fill="#f3e5c9"/><path d="M-66.5,-274.4 -71.4,-255.1 -73.2,-245.2 -137.2,203.7 -122.0,192.6 -115.5,187.3 -104.2,181.9 -93.8,187.4 -89.3,181.2 -88.8,176.7 -84.2,164.2 -79.4,167.5 -74.2,168.0 -65.9,165.8 -38.5,156.1 -32.4,156.1 -23.2,158.8 -18.5,160.7 -3.2,168.7 2.7,168.7 8.7,167.1 14.4,164.8 19.5,161.8 24.9,162.6 27.7,167.7 30.6,171.8 34.4,175.2 45.2,181.6 52.8,183.4 63.3,193.9 74.2,200.6 78.2,202.2 87.9,199.3 104.6,190.4 108.4,191.4 109.4,195.4 109.4,198.7 111.5,199.8 114.3,199.0 126.2,193.1 134.1,194.8 142.3,195.6 154.2,193.1 167.7,188.5 176.6,184.0 179.0,182.2 193.7,167.3 201.4,157.8 204.2,153.5 204.4,153.7 211.4,142.3 219.1,125.8 221.7,117.3 222.9,115.9 227.5,99.8 232.7,76.3 233.2,71.7 233.9,69.0 233.9,65.8 235.1,63.4 236.0,57.4 235.8,55.5 236.9,54.7 239.2,55.7 239.6,55.3 239.4,56.1 240.7,56.2 242.4,54.6 243.3,53.0 244.3,49.2 244.2,47.8 243.4,47.7 244.0,44.0 246.5,35.8 246.0,33.8 251.5,26.4 252.5,24.2 252.9,21.0 256.7,6.6 263.1,-1.6 269.1,-19.3 272.1,-26.6 272.0,-29.4 271.0,-31.8 272.7,-32.9 276.6,-32.3 278.0,-32.8 282.5,-41.4 283.5,-48.4 283.4,-49.6 281.9,-53.0 282.1,-56.6 283.4,-58.1 284.2,-64.6 286.5,-67.3 294.1,-74.4 301.1,-78.9 307.0,-83.5 307.5,-85.8 307.3,-89.7 303.3,-100.6 300.0,-111.8 300.0,-127.3 305.4,-138.2 302.7,-156.4 289.8,-169.5 293.2,-174.2 297.6,-182.6 303.0,-197.7 307.0,-203.3 305.3,-209.1 302.8,-213.9 298.1,-221.6 293.9,-226.9 293.4,-228.9 295.9,-232.7 298.5,-235.4 311.1,-246.9 319.0,-251.6 323.6,-256.4 323.0,-266.0 322.1,-268.2 318.1,-273.7 314.1,-277.4 309.6,-279.2 305.4,-276.5 302.4,-272.8 296.6,-267.4 289.2,-265.5 287.3,-266.1 284.0,-265.3 278.9,-261.5 279.3,-259.7 281.5,-259.9 283.3,-259.4 283.3,-254.2 281.9,-252.5 278.1,-251.0 273.7,-253.8 267.7,-251.2 262.6,-247.8 238.6,-262.3 232.4,-262.5 228.2,-268.1 223.5,-270.0 218.5,-270.2 215.3,-269.8 209.2,-267.4 202.5,-261.7 191.8,-254.3 187.9,-251.0 184.3,-245.8 175.0,-237.7 171.4,-228.9 168.4,-226.8 164.8,-227.0 161.1,-229.7 148.7,-218.8 145.1,-219.4 142.0,-219.0 137.2,-215.6 124.8,-215.4 90.0,-209.9 86.1,-206.4 83.5,-206.6 64.9,-212.3 55.4,-218.6 44.0,-232.6 40.1,-239.6 34.3,-246.7 17.4,-252.8 11.7,-256.5 -13.2,-268.7 -20.4,-271.5 -36.8,-274.2 -47.9,-274.6 -53.3,-273.9 -66.5,-274.4Z" fill="#c1dce1" fill-rule="evenodd"/><path d="M185.6,175.4 194.6,166.3 201.4,157.8 204.2,153.5 204.5,153.5 209.3,146.1 213.4,138.5 219.1,125.8 221.8,117.1 222.9,115.9 227.5,99.8 232.4,77.8 233.9,69.1 233.9,65.8 234.9,64.6 235.3,62.8 236.0,57.5 235.8,55.5 236.9,54.7 239.1,55.6 239.6,55.3 239.6,56.1 240.6,56.1 243.0,53.7 244.3,49.5 244.2,48.0 243.4,47.7 244.0,44.0 246.4,35.8 246.0,33.8 249.5,34.3 250.5,33.8 252.0,34.5 252.8,34.1 253.2,33.4 255.1,34.0 258.6,32.6 259.3,33.3 260.3,32.9 260.7,33.6 260.6,34.4 262.5,36.7 264.2,36.9 267.8,36.1 269.0,34.0 272.7,34.0 272.9,31.9 273.8,31.9 274.6,30.7 274.4,30.1 275.5,25.4 275.1,22.8 277.0,19.4 277.1,18.0 278.3,18.6 278.5,20.1 279.4,21.0 280.9,21.8 283.4,21.3 285.5,21.7 285.2,22.6 284.3,23.4 284.5,24.7 284.0,26.3 284.5,29.2 283.4,31.3 282.7,37.0 282.0,39.4 281.5,48.4 280.9,48.9 281.0,49.9 279.7,49.8 275.6,51.8 274.1,55.1 275.7,57.8 276.0,59.5 277.1,60.8 277.4,63.3 278.0,64.3 279.7,64.4 281.7,61.7 283.3,60.9 282.8,64.2 282.0,64.9 281.9,65.8 282.6,66.5 284.4,66.0 284.5,66.5 282.7,67.0 281.7,66.4 279.7,67.6 280.1,68.6 279.8,69.2 279.1,69.1 278.8,69.8 277.5,69.6 277.0,70.1 277.0,71.2 277.7,72.1 277.3,73.3 278.0,73.5 278.0,75.8 277.7,76.2 278.1,76.8 278.6,76.8 277.6,77.2 277.5,78.1 277.1,78.0 276.9,78.7 277.4,79.2 276.6,80.1 276.8,80.4 277.1,80.1 277.1,81.1 278.0,81.5 278.3,82.2 277.5,82.7 277.2,83.9 277.8,84.6 277.4,85.1 277.3,86.4 276.8,86.8 277.0,87.3 276.6,87.6 277.0,88.2 277.0,89.1 276.3,89.4 277.1,90.5 276.4,95.4 277.2,96.5 276.6,97.4 277.4,98.4 277.3,99.2 276.9,99.6 277.2,100.3 277.1,101.2 277.6,101.8 276.8,102.4 277.1,103.0 277.6,102.9 277.5,103.5 277.8,103.8 277.4,104.1 277.8,104.6 277.2,104.6 277.1,105.1 277.7,105.8 276.9,106.5 277.0,107.0 276.6,107.3 276.8,108.1 276.4,108.4 276.6,109.0 277.0,109.1 276.8,109.8 276.0,110.0 276.3,111.2 275.7,112.5 275.1,112.8 275.9,114.8 275.4,114.8 275.2,116.2 274.8,116.4 274.8,117.3 274.2,117.3 274.1,118.3 274.4,118.9 274.3,119.5 274.8,119.8 274.5,121.0 274.7,121.4 275.7,121.4 275.2,122.4 276.1,123.7 275.5,125.0 275.8,126.7 275.4,126.9 275.5,127.4 274.7,127.5 274.5,128.6 275.1,129.8 275.0,130.7 275.5,131.3 276.1,131.4 275.3,132.8 276.1,133.8 276.1,135.4 275.5,136.0 276.3,137.8 276.1,138.7 276.5,139.9 275.9,140.4 273.3,140.0 271.6,143.4 269.5,145.1 269.1,146.6 269.3,147.9 268.0,150.2 268.1,151.2 267.3,151.7 266.7,153.0 266.6,154.6 267.2,155.8 266.0,157.4 265.7,161.7 265.9,164.6 265.0,167.7 265.9,168.7 265.8,170.1 266.5,171.1 266.9,173.7 265.9,176.6 266.3,176.8 266.9,176.2 267.5,176.7 266.6,178.6 265.8,182.0 269.4,188.3 269.9,191.4 269.5,194.2 267.6,198.9 267.2,205.6 265.8,207.2 264.2,207.3 263.1,208.6 261.6,212.4 261.7,215.2 262.3,216.2 262.0,217.4 260.6,218.1 260.2,220.2 259.0,220.6 259.0,222.5 258.6,223.4 259.0,224.2 258.0,224.9 256.7,229.0 254.2,231.9 252.9,234.8 252.9,237.5 252.2,239.4 252.2,241.4 250.1,245.7 249.9,248.6 251.9,253.8 249.3,256.9 248.8,258.7 249.1,265.3 248.7,268.6 249.4,269.0 249.1,270.0 249.8,271.8 248.6,276.6 247.8,276.7 246.6,278.1 245.6,280.2 246.7,282.1 245.6,282.3 245.0,284.2 244.0,285.1 244.5,285.8 244.1,287.4 244.5,290.7 242.2,296.1 241.8,298.6 240.8,300.4 239.8,304.2 239.8,306.7 240.3,308.5 239.9,310.7 237.5,315.3 237.5,317.9 235.5,317.4 232.3,321.8 232.4,322.5 230.8,318.8 229.6,313.6 230.5,312.5 230.5,310.3 229.1,306.6 228.4,300.6 212.4,252.0 207.6,248.6 207.5,246.1 208.6,241.8 205.8,238.6 205.9,234.1 204.6,227.9 198.5,213.8 187.1,177.6 185.6,175.4Z" fill="#b4be86" stroke="#546842" stroke-width="2.4" stroke-linejoin="round" fill-rule="evenodd"/><path d="M280.8,50.0 279.8,49.8 275.6,51.8 274.0,54.9 274.4,56.3 275.7,57.8 276.0,59.5 277.1,60.8 277.4,63.4 278.5,64.7 280.0,64.1 281.4,62.3 282.1,60.6 282.0,58.3 282.5,56.4 282.4,54.3 282.9,53.7 282.5,51.9 280.8,50.0Z" fill="#a5c9d0" stroke="#779eaa" stroke-width="1"/><path d="M273.7,140.1 273.1,140.1 271.5,143.4 269.5,145.1 269.1,146.6 269.3,147.9 268.0,150.2 268.1,151.2 267.3,151.7 266.6,153.4 266.6,154.6 267.2,155.8 265.9,158.0 265.6,161.6 266.0,162.6 265.9,164.6 265.0,167.4 265.9,168.7 265.8,170.2 266.5,171.1 266.9,173.7 266.1,175.1 266.1,176.9 266.6,176.2 268.0,176.6 269.4,175.4 270.5,175.2 270.8,173.0 272.7,171.3 273.8,172.8 272.5,175.4 272.4,177.5 273.8,177.6 275.8,175.7 276.1,174.5 276.1,169.6 276.3,169.0 277.0,168.6 277.4,165.0 277.7,164.5 277.2,164.0 278.0,163.3 276.6,159.9 276.5,155.0 277.2,151.8 277.8,150.9 277.9,146.7 279.3,141.8 278.7,140.6 277.7,140.1 276.1,140.5 273.7,140.1Z M269.9,191.8 271.8,191.7 274.6,190.8 274.9,187.4 274.0,185.9 270.4,184.3 268.2,181.8 266.5,181.6 265.9,182.4 266.1,183.0 269.4,188.3 269.9,191.8Z M264.9,182.3 265.1,181.7 264.7,181.4 264.2,182.4 263.7,182.3 263.0,183.0 263.7,185.2 263.8,188.7 265.2,189.8 265.5,191.9 269.5,192.6 269.6,190.1 269.1,188.2 265.9,183.1 264.9,182.3Z" fill="#a5c9d0" stroke="#779eaa" stroke-width="1" fill-rule="evenodd"/><path d="M185.6,175.4 194.6,166.3 201.4,157.8 204.2,153.5 204.5,153.5 209.3,146.1 213.4,138.5 219.1,125.8 221.8,117.1 222.9,115.9 227.5,99.8 232.4,77.8 233.9,69.1 233.9,65.8 234.9,64.6 235.3,62.8 236.0,57.5 235.8,55.5 236.9,54.7 239.1,55.6 239.6,55.3 239.6,56.1 240.6,56.1 243.0,53.7 244.3,49.5 244.2,48.0 243.4,47.7 244.0,44.0 246.4,35.8 246.0,33.8 249.5,34.3 250.5,33.8 252.0,34.5 252.8,34.1 253.2,33.4 255.1,34.0 258.6,32.6 259.3,33.3 260.3,32.9 260.7,33.6 260.6,34.4 262.5,36.7 264.2,36.9 267.8,36.1 269.0,34.0 272.7,34.0 272.9,31.9 273.8,31.9 274.6,30.7 274.4,30.1 275.5,25.4 275.1,22.8 277.0,19.4 277.1,18.0 278.3,18.6 278.5,20.1 279.4,21.0 280.9,21.8 283.4,21.3 285.5,21.7 285.2,22.6 284.3,23.4 284.5,24.7 284.0,26.3 284.5,29.2 283.4,31.3 282.7,37.0 282.0,39.4 281.5,48.4 280.9,48.9 281.0,49.9 279.7,49.8 275.6,51.8 274.1,55.1 275.7,57.8 276.0,59.5 277.1,60.8 277.4,63.3 278.0,64.3 279.7,64.4 281.7,61.7 283.3,60.9 282.8,64.2 282.0,64.9 281.9,65.8 282.6,66.5 284.4,66.0 284.5,66.5 282.7,67.0 281.7,66.4 279.7,67.6 280.1,68.6 279.8,69.2 279.1,69.1 278.8,69.8 277.5,69.6 277.0,70.1 277.0,71.2 277.7,72.1 277.3,73.3 278.0,73.5 278.0,75.8 277.7,76.2 278.1,76.8 278.6,76.8 277.6,77.2 277.5,78.1 277.1,78.0 276.9,78.7 277.4,79.2 276.6,80.1 276.8,80.4 277.1,80.1 277.1,81.1 278.0,81.5 278.3,82.2 277.5,82.7 277.2,83.9 277.8,84.6 277.4,85.1 277.3,86.4 276.8,86.8 277.0,87.3 276.6,87.6 277.0,88.2 277.0,89.1 276.3,89.4 277.1,90.5 276.4,95.4 277.2,96.5 276.6,97.4 277.4,98.4 277.3,99.2 276.9,99.6 277.2,100.3 277.1,101.2 277.6,101.8 276.8,102.4 277.1,103.0 277.6,102.9 277.5,103.5 277.8,103.8 277.4,104.1 277.8,104.6 277.2,104.6 277.1,105.1 277.7,105.8 276.9,106.5 277.0,107.0 276.6,107.3 276.8,108.1 276.4,108.4 276.6,109.0 277.0,109.1 276.8,109.8 276.0,110.0 276.3,111.2 275.7,112.5 275.1,112.8 275.9,114.8 275.4,114.8 275.2,116.2 274.8,116.4 274.8,117.3 274.2,117.3 274.1,118.3 274.4,118.9 274.3,119.5 274.8,119.8 274.5,121.0 274.7,121.4 275.7,121.4 275.2,122.4 276.1,123.7 275.5,125.0 275.8,126.7 275.4,126.9 275.5,127.4 274.7,127.5 274.5,128.6 275.1,129.8 275.0,130.7 275.5,131.3 276.1,131.4 275.3,132.8 276.1,133.8 276.1,135.4 275.5,136.0 276.3,137.8 276.1,138.7 276.5,139.9 275.9,140.4 273.3,140.0 271.6,143.4 269.5,145.1 269.1,146.6 269.3,147.9 268.0,150.2 268.1,151.2 267.3,151.7 266.7,153.0 266.6,154.6 267.2,155.8 266.0,157.4 265.7,161.7 265.9,164.6 265.0,167.7 265.9,168.7 265.8,170.1 266.5,171.1 266.9,173.7 265.9,176.6 266.3,176.8 266.9,176.2 267.5,176.7 266.6,178.6 265.8,182.0 269.4,188.3 269.9,191.4 269.5,194.2 267.6,198.9 267.2,205.6 265.8,207.2 264.2,207.3 263.1,208.6 261.6,212.4 261.7,215.2 262.3,216.2 262.0,217.4 260.6,218.1 260.2,220.2 259.0,220.6 259.0,222.5 258.6,223.4 259.0,224.2 258.0,224.9 256.7,229.0 254.2,231.9 252.9,234.8 252.9,237.5 252.2,239.4 252.2,241.4 250.1,245.7 249.9,248.6 251.9,253.8 249.3,256.9 248.8,258.7 249.1,265.3 248.7,268.6 249.4,269.0 249.1,270.0 249.8,271.8 248.6,276.6 247.8,276.7 246.6,278.1 245.6,280.2 246.7,282.1 245.6,282.3 245.0,284.2 244.0,285.1 244.5,285.8 244.1,287.4 244.5,290.7 242.2,296.1 241.8,298.6 240.8,300.4 239.8,304.2 239.8,306.7 240.3,308.5 239.9,310.7 237.5,315.3 237.5,317.9 235.5,317.4 232.3,321.8 232.4,322.5 230.8,318.8 229.6,313.6 230.5,312.5 230.5,310.3 229.1,306.6 228.4,300.6 212.4,252.0 207.6,248.6 207.5,246.1 208.6,241.8 205.8,238.6 205.9,234.1 204.6,227.9 198.5,213.8 187.1,177.6 185.6,175.4Z" fill="none" stroke="#fff1c4" stroke-width=".9" stroke-dasharray="1 3" stroke-linecap="round"/><g fill="#24505b" font-family="Tahoma,Arial,sans-serif" font-size="18" text-anchor="middle"><text x="89" y="151" direction="rtl">البحر المتوسّط</text></g><g fill="#425439" text-anchor="middle" font-family="Tahoma,Arial,sans-serif" font-size="16"><path d="M399 41l-5 11h4v11h2V52h4z"/><text x="399" y="37" direction="rtl">شمال</text></g><g class="rg-jaffa-marker"><path d="M221.88 117.25L251.88 105.25h25" fill="none" stroke="#762f2b" stroke-width="2.3"/><circle cx="221.88" cy="117.25" r="6.2" fill="#a3302b" stroke="#fff8e3" stroke-width="2.6"/><rect x="274.88" y="90.25" width="64" height="30" rx="13" fill="#fff5de" stroke="#9d5849"/><text x="306.88" y="110.25" text-anchor="middle" fill="#702c29" font-family="Tahoma,Arial,sans-serif" font-weight="800" font-size="19" direction="rtl">يافا</text></g></svg>'+
      '<a class="rg-source rg-jaffa-map-source" href="https://geomolg.ps/Geocortex/Essentials/REST/Sites/A3/overviewmap/mapservices/0" target="_blank" rel="noopener noreferrer">مصدر الخريطة</a></figure>';
    const fruit='<img src="'+esc(asset('book/roots/jaffa-pick-orange.webp'))+'" alt="" width="128" height="128">';
    const object=step
      ? '<span class="rg-jaffa-fruit rg-jaffa-fruit--picked" aria-hidden="true">'+fruit+'</span>'
      : '<button type="button" class="rg-jaffa-fruit rg-jaffa-fruit--button" data-rg="step" aria-label="اقطف البرتقالة من الشجرة">'+fruit+'</button>';
    return '<figure class="rg-jaffa-orchard" data-rg-scene><div class="rg-jaffa-orchard-stage"><img class="rg-jaffa-orchard-photo" src="'+esc(asset('book/roots/jaffa-orchard.webp'))+'" alt="شجرة برتقال في بيّارة يافا وسلّة للقطاف" width="780" height="520">'+object+
      '</div><figcaption role="status">'+(step?'قطفت البرتقالة ووضعتها في السلّة.':'اضغط على البرتقالة أو زرّ القطاف.')+'</figcaption></figure>';
  }
  function boatStoryScene(step,done){
    const picture=(name,cls)=>'<img class="'+cls+'" src="'+esc(asset('book/roots/'+name+'.webp'))+'" alt="" aria-hidden="true" decoding="async">';
    return '<div class="rg-scene rg-scene--illustrated rg-scene--boat rg-step-'+step+(done?' rg-scene-done':'')+'" data-rg-scene>'+
      picture('scene-boat','rg-scene-backdrop')+picture('fishing-boat-photo','rg-fishing-boat')+
      (done?picture('fishing-net-photo','rg-fishing-net'):'')+'</div>';
  }
  function heritageCraftScene(id,step,done){
    const picture=(path,cls)=>'<img class="'+cls+'" src="'+esc(asset(path))+'" alt="" aria-hidden="true" decoding="async">';
    const part=(name,cls)=>picture('book/roots/'+name+'.webp',cls);
    const frame='rg-scene rg-scene--illustrated rg-craft-scene rg-craft--'+id+' rg-step-'+step+(done?' rg-scene-done':'');
    let body=part('scene-'+id,'rg-scene-backdrop');
    if(id==='keffiyeh'){
      body+='<div class="rg-loom-work"><div class="rg-loom-warp"></div>';
      if(step)body+=part('keffiyeh-woven-cloth','rg-loom-cloth')+
        '<span class="rg-loom-shuttle" aria-hidden="true"><i></i></span>';
      body+='</div>';
    }else if(id==='wheat'){
      if(step<=1)body+='<div class="rg-wheat-seed'+(step?' rg-wheat-seed--planting':'')+'" aria-hidden="true"></div>';
      if(step===1)body+=part('wheat-standing-photo','rg-wheat-standing');
      if(done)body+=part('wheat-standing-photo','rg-wheat-cut-stems')+part('wheat-harvest-photo','rg-wheat-harvest');
    }else if(id==='olive'){
      const tree=(name,classes)=>picture('book/passport/olive-'+name+'.webp','rg-gift-olive '+classes);
      body+=!step?tree('seed','rg-gift-olive-seed'):
        done?tree('tree','rg-gift-olive-grown'):
        tree('sprout','rg-gift-olive-sprout')+tree('sapling','rg-gift-olive-sapling');
    }else if(id==='ceramic'){
      if(!done)body+=part('ceramic-clay-photo','rg-clay-lump');
      if(step)body+=part('ceramic-plain-photo','rg-clay-plate');
      if(done)body+=part('ceramic-decorated-photo','rg-clay-pigment')+
        part('ceramic-brush-photo','rg-clay-brush');
    }else if(id==='dome'){
      body+=part('dome-cutout-photo','rg-dome-base');
      if(step)body+=part('dome-cutout-photo','rg-dome-gold');
      if(done)body+='<div class="rg-dome-light" aria-hidden="true"></div>';
    }
    return '<div class="'+frame+'" data-rg-scene>'+body+'</div>';
  }
  function visual(id,step,max){
    if(id==='orange')return orangeStoryScene(step,step>=max);
    if(id==='boat')return boatStoryScene(step,step>=max);
    if(['olive','wheat','keffiyeh','ceramic','dome'].includes(id))return heritageCraftScene(id,step,step>=max);
    const done=step>=max, cls='rg-scene rg-scene--'+id+' rg-step-'+step+(done?' rg-scene-done':'');
    const pictures={
      key:id==='key'?keyHouseScene(step,done):'',
      soap:'<svg viewBox="0 0 260 140" aria-hidden="true"><path d="M69 84h122l-12 33H82Z" fill="#6f4b39"/><path class="rg-ingredient" d="M125 18q-17 24-17 31a17 17 0 0034 0q0-8-17-31Z" fill="#d9a03b"/><path class="rg-mix" d="M73 85h114l-6 10H79Z" fill="#e5bf7b"/><g class="rg-cubes" fill="#efdbab" stroke="#a58c53" stroke-width="2"><rect x="90" y="72" width="26" height="24" rx="2"/><rect x="117" y="72" width="26" height="24" rx="2"/><rect x="144" y="72" width="26" height="24" rx="2"/></g></svg>',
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
  function refresh(focus=true){if(!canOpenTreasures())return;save();const {id,s,root,isArchive}=getScene();if(!id||!root)return;root.innerHTML=panel(byId(id),s,isArchive);if(focus)root.querySelector('[data-rg-focus]')?.focus({preventScroll:true});}
  function motion(){ cancelAnimationFrame(raf); const e=document.querySelector(viewing?'#rg-story-dialog .rg-portrait':'#rootsGiftFinale .rg-portrait'); if(e)IslandGuide.giftMouth(e,'',0); }
  function stop(){clearTimeout(timer);++voiceSequence;resumeMusicAfterVoice=false;voice.pause();music.pause();voice.currentTime=0;audioKey=null;motion();document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','false'));document.querySelectorAll('[data-rg="stop"]').forEach(e=>e.hidden=true);}
  function animate(){
    const {root}=getScene(); const e=root?.querySelector('.rg-portrait'); if(!e||!audioKey||voice.paused||voice.ended||reduce()){motion();return;}
    IslandGuide.giftMouth(e,voices()[audioKey]?.mouth||'',voice.currentTime+(voices()[audioKey]?.offset||0));
    raf=requestAnimationFrame(animate);
  }
  function finishVoice(){const resume=resumeMusicAfterVoice;resumeMusicAfterVoice=false;audioKey=null;motion();if(resume&&getScene().root&&canOpenTreasures()&&access.music&&soundEnabled)toggleMusic(true);if(music.paused)document.querySelectorAll('[data-rg="stop"]').forEach(e=>e.hidden=true);}
  voice.addEventListener('ended',finishVoice);
  function speak(key,manual=false){
    const recording=voices()[key];
    if(!canOpenTreasures()||!recording||!soundEnabled||(!manual&&(access.manualAudio||forceStop)))return;
    const resume=resumeMusicAfterVoice||!music.paused;
    stopAllLearningAudio();
    const token=voiceSequence;
    resumeMusicAfterVoice=resume;
    voice.src=asset(recording.path||'book/roots/'+recording.file);audioKey=key;voice.playbackRate=access.rate;
    const root=getScene().root;
    let control=root?.querySelector('[data-rg="stop"]');
    if(root&&!control){root.querySelector('.rg-content').insertAdjacentHTML('beforeend','<button type="button" class="rg-text-button" data-rg="stop">إيقاف الصوت</button>');control=root.querySelector('[data-rg="stop"]');}
    if(control)control.hidden=false;
    voice.play().then(()=>{if(token===voiceSequence)animate();}).catch(()=>{if(token===voiceSequence)finishVoice();});
  }
  function toggleMusic(force=false){
    if(!canOpenTreasures())return;
    if(!access.music){if(!force)showToast('يمكنك تشغيل الموسيقى من رحلتي بطريقتي.');return;}
    if(!soundEnabled){showToast('فعّل الصوت من أدوات الرحلة أولًا.');return;}
    if(audioKey){resumeMusicAfterVoice=force||!resumeMusicAfterVoice;document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed',String(resumeMusicAfterVoice)));return;}
    if(!music.paused){if(force)return;music.pause();document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','false'));return;}
    if(!music.getAttribute('src'))music.src=asset('book/roots/theme.mp3');
    music.play().then(()=>document.querySelectorAll('[data-rg="music"]').forEach(e=>e.setAttribute('aria-pressed','true'))).catch(()=>{});
  }
  function award(){
    if(!canOpenTreasures()||!finishedFinalResult()?.passed)return false;
    const form=state.finalAssessment;
    const attempt=[form?.seed,form?.run].join(':');
    if(awardAttempt===attempt)return false;
    clearTimeout(timer);stop();forceStop=false;
    awardAttempt=attempt;
    const choices=items.filter(x=>!data.gifts.includes(x.id));
    activeId=choices[choices.length===items.length?0:Math.floor(Math.random()*choices.length)]?.id||items[0].id;
    live={page:choices.length?'box':'end',step:0};
    if(choices.length)markGift(activeId);
    else save();
    return true;
  }
  function arrive(){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      const el=document.getElementById('rootsGiftFinale');if(state.currentStage!==9||!canOpenTreasures()||!el||getScene().s.page!=='box')return;
      el.classList.add('rg-arrived');
      if(!document.querySelector('[role="dialog"]:not(.hidden),dialog[open]') && !document.activeElement?.closest('#journeyCertificate, .embroidered-certificate, #rootsGiftFinale'))el.scrollIntoView({block:'nearest',behavior:reduce()?'instant':'smooth'});
      speak('intro');
      if(soundEnabled&&!access.manualAudio&&!forceStop)toggleMusic(true);
    },reduce()?350:3050);
  }
  function archiveOpen(id){
    if(!canOpenTreasures()||!data.gifts.includes(id)||!byId(id))return;
    stopAllLearningAudio();forceStop=false;viewing=id;archive={page:'story',step:0};
    const el=dialog();el.innerHTML='<header><h2 id="rg-dialog-label">من كنوز جذوري</h2><button class="rg-small" type="button" data-rg="close">إغلاق</button></header><div data-rg-main></div>';
    if(!el.open)el.showModal();refresh();speak(id,true);
  }
  function markGift(id){if(!data.gifts.includes(id)){data.gifts.push(id);save();}}
  function showCard(x){
    if(!canOpenTreasures())return;
    const old=document.getElementById('rg-print-card');old?.remove();
    const card=document.createElement('article');card.id='rg-print-card';card.dir='rtl';
    card.innerHTML='<div class="rg-print-inner"><p>كسور وجذور • كنوز جذوري</p><h1>'+esc(x.title)+'</h1>'+art(x.id)+'<strong>'+esc(state.studentName.trim()||'مستكشف الكسور')+'</strong><p>'+esc(x.fact||x.story)+'</p><footer>تدرّبتُ على الكسور وحملتُ في قلبي الجذور</footer></div>';
    document.body.append(card);document.body.classList.add('rg-printing');window.print();document.body.classList.remove('rg-printing');card.remove();
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-rg]');if(!el)return;
    const [op,arg]=el.dataset.rg.split(':');
    if(op==='stop'){forceStop=true;stop();return;}
    if(op==='close'){dialog().close();return;}
    if(!canOpenTreasures())return;
    if(op==='voice'){forceStop=false;speak(arg,true);return;}
    if(op==='archive'){archiveOpen(arg);return;}
    if(op==='music'){toggleMusic();return;}
    const {id,s,isArchive,root}=getScene(),x=byId(id);if(!x||!root?.contains(el))return;
    if(op==='open'&&s.page==='box'&&!el.classList.contains('rg-unlatching')){
      el.classList.add('rg-unlatching');el.setAttribute('aria-disabled','true');
      if(soundEnabled&&!access.manualAudio&&!forceStop){playClickSound();toggleMusic(true);}
      setTimeout(()=>{if(!root.isConnected||s!==live||s.page!=='box'||!canOpenTreasures())return;s.page='story';s.step=0;refresh();speak(id);},reduce()?0:720);
    }
    if(op==='step'){s.step=Math.min(s.step+1,shop[id].length-1);refresh(false);root.querySelector('[data-rg="step"],[data-rg="quiz"]')?.focus({preventScroll:true});}
    if(op==='quiz'){s.page='quiz';refresh();speak('q-'+id);}
    if(op==='answer'&&s.page==='quiz'){
      if(+arg===x.correct){if(!data.learned.includes(id)){data.learned.push(id);save();}s.page='end';s.feedback='';refresh();document.querySelector((isArchive?'#rg-story-dialog':'#rootsGiftFinale')+' .rg-content h3')?.insertAdjacentHTML('afterend','<p class="rg-praise" role="status">'+praise+'</p>');if(soundEnabled&&!access.manualAudio&&!forceStop&&state.encouragementEnabled){
        const key=data.learned.length===items.length&&voices().tree?'tree':voices().praise?'praise':null;
        if(key)speak(key);
      }}
      else {s.feedback='ولا يهمّك. '+(x.fact||'تذكّر الحكاية وجرب مرّة ثانية.');refresh(false);root.querySelector('[data-rg="answer:'+arg+'"]')?.focus({preventScroll:true});speak(id);}
    }
    if(op==='skip'){stop();if(isArchive){dialog().close();return;}if(s.page==='box'){s.page='box';document.getElementById('journeyCertificate')?.scrollIntoView({block:'start',behavior:reduce()?'instant':'smooth'});return;}s.page='end';refresh();}
    if(op==='passport'){stop();openPassport();}
    if(op==='card')showCard(x);
  });
  function snapshot(){return {activeId,live:{...live},gifts:data.gifts.slice(),learned:data.learned.slice(),awardAttempt};}
  function restore(saved){
    stop();
    const oldDialog=document.getElementById('rg-story-dialog');
    viewing=null;
    if(oldDialog?.open)oldDialog.close();
    activeId=byId(saved?.activeId)?saved.activeId:null;
    const hasPrivateArchive=Array.isArray(saved?.gifts);
    data={gifts:ids(saved?.gifts),learned:ids(saved?.learned)};
    if(!hasPrivateArchive&&activeId){
      // The earlier archive was shared device-wide. Keep the original key untouched,
      // but only associate the gift explicitly linked to this pupil's saved journey.
      data.gifts=[activeId];
      try { const legacy=JSON.parse(localStorage.getItem(storageKey));
        if(saved?.live?.page==='end'&&ids(legacy?.learned).includes(activeId))data.learned=[activeId];
      }catch(_){}
    }
    data.learned=data.learned.filter(id=>data.gifts.includes(id));
    awardAttempt=typeof saved?.awardAttempt==='string'?saved.awardAttempt:null;
    const savedPage=saved?.live?.page, maxStep=activeId?shop[activeId].length-1:0;
    live=activeId?{page:['box','story','quiz','end'].includes(savedPage)?savedPage:'box',
      step:Number.isInteger(saved?.live?.step)?Math.max(0,Math.min(maxStep,saved.live.step)):0}: {page:'box',step:0};
  }
  function applyAudioPreferences(){
    voice.playbackRate=access.rate;
    if(!access.music)resumeMusicAfterVoice=false;
    if(!access.music && !music.paused){
      music.pause();
      document.querySelectorAll('[data-rg="music"]').forEach(button=>button.setAttribute('aria-pressed','false'));
    }
  }
  return {award,arrive,finale,collection,stop,snapshot,restore,applyAudioPreferences};
})();
