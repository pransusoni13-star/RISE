import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as planner from "../src/services/missionPlanner.ts";
import {
  createSevenDayPlan,
  fallbackProfile,
} from "../src/services/missionPlanner.ts";
import {measurementInput,practiceContextKey,summarizeMeasurements} from "../src/services/practiceResults.ts";

const compiled = ts.transpileModule(
  readFileSync(
    new URL("../src/services/quickStart.ts", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const exports = {};
vm.runInNewContext(compiled, {
  exports,
  require: (name) => {
    assert.equal(name, "./missionPlanner");
    return planner;
  },
});
const { QUICK_START_GOALS, quickStartProfile } = exports;
const cycleExports = {};
vm.runInNewContext(
  ts.transpileModule(
    readFileSync(
      new URL("../src/services/practiceCycle.ts", import.meta.url),
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  { exports: cycleExports },
);
const { canStartNextCycle, nextPracticeCycle } = cycleExports;

test("an unfamiliar goal can use a concrete personal practice brief without exceeding its budget",()=>{
  const action="Practise one juggling throw with a soft scarf";
  const patch=quickStartProfile("custom",5,"Learn scarf juggling","2026-11-28T12:00:00Z",{action,measure:"catches before dropping"});
  const plan=createSevenDayPlan({...fallbackProfile,...patch});
  assert.ok(plan.every(task=>task.duration<=5));
  assert.match(plan[0].steps.join(" "),/soft scarf/);
  assert.match(plan[0].steps.join(" "),/catches before dropping/);
  assert.throws(()=>quickStartProfile("custom",5,"Juggling",undefined,{action:"x"}));
  const noTools=createSevenDayPlan({...fallbackProfile,...quickStartProfile("custom",5,"Beyblade",undefined,{noTools:true})});
  assert.match(noTools[0].steps[0],/safe alternative/);
});

test("new cycles use a clear feedback majority and leave ties unspecified",()=>{
  const record=(difficulty,blocker,useful)=>({missionId:Math.random().toString(),status:"completed",completedSteps:[],feedback:{difficulty,blocker,useful,submittedAt:"2026-11-28T12:00:00Z"}});
  const patch=cycleExports.cycleFeedback([record("too_hard","tools",false),record("too_hard","tools",false),record("too_easy","none",true)]);
  assert.equal(patch.lastDifficultyFeedback,"too_hard");assert.equal(patch.lastBlocker,"tools");assert.equal(patch.lastMissionUseful,false);
  assert.equal(Object.keys(cycleExports.cycleFeedback([])).length,0);
  assert.equal(Object.keys(cycleExports.cycleFeedback([record("too_hard","tools",false),record("too_easy","none",true)])).length,0);
});

test("result tracking validates input and only compares the same goal, measure and direction",()=>{
  assert.equal(measurementInput("3,5"," clean launches ","higher").value,3.5);
  for(const value of ["","NaN","Infinity","1e9","3 seconds","1000000001"])assert.throws(()=>measurementInput(value,"launches","higher"));
  const contextKey=practiceContextKey("Learn Beyblade","Launch consistency");
  const item=(value,recordedAt,extra={})=>({measurement:{value,unit:"mistakes",direction:"lower",contextKey,recordedAt,...extra}});
  const records=[item(5,"2026-11-27T12:00:00Z"),item(3,"2026-11-28T12:00:00Z"),item(999,"2026-11-28T13:00:00Z",{contextKey:"other"})];
  const summary=summarizeMeasurements(records,contextKey);
  assert.equal(summary.count,2);assert.equal(summary.improved,true);assert.equal(summary.change,-2);
  assert.equal(summarizeMeasurements([records[0]]).improved,null);
  assert.equal(summarizeMeasurements([...records.slice(0,2),item(9,"2026-11-29T12:00:00Z",{unit:"seconds"})],contextKey).count,1);
  assert.equal(summarizeMeasurements([]),null);
});

test("a completed week continues tomorrow with its goal and time budget intact", () => {
  const completed = new Date(2026, 10, 27, 12);
  const tomorrow = new Date(2026, 10, 28, 9);
  for (const invalid of [undefined, "invalid", tomorrow.toISOString()])
    assert.equal(canStartNextCycle(invalid, completed), false);
  assert.equal(
    canStartNextCycle(completed.toISOString(), new Date(2026, 10, 27, 23)),
    false,
  );
  const profile = {
    ...fallbackProfile,
    ...quickStartProfile(
      "custom",
      5,
      "Improve at Beyblade",
      "2026-11-21T12:00:00Z",
    ),
  };
  assert.throws(() =>
    nextPracticeCycle(profile, completed.toISOString(), completed),
  );
  const next = {
    ...profile,
    ...nextPracticeCycle(profile, completed.toISOString(), tomorrow),
  };
  assert.equal(next.customGoal, profile.customGoal);
  assert.equal(next.availableTime, profile.availableTime);
  assert.equal(next.practiceCycle, 2);
  const oldPlan = createSevenDayPlan(profile);
  const newPlan = createSevenDayPlan(next);
  assert.ok(newPlan.every((task) => task.duration <= 5));
  assert.notEqual(newPlan[0].id, oldPlan[0].id);
  assert.match(newPlan[0].title, /Level 2/);
});

test("quick-start directions create a concrete task within each chosen time budget", () => {
  for (const option of QUICK_START_GOALS)
    for (const minutes of [5, 10, 20]) {
      const patch = quickStartProfile(
        option.id,
        minutes,
        "Become a better Beyblader",
        "2026-11-27T12:00:00Z",
      );
      const plan = createSevenDayPlan({ ...fallbackProfile, ...patch });
      assert.equal(plan.length, 7);
      assert.equal(patch.focusSkills.length, 1);
      assert.ok(
        plan.every((task) => task.duration <= minutes && task.duration > 0),
      );
      assert.ok(plan[0].steps.every((step) => step.length > 20));
      if (option.id === "custom")
        assert.match(plan[0].title, /launch consistency/i);
      if (option.id === "coding")
        assert.doesNotMatch(plan[0].steps[0], /two typed props/i);
    }
});

test("changing difficulty never exceeds the user’s five-minute time budget", () => {
  for (const feedback of ["too_easy", "too_hard", "right"]) {
    const patch = quickStartProfile("study", 5);
    const tasks = createSevenDayPlan({
      ...fallbackProfile,
      ...patch,
      lastBlocker: "none",
      lastDifficultyFeedback: feedback,
    });
    assert.ok(tasks.every((task) => task.duration <= 5));
  }
});

test("quick start rejects empty custom goals and unsupported choices", () => {
  for (const args of [
    ["custom", 5, ""],
    ["unknown", 5, "Goal"],
    ["study", 30, ""],
    ["study", -1, ""],
  ])
    assert.throws(() => quickStartProfile(...args));
});
