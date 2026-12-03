import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
function harness({required,back=true,locked=true}={}){
 const calls={back:0,replace:[],draft:0,mark:0,profile:0,clear:0},effects=[];
 const jsx=(type,props)=>({type,props});
 const react={__esModule:true,default:{},useCallback:fn=>fn,useRef:value=>({current:value}),useState:value=>[typeof value==='function'?value():value,()=>{}]};
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/app/tour.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:name=>{
  if(name==='react')return react;if(name==='react/jsx-runtime')return {jsx,jsxs:jsx};
  if(name==='expo-router')return {router:{canGoBack:()=>back,back:()=>calls.back++,replace:route=>calls.replace.push(route)},useLocalSearchParams:()=>({required}),useFocusEffect:fn=>effects.push(fn)};
  if(name==='../services/useFormDraft')return {useFormDraft:()=>{calls.draft++;return {value:{index:0},field:()=>[0,()=>{}],ready:true,loadError:false,flush:async()=>{},clear:async()=>{calls.clear++;}};}};
  if(name==='../components/load-failure')return {LoadFailure:()=>{},LoadPending:()=>{}};
  if(name==='../components/tour-slides')return {TourSlides:()=>{}};
  if(name==='../services/tourState')return {markRequiredTourCompleted:async()=>{calls.mark++;}};
  if(name==='../services/tourGuide')return {TOUR_STEPS:[{}, {}, {}, {}, {}]};
  if(name==='../services/personalization')return {hasSavedProfile:async()=>{calls.profile++;return true;}};
  if(name==='../services/consentRepository')return {consentRepository:{hasCurrentConsent:async()=>true}};
  if(name==='../services/auth')return {isMemberDataLocked:async()=>locked,subscribeSessionChanges:()=>()=>{}};
  throw Error(name);
 }});
 const wrapper=exports.default();const slides=wrapper.type(wrapper.props);
 return {calls,effects,slides:slides.props};
}
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
test('replaying help from a form returns Back without reading its private draft or marking onboarding complete',async()=>{
 const h=harness();const dispose=h.effects[0]();await settle();h.slides.onClose();
 assert.equal(h.calls.back,1);assert.equal(h.calls.draft,0);assert.equal(h.calls.mark,0);assert.equal(h.calls.profile,0);assert.equal(h.slides.canExplore,false);dispose();
});
test('a cold-launched public tour closes to a safe public entry route',()=>{const h=harness({back:false});h.slides.onClose();assert.deepEqual(h.calls.replace,['/']);assert.equal(h.calls.draft,0);});
test('the required introduction still acknowledges its durable progress and opens Today',async()=>{
 const h=harness({required:'1',locked:false});assert.equal(h.slides.required,true);assert.equal(h.calls.draft,1);h.slides.onClose();await settle();assert.equal(h.calls.mark,1);assert.equal(h.calls.clear,1);assert.deepEqual(h.calls.replace,['/(tabs)/today']);
});
test('an outgoing credential lock survives the transition and cannot unlock a newer visit',async()=>{
 const effects=[],timers=[],keys=new Set();let pathname='/account';const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/components/privacy-protection.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,setTimeout:(fn,delay)=>{assert.equal(delay,500);timers.push(fn);},require:name=>{
  if(name==='react')return {useEffect:fn=>effects.push(fn)};
  if(name==='react-native')return {Platform:{OS:'ios'}};
  if(name==='expo-router')return {usePathname:()=>pathname};
  assert.equal(name,'expo-screen-capture');return {enableAppSwitcherProtectionAsync:async()=>{},disableAppSwitcherProtectionAsync:async()=>{},preventScreenCaptureAsync:async key=>keys.add(key),allowScreenCaptureAsync:async key=>keys.delete(key)};
 }});
 exports.PrivacyProtection();const rootCleanup=effects[0](),oldCleanup=effects[1]();await settle();assert.equal(keys.size,1);
 oldCleanup();assert.equal(keys.size,1);pathname='/recover';effects.length=0;exports.PrivacyProtection();const newCleanup=effects[1]();await settle();assert.equal(keys.size,2);
 timers.shift()();await settle();assert.equal(keys.size,1);assert.match([...keys][0],/recover/);
 newCleanup();timers.shift()();rootCleanup();await settle();assert.equal(keys.size,0);
});
