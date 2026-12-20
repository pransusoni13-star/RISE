import assert from "node:assert/strict";
import test from "node:test";
import { setupDestination, missionStartRoute } from "../src/services/setupNavigation.ts";
import vm from "node:vm";
import ts from "typescript";
import { reflectionQuality } from "../src/services/proofValidation.ts";
import { lessonChecks } from "../src/services/lessonChecks.ts";
import { createSevenDayPlan, fallbackProfile, parseMissionPayload } from "../src/services/missionPlanner.ts";
import { readFileSync } from "node:fs";

const lessonExports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../src/services/missionLesson.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: lessonExports, require: name => { assert.equal(name, "./lessonChecks"); return { lessonChecks }; } });
const { missionLesson, missionLessonQuiz, missionQuizParams, missionPracticeFocus, dailyMissionQuiz } = lessonExports;

test("custom instruments get a week of rhythm lessons, private searches and day-specific quizzes", () => {
  for (const subject of ["piano", "guitar", "drums"]) {
    const plan = createSevenDayPlan({ ...fallbackProfile, selectedGoals: ["custom-life"],
      customGoal: `Learn ${subject} with PRIVATE_NAME`, weeklySkill: "Technique", focusSkills: ["Technique"],
      goalLibraryVersion: 2, dailyFlowVersion: 1 });
    const questions = new Set();
    for (const mission of plan) {
      assert.equal(missionLesson(mission).title, "Slow enough to notice");
      assert.equal(mission.rhythmDay, mission.day);
      assert.equal(parseMissionPayload(JSON.stringify(mission)).rhythmDay, mission.day);
      assert.equal(new URL(mission.guideUrl).hostname, "learningmusic.ableton.com");
      assert.match(decodeURIComponent(mission.resourceUrl), /music rhythm/);
      assert.doesNotMatch(decodeURIComponent(mission.resourceUrl), /PRIVATE_NAME/);
      const quiz = dailyMissionQuiz(mission);
      assert.deepEqual(quiz, dailyMissionQuiz(mission));
      assert.equal(quiz.length, 3);
      assert.equal(new Set(quiz.map(q => q.question)).size, 3);
      assert.ok(quiz.every(q => q.options[q.answer] && q.explanation.length > 20));
      questions.add(quiz[0].question);
    }
    assert.equal(questions.size, 7);
    assert.equal(dailyMissionQuiz(plan[1])[1].question, dailyMissionQuiz(plan[0])[0].question);
    for (const rhythmDay of [0, 1.1, 8, "2", {}, null])
      assert.equal(parseMissionPayload(JSON.stringify({ ...plan[0], rhythmDay })), null);
  }
});

test("music alternates with another goal without skipping its first lesson or grading the wrong day", () => {
  const plan = createSevenDayPlan({ ...fallbackProfile, selectedGoals: ["fitness", "custom-life"],
    customGoal: "Exercise + Learn guitar", weeklySkill: "Technique", focusSkills: ["Strength Basics", "Technique"],
    goalLibraryVersion: 2, dailyFlowVersion: 1 });
  assert.equal(plan[0].rhythmDay, undefined);
  assert.equal(plan[1].rhythmDay, 1);
  assert.equal(plan[3].rhythmDay, 2);
  for (const mission of [plan[1], plan[3]]) {
    const params = missionQuizParams(mission);
    assert.equal(missionLesson(mission).sequenceDay, mission.rhythmDay);
    assert.equal(params.lessonDay, String(mission.rhythmDay));
    assert.deepEqual(dailyMissionQuiz(mission), missionLessonQuiz(params.goal, params.focusSkill, params.lessonSeed, params.lessonTopic, Number(params.lessonDay)));
  }
});

test("account continuation restores saved plans and introduces new users without resetting work", () => {
  assert.equal(setupDestination(false, true, false), "/quick-start");
  assert.equal(setupDestination(false, true, true), "/quick-start");
  assert.deepEqual(setupDestination(true, true, false), { pathname: "/tour", params: { required: "1" } });
  assert.equal(setupDestination(true, true, true), "/(tabs)/today");
  for (const saved of [true, false]) {
    const route = setupDestination(saved, false, true);
    assert.equal(route.pathname, "/onboarding");
    assert.equal(route.params.next, saved ? "today" : "quick-start");
  }
});

