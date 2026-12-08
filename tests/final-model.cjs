'use strict';
const assert = require('node:assert/strict');
require('../learning/final-assessment.js');
const final = globalThis.FractionFinal;
const topics = ['equal','unit','terms','representation','compare','equivalent','operations'];
const fraction = text => text.split('/').map(Number);
const fractions = text => Array.from(text.matchAll(/\b\d+\/\d+\b/g),match=>fraction(match[0]));
const ratio = ([n,d]) => n/d;
const arabic = '٠١٢٣٤٥٦٧٨٩';
const persian = '۰۱۲۳۴۵۶۷۸۹';
const withDigits = (text,digits) => String(text).replace(/\d/g,digit=>digits[digit]);
function wrong(q) {
  if (q.kind==='choice') return (q.correct+1)%q.options.length;
  if (q.kind==='number') return q.fields.map((field,i)=>String(i===0 ? field.key-1 : field.key));
  const count = q.target===1 ? 2 : q.target-1;
  return Array.from({length:count},(_,i)=>i);
}
function checkOracle(q,run) {
  if (q.concept==='equal') {
    const equalWidth = q.diagrams.map(widths=>new Set(widths).size===1);
    assert.equal(equalWidth.filter(Boolean).length,1);
    assert.ok(equalWidth[q.correct]);
    assert.equal(q.diagrams.length,q.options.length);
    assert.equal(new Set(q.diagrams.map(widths=>widths.length)).size,1);
    assert.equal(new Set(q.diagrams.map(widths=>widths.reduce((total,n)=>total+n,0))).size,1);
    assert.ok(q.diagrams.every(widths=>widths.every(n=>Number.isInteger(n) && n>0)));
    assert.equal(Number(q.prompt.match(/إلى (\d+)/)[1]),q.diagrams[0].length);
  } else if (q.concept==='unit') {
    const parts = Number(q.prompt.match(/إلى (\d+)/)[1]);
    assert.equal(q.key,'1/'+parts);
    assert.equal(new Set(q.options.map(fraction).map(ratio)).size,3);
  } else if (q.concept==='terms') {
    assert.deepEqual(q.fields.map(field=>field.key),fractions(q.prompt)[0]);
  } else if (q.concept==='representation') {
    assert.deepEqual(fractions(q.prompt)[0],[q.target,q.partCount]);
    const alternatePieces = Array.from({length:q.target},(_,i)=>q.partCount-i-1);
    assert.ok(final.grade(q,alternatePieces).right,'must accept any subset of the correct size');
    assert.equal(final.answerReady(q,[]),false);
    assert.equal(final.answerReady(q,[0,0]),false);
    assert.equal(final.answerReady(q,[q.partCount]),false);
  } else if (q.concept==='compare') {
    const [first,second] = fractions(q.prompt);
    const answer = ratio(first) > ratio(second) ? first : second;
    assert.notEqual(ratio(first),ratio(second));
    assert.deepEqual(fraction(q.key),answer);
    assert.equal(q.options.filter(x=>x===q.key).length,1);
  } else if (q.concept==='equivalent') {
    const [base] = fractions(q.prompt);
    const [a,b] = base;
    const [c,d] = fraction(q.key);
    assert.equal(d,q.givenDenominator);
    assert.equal(a*d,b*c);
    assert.notEqual(b,d);
    assert.equal(q.fields[0].key,c);
  } else if (q.concept==='operations') {
    const [[a,d],[b,e]] = fractions(q.prompt);
    assert.equal(d,e);
    const subtraction = q.prompt.includes('فبيع');
    assert.equal(subtraction,run%2===1);
    assert.deepEqual(q.fields.map(field=>field.key),[subtraction?a-b:a+b,d]);
    assert.ok(a>0 && b>0 && a+b<2*d && d<=12);
  }
  const valid = final.correctAnswer(q);
  assert.equal(final.grade(q,valid).right,true);
  assert.equal(final.grade(q,wrong(q)).right,false);
  if(q.kind==='number') {
    assert.ok(final.grade(q,valid.map(n=>withDigits(n,arabic))).right);
    assert.ok(final.grade(q,valid.map(n=>withDigits(n,persian))).right);
    assert.equal(final.answerReady(q,valid.map(()=>'')),false);
    assert.equal(final.answerReady(q,valid.map(()=>'-1')),false);
    assert.equal(final.answerReady(q,valid.map(()=>'1e1')),false);
    assert.equal(final.answerReady(q,valid.map(()=>25)),false);
  }
}
assert.equal(final.version,2);
assert.equal(final.count,7);
assert.equal(final.minimumPercentage,80);
assert.equal(final.pass,6);
assert.equal(final.valid({seed:123,run:2,spots:[1,0,2,1,0,1],finished:false}),false);
assert.equal(final.evaluate({},[]),null);
const sample = final.create(0);
assert.equal(final.valid({...sample,order:[1,1,2,3,4,5,6]}),false);
assert.equal(final.valid({...sample,order:Array(7)}),false);
assert.equal(final.valid({...sample,spots:Array(7)}),false);
assert.equal(final.valid({...sample,run:-1}),false);
assert.equal(final.evaluate(sample,Array(7)),null);
assert.equal(final.evaluate(sample,Array(6).fill(1)),null);
const orderVariety = new Set();
for(let seed=0;seed<400;seed++){
  let form=final.create(seed);
  orderVariety.add(form.order.join(''));
  for(let run=0;run<25;run++){
    assert.ok(final.valid(form));
    const questions=final.questions(form);
    assert.deepEqual(final.questions(JSON.parse(JSON.stringify(form))),questions);
    assert.deepEqual(new Set(questions.map(q=>q.concept)),new Set(topics));
    assert.deepEqual(new Set(questions.map(q=>q.kind)),new Set(['choice','number','construct']));
    questions.forEach(q=>checkOracle(q,run));
    for(const score of [0,5,6,7]){
      const answers=questions.map((q,i)=>i<score?final.correctAnswer(q):wrong(q));
      const result=final.evaluate(form,answers);
      assert.equal(result.score,score);
      assert.equal(result.percent,[0,14.3,28.6,42.9,57.1,71.4,85.7,100][score]);
      assert.equal(result.passed,score>=6);
      assert.equal(result.rows.length,7);
      assert.ok(result.rows.every(row=>typeof row.selected==='string' && typeof row.why==='string'));
    }
    const denied=questions.map(final.correctAnswer);
    denied[3]=null;
    assert.equal(final.evaluate(form,denied),null);
    const retake=final.next({...form,finished:true}), changed=final.questions(retake);
    assert.equal(retake.finished,false);
    assert.ok(retake.order.every((slot,i)=>slot!==form.order[i]));
    for(const q of questions){
      const sameSkill=changed.find(row=>row.concept===q.concept);
      assert.equal(sameSkill.pattern,q.pattern);
      assert.notEqual(sameSkill.prompt,q.prompt);
      if(q.kind==='choice') assert.notEqual(sameSkill.correct,q.correct);
    }
    form=retake;
  }
}
assert.ok(orderVariety.size>350);
console.log('PASS 10,000 versioned forms / 70,000 items: math, unique choice, two performance modalities, stable shuffled order, score threshold, Arabic input and retry variation.');
