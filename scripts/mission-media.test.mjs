import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';

function harness(){
 const files=new Map([['file:///picker/original.jpg',20000],['file:///documents/unrelated.txt',12]]);
 let failCopy=false,failDelete=false;
 class Directory {
  constructor(parent,name){this.uri=`${typeof parent==='string'?parent:parent.uri}/${name}`;}
  get exists(){return [...files.keys()].some(p=>p.startsWith(this.uri+'/'));}
  create(){}
  async delete(){if(failDelete)throw Error('delete failed');for(const key of files.keys())if(key.startsWith(this.uri+'/'))files.delete(key);}
 }
 class File {
  constructor(parent,name){this.uri=name?`${parent.uri}/${name}`:parent;}
  get exists(){return files.has(this.uri);}
  get size(){return files.get(this.uri);}
  async copy(target){files.set(target.uri,failCopy?1:this.size);if(failCopy)throw Error('copy failed');}
  async delete(){files.delete(this.uri);}
 }
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/missionMedia.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,URL,require:name=>{
  if(name==='react-native')return {Platform:{OS:'ios'}};
  assert.equal(name,'expo-file-system');return {File,Directory,Paths:{document:'file:///documents'}};
 }});
 return {media:exports,files,setFailCopy:v=>{failCopy=v;},setFailDelete:v=>{failDelete=v;}};
}
const asset={type:'photo',uri:'file:///picker/original.jpg',fileSize:20000,fileName:'original.jpg'};

test('retained media uses a private copy and preserves the original picker file',async()=>{
 const h=harness();const saved=await h.media.retainMissionMedia(asset);
 assert.match(saved.asset.uri,/^file:\/\/\/documents\/rise-mission-evidence\//);
 assert.equal(h.files.get(saved.asset.uri),20000);assert.equal(h.files.get(asset.uri),20000);
 await saved.discard();assert.equal(h.files.has(saved.asset.uri),false);assert.equal(h.files.has(asset.uri),true);
});
test('partial copy failures clean up only the new file',async()=>{
 const h=harness();h.setFailCopy(true);
 await assert.rejects(h.media.retainMissionMedia(asset),/copy failed/);
 assert.equal(h.files.size,2);assert.equal(h.files.get(asset.uri),20000);
});
test('changed or missing attachments are rejected before copying',async()=>{
 const h=harness();h.files.set(asset.uri,100);
 await assert.rejects(h.media.retainMissionMedia(asset),/changed or is unavailable/);
 assert.equal(h.files.size,2);
});
test('local media deletion is scoped to the owned evidence directory and reports failures',async()=>{
 const h=harness();const saved=await h.media.retainMissionMedia(asset);
 h.setFailDelete(true);await assert.rejects(h.media.deleteRetainedMissionMedia(),/delete failed/);
 assert.equal(h.files.has(saved.asset.uri),true);
 h.setFailDelete(false);await h.media.deleteRetainedMissionMedia();
 assert.equal(h.files.has(saved.asset.uri),false);assert.equal(h.files.has('file:///documents/unrelated.txt'),true);
});


test('failed evidence deletion keeps the records available for recovery',async()=>{
 const records=new Map([['RISE_MISSION_RECORDS','saved history']]);
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/localData.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,URL,require:name=>{
  if(name==='@react-native-async-storage/async-storage')return {__esModule:true,default:{getAllKeys:async()=>[...records.keys()],multiRemove:async keys=>keys.forEach(k=>records.delete(k))}};
  if(name==='./focusDrafts')return {deleteFocusDraft:async()=>{}};
  if(name==='./formDrafts')return {pauseFormDraftWrites:async()=>()=>{}};
  if(name==='./missionMedia')return {deleteRetainedMissionMedia:async()=>{throw Error('delete failed');}};
  assert.equal(name,'./sensitiveStorage');return {deleteSensitiveProfile:async()=>false};
 }});
 await assert.rejects(exports.deleteAllRiseData(),/delete failed/);
 assert.equal(records.get('RISE_MISSION_RECORDS'),'saved history');
});

test('retaining a recovered draft does not duplicate or discard its private attachment',async()=>{ const h=harness(); const first=await h.media.retainMissionMedia(asset); const again=await h.media.retainMissionMedia(first.asset); assert.equal(again.asset.uri,first.asset.uri); await again.discard(); assert.equal(h.files.has(first.asset.uri),true); });

test('failed protected deletion retains the ownership marker and ordinary history',async()=>{
 const records=new Map([['RISE_LOCAL_OWNER','alice'],['RISE_MISSION_RECORDS','history']]);const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/localData.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{
  if(name==='@react-native-async-storage/async-storage')return {__esModule:true,default:{getAllKeys:async()=>[...records.keys()],multiRemove:async keys=>keys.forEach(k=>records.delete(k))}};
  if(name==='./formDrafts')return {pauseFormDraftWrites:async()=>()=>{}};
  if(name==='./missionMedia')return {deleteRetainedMissionMedia:async()=>{}};
  if(name==='./focusDrafts')return {deleteFocusDraft:async()=>{}};
  assert.equal(name,'./sensitiveStorage');return {deleteSensitiveProfile:async()=>{throw Error('keychain unavailable');}};
 }});
 await assert.rejects(exports.deleteAllRiseData(),/keychain/);assert.equal(records.get('RISE_LOCAL_OWNER'),'alice');assert.equal(records.get('RISE_MISSION_RECORDS'),'history');
});

test('partially failed ordinary deletion cannot remove the account ownership marker',async()=>{
 const records=new Map([['RISE_LOCAL_OWNER','alice'],['RISE_MISSION_RECORDS','history'],['OTHER_APP','untouched']]);const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/localData.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{
  if(name==='@react-native-async-storage/async-storage')return {__esModule:true,default:{getAllKeys:async()=>[...records.keys()],multiRemove:async keys=>{for(const key of keys.slice(0,1))records.delete(key);throw Error('partial deletion');},removeItem:async key=>records.delete(key)}};
  if(name==='./formDrafts')return {pauseFormDraftWrites:async()=>()=>{}};
  if(name==='./missionMedia')return {deleteRetainedMissionMedia:async()=>{}};
  if(name==='./focusDrafts')return {deleteFocusDraft:async()=>{}};
  assert.equal(name,'./sensitiveStorage');return {deleteSensitiveProfile:async()=>false};
 }});
 await assert.rejects(exports.deleteAllRiseData(),/partial/);assert.equal(records.get('RISE_LOCAL_OWNER'),'alice');assert.equal(records.get('OTHER_APP'),'untouched');
});

test('abandoned media cleanup preserves saved proof and the original gallery file',async()=>{
 const h=harness(), saved=await h.media.retainMissionMedia(asset);
 assert.equal(await h.media.discardUnreferencedMissionMedia(saved.asset.uri,[saved.asset.uri]),false);assert.equal(h.files.has(saved.asset.uri),true);
 assert.equal(await h.media.discardUnreferencedMissionMedia(asset.uri,[]),false);
 assert.equal(await h.media.discardUnreferencedMissionMedia('file:///documents/unrelated.txt',[]),false);
 assert.equal(await h.media.discardUnreferencedMissionMedia(saved.asset.uri,[]),true);assert.equal(h.files.has(saved.asset.uri),false);assert.equal(h.files.has(asset.uri),true);
});
