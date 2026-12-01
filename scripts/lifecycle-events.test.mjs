import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
const compile = name=>ts.transpileModule(readFileSync(new URL(`../src/services/${name}.ts`,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
test('lifecycle events deduplicate inactive states and dispose native/web listeners',()=>{
 let native, removed=0;const events=new Map(),docEvents=new Map(),seen=[];
 const exports={};vm.runInNewContext(compile('appActivity'),{exports,window:{addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k)},document:{visibilityState:'visible',addEventListener:(k,v)=>docEvents.set(k,v),removeEventListener:k=>docEvents.delete(k)},require:()=>({AppState:{currentState:'active',addEventListener:(_name,fn)=>{native=fn;return {remove:()=>removed++};}},Platform:{OS:'web'}})});
 const dispose=exports.subscribeAppActivity(value=>seen.push(value));native('inactive');native('inactive');native('active');events.get('pagehide')();native('background');events.get('pageshow')();assert.deepEqual(seen,['inactive','active','background','active']);dispose();assert.equal(removed,1);assert.equal(events.size,0);assert.equal(docEvents.size,0);
});
test('a stale last notification and a simultaneous response open Today only once',async()=>{
 const data=new Map(),queue={};vm.runInNewContext(compile('serializedMutations'),{exports:queue});let listener,opens=0,cleared=0,removed=0;
 const response={actionIdentifier:'default',notification:{date:1000,request:{identifier:'reminder-123',content:{data:{url:'/(tabs)/today'}}}}};
 const api={setNotificationHandler:()=>{},addNotificationResponseReceivedListener:fn=>{listener=fn;fn(response);return {remove:()=>removed++};},getLastNotificationResponseAsync:async()=>response,clearLastNotificationResponseAsync:async()=>cleared++};
 const exports={};vm.runInNewContext(compile('reminders'),{exports,require:dep=>{if(dep==='./serializedMutations')return queue;if(dep==='react-native')return {Platform:{OS:'ios'}};if(dep==='expo-notifications')return api;if(dep==='@react-native-async-storage/async-storage')return {__esModule:true,default:{getItem:async k=>data.get(k)??null,setItem:async(k,v)=>data.set(k,v)}};throw Error(dep);}});
 const dispose=await exports.initializeReminderNavigation(()=>opens++);assert.equal(opens,1);assert.equal(cleared,1);
 listener({...response,notification:{request:{...response.notification.request,identifier:'external',content:{data:{url:'/recover?token=unsafe'}}}}});
 await exports.initializeReminderNavigation(()=>opens++);assert.equal(opens,1);
 listener({...response,notification:{...response.notification,date:2000}});
 await exports.initializeReminderNavigation(()=>opens++);
 assert.equal(opens,2,'tomorrow’s delivery can open even though the repeating request ID is unchanged');
 dispose();assert.equal(removed,1);
});
