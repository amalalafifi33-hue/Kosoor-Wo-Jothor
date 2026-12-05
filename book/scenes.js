/* Manipulatives for the nine chapters. Every circle uses the same radius. */
window.BookScenes = (() => {
  const digits = value => String(value).replace(/\d/g, n => '٠١٢٣٤٥٦٧٨٩'[n]);
  const chapters = [
    { den:4, units:1, start:3, kind:'orange', title:'برتقالة يافا', prompt:'في كسر ثلاثة أرباع البرتقالة، المس البسط.', target:3, mode:'identify', part:'top', hint:'البسط فوق الخط. في ثلاثة أرباع، أخذنا ثلاثة أجزاء.' },
    { den:4, units:1, start:3, kind:'pizza', title:'البيتزا المطرّزة', prompt:'قُسّمت البيتزا إلى أربعة أرباع. المس المقام في الكسر المكتوب.', target:3, mode:'identify', part:'bottom', hint:'المقام تحت الخط. عُدّ جميع الأجزاء المتساوية، حتى الجزء غير الملوّن.' },
    { den:2, units:1, start:1, kind:'orange', title:'برتقالة يافا', prompt:'في النصف، أيّ جزء من الرمز يعني القسمة؟', target:1, mode:'identify', part:'line', hint:'الخط الأفقي بين العددين يعني أن البسط مقسوم على المقام.' },
    { den:5, units:1, start:1, kind:'cloth', title:'وردة التطريز', prompt:'لوّن خُمسين من وردة التطريز، ثم تحقّق.', target:2, hint:'اختر جزأين فقط من الأجزاء الخمسة المتساوية. سيبقى المقدار أصغر من واحد.' },
    { den:4, units:2, start:4, kind:'pizza', title:'بيتزتان متساويتان', prompt:'كوِّن خمسة أرباع من البيتزتين المتساويتين، ثم تحقّق.', target:5, hint:'للوحدة أربعة أرباع. اجمع أربعة أرباع وربعًا آخر، أو أي خمسة أجزاء بحجم الربع.' },
    { den:2, units:2, start:2, kind:'bread', title:'منقوشتا زعتر', prompt:'جهّز منقوشة كاملة ونصف منقوشة لبيسان وكنعان، ثم تحقّق.', target:3, hint:'لكل منقوشة نصفان. اختر نصفين من إحداهما ونصفًا من الأخرى.' },
    { den:4, units:1, start:1, kind:'cloth', title:'قرصا تطريز متساويان', prompt:'كم ربعًا يغطي النصف؟ اختر الأرباع على القرص الثاني واطوِ النموذجين للمقارنة.', target:2, mode:'equivalent', hint:'ابدأ من العلامة العليا باتجاه عقارب الساعة. ربعان متجاوران يغطيان مساحة النصف في القرص المطابق.' },
    { den:6, units:1, start:2, kind:'cloth', title:'تطريز بغرزة مزدوجة', prompt:'اختر سُدسين من زوج واحد، واجمع كل زوج بغرزة. ما أبسط صورة للسُّدسين؟', target:2, mode:'simplify', hint:'اجمع كل جزأين متجاورين من الستة. تحصل على ثلاث مجموعات متساوية، منها مجموعة واحدة مختارة.' },
    { den:4, units:1, start:1, kind:'pizza', title:'بيتزا من أربعة أرباع', prompt:'أعد الأرباع إلى مكانها حتى تكتمل البيتزا، ثم تحقّق.', target:4, hint:'البيتزا الكاملة تتكوّن من أربعة أرباع. اختر كل القطع حتى يتساوى البسط والمقام.' }
  ];
  let page = 0, chosen = new Set(), aligned = false, grouped = false, drag = null, serial = 0, explored = false, testing = false;
  function reset(id) {
    page = Number(id); chosen = new Set(Array.from({length:chapters[page].target}, (_,i)=>i));
    aligned = false; grouped = false; drag = null; explored = false; testing = false;
  }
  function beginChallenge(){
    if(testing)return;
    testing=true;
    if(explored)return;
    chosen=new Set(Array.from({length:chapters[page].start},(_,i)=>i));
    refresh();
  }
  function fraction(n,d) {
    return '<span class="bks-fraction" role="img" aria-label="'+digits(n)+' على '+digits(d)+'"><b>'+digits(n)+'</b><i></i><b>'+digits(d)+'</b></span>';
  }
  /* Geometry-rendered clay character; the mouth remains a live vector layer. */
  function portrait(id) {
    const uid='bks-mouth-'+(++serial);
    const name='characters/character-'+id+'.webp';
    const face=window.BOOK_FILES?.['book/'+name]||'book/'+name;
    return `<svg class="bks-portrait bks-clay" viewBox="0 0 192 192" aria-hidden="true" focusable="false">
      <defs><clipPath id="${uid}"><path d="M85.8 100.4 Q95 103.3 106.2 99.7 C105.9 116 88.2 118.5 85.8 100.4Z"/></clipPath></defs>
      <image x="0" y="0" width="192" height="192" href="${face}"/>
      <g class="bks-clay-smile">
        <path d="M86.2 100.6 Q95 104.5 105.9 100.1" fill="none" stroke="#62312d" stroke-linecap="round" stroke-width="2.65"/>
        <path d="M89 102.2 Q96 106.3 103 101.8" fill="none" stroke="#efab83" stroke-opacity=".64" stroke-width="1.15" stroke-linecap="round"/>
      </g>
      <g class="bks-clay-mouth" clip-path="url(#${uid})">
        <rect x="84" y="99" width="24" height="19" fill="#543037"/>
        <ellipse cx="97" cy="114.3" rx="7.1" ry="4.4" fill="#d9797e"/>
        <path d="M85 98H108L105 104Q96 106.7 87 104Z" fill="#fff5da"/>
      </g>
    </svg>`;
  }
  function sticker(id) {
    const palette=[
      ['#ed972f','#b75d27'],['#ffdd88','#b85d38'],['#63aaa8','#347782'],
      ['#b95074','#7b325a'],['#ffc277','#a84c38'],['#829954','#536632'],
      ['#69988c','#376d6d'],['#7778b1','#4c4c84'],['#e68059','#a54c3a']
    ];
    const [base,edge]=palette[id];
    const isSlice=id===1||id===4, patch=id===3||id===7;
    const profile=isSlice?'M50 59 Q94 33 142 59 Q151 63 146 75 L104 129 Q96 139 88 129 L47 75 Q42 65 50 59Z':patch?'M89 45Q96 39 103 45L145 80Q152 88 145 96L103 132Q96 138 89 132L47 96Q40 88 47 80Z':id===2?'M48 65H143Q153 65 153 76V102Q153 113 143 113H48Q38 113 38 102V76Q38 65 48 65Z':'M48 88C48 61 70 44 96 44S144 62 144 88 124 133 96 133 48 115 48 88Z';
    const bits=id===0?'<path d="M95 45Q70 47 62 29Q85 26 96 38Q109 23 130 29Q121 44 101 46" fill="#687b44" stroke="#fffaf3" stroke-width="3"/>':isSlice?'<path d="M51 67Q96 44 141 67" fill="none" stroke="#cc8150" stroke-width="7" stroke-linecap="round"/><g fill="#b85543"><circle cx="70" cy="75" r="4"/><circle cx="119" cy="73" r="4"/><circle cx="97" cy="113" r="4"/></g>':patch?'<path d="M95 52l40 36-40 36-39-36z" fill="none" stroke="#ffe9d4" stroke-width="2.5" stroke-dasharray="2 4"/>':id===6?'<path d="M117 49q34-13 50 16t-4 48q-14 13-32 6" fill="none" stroke="#427971" stroke-width="6"/>':'';
    return `<svg class="bks-sticker" viewBox="0 0 192 192" aria-hidden="true">
      <g fill="none" stroke-linecap="round"><path d="M52 89L31 75M141 87l19 13M78 124l-9 17M113 123l9 16" stroke="#fffaf3" stroke-width="13"/><path d="M52 89L31 75M141 87l19 13M78 124l-9 17M113 123l9 16" stroke="${edge}" stroke-width="6"/></g>
      <path d="${profile}" fill="${base}" stroke="#fffaf3" stroke-width="6" stroke-linejoin="round"/>${bits}
      <g fill="#fff4e4"><ellipse cx="84" cy="86" rx="6" ry="8"/><ellipse cx="106" cy="86" rx="6" ry="8"/></g><g fill="#4b3236"><circle cx="85" cy="87" r="3"/><circle cx="107" cy="87" r="3"/></g>
      <path d="M90 101q6 4 12 0" fill="none" stroke="#633337" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  function slice(i,den) {
    const a=2*Math.PI*i/den-Math.PI/2,b=a+2*Math.PI/den;
    const point=t=>[56+42*Math.cos(t),56+42*Math.sin(t)].map(v=>v.toFixed(4)).join(' ');
    return 'M56 56L'+point(a)+'A42 42 0 0 1 '+point(b)+'Z';
  }
  function material(kind,uid) {
    if(kind==='pizza') return '<image href="'+(window.BOOK_FILES?.['pizza.webp']||'book/pizza.webp')+'" x="14" y="14" width="84" height="84" preserveAspectRatio="xMidYMid slice"/>';
    if(kind==='orange')return '<circle cx="56" cy="56" r="41" fill="#dc7924"/><circle cx="56" cy="56" r="38" fill="#ffe3a3"/><circle cx="56" cy="56" r="35" fill="#f6a436"/>'+Array.from({length:72},(_,j)=>{
      const t=j*2.39996,r=33*Math.sqrt((j+.5)/72),x=56+r*Math.cos(t),y=56+r*Math.sin(t);
      return '<ellipse cx="'+x+'" cy="'+y+'" rx=".8" ry="1.6" fill="#ffd68b" transform="rotate('+j*19+' '+x+' '+y+')"/>';
    }).join('');
    if(kind==='bread')return '<circle cx="56" cy="56" r="41" fill="#cca061"/><circle cx="56" cy="56" r="36" fill="#75804b"/>'+Array.from({length:85},(_,j)=>{
      const t=j*2.39996,r=33*Math.sqrt((j+.5)/85),x=56+r*Math.cos(t),y=56+r*Math.sin(t);
      return '<ellipse cx="'+x+'" cy="'+y+'" rx="1.5" ry=".8" fill="'+['#c6ae76','#586942','#a18b52'][j%3]+'" transform="rotate('+j*19+' '+x+' '+y+')"/>';
    }).join('');
    return '<circle cx="56" cy="56" r="41" fill="#ecddbb"/><circle cx="56" cy="56" r="38" fill="url(#'+uid+'loom)"/><circle cx="56" cy="56" r="36" fill="none" stroke="#a4443c" stroke-dasharray="1.3 2.3" stroke-width="2"/>';
  }
  function disk(den,start,reference=false) {
    const c=chapters[page],uid='bks-disk-'+(++serial);
    const wedge=(i)=>slice(i,den);
    const defs=`<defs><pattern id="${uid}loom" patternUnits="userSpaceOnUse" width="10" height="10"><path d="M0 0l10 10M10 0L0 10" stroke="#994938" stroke-width="1.6"/><path d="M5 1l4 4-4 4-4-4z" fill="none" stroke="#477361"/></pattern><g id="${uid}mat">${material(c.kind,uid)}</g></defs>`;
    let parts='';
    for(let i=0;i<den;i++){
      const idx=start+i,selected=reference?i===0:chosen.has(idx),d=wedge(i),t=(i+.5)*2*Math.PI/den-Math.PI/2;
      const off=selected?0:3.7,tx=(Math.cos(t)*off).toFixed(2),ty=(Math.sin(t)*off).toFixed(2);
      const x=56+26*Math.cos(t),y=56+26*Math.sin(t);
      const interaction=reference?'':`class="bks-piece" data-bks-piece="${idx}" tabindex="0" role="button" aria-pressed="${selected}" aria-label="الجزء ${digits(idx+1)}، ${selected?'مختار':'غير مختار'}"`;
      parts+=`<g ${interaction} style="--paper-dx:${(Math.cos(t)*4).toFixed(2)}px;--paper-dy:${(Math.sin(t)*4).toFixed(2)}px;--paper-delay:${i*15}ms" transform="translate(${tx} ${ty})"><defs><clipPath id="${uid}c${i}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#f1e9d4" stroke="#665944" stroke-width="1"/><g clip-path="url(#${uid}c${i})" opacity="${selected?1:.14}" pointer-events="none"><use href="#${uid}mat"/></g><path class="bks-seam" d="${d}" fill="none" stroke="${selected?'#614c30':'#786d55'}" stroke-width="1.1" stroke-dasharray="${selected?'none':'2 2'}"/>${selected?'<g transform="translate('+x+' '+y+')" aria-hidden="true"><circle r="4.8" fill="#27554b"/><path d="M-2 0l1.2 1.5L2.5-1.8" fill="none" stroke="white" stroke-width="1.2"/></g>':''}</g>`;
    }
    if(grouped&&!reference) for(let i=0;i<3;i++) parts+=`<path d="${slice(i,3)}" fill="none" stroke="#653c42" stroke-width="2.7" pointer-events="none"/>`;
    return `<svg viewBox="0 0 112 112" class="bks-unit" data-interactive role="group" aria-label="${reference?'نصف قرص مرجعي ثابت':c.title+'، وحدة مقسمة إلى '+digits(den)+' أجزاء متساوية'}">${defs}<circle cx="56" cy="58" r="44" fill="#ac946e" opacity=".16"/>${parts}<path d="M56 6l-3-4h6z" fill="#804733" aria-hidden="true"/></svg>`;
  }
  function controls(){
    const c=chapters[page],n=chosen.size;
    const counts=c.units===2||page===6;
    const duo=page===6?disk(2,0,true)+disk(4,0):Array.from({length:c.units},(_,i)=>disk(c.den,i*c.den)).join('');
    let tools='';
    if(page===6) tools='<button type="button" data-bks-action="align" aria-pressed="'+aligned+'">'+(aligned?'افصل القرصين':'طابِق القرصين')+'</button>';
    if(page===7) tools='<button type="button" data-bks-action="group" aria-pressed="'+grouped+'">'+(grouped?'أظهر الأسداس':'اجمع كل سُدسين')+'</button>';
    let readout=page===6?fraction(1,2)+'<span aria-hidden="true">'+(n===2?'=':'≠')+'</span>'+fraction(n,4):fraction(n,c.den);
    if(page===5&&n>c.den&&n%c.den)readout+='<span>=</span><b>'+digits(Math.floor(n/c.den))+'</b>'+fraction(n%c.den,c.den);
    return `<div class="bks-model"><div class="bks-disks ${counts?'bks-pair':''} ${aligned?'bks-aligned':''}" dir="ltr">${duo}</div><div class="bks-value" aria-live="polite"><div class="bks-equation" dir="ltr">${readout}</div><span>الأجزاء المختارة</span></div></div><div class="bks-tools">${tools}<button type="button" data-bks-action="clear">أزِل التحديد</button></div>`;
  }
  function render(id) {
    if(page!==id)reset(id);
    return `<div class="bks-scene" data-bks-id="${id}"><div class="bks-theatre"><span class="bks-crease" aria-hidden="true"></span><span class="bks-fold" aria-hidden="true"></span><div class="bks-paper-lift"><div class="bks-yarn-face"><div class="bks-pop">${portrait(id)}</div></div>${sticker(id)}</div></div><div data-bks-model>${controls()}</div><p class="bks-help">انقر على القطعة أو اسحبها إلى الوسط لتركيبها، وإلى الخارج لفكّها.</p></div>`;
  }
  function challenge(id) {
    const c=chapters[id];
    let ui='<button type="button" class="bks-check" data-bks-action="check">تحقّق من إجابتي</button>';
    if(c.mode==='identify')ui=`<div class="bks-identify" aria-label="أجزاء الكسر"><button data-bks-part="top" aria-label="العدد العلوي ${digits(c.start)}">${digits(c.start)}</button><button data-bks-part="line" aria-label="خط الكسر"><i></i></button><button data-bks-part="bottom" aria-label="العدد السفلي ${digits(c.den)}">${digits(c.den)}</button></div>`;
    if(c.mode==='simplify')ui='<div class="bks-choices">'+[[1,2],[1,3],[2,3]].map(([n,d])=>'<button type="button" data-bks-simple="'+n+'/'+d+'">'+fraction(n,d)+'</button>').join('')+'</div>';
    return '<div class="bks-question"><p>'+c.prompt+'</p>'+ui+'</div>';
  }
  function refresh(focus) {
    const box=document.querySelector('#kas-book [data-bks-model]');
    if(!box)return;
    box.innerHTML=controls();
    if(focus){const el=box.querySelector(focus);if(el)el.focus({preventScroll:true});}
  }
  function toggle(i, want, keyboard) {
    explored=true;
    if(want===undefined)want=!chosen.has(i);
    if(want)chosen.add(i); else chosen.delete(i);
    if(page===6)aligned=false;
    if(KasBook.effectsEnabled && typeof playWelcomePieceSound==='function' && window.KasBook?.effectsEnabled!==false && (typeof access==='undefined'||!access.quiet))playWelcomePieceSound(want);
    refresh(keyboard?'[data-bks-piece="'+i+'"]':null);
  }
  function answer(ok,hint){ if(typeof window.bookAnswer==='function')window.bookAnswer(ok,hint); }
  document.addEventListener('click',event=>{
    const el=event.target.closest('#kas-book [data-bks-piece],#kas-book [data-bks-action],#kas-book [data-bks-part],#kas-book [data-bks-simple]');
    if(!el)return;
    const c=chapters[page], {bksPiece,bksAction,bksPart,bksSimple}=el.dataset;
    if(bksPiece!==undefined){toggle(Number(bksPiece),undefined,event.detail===0);return;}
    if(bksPart){answer(bksPart===c.part,c.hint);return;}
    if(bksSimple){answer(chosen.size===2&&[0,2,4].some(i=>chosen.has(i)&&chosen.has(i+1))&&grouped&&bksSimple==='1/3',c.hint);return;}
    if(bksAction==='check'){
      const complete=chosen.size===c.target && (page!==6||aligned);
      answer(complete,page===6&&chosen.size===2&&!aligned?'اختر «طابِق القرصين» لمقارنة النصف مع الربعين.':c.hint);
      return;
    }
    explored=true;
    if(bksAction==='clear'){chosen.clear();aligned=false;}
    if(bksAction==='align'){
      aligned=!aligned;
      if(aligned){
        // Gather the chosen equal-size quarters consecutively before overlaying.
        chosen=new Set(Array.from({length:chosen.size},(_,i)=>i));
      }
    }
    if(bksAction==='group')grouped=!grouped;
    refresh(event.detail===0?'[data-bks-action="'+bksAction+'"]':null);
  });
  document.addEventListener('keydown',event=>{
    const el=event.target.closest('#kas-book [data-bks-piece]');
    if(el&&[' ','Enter'].includes(event.key)){event.preventDefault();toggle(Number(el.dataset.bksPiece),undefined,true);}
  });
  document.addEventListener('pointerdown',event=>{
    const el=event.target.closest('#kas-book [data-bks-piece]');
    if(!el || access.clickOnly)return;
    const svg=el.closest('svg'),rect=svg.getBoundingClientRect();
    drag={el,svg,id:event.pointerId,x:event.clientX,y:event.clientY,cx:rect.x+rect.width/2,cy:rect.y+rect.height/2,r:rect.width*.38,base:el.getAttribute('transform')};
    el.setPointerCapture?.(event.pointerId);
  });
  document.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.hypot(dx,dy)<6&&!drag.moved)return;
    drag.moved=true;const scale=112/drag.svg.getBoundingClientRect().width;
    drag.el.setAttribute('transform','translate('+dx*scale+' '+dy*scale+') '+drag.base);
  });
  function finish(event){
    if(!drag||drag.id!==event.pointerId)return;
    const d=drag;drag=null;
    if(!d.moved)return;
    d.el.setAttribute('transform',d.base);
    if(event.type==='pointercancel')return;
    toggle(Number(d.el.dataset.bksPiece),Math.hypot(event.clientX-d.cx,event.clientY-d.cy)<d.r,false);
  }
  document.addEventListener('pointerup',finish);
  document.addEventListener('pointercancel',finish);
  return {reset,render,challenge,portrait,beginChallenge};
})();
