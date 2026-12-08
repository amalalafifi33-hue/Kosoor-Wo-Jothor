/* Offline, versioned assessment. The seed identifies a form, never a learner. */
globalThis.FractionFinal = (() => {
  const version = 2, count = 7, minimumPercentage = 80, pass = Math.ceil(count * minimumPercentage / 100);
  const orderKeys = [0,1,2,3,4,5,6];
  const letters = ['أ','ب','ج'];
  const mod = (n,m) => ((n % m) + m) % m;
  const f = (n,d) => `${n}/${d}`;
  function mix(n) {
    n = Math.imul(n ^ (n >>> 16),0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16),0x45d9f3b);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function shuffle(seed) {
    const result = [...orderKeys];
    for (let i = count - 1; i > 0; i--) {
      const j = mix(seed+i*1013) % (i+1);
      [result[i],result[j]] = [result[j],result[i]];
    }
    return result;
  }
  function create(seed = Math.floor(Math.random()*0x100000000)) {
    seed >>>= 0;
    return {version, seed, run:0, order:shuffle(seed+10211),
      spots:Array.from({length:count},(_,i)=>mix(seed+i*131+1987)%3), finished:false};
  }
  const indexedArray = (array,length,test) =>
    Array.isArray(array) && array.length===length && Array.from(array).every(test);
  function valid(form) {
    return !!form && form.version===version && Number.isInteger(form.seed) && form.seed>=0 && form.seed<=0xffffffff &&
      Number.isSafeInteger(form.run) && form.run>=0 &&
      indexedArray(form.order,count,i=>Number.isInteger(i) && i>=0 && i<count) && new Set(form.order).size===count &&
      indexedArray(form.spots,count,i=>Number.isInteger(i) && i>=0 && i<3) && typeof form.finished==='boolean';
  }
  function next(form) {
    if (!valid(form) || form.run>=Number.MAX_SAFE_INTEGER-1) return create();
    const run = form.run+1;
    const runKey = Math.imul(run,2179) ^ (run / 0x100000000);
    let order;
    // A shuffled derangement prevents each skill returning at its previous position.
    for (let i = 0; i < 16; i++) {
      const candidate = shuffle(form.seed+runKey+i*1087);
      if (candidate.every((n,j)=>n!==form.order[j])) { order = candidate; break; }
    }
    if (!order) {
      const shift = 1+mix(form.seed+runKey)%(count-1);
      order = [...form.order.slice(shift),...form.order.slice(0,shift)];
    }
    return {version,seed:form.seed,run,order,
      spots:form.spots.map((prev,i)=>mod(prev+1+(mix(form.seed+runKey+i*1087)&1),3)),finished:false};
  }

  function questions(form) {
    if (!valid(form)) return [];
    const {seed,run,order,spots} = form;
    // The small cycle changes each skill's numbers every attempt; different skills have independent starting points.
    const step = (slot,period) => mod(mix(seed+slot*2753)+run%period,period);
    const choice = (slot,concept,pattern,prompt,key,wrong,why) => {
      const options = mix(seed+Math.imul(run,167)+slot)&1 ? [...wrong].reverse() : [...wrong];
      options.splice(spots[slot],0,key);
      if (Array.isArray(key)) {
        const labels = letters.map(letter=>`الشريط ${letter}`);
        return {concept,pattern,prompt,kind:'choice',key:labels[spots[slot]],options:labels,
          diagrams:options,correct:spots[slot],why};
      }
      return {concept,pattern,prompt,kind:'choice',key,options,correct:spots[slot],why};
    };
    const field = (label,key,min=0,max=24) => ({label,key,min,max});
    const number = (concept,pattern,prompt,fields,key,why,givenDenominator) =>
      ({concept,pattern,prompt,kind:'number',fields,key,why,...(givenDenominator ? {givenDenominator} : {})});

    const parts = 3+step(0,4);
    const widths = Array(parts).fill(4);
    // All three strips have the same total length and the same number of pieces.
    const unevenOne = [...widths]; unevenOne[0] = 3; unevenOne[parts-1] = 5;
    const unevenTwo = [...widths]; unevenTwo[parts-2] = 6; unevenTwo[parts-1] = 2;
    const unitD = 3+step(1,6);
    const termN = 2+step(2,6), termD = termN+3;
    const dyeN = 1+step(3,6), dyeD = dyeN+3;
    const cmpN = 1+step(4,4), cmpA = cmpN+2, cmpB = cmpA+2+(mix(seed+711)&1);
    const eqN = 1+step(5,4), eqD = eqN+2, eqK = 2+(mix(seed+41)&1);
    const x = 1+step(6,4), y = x+1+(mix(seed+651)&1), opD = x+y+2, subtract = Boolean(run%2);
    const opN = subtract ? y : x+y;
    const drawing = {concept:'representation',pattern:'build-embroidered',kind:'construct',partCount:dyeD,
      target:dyeN,key:f(dyeN,dyeD),
      prompt:`أمامك شريط تطريز مقسّم إلى ${dyeD} أجزاء متساوية. طرّز الكسر ${f(dyeN,dyeD)} بتحديد الأجزاء.`,
      why:`يمثّل البسط ${dyeN} عدد الأجزاء المطرّزة، بينما يمثّل المقام ${dyeD} جميع الأجزاء المتساوية.`};
    const tasks = [
      choice(0,'equal','choose-equal-strip',`أيّ شريط قُسّم إلى ${parts} أجزاء متساوية تصلح لتكرار الزخرفة نفسها؟`,widths,[unevenOne,unevenTwo],
        `عدد الأجزاء وحده لا يكفي. في الشريط الصحيح عرض كل جزء ${widths[0]} وحدات، لذلك جميعها متساوية.`),
      choice(1,'unit','one-jaffa-orange-part',`قسّمنا برتقالة يافا إلى ${unitD} أجزاء متساوية. ما الكسر الذي يمثّل جزءًا واحدًا منها؟`,f(1,unitD),[f(1,unitD-1),f(2,unitD)],
        `المأخوذ جزء واحد، فالبسط ١. وعدد جميع الأجزاء المتساوية ${unitD}، فهو المقام.`),
      number('terms','enter-numerator-denominator',`في الكسر ${f(termN,termD)}، اكتب البسط ثم المقام.`,
        [field('البسط',termN),field('المقام',termD,1)],f(termN,termD),
        `العدد فوق خط الكسر هو البسط ${termN}، والعدد تحته هو المقام ${termD}.`),
      drawing,
      choice(4,'compare','compare-same-numerator',`أخذت ليان ${f(cmpN,cmpA)} من رغيف زعتر، وأخذ زيد ${f(cmpN,cmpB)} من رغيف زعتر مماثل. أيّ كسر أكبر؟`,
        f(cmpN,cmpA),[f(cmpN,cmpB),'الكسران متساويان'],
        `الرغيفان متساويا الحجم، وأخذ كلّ منهما العدد نفسه من القطع. أجزاء الرغيف المقسّم إلى ${cmpA} أكبر من أجزاء الرغيف المقسّم إلى ${cmpB}.`),
      number('equivalent','build-equivalent-numerator',`أكمل بسط كسر مقامه ${eqD*eqK} ويكافئ ${f(eqN,eqD)} من شريط تطريز.`,
        [field('البسط',eqN*eqK)],f(eqN*eqK,eqD*eqK),
        `ضربنا المقام ${eqD} في ${eqK}، فنضرب البسط ${eqN} في العدد نفسه. يصبح الكسر ${f(eqN*eqK,eqD*eqK)} دون أن يتغيّر المقدار.`,eqD*eqK),
      number('operations','produce-same-denominator',subtract
        ? `كان ${f(x+y,opD)} من صندوق الصابون النابلسي ممتلئًا، فبيع منه ${f(x,opD)} من سعة الصندوق. اكتب الكسر الباقي بالمقام نفسه دون تبسيط.`
        : `ملأ سليم ${f(x,opD)} من زجاجة زيت الزيتون، وأضافت أخته ${f(y,opD)} من سعتها. اكتب كسر الامتلاء بالمقام نفسه دون تبسيط.`,
        [field('البسط',opN),field('المقام',opD,1)],f(opN,opD),
        subtract
          ? `نطرح ${x} من ${x+y} فيبقى ${opN} في البسط. الحجم الذي يمثّله الجزء ثابت، فيبقى المقام ${opD}.`
          : `نجمع ${x} و${y} فنحصل على ${opN} في البسط. الحجم الذي يمثّله الجزء ثابت، فيبقى المقام ${opD}.`)
    ];
    return order.map(i=>tasks[i]);
  }

  function integer(value) {
    if (typeof value==='number') return Number.isSafeInteger(value) ? value : NaN;
    if (typeof value!=='string') return NaN;
    const ascii = value.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)-(d<='٩' ? 0x660 : 0x6f0)));
    return /^\d{1,3}$/.test(ascii) ? Number(ascii) : NaN;
  }
  function answerReady(q,answer) {
    if (!q) return false;
    if (q.kind==='choice') return Number.isInteger(answer) && answer>=0 && answer<q.options.length;
    if (q.kind==='number') return indexedArray(answer,q.fields.length,(entry,i)=>{
      const n = integer(entry), {min,max} = q.fields[i];
      return Number.isFinite(n) && n>=min && n<=max;
    });
    if (q.kind==='construct') return Array.isArray(answer) && answer.length>0 && answer.length<=q.partCount &&
      Array.from(answer).every(i=>Number.isInteger(i) && i>=0 && i<q.partCount) && new Set(answer).size===answer.length;
    return false;
  }
  function correctAnswer(q) {
    if (!q) return null;
    if (q.kind==='choice') return q.correct;
    if (q.kind==='number') return q.fields.map(field=>String(field.key));
    if (q.kind==='construct') return Array.from({length:q.target},(_,i)=>i);
    return null;
  }
  function grade(q,answer) {
    if (!answerReady(q,answer)) return null;
    if (q.kind==='choice') return {selected:q.options[answer],right:answer===q.correct};
    if (q.kind==='construct') return {selected:f(answer.length,q.partCount),right:answer.length===q.target};
    const numbers = answer.map(integer);
    const selected = q.givenDenominator ? f(numbers[0],q.givenDenominator) :
      numbers.length===2 ? f(...numbers) : String(numbers[0]);
    return {selected,right:q.fields.every((field,i)=>field.key===numbers[i])};
  }
  function evaluate(form,answers) {
    if (!valid(form) || !Array.isArray(answers) || answers.length!==count) return null;
    const items = questions(form);
    const results = items.map((q,i)=>grade(q,answers[i]));
    if (results.some(result=>!result)) return null;
    const rows = items.map((q,i)=>({...q,...results[i]}));
    const score = rows.filter(item=>item.right).length;
    return {score,percent:Math.round(score*1000/count)/10,passed:score>=pass,rows};
  }
  return {version,count,pass,minimumPercentage,create,valid,next,questions,answerReady,correctAnswer,grade,evaluate};
})();
