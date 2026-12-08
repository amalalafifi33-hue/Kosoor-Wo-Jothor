/* Stable assessment forms: new values and positions on retake; no network or named seed. */
globalThis.FractionFinal = (() => {
  const count = 6, pass = 5;
  const mod = (n, m) => ((n % m) + m) % m;
  function mix(n) {
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return (n ^ (n >>> 16)) >>> 0;
  }
  const gcd = (a,b) => b ? gcd(b, a % b) : a;
  const f = (n,d) => `${n}/${d}`;
  function create(seed = Math.floor(Math.random() * 0x100000000)) {
    seed >>>= 0;
    return {seed, run:0, spots:Array.from({length:count}, (_,i)=>mix(seed+i*131) % 3), finished:false};
  }
  function valid(form) {
    return !!form && Number.isInteger(form.seed) && form.seed >= 0 && form.seed <= 0xffffffff &&
      Number.isSafeInteger(form.run) && form.run >= 0 && Array.isArray(form.spots) && form.spots.length === count &&
      form.spots.every(i=>Number.isInteger(i) && i >= 0 && i < 3) && typeof form.finished === 'boolean';
  }
  function next(form) {
    if (!valid(form) || form.run >= Number.MAX_SAFE_INTEGER - 1) return create();
    const run = form.run + 1;
    return {seed:form.seed, run, spots:form.spots.map((prev,i)=>mod(prev+1+(mix(form.seed+run*2179+i*1087)&1),3)), finished:false};
  }
  function questions(form) {
    const {seed, run, spots} = form;
    const step = (slot, period) => mod(mix(seed + slot*2753) + run % period, period);
    const q = (slot, concept, pattern, prompt, key, wrong, why) => {
      const options = mix(seed + run*167 + slot) & 1 ? [...wrong].reverse() : [...wrong];
      options.splice(spots[slot],0,key);
      return {concept, pattern, prompt, key, options, correct:spots[slot], why};
    };

    const a = 2 + step(0,7), ad = a + 2;
    const b = 2 + step(1,4), bd = 2*b + 1 + (mix(seed+109)&1);
    const en = 1 + step(2,5), ed = en + 2;
    const x = 1 + step(3,4), y = x + 1 + (mix(seed+651)&1), sum = x+y, sd = sum+2;
    const reduced = [[1,2],[1,3],[2,3],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,6],[5,6]];
    const [pn,pd] = reduced[step(4,reduced.length)];
    const scale = 2 + (pd <= 4 ? mix(seed+41)&1 : 0), td = pd*scale, delta = pn*scale;
    const sub = 1 + step(7,td-delta-1), minuend = delta+sub;
    const t = gcd(delta,td);
    const low = 1 + step(5,6), high = low+4, cd = high+2;
    return [
      q(0,'terms','numerator',`في الكسر ${f(a,ad)}، ماذا يُسمّى العدد ${a}؟`,'البسط',['المقام','العدد الكسري'],
        `العدد ${a} فوق خط الكسر، لذلك هو البسط.`),
      q(1,'representation','embroidery',`في شريط مقسّم إلى أجزاء متساوية عددها ${bd}، طُرّز منها ${b}. ما الكسر الذي يمثّل الجزء المطرّز؟`,f(b,bd),[f(bd,b),f(bd-b,bd)],
        `عدد الأجزاء المطرّزة ${b} هو البسط، وعدد جميع الأجزاء المتساوية ${bd} هو المقام.`),
      q(2,'equivalent','equivalent',`أيّ كسر يكافئ ${f(en,ed)}؟`,f(en*2,ed*2),[f(en*2,ed),f(en,ed*2)],
        `نضرب البسط والمقام في ٢ معًا؛ يتغيّر شكل الكسر ولا تتغيّر قيمته.`),
      q(3,'operations','add-same',`ما ناتج جمع ${f(x,sd)} + ${f(y,sd)}؟`,f(sum,sd),[f(sum,sd*2),f(y,sd)],
        `نجمع البسطين فنحصل على ${sum}، ويبقى المقام ${sd} لأن حجم الأجزاء واحد.`),
      q(4,'operations','subtract-simplest',`ما ناتج طرح ${f(minuend,td)} − ${f(sub,td)} في أبسط صورة؟`,f(pn,pd),[f(delta,td*2),f(minuend+sub,td)],
        `نطرح البسطين فنحصل على ${f(delta,td)}، ثم نقسم البسط والمقام على ${t} فنصل إلى ${f(pn,pd)}.`),
      q(5,'compare','compare-same',`أيّ الكسور الآتية أكبر قيمة؟ قارن الكسور ذات المقام ${cd}.`,f(high,cd),[f(low,cd),f(low+2,cd)],
        `المقامات متساوية، فنقارن البسوط. العدد ${high} هو أكبر بسط.`)
    ];
  }
  function evaluate(form, choices) {
    const items = questions(form);
    if (!Array.isArray(choices) || choices.length !== count || choices.some(i=>!Number.isInteger(i) || i<0 || i>2)) return null;
    const rows = items.map((item,i)=>({...item, selected:item.options[choices[i]], right:choices[i]===item.correct}));
    const score = rows.filter(item=>item.right).length;
    return {score, passed:score>=pass, rows};
  }
  return {count, pass, create, valid, next, questions, evaluate};
})();
