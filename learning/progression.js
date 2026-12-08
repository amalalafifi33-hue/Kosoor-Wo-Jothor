/* IDs are saved in existing learner profiles. Keep them stable when changing the map. */
globalThis.JourneyProgress = (() => {
  const stations = [
    {id:1, title:'الصفحة الترحيبية', icon:'🏠', seals:[]},
    {id:2, title:'استكشاف الجزيرة', icon:'🗺️', goal:'أمثّل جزءًا من كلّ أو من مجموعة متساوية العناصر.', seals:[
      {id:2, task:'أكمل مهامّ الجزيرة.'}
    ]},
    {id:3, title:'كتاب حكايات الكسور', icon:'📖', goal:'أتعرف البسط والمقام، وأبني الكسور وأتحقق من تكافئها.', seals:[
      {id:3, task:'أكمل تحدّيات الحكايات الأساسية واجمع غُرَز الكتاب.', star:'concepts'},
      {id:5, title:'أسئلة الكتاب', icon:'📝', task:'أجب عن سؤالي الكتاب إجابة صحيحة.'}
    ]},
    {id:4, title:'صل الكسر بالرسم', icon:'🧩', goal:'أصل كل كسر بالرسم المناسب بالانتباه إلى عدد الأجزاء المتساوية والمختارة.', seals:[
      {id:4, task:'صِل كل كسر بالرسم المطابق.', star:'match'}
    ]},
    {id:6, title:'مختبر الكسور', icon:'🧪', goal:'أجرب جمع الكسور وطرحها عندما تتساوى المقامات.', seals:[
      {id:6, task:'أجب عن تمرينَي المختبر إجابة صحيحة.', star:'lab'}
    ]},
    {id:7, title:'رتّب الكسور', icon:'🧱', goal:'أقارن الكسور وأرتبها باستخدام حجم الأجزاء أو عددها.', seals:[
      {id:7, task:'أكمل تحدّيَي الترتيب.'}
    ]},
    {id:8, title:'ركن الاستماع', icon:'🎧', goal:'أفهم مسألة مسموعة وأختار جمع الكسور أو طرحها لحلها.', seals:[
      {id:8, task:'أجب عن المسألتين إجابة صحيحة.', star:'listen'}
    ]},
    {id:9, title:'التحدّي النهائي', icon:'🏆', goal:'أطبق مفاهيم الكسور السبعة مستقلًّا ثم أراجع نتيجة أدائي.', seals:[
      {id:9, task:'حقّق ٨٠٪ على الأقل لكسب ختم التحدّي وفتح الشهادة والهدية.', star:'challenge'}
    ]}
  ];
  const seals = stations.flatMap(({id, title, icon, seals}) => seals.map(seal => ({
    stationId:id, title, icon, ...seal
  })));
  const bonuses = seals.filter(seal => seal.star);
  const station = id => stations.find(station => station.id === id);
  const seal = id => seals.find(seal => seal.id === id);
  const position = id => stations.findIndex(station => station.id === id);
  const completeStation = (id, earned) =>
    Boolean(station(id)?.seals.length && station(id).seals.every(seal => earned.has(seal.id)));
  const educationalDone = earned => stations.filter(({id}) => id !== 1 && id !== 9 && completeStation(id,earned)).length;
  const starKeys = earned => bonuses.filter(seal => earned.has(seal.id)).map(seal => seal.star);
  function summary(earned) {
    return {
      earnedSeals:seals.filter(seal => earned.has(seal.id)).length,
      earnedStars:starKeys(earned).length,
      nextSeal:seals.find(seal => !earned.has(seal.id))
    };
  }
  return {stations, seals, bonuses, station, seal, position, completeStation, educationalDone, starKeys, summary};
})();
