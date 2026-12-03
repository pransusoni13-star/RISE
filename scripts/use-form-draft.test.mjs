import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {createLatestMutationQueue} from '../src/services/latestMutations.ts';
import {createSerializedMutationQueue} from '../src/services/serializedMutations.ts';

const settle=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
function harness(store){
 const slots=[],effects=[];let cursor=0,sessionValid=true;
 const same=(a,b)=>a&&b&&a.length===b.length&&a.every((value,i)=>Object.is(value,b[i]));
 const react={
  useState(initial){const i=cursor++;if(!slots[i])slots[i]={value:typeof initial==='function'?initial():initial};return [slots[i].value,value=>{slots[i].value=typeof value==='function'?value(slots[i].value):value;}];},
  useRef(initial){const i=cursor++;if(!slots[i])slots[i]={current:initial};return slots[i];},
  useCallback(fn,deps){const i=cursor++;if(!same(slots[i]?.deps,deps))slots[i]={deps,value:fn};return slots[i].value;},
  useEffect(fn,deps){const i=cursor++;if(!same(slots[i]?.deps,deps))effects.push(()=>{slots[i]?.cleanup?.();slots[i]={deps,cleanup:fn()};});},
 };
 const exports={},navigation={dispatch(){}};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/useFormDraft.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{
  if(name==='react')return react;
  if(name==='react-native')return {Alert:{alert(){}},AppState:{currentState:'active'}};
  if(name==='expo-router')return {useNavigation:()=>navigation};
  if(name==='expo-router/react-navigation')return {usePreventRemove(){}};
  if(name==='./latestMutations')return {createLatestMutationQueue};
  if(name==='./formDrafts')return {formDrafts:store,getFormDraftGeneration:()=>0};
  if(name==='./auth')return {capturePrivateDataSession:()=>1,isPrivateDataSessionCurrent:()=>sessionValid,subscribeSessionChanges:()=>()=>{}};
  if(name==='./appActivity')return {subscribeAppActivity:()=>()=>{}};
  throw Error(name);
 }});
 return {
  render(){cursor=0;this.result=exports.useFormDraft('proof:mission',{note:''},{pathname:'/proof',params:{missionId:'mission'}},store);while(effects.length)effects.shift()();return this.result;},
  unmount(){for(const slot of slots)slot?.cleanup?.();},
  changeAccount(){sessionValid=false;},
 };
}
async function ready(store){const h=harness(store);h.render();await settle();h.render();assert.equal(h.result.ready,true);return h;}
function delayedStore({saveFails=false,removeFails=false}={}){
 const gate=deferred(),entered=deferred(),events=[],run=createSerializedMutationQueue();let raw=null,first=true,resume=false;
 const store={
  load:async()=>null,
  save:(_name,fields)=>run(async()=>{if(first){first=false;entered.resolve();await gate.promise;}if(saveFails)throw Error('storage full');raw={...fields};resume=true;events.push('save:'+fields.note);}),
  remove:()=>run(async()=>{if(removeFails)throw Error('remove failed');raw=null;resume=false;events.push('remove');}),
  suspendResume:()=>run(async()=>{resume=false;events.push('suspend');}),
 };
 return {store,gate,entered,events,get raw(){return raw;},get resume(){return resume;}};
}

test('clear drains active and coalesced edits before removing a draft',async()=>{
 const d=delayedStore(),h=await ready(d.store);
 const first=h.result.update({note:'first'});await d.entered.promise;
 const last=h.result.update({note:'last'}),clear=h.result.clear();
 const acknowledged=h.result.flush();d.gate.resolve();await Promise.all([first,last,clear,acknowledged]);
 assert.deepEqual(d.events,['save:first','save:last','remove']);assert.equal(d.raw,null);
 h.render();assert.equal(h.result.value.note,'');assert.equal(h.result.hadSaved,false);assert.equal(h.result.status,'saved');
});
test('duplicate clears share acknowledgement and edits are blocked until removal finishes',async()=>{
 const d=delayedStore(),h=await ready(d.store);
 const saving=h.result.update({note:'first'});await d.entered.promise;
 const clear=h.result.clear();
 try {assert.equal(h.result.clear(),clear);await assert.rejects(h.result.update({note:'too late'}),/being cleared/);}
 finally {d.gate.resolve();await Promise.all([saving,clear]);}
 assert.equal(d.events.filter(event=>event==='remove').length,1);
});
test('explicit discard remains possible after an in-flight save fails',async()=>{
 const d=delayedStore({saveFails:true}),h=await ready(d.store);
 const saving=h.result.update({note:'unsaved'});await d.entered.promise;
 const clear=h.result.clear();const rejected=assert.rejects(saving,/storage full/);d.gate.resolve();await Promise.all([rejected,clear]);
 assert.deepEqual(d.events,['remove']);assert.equal(d.raw,null);h.render();assert.equal(h.result.status,'saved');
});
test('a failed removal preserves the current draft and releases the edit lock for retry',async()=>{
 const d=delayedStore({removeFails:true}),h=await ready(d.store);d.gate.resolve();
 await h.result.update({note:'keep this'});await assert.rejects(h.result.clear(),/remove failed/);
 h.render();assert.equal(h.result.value.note,'keep this');assert.equal(h.result.status,'failed');
 await h.result.update({note:'retry edit'});assert.equal(d.raw.note,'retry edit');
});
test('finish waits for every coalesced save before suspending its resume link',async()=>{
 const d=delayedStore(),h=await ready(d.store);
 const first=h.result.update({note:'first'});await d.entered.promise;
 const last=h.result.update({note:'last'}),finish=h.result.finish();d.gate.resolve();await Promise.all([first,last,finish]);
 assert.deepEqual(d.events,['save:first','save:last','suspend']);assert.equal(d.resume,false);assert.equal(d.raw.note,'last');
});
test('foreground unmount suspends only after the last queued edit is durable',async()=>{
 const d=delayedStore(),h=await ready(d.store);
 const first=h.result.update({note:'first'});await d.entered.promise;
 const last=h.result.update({note:'last'});h.unmount();d.gate.resolve();await Promise.all([first,last]);await settle();
 assert.deepEqual(d.events,['save:first','save:last','suspend']);assert.equal(d.resume,false);
});
test('clear refuses to delete a draft after the owning session changes',async()=>{
 const d=delayedStore(),h=await ready(d.store);h.changeAccount();
 await assert.rejects(h.result.clear(),/account changed/);assert.deepEqual(d.events,[]);
});
