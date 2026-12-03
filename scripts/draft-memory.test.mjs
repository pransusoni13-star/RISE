import {getCycleQuestions} from '../src/services/cycleQuiz.ts';
import {quizDraftKey} from '../src/services/quizDraft.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createLatestMutationQueue} from '../src/services/latestMutations.ts';
import {APP_LOCALE,formatCanadianDate,formatCanadianCopy} from '../src/services/canadianEnglish.ts';

test('rapid draft edits share acknowledgement and retain only the latest waiting snapshot',async()=>{
 const run=createLatestMutationQueue(),writes=[];let release,started;
 const gate=new Promise(resolve=>{release=resolve;}),entered=new Promise(resolve=>{started=resolve;});
 const first=run(async()=>{started();await gate;writes.push('first');});await entered;
 const pending=Array.from({length:1000},(_,i)=>run(async()=>writes.push(i)));
 assert.ok(pending.every(promise=>promise===first));release();await first;
 assert.deepEqual(writes,['first',999]);
});
test('a draft failure rejects the acknowledgement and a later retry saves the current snapshot',async()=>{
 const run=createLatestMutationQueue(),writes=[];let release,started;
 const gate=new Promise(resolve=>{release=resolve;}),entered=new Promise(resolve=>{started=resolve;});
 const first=run(async()=>{started();await gate;throw Error('storage full');});
 await entered;
 const latest=run(async()=>writes.push('not acknowledged'));
 release();await assert.rejects(first,/storage full/);await assert.rejects(latest,/storage full/);
 await run(async()=>writes.push('retry'));
 assert.deepEqual(writes,['retry']);
});
test('edits queued before the write begins collapse to one complete snapshot',async()=>{
 const run=createLatestMutationQueue(),writes=[];
 await Promise.all(Array.from({length:1000},(_,i)=>run(async()=>writes.push({index:i,note:`Draft ${i}`}))));
 assert.deepEqual(writes,[{index:999,note:'Draft 999'}]);
});
test('a save scheduled by an acknowledgement starts a new drain',async()=>{
 const run=createLatestMutationQueue(),writes=[];
 await run(async()=>writes.push(1)).then(()=>run(async()=>writes.push(2)));
 assert.deepEqual(writes,[1,2]);
});
test('Canadian dates use an explicit locale and reject corrupt or impossible dates',()=>{
 assert.equal(APP_LOCALE,'en-CA');
 assert.match(formatCanadianDate('2026-12-02'),/Dec\.? 2,? 2026/);
 assert.match(formatCanadianDate('2024-02-29'),/Feb\.? 29,? 2024/);
 for(const invalid of ['bad','2026-02-29','2026-13-01','2026-12-32',NaN])assert.equal(formatCanadianDate(invalid),'Date unavailable');
});
test('date-only values preserve the Canadian calendar day in western and eastern device zones',()=>{
 const previous=process.env.TZ;
 try {for(const zone of ['America/Toronto','America/Vancouver','Pacific/Honolulu','Asia/Tokyo','Pacific/Kiritimati']){process.env.TZ=zone;assert.match(formatCanadianDate('2026-12-02'),/Dec\.? 2,? 2026/);}}
 finally {if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;}
});

test('Canadian presentation preserves technical examples and official resource names',()=>{
 assert.equal(formatCanadianCopy('Use more colors and inspect behavior.'),'Use more colours and inspect behaviour.');
 assert.equal(formatCanadianCopy('Practice vocabulary before tomorrow.'),'Practise vocabulary before tomorrow.');
 assert.equal(formatCanadianCopy('Practice day 1'),'Practice day 1');
 assert.equal(formatCanadianCopy('Use `color: red;` to inspect behavior.'),'Use `color: red;` to inspect behaviour.');
 assert.equal(formatCanadianCopy('Google Safety Center'),'Google Safety Center');
});
test('Canadian display copy does not change the quiz storage identities shipped in build 37',()=>{
 const shipped={'graphic-design':'quiz:compat:graphic-design:4cd71cbf','entrepreneur':'quiz:compat:entrepreneur:a0b79cf8','finance':'quiz:compat:finance:98cac439','basketball':'quiz:compat:basketball:ae21d4b5','software-engineer':'quiz:compat:software-engineer:3a1e33b6','personal':'quiz:compat:personal:980cb600'};
 for(const [goal,key]of Object.entries(shipped)){
  const questions=getCycleQuestions(goal,goal,{});const before=JSON.stringify(questions);
  questions.forEach(question=>{formatCanadianCopy(question.question);question.options.forEach(formatCanadianCopy);formatCanadianCopy(question.explanation);});
  assert.equal(JSON.stringify(questions),before);assert.equal(quizDraftKey('compat:'+goal,questions),key);
 }
});
