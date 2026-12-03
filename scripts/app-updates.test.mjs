import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
function harness({os='ios',enabled=true,nativeBuild='37',check,fetchUpdate}={}){
 const calls={check:0,fetch:0};const exports={};
 const updates={isEnabled:enabled,channel:'production',updateId:'update-id',checkForUpdateAsync:async()=>{calls.check++;return check?check():{isAvailable:false};},fetchUpdateAsync:async()=>{calls.fetch++;return fetchUpdate?fetchUpdate():{isNew:true};},reloadAsync:async()=>{}};
 const constants={expoConfig:{version:'1.0.2',ios:{buildNumber:'99'},android:{versionCode:88}},platform:{ios:{buildNumber:nativeBuild},android:{versionCode:12}}};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/appUpdates.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{
  if(name==='expo-constants')return {__esModule:true,default:constants};if(name==='expo-updates')return updates;if(name==='react-native')return {Platform:{OS:os}};throw Error(name);
 }});
 return {...exports,calls};
}
test('release information reports the installed iOS binary rather than an OTA build number',()=>{
 assert.equal(harness().getRiseReleaseInfo().build,'37');
 assert.equal(harness({os:'android'}).getRiseReleaseInfo().build,'12');
 assert.equal(harness({os:'web'}).getRiseReleaseInfo().build,'development');
 assert.equal(harness({nativeBuild:null}).getRiseReleaseInfo().build,'99');
});
test('web and disabled native updates do not contact the update service',async()=>{
 for(const options of [{os:'web'},{enabled:false}]){const h=harness(options);assert.equal((await h.checkAndDownloadRiseUpdate()).status,'unavailable');assert.equal(h.calls.check,0);assert.equal(h.calls.fetch,0);}
});
test('simultaneous update requests share one check and download acknowledgement',async()=>{
 let release;const gate=new Promise(resolve=>{release=resolve;});
 const h=harness({check:async()=>{await gate;return {isAvailable:true};}});
 const first=h.checkAndDownloadRiseUpdate(),second=h.checkAndDownloadRiseUpdate();assert.equal(first,second);release();
 assert.equal((await first).status,'ready');await second;assert.equal(h.calls.check,1);assert.equal(h.calls.fetch,1);
 await h.checkAndDownloadRiseUpdate();assert.equal(h.calls.check,2);
});
test('a failed update download releases the request lock and can be retried',async()=>{
 let fails=true;const h=harness({check:()=>({isAvailable:true}),fetchUpdate:()=>{if(fails)throw Error('offline');return {isNew:true};}});
 await assert.rejects(h.checkAndDownloadRiseUpdate(),/offline/);fails=false;
 assert.equal((await h.checkAndDownloadRiseUpdate()).status,'ready');assert.equal(h.calls.fetch,2);
});
test('a current update does not download, while a rollback directive stays actionable',async()=>{
 const current=harness();assert.equal((await current.checkAndDownloadRiseUpdate()).status,'current');assert.equal(current.calls.fetch,0);
 const rollback=harness({check:()=>({isAvailable:false,isRollBackToEmbedded:true}),fetchUpdate:()=>({isNew:false,isRollBackToEmbedded:true})});
 assert.equal((await rollback.checkAndDownloadRiseUpdate()).status,'ready');assert.equal(rollback.calls.fetch,1);
});