test("mission lessons give a concrete example and review the same material offline", () => {
  for (const [goal, focusSkill, expected] of [
    ["software-engineer", "Programming", /input|output/],
    ["student", "Active Recall", /notes|memory/],
    ["photography", "Composition", /subject|frame/],
    ["music", "Technique", /rhythm|phrase/],
    ["fitness", "Strength Basics", /comfortable|stop/],
    ["custom-life", "Beyblade Technique", /launch/],
    ["custom-life", "Juggling", /attempt/],
  ]) {
    const lesson = missionLesson({ goal, focusSkill });
    assert.match(lesson.idea, expected);
    assert.ok(lesson.example.length > 40 && lesson.example.length < 240);
    const quiz = missionLessonQuiz(goal, focusSkill);
    assert.equal(quiz.length, 3);
    assert.ok(quiz.every(q => q.options.every(option => option.length <= 100)));
    assert.ok(quiz.every(q => q.options.length === 3 && q.explanation.length > 20));
    assert.equal(new Set(quiz.map(q => q.question)).size, 3);
  }
});

test("every mission quiz receives its skill and exercise rather than a generic rank-only context", () => {
  const mission = createSevenDayPlan(fallbackProfile)[0];
  const params = missionQuizParams(mission);
  assert.equal(params.lessonVersion, "3");
  assert.equal(params.lessonSeed, mission.id);
  assert.equal(params.focusSkill, mission.focusSkill);
  assert.deepEqual(JSON.parse(params.missionSteps), mission.steps);
  assert.equal(params.successCriteria, mission.successCriteria);
});

