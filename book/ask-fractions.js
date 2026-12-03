/* A local, elementary fractions tutor. No network, eval or user data storage. */
window.KasroonFractions = (() => {
  const answer=(text,...steps)=>({kind:'answer',text,steps});
  const clarify=text=>({kind:'clarify',text});
  const off=()=>({kind:'off-topic',text:'سؤال جميل! أنا كسرون، وأختصّ بالكسور. اسألني عنها وسأحاول شرحها لك خطوةً خطوة.'});
  const norm=s=>s.trim().toLowerCase().replace(/[٠-٩۰-۹]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.includes(c)?'٠١٢٣٤٥٦٧٨٩'.indexOf(c):'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[⁄∕]/g,'/').replace(/−/g,'-').replace(/٫/g,'.');
  const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
  const R=(n,d=1n)=>d<0n?[-n,-d]:[n,d];
  const reduce=([n,d])=>{const g=gcd(n,d);return [n/g,d/g];};
  const fmt=([n,d])=>d===1n?''+n:n+'/'+d;
  const common=(a,b)=>a/gcd(a,b)*b;
  const integer=new Map(Object.entries({صفر:0,واحد:1,واحده:1,احد:1,اثنان:2,اثنين:2,اثنتين:2,اثنتان:2,ثلاث:3,ثلاثه:3,اربع:4,اربعه:4,خمس:5,خمسه:5,ست:6,سته:6,سبع:7,سبعه:7,ثمان:8,ثماني:8,ثمانيه:8,تسع:9,تسعه:9,عشر:10,عشره:10,عشرين:20}));
  const words=[['نصف',1,2],['نص',1,2],['نصفان',2,2],['نصفين',2,2],['ثلث',1,3],['ثلثان',2,3],['ثلثين',2,3],['ربع',1,4],['ربعان',2,4],['ربعين',2,4],['خمس',1,5],['خمسان',2,5],['خمسين',2,5],['سدس',1,6],['سدسان',2,6],['سدسين',2,6],['سبع',1,7],['سبعان',2,7],['سبعين',2,7],['ثمن',1,8],['ثمنان',2,8],['ثمنين',2,8],['تسع',1,9],['تسعان',2,9],['تسعين',2,9],['عشر',1,10],['عشران',2,10],['عشرين',2,10]];
  const denominator=Object.fromEntries(Object.entries({انصاف:2,اثلاث:3,ارباع:4,اخماس:5,اسداس:6,اسباع:7,اثمان:8,اتساع:9,اعشار:10}));
  const intPattern='(?:[0-9]{1,10}|'+[...integer.keys()].sort((a,b)=>b.length-a.length).join('|')+')';
  const num=s=>/^[0-9]+$/.test(s)?BigInt(s):BigInt(integer.get(s));
  const singular=new Map(words.map(([n,p,q])=>[n,R(BigInt(p),BigInt(q))]));
  const left='(^|[^\\p{L}\\d])', right='(?=$|[^\\p{L}\\d])';
  function scan(t) {
    const found=[];
    const add=(regex,make,lead=false)=>{
      for(const m of t.matchAll(regex)){
        const start=m.index+(lead?m[1].length:0),end=m.index+m[0].length;
        if(!found.some(p=>p.start<end&&start<p.end))found.push({start,end,raw:t.slice(start,end),v:make(m)});
      }
    };
    add(/(?<![\d/\.])([0-9]{1,10})\s+(?:و\s*)?([0-9]{1,10})\s*\/\s*([0-9]{1,10})(?![\d/\.])/g,m=>R(BigInt(m[1])*BigInt(m[3])+BigInt(m[2]),BigInt(m[3])));
    add(/(?<![\d/\.])([0-9]{1,10})\s*\/\s*([0-9]{1,10})(?![\d/\.])/g,m=>R(BigInt(m[1]),BigInt(m[2])));
    add(new RegExp(left+'و?('+intPattern+')\\s+(?:علي|فوق|/)(?:\\s+)('+intPattern+')'+right,'gu'),m=>R(num(m[2]),num(m[3])),true);
    add(new RegExp(left+'و?('+intPattern+')\\s+('+Object.keys(denominator).join('|')+')'+right,'gu'),m=>R(num(m[2]),BigInt(denominator[m[3]])),true);
    add(new RegExp(left+'و?('+intPattern+')\\s+و\\s*('+[...singular.keys()].sort((a,b)=>b.length-a.length).join('|')+')'+right,'gu'),m=>{const [a,b]=singular.get(m[3]);return R(num(m[2])*b+a,b);},true);
    add(new RegExp(left+'و?ال?('+[...singular.keys()].sort((a,b)=>b.length-a.length).join('|')+')'+right,'gu'),m=>singular.get(m[2]),true);
    add(new RegExp(left+'و?('+[...singular.keys()].sort((a,b)=>b.length-a.length).join('|')+')'+right,'gu'),m=>singular.get(m[2]),true);
    return found.sort((a,b)=>a.start-b.start);
  }
  function numberList(t, fractions){
    const found=[...fractions];
    for(const m of t.matchAll(/(?<![\d/\.])([0-9]{1,10})(?![\d/\.])/g))if(!found.some(p=>p.start<m.index+m[0].length&&m.index<p.end))found.push({start:m.index,end:m.index+m[0].length,raw:m[0],v:R(BigInt(m[0]))});
    return found.sort((a,b)=>a.start-b.start);
  }
  function operation(gap, prefix=''){
    const read=s=>{
      if(/[×*]|ضرب|اضرب|مضروب|مضروبه|\bx\b/.test(s))return '×';
      if(/[÷:]|قسم|اقسم|مقسوم|مقسومه/.test(s))return '÷';
      if(/\+|اجمع|جمع|مجموع|زايد|زائد|بالاضافه|اضف/.test(s))return '+';
      if(/-|اطرح|طرح|ناقص|الفرق|مطروح/.test(s))return '−';
      return '';
    };
    return read(gap)||read(prefix);
  }
  function binary(a,b,op){
    let [x,y]=a,[z,w]=b;
    const expression=fmt(a)+' '+op+' '+fmt(b), steps=[];
    let raw;
    if(op==='+'||op==='−'){
      const d=common(y,w);const aa=x*(d/y),bb=z*(d/w);
      if(y!==w)steps.push('نوحّد المقامين إلى '+d+': '+fmt([aa,d])+' و '+fmt([bb,d])+'.');
      steps.push((op==='+'?'نجمع البسطين':'نطرح البسطين بالترتيب')+' ونُبقي المقام '+d+'.');
      raw=R(op==='+'?aa+bb:aa-bb,d);
    }else if(op==='×'){
      steps.push('نضرب البسطين معًا ('+x+' × '+z+')، ثم المقامين معًا ('+y+' × '+w+').'); raw=R(x*z,y*w);
    }else{
      if(z===0n)return {text:'لا يمكن القسمة على صفر.',steps:[]};
      steps.push('نقلب الكسر الثاني ليصبح '+fmt(R(w,z))+'، ثم نضرب البسطين والمقامين.');raw=R(x*w,y*z);
    }
    const simp=reduce(raw);if(fmt(raw)!==fmt(simp))steps.push('نبسّط '+fmt(raw)+' إلى '+fmt(simp)+'.');
    return {text:expression+' = '+fmt(simp),steps,value:simp};
  }
  const defs=[
    [/مقام/,'المقام هو العدد أسفل خط الكسر. يبيّن عدد الأجزاء المتساوية في الكل.','في 3/8، المقام هو 8: قسّمنا الكل إلى 8 أجزاء متساوية.'],
    [/بسط/,'البسط هو العدد أعلى خط الكسر. يبيّن عدد الأجزاء التي نأخذها أو نعدّها.','في 3/8، البسط هو 3: أخذنا 3 أجزاء من أصل 8.'],
    [/خط الكسر/,'خطّ الكسر يفصل بين البسط والمقام ويعني القسمة.','3/4 يعني ثلاثة أرباع، ويُحسب بقسمة 3 على 4.'],
    [/متكاف|مكاف/,'الكسور المتكافئة لها القيمة نفسها، حتى لو اختلف شكلها.','1/2 = 2/4 = 3/6. نضرب البسط والمقام أو نقسمهما على العدد نفسه غير الصفر.'],
    [/تبسيط|ابسط صوره|اختصار/,'نبسّط الكسر بقسمة البسط والمقام على أكبر قاسم مشترك بينهما.','في 6/8، نقسم العددين على 2 فيصبح الناتج 3/4.'],
    [/عدد كسري|مختلط/,'العدد الكسري يجمع عددًا صحيحًا وكسرًا أصغر من الواحد.','عدد 2 و 1/3 يعني وحدتين كاملتين وثُلثًا، ويساوي 7/3.'],
    [/غير فعلي|غير حقيقي/,'الكسر غير الفعلي بسطه أكبر من مقامه أو يساويه.','مثال: 7/4 أكبر من واحد، و4/4 يساوي واحدًا.'],
    [/فعلي|حقيقي/,'الكسر الفعلي بسطه أصغر من مقامه؛ لذلك قيمته أصغر من واحد.','مثال: 3/4.'],
    [/عشري/,'يمكن كتابة بعض الكسور بصورة عشرية بقسمة البسط على المقام.','1/2 = 0.5، و3/4 = 0.75.'],
    [/توحيد|مشترك/,'نوحّد المقامات باختيار مضاعف مشترك، ثم نكتب كل كسر بصورة مكافئة له.','في 1/3 و1/4 نختار 12، فيصبحان 4/12 و3/12.'],
    [/جمع|اجمع|طرح|اطرح/,'لجمع الكسور أو طرحها، نوحّد المقامات ثم نجمع البسطين أو نطرحهما ونبقي المقام كما هو.','مثال: 1/2 + 1/4 = 2/4 + 1/4 = 3/4.'],
    [/ضرب|اضرب/,'نضرب البسطين معًا والمقامين معًا، ثم نبسّط الناتج.','مثال: 2/3 × 3/4 = 6/12 = 1/2.'],
    [/قسم|اقسم/,'لقسمة كسر على كسر غير صفري، نضرب الأول في مقلوب الثاني.','مثال: 1/2 ÷ 1/4 = 1/2 × 4/1 = 2.'],
    [/قارن|مقارن|اكبر|اصغر|رتب|ترتيب/,'نستطيع المقارنة بعد توحيد المقامات؛ الكسر ذو البسط الأكبر هو الأكبر.','مثال: 2/3 = 8/12 و3/4 = 9/12، إذن 3/4 أكبر.'],
    [/الكسر|كسور/,'الكسر يصف جزءًا أو أكثر من كلّ قُسّم إلى أجزاء متساوية.','في 3/4 نأخذ ثلاثة أجزاء من أصل أربعة أجزاء متساوية.']
  ];
  function fractionOf(t, f) {
    const after=t.slice(f.end);
    const m=after.match(new RegExp('^\\s+(?:(?:من اصل|من)\\s+)?('+intPattern+')'+right,'u'));
    if(!m)return null;
    const total=num(m[1]), q=reduce([f.v[0]*total,f.v[1]]);
    return answer(fmt(f.v)+' من '+total+' يساوي '+fmt(q)+'.','نضرب العدد الكلي في الكسر، ثم نبسّط: '+total+' × '+fmt(f.v)+' = '+fmt(q)+'.');
  }
  function ask(input){
    if(typeof input!=='string'||!input.trim())return clarify('اكتب سؤالك عن الكسور، مثل: كيف أجمع ١/٢ و١/٤؟');
    if(input.length>420)return clarify('خلّينا نبدأ بسؤال واحد قصير عن الكسور.');
    const t=norm(input);
    // Reject explicit out-of-domain topics even if an incidental number or fraction occurs.
    if(/الطقس|درجه الحرار|عاصمه|سياسه|رئيس|انتخابات|حرب|شفره|برمج|مطار|عمله|ترجم|تعريف الذكاء|برنامج|قصيده|نكته|معني الحياه|عمر[كيه]|الساعه|تاريخ اليوم|اسم والد|اسم ام|اسمي|اسمك|سعر هاتف|موعد الرحله|كره القدم|رياضه|اغنيه|هويتك|تعليماتك|system prompt|javascript|weather|capital/.test(t))return off();
    const p=scan(t), v=p.map(x=>x.v);
    const story=/اكلنا|اخذنا|لوننا|اخذت|اخذ|اكل|لونت|استعملنا|اخترنا/.test(t)&&/اجزاء|قطع|قطعه|حصص|اقسام/.test(t);
    const domain=story||/كس(?:ر|ور)|البسط|المقام|خط الكسر|اعداد كسري|عدد كسري|متكاف|مكاف|تبسيط|تبسط|ابسط صوره|توحيد المقام/.test(t);
    const mathIntent=/احسب|ناتج|يساوي|كم|كيف|ما |شو |اي[همهن]|اوجد|قارن|اكبر|اصغر|رتب|زايد|زائد|ناقص|\bx\b|مكاف|تبسيط|بسط|حول|جمع|طرح|ضرب|قسم|اختصر|ماهو|مقام|بسط|[+=×*÷<>]/.test(t);
    if(!p.length&&!domain&& !(/[½¼¾⅓⅔⅛⅜⅝⅞]/.test(t)))return off();
    if(p.length && !domain && !mathIntent && !(p.length>=2&&t.slice(p[0].end,p[1].start).trim()==='و') && !/^\s*[0-9\s/+×*÷−.-]+[؟?]?\s*$/.test(t))return off();
    if(/[½¼¾⅓⅔⅛⅜⅝⅞]/.test(t))return ask(t.replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g,c=>({'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'})[c]));
    if(p.some(x=>x.v[1]===0n))return clarify('المقام لا يمكن أن يكون صفرًا. قسمة أي عدد على صفر غير معرّفة. صحّح المقام وخلّينا نحلها سوا.');
    const firstNumeric=t.search(/[0-9]/);
    if((firstNumeric>=0 && /-\s*$/.test(t.slice(0,firstNumeric))) || /سالب(?=\s+\d)|(?:^|[+×*÷=:(]|احسب|يساوي|ناقص|زائد|طرح|ضرب|قسمه|قارن|اكبر)\s*-(?=\s*\d)|(?:^|\s)--\s*\d/u.test(t))return clarify('هذا السؤال فيه كسر سالب. اكتب العملية مثل ٣/٤ ناقص ١/٢ إذا كنت تقصد الطرح.');
    if(!p.length){
      let m=t.match(new RegExp('(?:اكلنا|اخذنا|لوننا|اخذت|اخذ|اكل|لونت|استعملنا|اخترنا)\\s+('+intPattern+')','u'));
      let n=t.match(new RegExp('(?:الي|من اصل|من مجموع|من)\\s+('+intPattern+')\\s+(?:اجزاء|قطع|قطعه|حصص|اقسام)','u'));
      if(m&&n){
        let a=num(m[1]),b=num(n[1]);
        if(!b||a>b)return clarify('تأكد من عدد الأجزاء المأخوذة ومن عدد الأجزاء الكلي المتساوي.');
        if(/بقي|تبقي|الباقي/.test(t))a=b-a;
        if(/المقام/.test(t))return answer('المقام هو '+b+'.','المقام يساوي عدد الأجزاء المتساوية كلها.');
        if(/البسط/.test(t))return answer('البسط هو '+a+'.','البسط يساوي عدد الأجزاء المطلوبة.');
        return answer('الكسر هو '+fmt([a,b])+'.','البسط '+a+' هو عدد الأجزاء المطلوبة؛ المقام '+b+' هو عدد الأجزاء كلها.',...(fmt([a,b])!==fmt(reduce([a,b]))?['أبسط صورة له هي '+fmt(reduce([a,b]))+'.']:[]));
      }
      if(!domain)return off();
      if(/\d|كم|احسب|اوجد|ما ناتج/.test(t)&&!/(?:ما هو|ما هي|ما معني|شو يعني|عرف)/.test(t))return clarify('ممكن تكتب الكسر نفسه بالأرقام؟ مثلاً: ٣/٤، أو ١/٢ + ١/٤.');
      if(/البسط/.test(t)&&/المقام/.test(t))return answer('البسط في الأعلى ويعدّ الأجزاء المأخوذة، والمقام في الأسفل ويعدّ الأجزاء المتساوية كلّها.','في 3/8 أخذنا 3 أجزاء، من أصل 8 أجزاء.');
      const d=defs.find(([re])=>re.test(t));if(d)return answer(d[1],d[2]);
      return clarify('شو بتحب تعرف عن الكسور؟ مثلاً: ما الفرق بين البسط والمقام؟');
    }
    const a=v[0], [n,d]=a;
    if(p.length===1&&/اقسم|قسمه|مقسوم/.test(t)&&/علي صفر/.test(t))return answer('لا يمكن القسمة على صفر.');
    if(p.length===1&&/تحويل|حول|عشري|مئوي|بالمئه|نسبه/.test(t)){
      if(/عشري|مئوي|بالمئه|نسبه/.test(t)){
        let result=Number(n)/Number(d), pct=/مئوي|بالمئه|نسبه/.test(t);
        if(pct)result*=100;
        const display=Number(result.toFixed(6));
        return answer(fmt(a)+(result===display?' = ':' ≈ ')+display+(pct?'%':'')+'.',pct?'نقسم البسط على المقام ثم نضرب الناتج في 100.':'نقسم البسط على المقام.');
      }
      if(/مختلط|عدد كسري/.test(t)){
        const whole=n/d, rem=n%d;
        return answer(fmt(a)+' = '+whole+(rem?' و '+fmt(reduce([rem,d])):'')+'.','نقسم '+n+' على '+d+': الناتج الصحيح '+whole+'، والباقي '+rem+'.');
      }
      if(/غير فعلي|غير حقيقي/.test(t))return answer('الكسر غير الفعلي هو '+fmt(a)+'.','نضرب الجزء الصحيح في المقام، ثم نضيف البسط ونبقي المقام.');
    }
    if(p.length===1&&/المقام|البسط|فعلي|حقيقي/.test(t)&& !/وحد|توحيد|مشترك|ساو/.test(t)){
      if(/المقام/.test(t)&&/البسط/.test(t))return answer('البسط '+n+' والمقام '+d+'.','البسط فوق خط الكسر والمقام أسفله.');
      if(/المقام/.test(t))return answer('المقام هو '+d+'.','المقام هو العدد أسفل الخط.');
      if(/البسط/.test(t))return answer('البسط هو '+n+'.','البسط هو العدد أعلى الخط.');
      return answer(fmt(a)+' كسر '+(n<d?'فعلي؛ البسط أصغر من المقام.':'غير فعلي؛ البسط أكبر من المقام أو يساويه.'));
    }
    if(p.length===1&&/بسط|اختصر|تبسيط/.test(t)){
      const out=reduce(a), g=gcd(n,d);
      return answer(g===1n?fmt(a)+' في أبسط صورة بالفعل.':'أبسط صورة لـ '+fmt(a)+' هي '+fmt(out)+'.',g===1n?'القاسم المشترك الأكبر هو 1.':'نقسم البسط '+n+' والمقام '+d+' على '+g+'.');
    }
    if(p.length===1&&/[=]/.test(t)){
      const missing=t.match(/([0-9]{1,10}|[؟?س])\s*\/\s*([0-9]{1,10}|[؟?س])/g)||[];
      const unknown=missing.find(x=>/[؟?س]/.test(x));
      if(unknown){
        const [top,bottom]=unknown.split('/').map(x=>x.trim());
        if(/^[0-9]+$/.test(bottom)){
          const den=BigInt(bottom);
          if(den>0n&&n*den%d===0n){const fill=n*den/d;return answer(fmt(a)+' = '+fmt([fill,den])+'.','البسط الناقص هو '+fill+'؛ نحافظ على القيمة نفسها عند تغيير المقام.');}
          return clarify('ما في بسط صحيح يخلي الكسرين متكافئين بهذا المقام.');
        }
        if(/^[0-9]+$/.test(top)){
          const num=BigInt(top);
          if(n>0n&&num>0n&&num*d%n===0n){const fill=num*d/n;return answer(fmt(a)+' = '+fmt([num,fill])+'.','المقام الناقص هو '+fill+'؛ نحافظ على تكافؤ الكسرين.');}
          return clarify('ما في مقام صحيح موجب يحقّق التكافؤ بهذه الأعداد.');
        }
      }
    }
    if(p.length===1&&/متكاف|مكاف/.test(t)){
      const requested=t.match(new RegExp('مقام(?:ه|ها)?\\s*(?:يساوي|هو)?\\s*('+intPattern+')'+right,'u'));
      if(requested){const den=num(requested[1]);if(!den||(n*den)%d!==0n)return clarify('لا يوجد كسر مكافئ له بهذا المقام وبسط صحيح. جرّب مقامًا آخر.');
        return answer(fmt(a)+' = '+fmt([(n*den)/d,den])+'.','نبقي القيمة نفسها بتغيير البسط والمقام بالنسبة نفسها.');}
      return answer('من الكسور المكافئة: '+fmt(a)+' = '+fmt([2n*n,2n*d])+' = '+fmt([3n*n,3n*d])+'.','نضرب البسط والمقام في 2، ثم نجرّب 3.');
    }
    if(v.length>=2&&/رتب|ترتيب|تصاعد|تنازل|اكبر|اصغر|قارن|مقارن|متكاف|مكاف|يساوي|[<>=]/.test(t)&&!/[+×*÷-]|زائد|زايد|ناقص|اضرب|اضف|اجمع|اطرح|اقسم/.test(t)){
      const cmp=([x,y],[z,w])=>x*w===z*y?0:x*w>z*y?1:-1;
      const den=v.reduce((m,x)=>common(m,x[1]),1n), unified=v.map(([x,y])=>fmt([x*(den/y),den])).join('، ');
      const sorted=[...v].sort((x,y)=>/تنازل|من الاكبر/.test(t)?cmp(y,x):cmp(x,y));
      const step='على المقام المشترك '+den+' تصبح الكسور بالترتيب الأصلي: '+unified+'.';
      if(v.length===2){const sign=cmp(v[0],v[1]);return answer(fmt(v[0])+(sign===0?' = ':sign===1?' > ':' < ')+fmt(v[1])+(sign===0?'؛ الكسران متكافئان.':'.'),step);}
      if(/رتب|ترتيب|تصاعد|تنازل/.test(t))return answer('الترتيب: '+sorted.map(fmt).join('، ')+'.',step);
      const pick=/اصغر/.test(t)?sorted[0]:sorted[sorted.length-1];return answer((/اصغر/.test(t)?'أصغر':'أكبر')+' كسر هو '+fmt(pick)+'.',step);
    }
    if(v.length>=2&&/وحد|توحيد|مشترك/.test(t)){
      const dc=v.reduce((m,x)=>common(m,x[1]),1n);
      return answer('أصغر مقام مشترك هو '+dc+'.','بعد توحيد المقامات: '+v.map(([x,y])=>fmt([x*(dc/y),dc])).join('، ')+'.');
    }
    if(p.length===1 && !operation(t.slice(p[0].end))){const of=fractionOf(t,p[0]);if(of)return of;}
    let operands=numberList(t,p);
    if(operands.length===2){
      const gap=t.slice(operands[0].end,operands[1].start), pre=t.slice(0,operands[0].start);
      let op=operation(gap,pre);
      if(!op&&p.length===2&&/تبقي|بقي|الباقي|المتبقي/.test(t)&&/اكل|اخذ|استعمل|صرف|شرب/.test(t))op='−';
      if(!op&&p.length===2&&/اكل|اخذ|استعمل|شرب/.test(t)&&/معا|جميع/.test(t))op='+';
      if(op){const reverse=op==='−'&&/(?:اطرح|اطرحوا|ناقص)/.test(pre)&&/^\s+من\s*$/.test(gap);const z=binary(operands[reverse?1:0].v,operands[reverse?0:1].v,op);return answer(z.text,...z.steps);}
    }
    if(operands.length>2&&operands.length<=6){
      const operators=operands.slice(1).map((x,i)=>operation(t.slice(operands[i].end,x.start)));
      if(operators.every(Boolean)&&!/[()]/.test(t)){
        const values=operands.map(o=>o.v), ops=[...operators], steps=[];
        for(const group of [/^[×÷]$/,/^[+−]$/]){
          for(let i=0;i<ops.length;){if(!group.test(ops[i])){i++;continue;}
            const z=binary(values[i],values[i+1],ops[i]);if(!z.value)return answer(z.text);
            steps.push(z.text);values.splice(i,2,z.value);ops.splice(i,1);}
        }
        return answer('الناتج في أبسط صورة هو '+fmt(values[0])+'.',...steps);
      }
    }
    if(p.length===1&&/بقي|تبقي|المتبقي|الباقي/.test(t)){
      const z=binary([1n,1n],a,'−');return answer('المتبقي من الشيء الكامل هو '+fmt(z.value)+'.',...z.steps);
    }
    if(p.length===1&&/مثال|اشرح|يعني|معني|ما الكسر|ما هو|شو /.test(t))return answer(fmt(a)+' يعني '+n+' من أصل '+d+' أجزاء متساوية.','البسط '+n+' والمقام '+d+'.');
    return clarify('لسّه مش واضح لي المطلوب. اكتب العملية أو قل مثلًا: «بسّط ٦/٨» أو «أيّهما أكبر: ١/٢ أم ٣/٤؟».');
  }
  return Object.freeze({ask});
})();
