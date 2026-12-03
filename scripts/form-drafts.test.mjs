import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { readFileSync } from 'node:fs';
function harness(os='ios', mediaMock) {
 const data=new Map(), secure=new Map(), modules=new Map(), batchSizes=[]; let readHold=null; let owner='alice', session=0, locked=false, failWrite=false;
 const storage={getItem:async k=>{const raw=data.get(k)??null;if(readHold?.key===k){readHold.started();await readHold.gate;}return raw;},setItem:async(k,v)=>{if(failWrite)throw Error('storage full');data.set(k,v);},removeItem:async k=>data.delete(k),getAllKeys:async()=>[...data.keys()],multiGet:async keys=>{batchSizes.push(keys.length);return keys.map(k=>[k,data.get(k)??null]);}};
 const auth={isMemberDataLocked:async()=>locked,capturePrivateDataSession:()=>session,isPrivateDataSessionCurrent:s=>s===session,getCachedCurrentUser:async()=>({id:owner})};
 const safe={WHEN_UNLOCKED_THIS_DEVICE_ONLY:'device-only',getItemAsync:async k=>secure.get(k)??null,setItemAsync:async(k,v,options)=>{assert.equal(options.keychainAccessible,'device-only');if(failWrite)throw Error('storage full');secure.set(k,v);},deleteItemAsync:async k=>secure.delete(k)};
 function load(name){if(modules.has(name))return modules.get(name);const exports={};modules.set(name,exports);vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../src/services/${name}.ts`,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:dep=>{if(dep==='@react-native-async-storage/async-storage')return {__esModule:true,default:storage};if(dep==='./auth')return auth;if(dep==='./missionMedia' && mediaMock)return mediaMock;if(dep==='react-native')return {Platform:{OS:os}};if(dep==='expo-secure-store')return safe;assert.match(dep,/^\.\/[\w]+$/);return load(dep.slice(2));}});return exports;}
 return {data,secure,load,batchSizes,holdRead:(key,gate,started)=>{readHold={key,gate,started};},changeOwner:next=>{owner=next;session++;},lock:()=>{locked=true;},fail:value=>{failWrite=value;}};
}
const fields={note:'first',checked:false,count:1};
test('saved draft edits recover and remain owned by their account',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;await repo.save('proof:1',fields,{pathname:'/proof',params:{missionId:'1'}});
 assert.deepEqual(JSON.parse(JSON.stringify(await repo.load('proof:1',fields))),fields);
 assert.equal((await repo.latestResume()).params.missionId,'1');
 h.changeOwner('bob');assert.equal(await repo.load('proof:1',fields),null);assert.equal(await repo.latestResume(),null);
 h.changeOwner('alice');assert.equal((await repo.load('proof:1',fields)).note,'first');h.lock();await assert.rejects(repo.load('proof:1',fields),/Sign in/);
});
test('queued pre-signout writes never become another account draft',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;const pending=repo.save('feedback',fields);h.changeOwner('bob');await assert.rejects(pending,/owner changed/);assert.equal(h.data.size,0);
});
test('storage failures preserve the earlier copy and the queue recovers',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;await repo.save('feedback',fields);h.fail(true);await assert.rejects(repo.save('feedback',{...fields,note:'new'}),/storage full/);h.fail(false);assert.equal((await repo.load('feedback',fields)).note,'first');await repo.save('feedback',{...fields,note:'retry'});assert.equal((await repo.load('feedback',fields)).note,'retry');
});
test('unknown versions and malformed field types are preserved rather than overwritten on load',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;await repo.save('feedback',fields);const key=[...h.data.keys()][0];for(const raw of ['{bad','{"version":2,"fields":{}}','{"version":1,"fields":{"note":7,"checked":false,"count":1}}']){h.data.set(key,raw);await assert.rejects(repo.load('feedback',fields));assert.equal(h.data.get(key),raw);}
});
test('credentials and non-finite values cannot be persisted as ordinary drafts',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;for(const secret of ['password','accessToken','api_key','verificationCode'])await assert.rejects(repo.save('login',{[secret]:'secret'}),/Credentials/);await assert.rejects(repo.save('feedback',{count:NaN}),/Invalid/);assert.equal(h.data.size,0);
});
test('deletion invalidates late writes even after the pause has ended',async()=>{
 const h=harness(), service=h.load('formDrafts'), repo=service.formDrafts, old=service.getFormDraftGeneration();
 const pending=repo.save('feedback',fields);const blocked=assert.rejects(pending,/deletion|change/);const resume=await service.pauseFormDraftWrites();await blocked;await assert.rejects(repo.save('feedback',fields),/deletion/);h.data.clear();resume();await assert.rejects(repo.save('feedback',fields,undefined,old),/deletion/);assert.equal(h.data.size,0);await repo.save('feedback',fields);assert.equal(h.data.size,1);
});
test('resume metadata accepts only internal known routes and safe parameter names',async()=>{
 const h=harness(), service=h.load('formDrafts');for(const value of [{pathname:'https://evil.test'},{pathname:'/proof',params:{token:'x'}},{pathname:'/recover'},{pathname:'/proof',params:[]}])assert.equal(service.validDraftResume(value),false);
 await service.formDrafts.save('feedback',fields,{pathname:'/feedback'});await service.formDrafts.suspendResume('feedback');assert.equal(await service.formDrafts.latestResume(),null);assert.equal((await service.formDrafts.load('feedback',fields)).note,'first');
});
test('sensitive focus drafts use protected device storage, ownership checks and deletion epochs',async()=>{
 const h=harness(), service=h.load('formDrafts'), repo=h.load('focusDrafts').focusDrafts;
 const privateFields={spiritualTradition:'Private preference',trustedSources:'Private guide'};await repo.save('focus',privateFields);assert.equal(h.data.size,0);assert.equal(h.secure.size,1);assert.equal((await repo.load('focus',privateFields)).trustedSources,'Private guide');h.changeOwner('bob');assert.equal(await repo.load('focus',privateFields),null);await repo.remove('focus');assert.equal(h.secure.size,1);h.changeOwner('alice');const epoch=service.getFormDraftGeneration();const resume=await service.pauseFormDraftWrites();await h.load('focusDrafts').deleteFocusDraft();resume();await assert.rejects(repo.save('focus',privateFields,undefined,epoch),/changed/);assert.equal(h.secure.size,0);
});
test('web sensitive focus drafts remain in session memory',async()=>{const h=harness('web'), repo=h.load('focusDrafts').focusDrafts;await repo.save('focus',{spiritualTradition:'private'});assert.equal(h.data.size,0);assert.equal(h.secure.size,0);assert.equal((await repo.load('focus',{spiritualTradition:''})).spiritualTradition,'private');await h.load('focusDrafts').deleteFocusDraft();assert.equal(await repo.load('focus',{spiritualTradition:''}),null);});
test('quiz restoration derives the score from valid answers and rejects skipped or corrupt questions',()=>{
 const h=harness(), quiz=h.load('quizDraft'), questions=[{question:'A',options:['a','b'],answer:1},{question:'B',options:['a','b'],answer:0}];
 assert.equal(quiz.readQuizDraft({index:1,selected:-1,answers:'[1]'},questions).score,1);
 for(const value of [{index:1,selected:-1,answers:'[]'},{index:0,selected:1,answers:'[0]'},{index:99,selected:-1,answers:'[]'},{index:0,selected:-1,answers:'[0]'}])assert.throws(()=>quiz.readQuizDraft(value,questions));
 assert.notEqual(quiz.quizDraftKey('mission',questions),quiz.quizDraftKey('mission',[{...questions[0],answer:0},questions[1]]));
});

test('deletion drains a picker copy and discards a file that finishes after deletion begins',async()=>{
 let started, release, discarded=false;
 const entered=new Promise(resolve=>{started=resolve;}), gate=new Promise(resolve=>{release=resolve;});
 const h=harness('ios',{retainMissionMedia:async asset=>{started();await gate;return {asset,discard:async()=>{discarded=true;}};}});
 const service=h.load('formDrafts'), media=h.load('draftMedia');
 const pending=media.retainDraftMissionMedia({uri:'file:///picker/photo.jpg'});
 const rejected=assert.rejects(pending,/data changed/);await entered;
 const paused=service.pauseFormDraftWrites();release();await rejected;const resume=await paused;
 assert.equal(discarded,true);resume();
});

test('overlapping deletion pauses cannot reopen saving early or resurrect resume metadata',async()=>{
 const h=harness(), service=h.load('formDrafts'), repo=service.formDrafts;await repo.save('feedback',fields,{pathname:'/feedback'});const key=[...h.data.keys()][0], raw=h.data.get(key);
 const first=await service.pauseFormDraftWrites(), second=await service.pauseFormDraftWrites();first();first();await assert.rejects(repo.save('feedback',fields),/deletion/);await repo.suspendResume('feedback');assert.equal(h.data.get(key),raw);second();await repo.save('feedback',fields);assert.equal(h.data.size,1);
});

test('resume recovery reads bounded batches and preserves oversized or unreadable entries',async()=>{
 const h=harness(), repo=h.load('formDrafts').formDrafts;
 for(let i=0;i<100;i++)h.data.set(`RISE_FORM_DRAFT:alice:task${i}`,JSON.stringify({version:1,updatedAt:i,resume:{pathname:'/proof',params:{missionId:`m${i}`}},fields}));
 const oversized='x'.repeat(25000);h.data.set('RISE_FORM_DRAFT:alice:large',oversized);h.data.set('RISE_FORM_DRAFT:alice:broken','{bad');
 assert.equal((await repo.latestResume()).params.missionId,'m99');assert.ok(h.batchSizes.length>=7);assert.ok(h.batchSizes.every(size=>size<=16));assert.equal(h.data.get('RISE_FORM_DRAFT:alice:large'),oversized);
 await assert.rejects(repo.load('large',fields),/too large/);
});
test('an asynchronous draft read cannot restore data after explicit deletion',async()=>{
 const h=harness(), service=h.load('formDrafts'), repo=service.formDrafts;await repo.save('feedback',fields);const key=[...h.data.keys()][0];let release,started;
 const gate=new Promise(resolve=>{release=resolve;}),entered=new Promise(resolve=>{started=resolve;});h.holdRead(key,gate,started);
 const pending=repo.load('feedback',fields);await entered;const resume=await service.pauseFormDraftWrites();h.data.clear();resume();release();await assert.rejects(pending,/data changed/);
});
test('abandoned-media cleanup rejects stale accounts and deletion epochs',async()=>{
 let deleted=0;const h=harness('ios',{discardUnreferencedMissionMedia:async()=>{deleted++;return true;}}), service=h.load('formDrafts'), media=h.load('draftMedia');
 h.changeOwner('bob');assert.equal(await media.discardDraftMissionMedia('file:///private/old.jpg',[],0,0),false);
 const resume=await service.pauseFormDraftWrites();assert.equal(await media.discardDraftMissionMedia('file:///private/old.jpg',[],1,0),false);resume();assert.equal(deleted,0);
});
