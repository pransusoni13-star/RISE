import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function harness() {
  const data=new Map(), secure=new Map(), modules=new Map();
  const failRead=new Set(), failWrite=new Set();
  let secureFailure=false;
  let cloud=null;
  let memberLocked=false;
  const progressEvents=[];
  const storage={
    getItem:async key=>{if(failRead.has(key)) throw new Error('read failed'); return data.get(key)??null;},
    setItem:async(key,value)=>{if(failWrite.has(key)) throw new Error('write failed'); data.set(key,value);},
    removeItem:async key=>{if(failWrite.has(key))throw new Error('remove failed');data.delete(key);},
  };
  const nativeSecure={
    WHEN_UNLOCKED_THIS_DEVICE_ONLY:'device-only',
    getItemAsync:async key=>{if(secureFailure) throw new Error('secure storage unavailable');return secure.get(key)??null;},
    setItemAsync:async(key,value)=>{if(secureFailure)throw new Error('secure storage unavailable');secure.set(key,value);},
    deleteItemAsync:async key=>{if(secureFailure)throw new Error('secure storage unavailable');secure.delete(key);},
  };
  function load(name) {
    if(modules.has(name))return modules.get(name);
    const exports={};modules.set(name,exports);
    const source=ts.transpileModule(readFileSync(new URL(`../src/services/${name}.ts`,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(source,{exports,console,require:dependency=>{
      if(dependency==='@react-native-async-storage/async-storage')return {__esModule:true,default:storage};
      if(dependency==='react-native')return {Platform:{OS:'ios'}};
      if(dependency==='expo-secure-store')return nativeSecure;
      if(dependency==='expo-constants')return {__esModule:true,default:{expoConfig:{version:'test',ios:{buildNumber:'test'}}}};
      if(dependency==='./auth')return {syncUserProfile:async()=>{},getCloudProfile:async()=>cloud,isMemberDataLocked:async()=>memberLocked,recordProgressEvent:async event=>{progressEvents.push(event);}};
      assert.match(dependency,/^\.\/[\w]+$/);
      return load(dependency.slice(2));
    }});
    return exports;
  }
  return {load,data,secure,failRead,failWrite,progressEvents,setLocked:value=>{memberLocked=value;},setSecureFailure:value=>{secureFailure=value;},setCloud:value=>{cloud=value;}};
}

test('both progress entry points preserve unreadable data instead of inventing zero XP',async()=>{
  const h=harness(), engine=h.load('progressEngine'), repo=h.load('progressRepository').progressRepository;
  for(const raw of ['{broken','null','[]','{}','{"totalXP":"broken"}']) {
    h.data.set('RISE_PROGRESS',raw);
    await assert.rejects(engine.progressRepository.load());
    await assert.rejects(repo.update(current=>({...current,coins:10})));
    assert.equal(h.data.get('RISE_PROGRESS'),raw);
  }
  h.data.delete('RISE_PROGRESS');h.failRead.add('RISE_PROGRESS');
  await assert.rejects(repo.load(),/read failed/);
  h.failRead.clear();
  assert.equal((await repo.load()).totalXP,0);
});

test('concurrent XP and coin mutations share one queue across both repository imports',async()=>{
  const h=harness(), engine=h.load('progressEngine'), repo=h.load('progressRepository').progressRepository;
  await Promise.all(Array.from({length:20},(_,i)=>(i%2?repo:engine.progressRepository).update(current=>engine.addXP(current,10,'proof',`Attempt ${i}`,2,{source:`attempt-${i}`}))));
  const saved=await repo.load();
  assert.equal(saved.totalXP,200);assert.equal(saved.coins,40);assert.equal(saved.events.length,20);
  h.failWrite.add('RISE_PROGRESS');
  await assert.rejects(repo.update(current=>({...current,coins:0})),/write failed/);
  h.failWrite.clear();
  await repo.update(current=>({...current,coins:current.coins+1}));
  assert.equal((await repo.load()).coins,41);
});

test('reward persistence cannot grant a badge before payment or charge twice after a marker failure',async()=>{
  const h=harness(), engine=h.load('progressEngine'), rewards=h.load('rewards');
  const reward=rewards.COIN_REWARDS[0];
  await engine.progressRepository.save({...engine.createDefaultProgress(),coins:100});
  h.failWrite.add('RISE_PROGRESS');
  await assert.rejects(rewards.redeemCoinReward(reward),/write failed/);
  assert.equal(h.data.has('RISE_REWARD_REDEMPTIONS'),false);
  h.failWrite.clear();h.failWrite.add('RISE_REWARD_REDEMPTIONS');
  await assert.rejects(rewards.redeemCoinReward({...reward,cost:0}),/write failed/);
  assert.equal((await engine.progressRepository.load()).coins,75);
  h.failWrite.clear();
  const retried=await rewards.redeemCoinReward(reward);
  assert.equal(retried.reason,'already');assert.equal(retried.progress.coins,75);
  assert.deepEqual(JSON.parse(h.data.get('RISE_REWARD_REDEMPTIONS')),[reward.id]);
});

test('cloud restoration keeps protected preferences out of ordinary profile storage',async()=>{
  const h=harness(), profile=h.load('personalization');
  h.secure.set('RISE_SENSITIVE_PROFILE',JSON.stringify({spiritualTradition:'Private tradition',trustedSources:'Private guidance'}));
  h.setCloud({selected_goals:['music'],custom_goal:'Practise piano',focus_skills:['Rhythm']});
  const restored=await profile.hydrateProfileFromCloud();
  assert.equal(restored.spiritualTradition,'Private tradition');
  const ordinary=JSON.parse(h.data.get('RISE_PERSONALIZATION'));
  assert.equal('spiritualTradition' in ordinary,false);assert.equal('trustedSources' in ordinary,false);
  assert.equal(JSON.parse(h.secure.get('RISE_SENSITIVE_PROFILE')).trustedSources,'Private guidance');
});

test('a different restored goal cannot inherit the old practice brief or calendar unlocks',async()=>{
  const h=harness(), profile=h.load('personalization');
  await profile.updateProfile({selectedGoals:['custom-life'],customGoal:'Learn juggling',weeklySkill:'Goal-specific practice',focusSkills:['Goal-specific practice'],practiceAction:'Throw a soft scarf',practiceMeasure:'catches',practiceCycle:4,skillStartDate:'2026-01-01T12:00:00Z',lastBlocker:'tools',lastDifficultyFeedback:'too_easy'});
  h.setCloud({selected_goals:['custom-life'],custom_goal:'Improve chess',weekly_skill:'Chess tactics',focus_skills:['Chess tactics']});
  const restored=await profile.hydrateProfileFromCloud();
  assert.equal(restored.practiceAction,undefined);assert.equal(restored.practiceMeasure,undefined);
  assert.equal(restored.practiceCycle,1);assert.equal(restored.lastDifficultyFeedback,undefined);
  assert.equal(h.load('dayUnlock').getUnlockedDay(restored.skillStartDate,7),1);
  const unchanged=await profile.updateProfile({practiceAction:'Solve one chess puzzle',practiceMeasure:'correct moves',practiceCycle:3});
  const same=await profile.hydrateProfileFromCloud();
  assert.equal(same.practiceAction,'Solve one chess puzzle');assert.equal(same.practiceCycle,3);
  assert.equal(same.skillStartDate,unchanged.skillStartDate);
});

test('failed protected migration keeps the legacy copy and profile updates preserve concurrent fields',async()=>{
  const h=harness(), profile=h.load('personalization');
  const raw=JSON.stringify({selectedGoals:['music'],customGoal:'Practise piano',spiritualTradition:'Private tradition'});
  h.data.set('RISE_PERSONALIZATION',raw);h.setSecureFailure(true);
  await assert.rejects(profile.loadProfile(),/secure storage unavailable/);
  assert.equal(h.data.get('RISE_PERSONALIZATION'),raw);
  await assert.rejects(profile.updateProfile({lastBlocker:'time'}));
  assert.equal(h.data.get('RISE_PERSONALIZATION'),raw);
  h.setSecureFailure(false);
  await Promise.all([profile.updateProfile({lastBlocker:'time'}),profile.updateProfile({lastMissionUseful:false})]);
  const saved=await profile.loadProfile();
  assert.equal(saved.lastBlocker,'time');assert.equal(saved.lastMissionUseful,false);
  assert.equal('spiritualTradition' in JSON.parse(h.data.get('RISE_PERSONALIZATION')),false);
});

test('partial migrations retain both protected fields and malformed preferences remain deletable',async()=>{
  const h=harness(), profile=h.load('personalization'), sensitive=h.load('sensitiveStorage');
  h.data.set('RISE_PERSONALIZATION',JSON.stringify({selectedGoals:['music'],trustedSources:'Legacy private guidance'}));
  h.secure.set('RISE_SENSITIVE_PROFILE',JSON.stringify({spiritualTradition:'Protected tradition'}));
  const loaded=await profile.loadProfile();
  assert.equal(loaded.spiritualTradition,'Protected tradition');assert.equal(loaded.trustedSources,'Legacy private guidance');
  h.secure.set('RISE_SENSITIVE_PROFILE','{broken');
  await assert.rejects(sensitive.loadSensitiveProfile());
  assert.equal(await sensitive.deleteSensitiveProfile(),true);
  assert.equal(h.secure.has('RISE_SENSITIVE_PROFILE'),false);
});

test('unreadable profile and reward markers cannot be replaced by defaults during an update',async()=>{
  const h=harness(), profile=h.load('personalization'), engine=h.load('progressEngine'), rewards=h.load('rewards');
  for(const raw of ['{broken','{}','[]','{"selectedGoals":4}','{"customGoal":{}}']) {
    h.data.set('RISE_PERSONALIZATION',raw);
    await assert.rejects(profile.updateProfile({availableTime:'10 minutes'}));
    assert.equal(h.data.get('RISE_PERSONALIZATION'),raw);
  }
  h.failRead.add('RISE_PERSONALIZATION');
  await assert.rejects(profile.hasSavedProfile(),/read failed/);
  await engine.progressRepository.save({...engine.createDefaultProgress(),coins:100});
  h.data.set('RISE_REWARD_REDEMPTIONS','{broken');
  await assert.rejects(rewards.redeemCoinReward(rewards.COIN_REWARDS[0]));
  assert.equal((await engine.progressRepository.load()).coins,100);
  assert.equal(h.data.get('RISE_REWARD_REDEMPTIONS'),'{broken');
});

async function taskHarness(guided = false) {
  const h=harness();
  await h.load('consentRepository').consentRepository.save();
  const profile=await h.load('personalization').updateProfile({...h.load('quickStart').quickStartProfile('study',5), dailyFlowVersion: guided ? 1 : undefined});
  const plan=h.load('missionPlanner').createSevenDayPlan(profile);
  return {...h,plan,missions:h.load('missionRepository').missionRepository,completion:h.load('missionCompletion'),engine:h.load('progressEngine')};
}

test('feedback read failures and malformed history cannot erase earlier notes',async()=>{
  const h=harness(), repo=h.load('feedbackRepository').feedbackRepository;
  const input={category:'bug',rating:3,message:'Please keep this private note.'};
  const first=await repo.add(input);
  const before=h.data.get('RISE_PRODUCT_FEEDBACK');
  h.failRead.add('RISE_PRODUCT_FEEDBACK');
  await assert.rejects(repo.add(input),/read failed/);
  await assert.rejects(repo.markDelivery(first.id,'received'),/read failed/);
  assert.equal(h.data.get('RISE_PRODUCT_FEEDBACK'),before);
  h.failRead.clear();
  for(const raw of ['{broken','{}','[null]','[{"message":{}}]']) {
    h.data.set('RISE_PRODUCT_FEEDBACK',raw);
    await assert.rejects(repo.add(input));
    assert.equal(h.data.get('RISE_PRODUCT_FEEDBACK'),raw);
  }
  h.data.set('RISE_PRODUCT_FEEDBACK',before);
  await repo.markDelivery(first.id,'received');
  assert.equal((await repo.list())[0].message,input.message);
  assert.equal((await repo.list())[0].deliveryStatus,'received');
});

test('an existing legacy task completes without a required note or media and repeated taps cannot repeat rewards',async()=>{
  const h=await taskHarness(), mission=h.plan[0];
  await h.missions.patch(mission.id,{completedSteps:mission.steps.map((_,index)=>index),status:'proof_required'});
  const results=await Promise.all(Array.from({length:3},()=>h.completion.completeMission(mission.id,'')));
  assert.equal(results.reduce((sum,result)=>sum+result.xp,0),mission.reward);
  const saved=await h.missions.get(mission.id);
  assert.equal(saved.status,'completed');assert.equal(saved.reflection,'');assert.equal(saved.proof.type,'text');assert.equal(saved.proof.uri,'');
  assert.equal((await h.engine.progressRepository.load()).events.length,1);
  assert.equal(h.progressEvents.length,1);
});

test('quick completion still enforces steps, daily locks, consent and retained account ownership',async()=>{
  const h=await taskHarness();
  await assert.rejects(h.completion.completeMission(h.plan[0].id,''),/Finish each task step/);
  await h.missions.patch(h.plan[1].id,{completedSteps:[0,1]});
  await assert.rejects(h.completion.completeMission(h.plan[1].id,''),/daily wait/);
  await h.missions.patch(h.plan[0].id,{completedSteps:[0,1]});
  h.setLocked(true);
  await assert.rejects(h.completion.completeMission(h.plan[0].id,''),/account that owns/);
  h.setLocked(false);h.data.delete('RISE_CONSENT');
  await assert.rejects(h.completion.completeMission(h.plan[0].id,''),/privacy and age/);
  assert.equal((await h.engine.progressRepository.load()).totalXP,0);
});

test('retry after a failed completion record preserves the reward once and keeps private notes out of sync',async()=>{
  const h=await taskHarness(), mission=h.plan[0];
  await h.missions.patch(mission.id,{completedSteps:[0,1]});
  h.failWrite.add('RISE_MISSION_RECORDS');
  await assert.rejects(h.completion.completeMission(mission.id,'A private note.'),/write failed/);
  h.failWrite.clear();
  assert.equal((await h.completion.completeMission(mission.id,'A private note.')).xp,0);
  assert.equal((await h.engine.progressRepository.load()).totalXP,mission.reward);
  assert.equal((await h.missions.get(mission.id)).reflection,'A private note.');
  assert.equal(JSON.stringify(h.progressEvents).includes('A private note.'),false);
});

test('numeric observations stay local, require completion and cannot grant more XP',async()=>{
  const h=await taskHarness(), mission=h.plan[0];
  await assert.rejects(h.completion.saveMissionMeasurement(mission.id,'3','recall answers','higher'),/completed task/);
  await h.missions.patch(mission.id,{completedSteps:[0,1]});
  await h.completion.completeMission(mission.id,'');
  const beforeEvents=h.progressEvents.length;
  const saved=await h.completion.saveMissionMeasurement(mission.id,'3','recall answers','higher');
  assert.equal(saved.measurement.value,3);
  assert.equal(h.progressEvents.length,beforeEvents);
  assert.equal((await h.engine.progressRepository.load()).totalXP,mission.reward);
  await assert.rejects(h.completion.saveMissionMeasurement(mission.id,'not a number','answers','higher'));
  assert.equal((await h.missions.get(mission.id)).measurement.value,3);
  h.setLocked(true);
  await assert.rejects(h.completion.saveMissionMeasurement(mission.id,'4','answers','higher'),/owns/);
  assert.equal((await h.missions.get(mission.id)).measurement.value,3);
});


test('guided completion requires steps, a summary, media and a passed canonical quiz before rewarding', async()=>{
  const h=await taskHarness(true), mission=h.plan[0];
  assert.equal(mission.steps.length,4);
  const input={asset:{type:'photo',uri:'file:///guided-proof.jpg',fileSize:20000,width:800,height:600,mimeType:'image/jpeg',fileName:'guided-proof.jpg'},reflection:'I practised recall with my notes closed and checked the missing ideas. Next time I will explain the weakest idea again before checking.',description:`My ${mission.focusSkill} practice shows the result of today's ${mission.title} task and one specific improvement.`,matchesMission:true,ownsWork:true};
  await assert.rejects(h.completion.submitMissionEvidence(mission.id,input),/four steps/);
  await h.missions.patch(mission.id,{completedSteps:[0,1,2,3],status:'proof_required'});
  await assert.rejects(h.completion.completeMission(mission.id,input.reflection),/summary and photo/);
  await assert.rejects(h.completion.submitMissionEvidence(mission.id,{...input,asset:{...input.asset,type:'text'}}),/photo or video/);
  await assert.rejects(h.completion.submitMissionEvidence(mission.id,{...input,reflection:'Done.'}));
  await h.completion.submitMissionEvidence(mission.id,input);
  assert.equal((await h.missions.get(mission.id)).status,'proof_submitted');
  assert.equal((await h.engine.progressRepository.load()).totalXP,0);
  await assert.rejects(h.completion.completeMission(mission.id,input.reflection),/summary and photo/);
  const params=h.load('missionLesson').missionQuizParams(mission);
  const questions=h.load('missionLesson').missionLessonQuiz(params.goal,params.focusSkill,params.lessonSeed,params.lessonTopic,mission.day);
  await assert.rejects(h.completion.submitDailyMissionQuiz(mission.id,[99]),/each question/);
  const failed=await h.completion.submitDailyMissionQuiz(mission.id,questions.map(q=>(q.answer+1)%q.options.length));
  assert.equal(failed.passed,false);assert.equal(failed.xp,0);
  assert.equal((await h.missions.get(mission.id)).status,'proof_submitted');
  const answers=questions.map(q=>q.answer);
  const results=await Promise.all([h.completion.submitDailyMissionQuiz(mission.id,answers),h.completion.submitDailyMissionQuiz(mission.id,answers)]);
  assert.equal(results.reduce((sum,r)=>sum+r.xp,0),mission.reward);
  const saved=await h.missions.get(mission.id);
  assert.equal(saved.status,'completed');assert.equal(saved.dailyQuiz.passed,true);
  assert.equal(saved.proof.type,'photo');assert.equal(saved.proof.uri,input.asset.uri);
  assert.equal((await h.engine.progressRepository.load()).totalXP,mission.reward);
});

test('guided quiz cannot complete another day or skip saved evidence, consent, or account ownership', async()=>{
  const h=await taskHarness(true), mission=h.plan[0];
  await assert.rejects(h.completion.submitDailyMissionQuiz(mission.id,[0,1,2]),/summary and media/);
  await h.missions.patch(h.plan[1].id,{completedSteps:[0,1,2,3]});
  const input={asset:{type:'photo',uri:'file:///other-day.jpg',fileSize:20000,width:800,height:600},reflection:'I tested one idea and wrote down the result from this practice. Next time I will correct the weakest part and compare my attempts.',description:'This photo shows my recall practice result and the idea I need to review.',matchesMission:true,ownsWork:true};
  await assert.rejects(h.completion.submitMissionEvidence(h.plan[1].id,input),/next day/);
  h.setLocked(true);await assert.rejects(h.completion.submitDailyMissionQuiz(mission.id,[0,1,2]),/account that owns/);
  h.setLocked(false);h.data.delete('RISE_CONSENT');await assert.rejects(h.completion.submitDailyMissionQuiz(mission.id,[0,1,2]),/privacy/);
});

test('unreadable saved daily quiz metadata is preserved for recovery',async()=>{
  const h=harness(), repo=h.load('missionRepository').missionRepository;
  const raw=JSON.stringify({one:{missionId:'one',status:'proof_submitted',completedSteps:[0],dailyQuiz:{score:99,total:3,passed:true,submittedAt:new Date().toISOString()}}});
  h.data.set('RISE_MISSION_RECORDS',raw);
  await assert.rejects(repo.patch('two',{status:'in_progress'}));
  assert.equal(h.data.get('RISE_MISSION_RECORDS'),raw);
});


test('updated policy requires acknowledgement without erasing the saved plan or accepting failed writes',async()=>{
  const h=harness(), {consentRepository,CURRENT_POLICY_VERSION}=h.load('consentRepository');
  const plan='{"customGoal":"Keep this practice"}';
  h.data.set('RISE_PERSONALIZATION',plan);
  h.data.set('RISE_CONSENT',JSON.stringify({age13Plus:true,acknowledgedEducationalLimits:true,policyVersion:'2026-11-27',acceptedAt:'2026-11-27T12:00:00Z'}));
  assert.notEqual(CURRENT_POLICY_VERSION,'2026-11-27');
  assert.equal(await consentRepository.hasCurrentConsent(),false);
  h.failWrite.add('RISE_CONSENT');
  await assert.rejects(consentRepository.save(),/write failed/);
  assert.equal(await consentRepository.hasCurrentConsent(),false);
  h.failWrite.clear();
  await consentRepository.save();
  assert.equal(await consentRepository.hasCurrentConsent(),true);
  assert.equal(h.data.get('RISE_PERSONALIZATION'),plan);
});


test('one guided summary can describe the media without an overlapping second writing task',async()=>{
  const h=await taskHarness(true), mission=h.plan[0];
  await h.missions.patch(mission.id,{completedSteps:[0,1,2,3],status:'proof_required'});
  const summary='I practised recall with my notes closed and compared my explanation with the original source, '+ 'checking the missing idea against my notes, '.repeat(12)+'then recorded my result. Next time I will revisit the missing idea and try another explanation without looking at my notes.';
  assert.ok(summary.length>500 && summary.length<1200);
  await h.completion.submitMissionEvidence(mission.id,{asset:{type:'photo',uri:'file:///single-summary.jpg',fileSize:20000,width:800,height:600,mimeType:'image/jpeg',fileName:'single-summary.jpg'},reflection:summary,description:summary,matchesMission:true,ownsWork:true});
  const saved=await h.missions.get(mission.id);
  assert.equal(saved.reflection,summary);assert.equal(saved.proof.description,summary);
  assert.equal(saved.status,'proof_submitted');assert.equal((await h.engine.progressRepository.load()).totalXP,0);
});