test("quiz and legacy skill tree continue through the current saved mission route", () => {
  const quiz = readFileSync(new URL("../src/app/quiz.tsx", import.meta.url), "utf8");
  const tree = readFileSync(new URL("../src/app/skilltree.tsx", import.meta.url), "utf8");
  for (const source of [quiz, tree]) assert.doesNotMatch(source, /pathname:\s*["']\/action["']/);
  assert.match(quiz, /router.replace\("\/\(tabs\)\/today"/);
  assert.match(tree, /router.push\("\/\(tabs\)\/today"/);
});


test("first-time missions teach before practice without adding steps to resumed or completed work", () => {
  assert.equal(missionStartRoute(undefined), "/(tabs)/learn");
  assert.equal(missionStartRoute("not_started"), "/(tabs)/learn");
  for (const status of ["in_progress", "proof_required", "proof_submitted", "completed"])
    assert.equal(missionStartRoute(status), "/action");
});

test("quiz scenarios differ by lesson and preserve their correct answer through stable ordering", () => {
  const study = missionLessonQuiz("student", "Active Recall", "mission-a");
  const coding = missionLessonQuiz("software-engineer", "Programming", "mission-a");
  assert.notEqual(study[0].question, coding[0].question);
  assert.match(study[0].options[study[0].answer], /recalling/);
  assert.match(coding[0].options[coding[0].answer], /return 12/);
  assert.deepEqual(study, missionLessonQuiz("student", "Active Recall", "mission-a"));
  const positions = new Set();
  for (let i = 0; i < 20; i++) {
    const changed = missionLessonQuiz("student", "Active Recall", `mission-${i}`);
    positions.add(changed[0].answer);
    for (let j = 0; j < study.length; j++) {
      assert.equal(changed[j].options[changed[j].answer], study[j].options[study[j].answer]);
      assert.deepEqual([...changed[j].options].sort(), [...study[j].options].sort());
      assert.equal(new Set(changed[j].options).size, 3);
    }
  }
  assert.ok(positions.size > 1);
});


test("a custom Beyblade plan retains its lesson topic for every task and quiz", () => {
  const plan = createSevenDayPlan({ ...fallbackProfile, selectedGoals: ["custom-life"], customGoal: "Become the best Beyblader", weeklySkill: "Launch control", focusSkills: ["Launch control"], goalLibraryVersion: 2 });
  for (const mission of plan) {
    const lesson = missionLesson(mission);
    assert.equal(lesson.title, "Compare a repeatable launch");
    const params = missionQuizParams(mission);
    const quiz = missionLessonQuiz(params.goal, params.focusSkill, params.lessonSeed, params.lessonTopic);
    assert.match(quiz[0].question, /launch/);
  }
  assert.equal(missionLesson({ goal: "custom-life", focusSkill: "Reaction speed" }).title, "Learn from one controlled attempt");
});

test("unknown or prototype-like lesson topics fall back to the general lesson without crashing", () => {
  for (const topic of ["constructor", "toString", "__proto__", "unknown topic"]) {
    const quiz = lessonChecks(topic, "same-task");
    assert.equal(quiz.length, 3);
    assert.match(quiz[0].question, /explanation/);
  }
});


test("basketball and barbering get their own short lessons and quizzes",()=>{
  for(const [goal,focusSkill,title] of [["basketball","Ball Handling","Control before speed"],["barbering","Fades","Map the fade before cutting"]]){
    const lesson=missionLesson({goal,focusSkill});
    assert.equal(lesson.title,title);
    const quiz=missionLessonQuiz(goal,focusSkill);
    assert.equal(quiz.length,3);
    assert.ok(quiz.every(q=>q.options.every(o=>o.length<=100)));
  }
});

test("guided plans add four steps without rewriting old mission identities or increasing time",()=>{
  const profile={...fallbackProfile,availableTime:"10 minutes",selectedGoals:["basketball"],customGoal:"Improve basketball"};
  const legacy=createSevenDayPlan(profile),guided=createSevenDayPlan({...profile,dailyFlowVersion:1});
  assert.ok(legacy.every(m=>m.steps.length===2));
  assert.ok(guided.every(m=>m.steps.length===4 && m.duration<=10));
  assert.ok(guided.every((m,i)=>m.id!==legacy[i].id));
  assert.equal(JSON.stringify(createSevenDayPlan(profile)),JSON.stringify(legacy));
});


test("custom basketball tasks have basketball-specific guide and demonstration links",()=>{
 const plan=createSevenDayPlan({...fallbackProfile,selectedGoals:["custom-life"],customGoal:"Get better at basketball",weeklySkill:"Ball Handling",focusSkills:["Ball Handling"],goalLibraryVersion:2,dailyFlowVersion:1});
 assert.ok(plan.every(m=>new URL(m.guideUrl).hostname==="www.usab.com"));
 assert.ok(plan.every(m=>m.resourceUrl==="https://www.youtube.com/watch?v=QVCFpcjxArY"));
 const fades=createSevenDayPlan({...fallbackProfile,selectedGoals:["barbering"],weeklySkill:"Fades",focusSkills:["Fades"],dailyFlowVersion:1});
 assert.match(fades[0].steps[1],/label each zone/i);
 assert.match(fades[0].steps[2],/drawing or mannequin/i);
});


test("custom basketball footwork keeps its lesson topic with a direct video link",()=>{
 const plan=createSevenDayPlan({...fallbackProfile,selectedGoals:["custom-life"],customGoal:"Improve basketball",weeklySkill:"Footwork",focusSkills:["Footwork"],goalLibraryVersion:2,dailyFlowVersion:1});
 for(const mission of plan)assert.equal(missionLesson(mission).title,"Control before speed");
});

const readinessExports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../src/services/missionReadiness.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: readinessExports, require: name => { assert.equal(name, "./proofValidation"); return { reflectionQuality }; } });
const { missionReadiness } = readinessExports;
const receiptMission = { id: "today", steps: ["learn", "try", "review", "summarise"] };
const receiptRecord = {
  missionId: "today", status: "proof_submitted", completedSteps: [0,1,2,3],
  reflection: "I practised the same dribble twice and recorded my losses of control. Next time I will keep my stance steady while checking the count again.",
  proof: { missionId: "today", type: "photo", uri: "file:///practice.jpg", review: { passed: true } },
  dailyQuiz: { passed: true, score: 3, total: 3 },
};
const receiptFlags = record => Array.from(missionReadiness(receiptMission, record), item => item.done);

test("accountability receipt distinguishes saved steps from required evidence and quiz", () => {
  assert.deepEqual(receiptFlags(undefined), [false,false,false]);
  assert.deepEqual(receiptFlags({ ...receiptRecord, proof: undefined }), [true,false,false]);
  assert.deepEqual(receiptFlags({ ...receiptRecord, dailyQuiz: undefined }), [true,true,false]);
  assert.deepEqual(receiptFlags(receiptRecord), [true,true,true]);
});

test("completion labels cannot conceal missing steps, mismatched proof or failed quiz", () => {
  assert.deepEqual(receiptFlags({ ...receiptRecord, status: "completed", completedSteps: [0,1,2,99] }), [false,false,false]);
  for (const proof of [{ ...receiptRecord.proof, type: "text" }, { ...receiptRecord.proof, missionId: "yesterday" }, { ...receiptRecord.proof, uri: " " }, { ...receiptRecord.proof, review: { passed: false } }])
    assert.deepEqual(receiptFlags({ ...receiptRecord, proof }), [true,false,false]);
  assert.deepEqual(receiptFlags({ ...receiptRecord, dailyQuiz: { passed: true, score: 1, total: 3 } }), [true,true,false]);
});

test("receipt rejects another mission record and a summary edited below the completion requirement", () => {
  assert.deepEqual(receiptFlags({ ...receiptRecord, missionId: "yesterday" }), [false,false,false]);
  assert.deepEqual(receiptFlags({ ...receiptRecord, reflection: "done" }), [true,false,false]);
  assert.deepEqual(receiptFlags({ ...receiptRecord, completedSteps: [0,0,1,2] }), [false,false,false]);
});


test("daily practice focus and quiz progress across seven days while retaining the taught domain", () => {
  const plan = createSevenDayPlan({...fallbackProfile, dailyFlowVersion: 1});
  const prompts = new Set(), checks = new Set();
  for (const mission of plan) {
    const focus = missionPracticeFocus(mission);
    assert.equal(focus.task, mission.steps[1]);
    prompts.add(focus.prompt);
    const params = missionQuizParams(mission);
    assert.equal(params.lessonDay, String(mission.day));
    const quiz = missionLessonQuiz(params.goal,params.focusSkill,params.lessonSeed,params.lessonTopic,mission.day);
    assert.equal(quiz.length,3);
    assert.ok(quiz.every(q=>q.options.length===3 && q.answer>=0 && q.answer<3));
    checks.add(quiz[2].question);
    const base = missionLessonQuiz(params.goal,params.focusSkill,params.lessonSeed,params.lessonTopic);
    assert.deepEqual(JSON.parse(JSON.stringify(quiz.slice(0,2))),base.slice(0,2));
  }
  assert.equal(prompts.size,7);assert.equal(checks.size,7);
});

test("Today selects only the missing stage and does not accept another mission's evidence",()=>{
  const {missionNextAction}=readinessExports;
  const mission={...receiptMission,dailyFlowVersion:1};
  assert.equal(missionNextAction(mission).stage,"learn");
  assert.equal(missionNextAction(mission,{...receiptRecord,completedSteps:[0],proof:undefined,dailyQuiz:undefined}).stage,"practice");
  assert.equal(missionNextAction(mission,{...receiptRecord,proof:undefined,dailyQuiz:undefined}).stage,"evidence");
  assert.equal(missionNextAction(mission,{...receiptRecord,dailyQuiz:undefined}).stage,"quiz");
  assert.equal(missionNextAction(mission,{...receiptRecord,status:"completed"}).stage,"complete");
  assert.equal(missionNextAction(mission,{...receiptRecord,missionId:"another"}).stage,"learn");
});


test("API, debugging, Git and lighting practice teach and check their own topic",()=>{
 for(const [goal,focus,title] of [["software-engineer","APIs","Read the response"],["software-engineer","Debugging","Reproduce before changing"],["software-engineer","Git & GitHub","Inspect before committing"],["photography","Lighting","Compare one light change"]]){
  const lesson=missionLesson({goal,focusSkill:focus});assert.equal(lesson.title,title);
  const questions=missionLessonQuiz(goal,focus,"specific",title,2);
  assert.equal(questions.length,3);assert.ok(questions[0].explanation.length>20);
  assert.ok(questions.every(q=>q.options.every(o=>o.length<=100)));
 }
});

test("Today reports only real step completions and returns to the first unfinished step", () => {
  const mission = { ...receiptMission, dailyFlowVersion: 1 };
  const partial = {...receiptRecord, status:"in_progress", completedSteps:[0,0,2,-1,99]};
  assert.equal(missionReadiness(mission, partial)[0].label, "Practice · 2 of 4 steps");
  assert.equal(readinessExports.missionNextAction(mission, partial).label, "Continue at step 2 of 4");
  assert.equal(missionReadiness(mission, {...partial, missionId:"other"})[0].label, "Practice · 0 of 4 steps");
  assert.equal(readinessExports.missionNextAction(receiptMission, partial).label, "Continue today’s practice");
});
