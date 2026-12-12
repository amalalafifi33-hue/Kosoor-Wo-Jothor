/* Text uses fraction tokens that the interface renders as accessible stacked fractions. */
window.FractionContent = (() => {
  const errors = {
    uneven: 'قارن حجم القطع أولًا. يجب أن يحصل كل شخص على قطعة بالحجم نفسه.',
    names: 'عدّ أجزاء الكل التي تعطي قطعًا بالحجم نفسه. هذا العدد يحدد اسم القطعة الواحدة.',
    reversed: 'البسط في الأعلى لعدّ الأجزاء المختارة. المقام في الأسفل لعدّ أجزاء الكل.',
    whole: 'ابدأ بعدّ جميع أجزاء الشكل، بما فيها الأجزاء غير المختارة.',
    selected: 'بعد عدّ أجزاء الكل، عدّ الأجزاء ذات النقش فقط.',
    largerDen: 'إذا كان الكل بالحجم نفسه، فزيادة عدد الأجزاء تجعل القطعة الواحدة أصغر.',
    largerNum: 'ارسم الكسرين على شريطين متساويين. قارن الطول المغطّى، فقد تختلف أحجام القطع.',
    reasoning: 'ترتيبك صحيح. راجع البسوط والمقامات: أي الوصفين أو الأوصاف يطابق ما تراه؟',
    adjacent: 'عدد الأجزاء صحيح. اجعلها متجاورةً لتظهر الحصة في قطعة واحدة.',
    equivalent: 'اضرب أو اقسم البسط والمقام بالعدد نفسه حتى تبقى المساحة المغطّاة كما هي.',
    denominator: 'القطع بقيت بالحجم نفسه. اجمع أو اطرح عدد القطع المختارة وأبقِ المقام كما هو.',
    operation: 'حدّد ما أُضيف وما أُخذ أولًا. مثّل كل خطوة بقطع من الكل نفسه.'
  };
  const concepts = {
    equal: { name:'الأجزاء المتساوية', stage:2, recording:'audio/narrator/example-equal.mp3', error:'uneven', shape:'bread', model:[1,2],
      example:'قسّمت الجدة رغيفًا إلى قطعتين لهما الحجم نفسه. كل قطعة نصف الرغيف. عندما يكون أحد الجزأين أكبر، لا نسمي أيًّا منهما نصفًا.' },
    unit: { name:'النصف والثلث والربع', stage:3, recording:'audio/narrator/example-unit.mp3', error:'names', shape:'orange', model:[1,4],
      example:'قسّمنا برتقالة يافا إلى أربع قطع متساوية. قطعة واحدة منها هي الربع 1/4. ولو كانت ثلاث قطع متساوية لأصبحت القطعة ثلثًا.' },
    terms: { name:'البسط والمقام', stage:3, voice:0, error:'reversed', model:[2,5],
      example:'طرّزنا قطعتين من خمس قطع قماش. نكتب 2/5. العدد ٢ يعدّ القطعتين المطرزتين، والعدد ٥ يعدّ الكل.' },
    representation: { name:'الكسر وتمثيله', stage:4, recording:'audio/narrator/example-representation.mp3', error:'selected', model:[2,6],
      example:'زيّنا قطعتين من ست قطع متساوية. يضع الرسم نقشًا على القطعتين ويترك أربعًا دون نقش. هذا يمثّل 2/6.' },
    compare: { name:'مقارنة الكسور', stage:7, recording:'audio/hints/ORDER_CHALLENGES-0.mp3', error:'largerDen', shape:'bread', model:[1,2],
      example:'في رغيفين بالحجم نفسه، 1/2 أكبر من 1/4. جرّب وضع ربعين على نصف الرغيف.' },
    equivalent: { name:'تكافؤ الكسور وتبسيطها', stage:3, voice:6, error:'equivalent', model:[3,6],
      example:'نصف قطعة التطريز يغطي المساحة نفسها التي تغطيها ثلاث غرز من ست. لذلك 1/2 = 3/6.' },
    operations: { name:'الجمع والطرح', stage:6, recording:'audio/hints/LAB_EXERCISES-0.mp3', error:'denominator', model:[3,7],
      example:'وضع أحمد قطعتين من سبع في طبق، ثم أضاف قطعة بالحجم نفسه. 2/7 + 1/7 = 3/7. العدد في الأسفل يظل سبعة.' }
  };
  const question = (text, options, answer, mistakes, visual) => {
    // Match the illustration to the object, without adding an illustration that reveals a numeric answer.
    const shape = /برتقالة/.test(text) ? 'orange' : /رغيف|منقوشة|منقوشتين/.test(text) ? 'bread' : null;
    const illustrated = item => item && shape && typeof item === 'object' ? {...item,shape} : item;
    return { text, options:options.map(illustrated), answer, mistakes, visual:illustrated(visual) };
  };
  const split = (n, d) => ({ parts:[n,d] });
  const widths = (...sizes) => ({ sizes });
  const sets = {
    equal: [
      [question('اختر الرغيف المقسّم إلى أجزاء متساوية.',[widths(1,1,1),widths(1,2,1),widths(1,3)],0,['','uneven','uneven']),
       question('أي تقسيم يعطي طفلين حصتين متساويتين؟',[widths(1,3),widths(1,1),widths(1,2)],1,['uneven','','uneven'])],
      [question('أي شريط من القماش مقسّم إلى أربعة أجزاء متساوية؟',[widths(1,1,2,1),widths(1,1,1),widths(1,1,1,1)],2,['uneven','names','']),
       question('في أي لوح صابون يمكن أن نسمي كل قطعة ثلث اللوح؟',[widths(1,1,1),widths(1,2,1),widths(1,1)],0,['','uneven','whole'])],
      [question('قالت سلمى: للرغيف قطعتان، إذن كل واحدة نصف. كيف تتأكد؟',['تعدّ القطعتين فقط','تتأكد من تساوي حجميهما','تختار القطعة الأكبر'],1,['uneven','','uneven']),
       question('لتوزيع رغيفين متساويين على ستة أطفال، كيف تعطي الجميع المقدار نفسه؟',['قطّع كل رغيف إلى ثلاثة أثلاث متساوية','قطّع الأول نصفين والثاني أربعة أرباع','قطّع كل رغيف إلى ثلاث قطع بأحجام مختلفة'],0,['','uneven','uneven'])]
    ],
    unit: [
      [question('ما اسم الجزء المنقوش من برتقالة يافا؟',['نصف','ثلث','ربع'],2,['names','names',''],split(1,4)),
       question('اختر الرسم الذي يمثل نصف منقوشة.',[split(1,3),split(1,2),split(1,4)],1,['names','','names'])],
      [question('قسمت الجدة منقوشة بالتساوي بين ثلاثة أطفال. ما حصة كل طفل؟',['1/2','1/3','1/4'],1,['names','','names']),
       question('أربع صديقات يتقاسمن رغيفًا بالتساوي. اختر حصة الواحدة.',['1/4','4/1','1/3'],0,['','reversed','names'])],
      [question('لأحمد نصف برتقالة. قطع نصفه إلى جزأين متساويين. ما كل جزء من البرتقالة الكاملة؟',['1/2','1/3','1/4'],2,['whole','names','']),
       question('قسّمتَ منقوشة إلى ست قطع متساوية وأخذتَ قطعتين. ما اسم حصتك من الكل؟',['ربع','ثلث','نصف'],1,['names','','names'])]
    ],
    terms: [
      [question('في الكسر 2/5، أي عدد هو البسط؟',['٥','٢','٣'],1,['reversed','','selected'],split(2,5)),
       question('في الكسر 3/4، أي عدد هو المقام؟',['٣','١','٤'],2,['reversed','whole',''],split(3,4))],
      [question('أي كسر مقامه ستة وبسطه اثنان؟',['6/2','2/6','4/6'],1,['reversed','','selected']),
       question('في الكسر 4/7، ماذا يعدّ العدد ٧؟',['الأجزاء المختارة','الأجزاء غير المختارة فقط','جميع الأجزاء المتساوية'],2,['reversed','whole',''])],
      [question('قالب من ثماني قطع. طرّزت سلمى ثلاثًا ثم طرّز أحمد قطعتين. كيف تغيّر الكسر؟',['صار 5/8','صار 8/5','صار 5/10'],0,['','reversed','whole']),
       question('كتب أحمد 6/2 لوصف قطعتين من أصل ست. ما التصحيح؟',['4/6','2/6','2/8'],1,['selected','','whole'])]
    ],
    representation: [
      [question('اختر الكسر الذي يمثّل النقش في الشريط.',['1/5','3/5','5/3'],1,['selected','','reversed'],split(3,5)),
       question('أي رسم يمثّل 2/4؟',[split(2,4),split(1,4),split(2,5)],0,['','selected','whole'])],
      [question('أخذت الجدة ثلاث قطع من قالب من ست قطع. اختر الرسم.',[split(3,5),split(2,6),split(3,6)],2,['whole','selected','']),
       question('اختر كسر الأجزاء المنقوشة.',['2/8','3/8','5/8'],2,['selected','selected',''],split(5,8))],
      [question('طرّزنا 3/7 من الشريط ثم أزلنا النقش من جزء واحد. اختر الرسم الجديد.',[split(2,7),split(2,6),split(4,7)],0,['','whole','operation']),
       question('النقش يغطي جزأين. أضفنا قطعتين إلى آخر الشريط دون نقش. اختر الرسم إذا كان طول الشريط أولًا أربع قطع.',[split(4,6),split(2,4),split(2,6)],2,['selected','whole',''])]
    ],
    compare: [
      [question('أي حصة أكبر من منقوشتين متساويتين؟',['1/8','1/4','الحصتان متساويتان'],1,['largerDen','','largerNum']),
       question('أي شريط يغطي جزءًا أكبر من الكل نفسه؟',[split(2,5),split(4,5),split(1,5)],1,['selected','','selected'])],
      [question('أي حصة أكبر من لوحي صابون بالحجم نفسه؟',['1/6','1/3','الحصتان متساويتان'],1,['largerDen','','largerNum']),
       question('أي كسر أكبر؟',['3/8','5/8','2/8'],1,['selected','','selected'])],
      [question('أيهما أكبر من رغيفين بالحجم نفسه؟',['5/8','3/4','متساويان'],1,['largerNum','','equivalent']),
       question('أكل أحمد ربع منقوشة ثم ربعًا آخر. أكلت سلمى ثلث منقوشة مساوية لها. من أكل أكثر؟',['أحمد','سلمى','أكلا المقدار نفسه'],0,['','largerNum','equivalent'])]
    ],
    equivalent: [
      [question('أي كسر يغطي المساحة نفسها التي يغطيها 1/2؟',['2/4','1/4','2/3'],0,['','equivalent','equivalent'],split(1,2)),
       question('أي كسر يكافئ 1/3؟',['1/6','3/6','2/6'],2,['equivalent','equivalent',''],split(1,3))],
      [question('بسّط 4/8.',['1/4','2/8','1/2'],2,['equivalent','equivalent','']),
       question('أي كسر مكافئ للكسر 2/5؟',['4/5','4/10','2/10'],1,['equivalent','','equivalent'])],
      [question('قال أحمد إن 4/6 يساوي 2/6 لأنه قسم البسط على اثنين. صحّح له.',['2/3','4/3','1/3'],0,['','equivalent','equivalent']),
       question('طرّزت سلمى 6/8 من القماش. كل جزأين أصبحا مجموعة. كيف نكتب الكسر بأبسط صورة؟',['3/8','3/4','6/4'],1,['equivalent','','equivalent'])]
    ],
    operations: [
      [question('أخذت قطعة ثم قطعتين من سبع قطع. ما المجموع؟',['2/7','3/14','3/7'],2,['operation','denominator',''],split(1,7)),
       question('من أصل ست قطع، على الطبق خمس. أكلنا واحدة. ما الكسر الباقي على الطبق؟',['4/6','4/5','6/6'],0,['','denominator','operation'],split(5,6))],
      [question('ما ناتج 3/8 + 2/8 ؟',['5/16','5/8','1/8'],1,['denominator','','operation']),
       question('ما ناتج 7/9 − 2/9 ؟',['5/7','9/9','5/9'],2,['denominator','operation',''])],
      [question('من منقوشة كاملة من ثماني قطع، أكل أحمد ثلاثًا وسلمى واحدة. ما الكسر المتبقي بأبسط صورة؟',['3/8','1/2','1/8'],1,['operation','','operation']),
       question('لدينا 3/6 من قالب صابون. أضفنا 2/6 ثم أعطينا الجارة 1/6. ما المتبقي بأبسط صورة؟',['2/3','4/18','1/3'],0,['','denominator','operation'])]
    ]
  };
  const diagnostic = {
    equal:question('لصديقين رغيف واحد. أي تقسيم يعطيهما جزأين متساويين؟',[widths(1,3),widths(1,1),widths(2,3)],1,['uneven','','uneven']),
    unit:question('انظر إلى القطعة المنقوشة من برتقالة يافا. ما اسمها؟',['ربع','نصف','ثلث'],2,['names','names',''],split(1,3)),
    terms:question('أي عدد هو البسط في هذا الكسر: 2/3 ؟',['٢','٣','١'],0,['','reversed','selected'],split(2,3)),
    representation:question('اختر الرسم الذي يمثّل 3/4 من المنقوشة.',
      [split(1,4),split(3,4),split(3,5)].map(option => ({ ...option, photo:'manaqeesh' })),1,['selected','','whole']),
    compare:question('تأمّل الشريطين المتساويين في الطول، ثم اختر الشريط الذي يمثّل الحصة الأكبر',[split(1,3),split(1,4)],0,['','largerDen']),
    equivalent:sets.equivalent[1][1],
    addition:{...sets.operations[0][0],visual:undefined, formula:'1/7 + 2/7'},
    subtraction:question('ما ناتج 5/6 − 2/6 ؟',['3/6','3/4','7/6'],0,['','denominator','operation'])
  };
  const comparisonChecks = [
    question('قُسّم شريطان من القماش بالحجم نفسه إلى أثلاث وأسْداس. أي قطعة تغطي مساحة أكبر؟',
      ['1/6','1/3','القطعتان متساويتان'],1,['largerDen','','equivalent']),
    question('قُسّم رغيفان بالحجم نفسه إلى أنصاف وأخماس. أي قطعة تغطي مساحة أكبر؟',
      ['1/2','1/5','القطعتان متساويتان'],0,['','largerDen','equivalent'])
  ];
  const variantCount = 24;
  const fraction = (n,d) => n + '/' + d;
  function variation(id, level, variant, purpose = 'practice') {
    const step = (variant % variantCount + variantCount) % variantCount;
    const context = Math.floor(step / 6);
    const denominator = 4 + step % 6;
    const numerator = 1 + (Math.floor(step / 3) + level) % (denominator - 2);
    const prefix = purpose === 'foundation' ? 'لننظر إلى مثال آخر. ' : '';
    const strips = ['شريط القماش','شريط التطريز','الشريط الورقي','شريط الزخرفة'];
    const choose = (prompt,correct,wrongA,wrongB,code,visual,second = code) =>
      question(prefix + prompt,[correct,wrongA,wrongB],0,['',code,second],visual);
    const cloth = strips[context];
    if (id === 'equal') {
      const count = 2 + step % 6;
      const item = ['الرغيف','لوح الصابون','الشريط','القماش'][context];
      if (level === 2) {
        const other = 2 + Number(step % 2 === 0);
        return choose('لدينا ' + other + ' أرغفة بالحجم نفسه لـ' + (other * count) +
          ' أطفال. كيف نضمن أن يأخذ كل طفل حصة مساوية لحصص أصدقائه؟',
          'قسّم كل رغيف إلى ' + count + ' حصص متساوية ثم أعطِ كل طفل حصة.',
          'قسّم كل رغيف إلى ' + count + ' حصص غير متساوية.',
          'قسّم بعض الأرغفة إلى ' + (count + 1) + ' حصص وبعضها إلى ' + count + ' حصص.','uneven');
      }
      const shares = Array(count).fill(1);
      const short = Array(count - 1 || 1).fill(1);
      const varied = [...shares]; varied[(step + level) % count] = 2;
      return choose('أيُّ رسم يمثّل ' + item + ' مقسّمًا إلى ' + count + ' أجزاء متساوية؟',
        widths(...shares),widths(...varied),widths(...short),'uneven',undefined,'names');
    }
    if (id === 'unit') {
      const unit = 2 + step % 3;
      const multiple = (level ? 2 : 1) + (Math.floor(step / 3) % 3);
      const other = [2,3,4].filter(d => d !== unit);
      const prompts = [
        'ما اسم حصة كل طفل إذا قُسّم رغيفٌ إلى ' + unit + ' حصص متساوية؟',
        'انظر إلى برتقالة يافا. ما اسم الحصة المنقوشة؟',
        'ما اسم حصتك إذا تقاسمت منقوشةً بالتساوي مع ' + (unit - 1) + ' من أصدقائك؟',
        'ما اسم الجزء المنقوش من شريط التطريز؟'
      ];
      const names = {2:'نصف',3:'ثلث',4:'ربع'};
      const shape = context === 1 ? 'orange' : undefined;
      if (level === 2) return choose('قُسّم ' + cloth + ' إلى ' + unit * multiple +
        ' أجزاء متساوية. طُرّز منها ' + multiple + '. ماذا يُسمى المقدار المطرّز؟',
        names[unit],names[other[0]],names[other[1]],'names');
      return choose(prompts[context],names[unit],names[other[0]],names[other[1]],'names',
        context % 2 ? {...split(multiple,unit * multiple),shape} : undefined);
    }
    if (id === 'terms') {
      if (level === 2) {
        const initially = 1 + numerator % (denominator - 2);
        const added = 1 + step % (denominator - initially - 1);
        const sum = initially + added;
        return choose('طرّزنا ' + initially + ' من ' + denominator + ' أجزاء في ' + cloth +
          '، ثم طرزنا ' + added + ' من الأجزاء الباقية. أي كسر يمثّل الأجزاء المطرّزة الآن؟',
          fraction(sum,denominator),fraction(denominator,sum),fraction(sum,denominator + added),'reversed',undefined,'whole');
      }
      const askBelow = step % 3 === 1;
      return choose('في الكسر ' + fraction(numerator,denominator) + '، أي عدد هو ' +
        (askBelow ? 'المقام' : 'البسط') + (context ? ' في نموذج ' + cloth : '') + '؟',
        String(askBelow ? denominator : numerator),String(askBelow ? numerator : denominator),String(numerator + 1),
        'reversed',level === 0 ? split(numerator,denominator) : undefined,askBelow ? 'whole' : 'selected');
    }
    if (id === 'representation') {
      if (purpose !== 'foundation' && level !== 0) {
        const steps = level === 2 ? 'أزلنا النقش من جزء واحد. مثّل الكسر المتبقّي.' : 'مثّل هذا الكسر بتلوين الأجزاء المناسبة.';
        const selected = level === 2 ? numerator + 1 : numerator;
        return {
          text:'طرّزنا ' + fraction(selected,denominator) + ' من ' + cloth + '. ' + steps,
          build:{numerator,denominator}
        };
      }
      return choose('أي كسر يمثّل النقش في ' + cloth + '؟',
        fraction(numerator,denominator),fraction(numerator + 1,denominator),fraction(denominator,numerator),
        'selected',split(numerator,denominator),'reversed');
    }
    if (id === 'compare') {
      const small = 2 + step % 4;
      const large = small + 1 + Math.floor(step / 4) % 3;
      if (level === 0 || purpose === 'foundation') {
        return choose('الشريطان بالحجم نفسه. أيّ قطعة من ' + cloth + ' تغطي مساحة أكبر؟',
          fraction(1,small),fraction(1,large),'القطعتان متساويتان','largerDen',undefined,'equivalent');
      }
      if (level === 2) {
        // (d−1)/d is smaller than d/(d+1), although both fractions miss one piece.
        return choose('أيّ الكسرين أكبر إذا كان الكل بالحجم نفسه في النموذجين؟',
          fraction(denominator,denominator + 1),fraction(denominator - 1,denominator),
          'الكسران متساويان','largerNum',undefined,'equivalent');
      }
      return choose('أيّ كسر يمتد أبعد على ' + cloth + '؟',
        fraction(numerator + 2,denominator),fraction(numerator + 1,denominator),fraction(numerator,denominator),'selected');
    }
    if (id === 'equivalent') {
      const scale = 2 + step % 3;
      if (level === 2) {
        return choose('قالت سلمى: «قسمت بسط ' + fraction(numerator * scale,denominator * scale) +
          ' فقط على ' + scale + ' ليبقى المقدار نفسه». أي كسر يحافظ على مقدار ' + cloth + '؟',
          fraction(numerator,denominator),fraction(numerator,denominator * scale),fraction(numerator * scale,denominator),'equivalent');
      }
      return choose('أيُّ كسر يغطي المقدار نفسه الذي يغطيه ' + fraction(numerator,denominator) + ' من ' + cloth + '؟',
        fraction(numerator * scale,denominator * scale),fraction(numerator,denominator * scale),
        fraction(numerator * scale,denominator),'equivalent',level === 0 ? split(numerator,denominator) : undefined);
    }
    if (id === 'operations') {
      const part = 1 + (context % (denominator - numerator - 1));
      const subtract = level > 0 && step % 2 !== 0;
      const before = numerator + part;
      if (level === 2) {
        const after = before - 1;
        return choose('كان مطرّزًا ' + fraction(numerator,denominator) + ' من ' + cloth +
          '، فأضفنا ' + fraction(part,denominator) + ' ثم أزلنا نقش جزء واحد. ما الكسر الآن؟',
          fraction(after,denominator),fraction(before,denominator),fraction(after,denominator * 3),'operation',undefined,'denominator');
      }
      if (subtract) return choose('احسب ' + fraction(before,denominator) + ' − ' + fraction(part,denominator) + ' من ' + cloth + '.',
        fraction(numerator,denominator),fraction(before,denominator),fraction(numerator,2 * denominator),'operation',undefined,'denominator');
      return choose('احسب ' + fraction(numerator,denominator) + ' + ' + fraction(part,denominator) + ' من ' + cloth + '.',
        fraction(before,denominator),fraction(numerator,denominator),fraction(before,2 * denominator),'operation',undefined,'denominator');
    }
    throw new Error('مفهوم غير معروف: ' + id);
  }
  const performanceCount = 18;
  function performance(id, level, variant) {
    const step = (variant % performanceCount + performanceCount) % performanceCount;
    const d = 4 + step % 5;
    const n = 1 + Math.floor(step / 3) % (d - 2);
    const styles = ['في مشغل التطريز', 'في دار الجدة', 'في مهرجان القرية'];
    const context = styles[Math.floor(step / 6)];
    const task = (text, work, visual) => ({text:context + ': ' + text, work, visual});
    if (id === 'equal') {
      const groups = 2 + (step + level) % 3;
      const size = 2 + Math.floor(step / 3) % 3;
      return task('ضع علامات القطع على القماش ليصبح ' + groups + ' أجزاء متساوية في العرض.',
        {type:'equal', total:groups * size, groups});
    }
    if (id === 'unit') {
      const groups = 2 + (step + level) % 3;
      const size = 1 + Math.floor(step / 3) % 3;
      const names = {2:'النصف',3:'الثُّلث',4:'الرُّبع'};
      return task('لوّن أجزاء متجاورة لتكوّن ' + names[groups] + ' من الشريط.',
        {type:'paint', total:groups * size, target:size, error:'names', contiguous:true});
    }
    if (id === 'terms') {
      const filled = level === 2 ? n + 1 : n;
      return task('اكتب البسط والمقام لتمثيل الأجزاء المنقوشة في الشريط.',
        {type:'terms', total:d, target:filled},split(filled,d));
    }
    if (id === 'representation') {
      const added = level === 2 ? 1 : 0;
      return task(added ? 'كان مطرّزًا ' + fraction(n + added,d) + ' من الشريط. امحُ نقش جزء واحد ثم مثّل المقدار الباقي.' :
        'لوّن الأجزاء اللازمة لتمثيل الكسر ' + fraction(n,d) + '.',
        {type:'paint',total:d,target:n,initial:added ? n + added : 0,error:'selected'});
    }
    if (id === 'equivalent') {
      const denominator = 2 + (step + level) % 3;
      const factor = 2 + Math.floor(step / 3) % 2;
      const selected = 1 + (Math.floor(step / 2) + level) % (denominator - 1);
      return task('لوّن في الشريط الجديد مساحة تساوي المساحة المنقوشة في نموذجك. الكلّان بالطول نفسه.',
        {type:'paint',total:denominator * factor,target:selected * factor,error:'equivalent'},
        split(selected,denominator));
    }
    if (id === 'compare') {
      const base = 3 + step % 5;
      const same = level === 0;
      const unit = level === 1;
      const values = same ? [[1,base],[2,base],[3,base]] : unit ? [[1,base],[1,base + 1],[1,base + 2]] :
        [[1,2],[base - 1,base],[base,base + 1]];
      const rotation = 1 + (step % (values.length - 1));
      const fractions = [...values.slice(rotation),...values.slice(0,rotation)];
      const ordered = fractions.map((_,i) => i).sort((i,j) =>
        fractions[i][0] * fractions[j][1] - fractions[j][0] * fractions[i][1]);
      const reasons = [
        'لها مقامات متساوية، فالقطعة بالحجم نفسه في كل كسر؛ أقارن عدد القطع.',
        'لها البسط نفسه وهو واحد؛ القطعة الواحدة تصغر عندما يزداد عدد الأجزاء المتساوية.',
        'لا يتساوى البسط ولا المقام، فأمثّل الكسور على أشرطة متساوية الطول وأقارن المقدار المغطّى.'
      ];
      return task('رتّب الكسور من الأصغر إلى الأكبر، ثم اختر التفسير الذي يصف علاقة بسطها ومقاماتها.',
        {type:'order',fractions,ordered,reasons,reason:level});
    }
    if (id === 'operations') {
      const take = level === 2 || level === 1 && step % 2 === 1;
      const initial = take ? n + 1 : n;
      const target = take ? n : n + 1;
      return task('يُمثّل النموذج ' + fraction(initial,d) + ' من قطعة القماش. ' +
        (take ? 'أزل جزءًا من النقش.' : 'أضف جزءًا إلى النقش.') + ' عدّل النموذج ليظهر الناتج.',
        {type:'paint',total:d,target,initial,error:'operation'});
    }
    throw new Error('مفهوم غير معروف: ' + id);
  }
  return { errors, concepts, sets, diagnostic, comparisonChecks, variation, variantCount, performance, performanceCount };
})();
