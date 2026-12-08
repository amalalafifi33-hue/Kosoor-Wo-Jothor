/* Local simulation of old treasure storage and the current proof-gated reward APIs. */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {createContext,runInContext} = require('node:vm');
const read = path => readFileSync(join(__dirname,'..',path),'utf8');
const legacyKey='fractions-roots-treasures-v1';
const legacy=JSON.stringify({gifts:['key','olive','boat'],learned:['key','boat']});
const listeners={};
class AudioStub {
  constructor(){this.paused=true;}
  addEventListener(){}
  pause(){this.paused=true;}
  play(){this.paused=false;return Promise.resolve();}
  getAttribute(){return this.src;}
}
let proof=false, result={passed:false}, saves=0;
const sandbox={
  state:{studentName:'اسم مستعار',currentStage:9,quizSubmitted:true,finalAssessment:{seed:42,run:0}},
  hasJourneyCertificate:()=>proof, finishedFinalResult:()=>result,
  FractionJourney:{save(){saves++;}}, RootsGiftArt:{icon:()=>'<svg></svg>'}, RootsGiftVoices:{},
  IslandGuide:{giftPortrait:()=>'<svg></svg>'}, ISLAND_MOUTHS:[],
  clearTimeout, cancelAnimationFrame(){}, requestAnimationFrame(){}, Audio:AudioStub,
  localStorage:{getItem:key=>key===legacyKey?legacy:null,setItem(){throw Error('Shared gift archive must never be overwritten.');}},
  document:{
    querySelector:()=>null, querySelectorAll:()=>[], getElementById:()=>null,
    addEventListener(type,action){listeners[type]=action;},
    createElement(){throw Error('Unverified profile must not create a heritage dialog.');}
  }
};
sandbox.window=sandbox;
const ctx=createContext(sandbox);
for(const path of ['learning/progression.js','book/roots/data.js','book/roots/roots.js'])runInContext(read(path),ctx,{filename:path});
const {JourneyProgress,RootsGift}=ctx;
const arr=value=>Array.from(value);
assert.equal(JourneyProgress.educationalDone(new Set([9,3,2,4,6])),3,'legacy final is not a completed educational station; both book seals required');
assert.equal(JourneyProgress.educationalDone(new Set([9,3,5,2,4,6])),4);
assert.equal(JourneyProgress.educationalDone(new Set([1,2,3,4,5,6,7,8,9])),6);

RootsGift.restore({activeId:'key',live:{page:'end',step:2}});
assert.deepEqual(arr(RootsGift.snapshot().gifts),['key'],'only the learner’s explicitly linked legacy gift is associated');
assert.equal(RootsGift.finale(),'','raw legacy quizSubmitted must not open finale');
assert.doesNotMatch(RootsGift.collection(),/data-rg="archive:/,'old treasury stays locked without a qualified result');
assert.equal(RootsGift.award(),false);
listeners.click({target:{closest:()=>({dataset:{rg:'archive:key'}})}});

proof=true;
assert.match(RootsGift.collection(),/data-rg="archive:key"/);
assert.doesNotMatch(RootsGift.collection(),/data-rg="archive:(olive|boat)"/);
assert.equal(RootsGift.award(),false,'a previous qualification alone does not generate repeated new gifts');
result={passed:true};
assert.equal(RootsGift.award(),true);
assert.equal(RootsGift.award(),false,'one gift per submitted form');
assert.equal(RootsGift.snapshot().gifts.length,2);
assert.ok(saves>0);
const learnerOne=RootsGift.snapshot();
RootsGift.restore(null);
assert.equal(RootsGift.snapshot().gifts.length,0,'switching named learners cannot inherit the treasury');
assert.doesNotMatch(RootsGift.collection(),/data-rg="archive:/);
RootsGift.restore(learnerOne);
assert.deepEqual(arr(RootsGift.snapshot().gifts),arr(learnerOne.gifts),'profile-local gifts survive same-learner restoration');
assert.equal(RootsGift.award(),false,'reloading the same qualifying form does not mint another gift');
proof=false;
assert.equal(RootsGift.finale(),'');
console.log('PASS completed stations, old profile lock, no alternate award, per-learner archive, award once per form.');
