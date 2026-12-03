import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {isLocalPracticePhoto,practiceArtwork,practiceEncouragement,practiceMilestones,rewardPresentation,visualLesson} from '../src/services/practiceEngagement.ts';
import vm from 'node:vm';
import ts from 'typescript';
import {lessonChecks} from '../src/services/lessonChecks.ts';
const lessonExports={};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/services/missionLesson.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:lessonExports,require:name=>{assert.equal(name,'./lessonChecks');return {lessonChecks};}});
const {missionLesson}=lessonExports;

test('goal artwork follows the actual topic and unfamiliar goals have a neutral illustration',()=>{
 for(const [context,kind]of [['basketball dribbling','basketball'],['Beyblade launch','launch'],['software programming','code'],['study exam recall','study'],['photography lighting','camera'],['barber fades','craft'],['music rhythm','music'],['build a business','build'],['unfamiliar specialist goal','practice']])assert.equal(practiceArtwork(context),kind);
});
test('saved-win photos stay local and never load a remote URL or an SVG data document',()=>{
 for(const uri of ['file:///private/proof.jpg','content://library/photo','ph://asset','blob:local-image','data:image/png;base64,iVBOR'])assert.equal(isLocalPracticePhoto(uri),true);
 for(const uri of [undefined,'','https://tracker.example/photo.jpg','http://example/photo','data:image/svg+xml;base64,abc','javascript:alert(1)','relative-file.jpg','data:image/png;base64,'+'a'.repeat(5000)])assert.equal(isLocalPracticePhoto(uri),false);
});
test('encouragement is stable while revisiting a mission and does not assert an unearned reward',()=>{
 assert.equal(practiceEncouragement('study','saved-mission'),practiceEncouragement('study','saved-mission'));
 for(const goal of ['study','coding','photography','basketball','Beyblade','barber','music','unknown']){
  const line=practiceEncouragement(goal,'mission');assert.ok(line.length>10&&line.length<100);assert.doesNotMatch(line,/\b(?:guarantee|XP|coins|streak lost|you failed|Einstein|champion)\b/i);
 }
 assert.match(practiceEncouragement('study','mission',true),/made time to practise/);
});
test('practice milestones are earned only from the supplied saved completion count',()=>{
 const zero=practiceMilestones(0);assert.equal(zero.milestones.filter(m=>m.earned).length,0);assert.equal(zero.next.target,1);
 const first=practiceMilestones(1);assert.equal(first.milestones.filter(m=>m.earned).length,1);assert.equal(first.next.target,3);
 const three=practiceMilestones(3);assert.equal(three.next.target,7);assert.equal(three.milestones.filter(m=>m.earned).length,2);
 const done=practiceMilestones(7);assert.equal(done.next,null);assert.ok(done.milestones.every(m=>m.earned));
 for(const input of [-10,NaN,Infinity])assert.equal(practiceMilestones(input).completed,0);
 assert.equal(practiceMilestones(999,999).completed,7);assert.equal(practiceMilestones(2.9).completed,2);assert.equal(practiceMilestones(0,0).total,1);
});
test('known lesson pictures cover three explicit steps and leave unknown lesson text intact',()=>{
 const topics=['basketball','barber fades','Beyblade','API HTTP','debugging','git','software programming','study recall','photography lighting','photography composition','music rhythm','fitness mobility','unfamiliar'];
 for(const goal of topics){const lesson=missionLesson({goal,focusSkill:goal}),picture=visualLesson(lesson.title);assert.ok(picture,lesson.title);assert.equal(picture.steps.length,3);assert.ok(picture.steps.every(s=>s.label&&s.detail&&s.artwork));}
 assert.equal(visualLesson('A newly added specialist lesson'),null);
});
test('picture-led teaching preserves safety and fair-comparison constraints',()=>{
 const fitness=visualLesson('Comfortable movement first');assert.match(fitness.safety,/Stop.*sharp pain or dizziness/);assert.match(fitness.steps.map(s=>s.detail).join(' '),/pain-free/);
 assert.match(visualLesson('Map the fade before cutting').safety,/sanitation and tool-safety/);
 assert.match(visualLesson('Control before speed').steps.map(s=>s.detail).join(' '),/clear area.*comfortable stance.*same hand.*Compare control, not speed/);
 assert.match(visualLesson('Compare a repeatable launch').steps.map(s=>s.detail).join(' '),/enclosed stadium.*one safe variable.*several attempts/);
});
test('visual examples retain the code result and failure case used by the lesson',()=>{
 const text=visualLesson('Make the result testable').steps.map(s=>s.detail).join(' ');assert.match(text,/Price 4.*Quantity 3.*12.*negative quantity.*error/);
 assert.match(visualLesson('Read the response').steps.map(s=>s.detail).join(' '),/200.*401.*failed response/);
});
test('reward artwork does not turn free rest or mission choice into a paid capability',()=>{
 assert.match(rewardPresentation('reset-break').caption,/Rest is always free/);assert.match(rewardPresentation('mission-choice').caption,/Choosing missions is always free/);
 const source=readFileSync(new URL('../src/services/practiceEngagement.ts',import.meta.url),'utf8');assert.doesNotMatch(source,/AsyncStorage|progressRepository|addXP|redeemCoinReward|fetch\(/);
});
test('all referenced illustrations are tiny, self-contained bundled vectors',()=>{
 const component=readFileSync(new URL('../src/components/practice-visuals.tsx',import.meta.url),'utf8');const paths=[...component.matchAll(/require\("\.\.\/\.\.\/(assets\/images\/practice\/[^\"]+)"\)/g)].map(m=>m[1]);assert.equal(paths.length,12);
 for(const path of paths){const file=new URL('../'+path,import.meta.url);assert.ok(existsSync(file));const svg=readFileSync(file,'utf8');assert.ok(svg.length<2000);assert.doesNotMatch(svg,/<script|<foreignObject|<image|<text|\bhref=|\bon\w+=/i);assert.match(svg,/viewBox="0 0 300 200"/);}
});

function visualsHarness(fontScale=1){
 const exports={},states=[];let cursor=0,key;
 const jsx=(type,props,key)=>({type,props,key});
 const theme={text:'#fff',muted:'#ccc',accent:'#7AF5B8',border:'#333',controlBorder:'#777',surfaceStrong:'#111'};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/components/practice-visuals.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:name=>{
  if(name==='react')return {__esModule:true,default:{},useState:initial=>{const i=cursor++;if(!(i in states))states[i]=initial;return [states[i],value=>{states[i]=value;}];}};
  if(name==='react/jsx-runtime')return {jsx,jsxs:jsx};
  if(name==='expo-image')return {Image:'Image'};
  if(name==='react-native')return {View:'View',Text:'Text',useWindowDimensions:()=>({width:393,fontScale}),StyleSheet:{create:s=>s,hairlineWidth:1}};
  if(name==='../services/appearance')return {useRiseAppearance:()=>({theme})};
  if(name==='../services/practiceEngagement')return {isLocalPracticePhoto,practiceArtwork,practiceEncouragement,practiceMilestones};
  if(name==='./motion')return {CompletionMark:'CompletionMark'};
  if(name.startsWith('../../assets/'))return name;throw Error(name);
 }});
 return {...exports,renderArt(props){cursor=0;const wrapper=exports.PracticeArt(props);if(wrapper.key!==key){key=wrapper.key;states.length=0;}return wrapper.type(wrapper.props);}};
}
test('a missing saved photo falls back to artwork, stops on repeated failures and recovers for a new photo',()=>{
 const h=visualsHarness(),props={kind:'camera',photoUri:'file:///private/first.jpg'};
 let tree=h.renderArt(props);assert.equal(tree.props.children.props.source.uri,props.photoUri);assert.equal(tree.props.children.props.accessible,true);
 tree.props.children.props.onError();tree=h.renderArt(props);assert.equal(typeof tree.props.children.props.source,'string');assert.equal(tree.props.children.props.accessible,false);
 tree.props.children.props.onError();tree=h.renderArt(props);assert.equal(tree.props.children.type,'Text');
 tree=h.renderArt({...props,photoUri:'file:///private/second.jpg'});assert.equal(tree.props.children.props.source.uri,'file:///private/second.jpg');
});
test('the actual artwork component never forwards remote proof URLs to its image renderer',()=>{
 const tree=visualsHarness().renderArt({kind:'camera',photoUri:'https://tracker.example/photo.jpg'});
 assert.match(tree.props.children.props.source,/assets\/images\/practice\/camera.svg/);assert.equal(tree.props.accessibilityElementsHidden,true);
});
test('large-text lessons stack, retain accessible step descriptions and expose safety without opening a guide',()=>{
 const h=visualsHarness(1.6),model=visualLesson('Comfortable movement first'),tree=h.LessonPicture({model});
 const steps=tree.props.children[0];assert.ok(steps.props.style.some(s=>s?.flexDirection==='column'));
 assert.equal(steps.props.children.length,3);for(const [i,node]of steps.props.children.entries()){assert.equal(node.props.accessible,true);assert.ok(node.props.accessibilityLabel.includes(model.steps[i].detail));assert.ok(node.props.style.some(s=>s?.flex===0));}
 assert.equal(tree.props.children[1].props.children,model.safety);
 const path=h.PracticePath({completed:3,total:7});assert.equal(path.props.accessibilityRole,'progressbar');assert.equal(path.props.accessibilityValue.now,3);assert.equal(path.props.accessibilityValue.max,7);
});
