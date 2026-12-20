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
import * as practiceResults from "../src/services/practiceResults.ts";
const { measurementInput, practiceContextKey, summarizeMeasurements } =
  practiceResults;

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
const roadmapExports = {};
vm.runInNewContext(
  ts.transpileModule(
    readFileSync(
      new URL("../src/services/practiceRoadmap.ts", import.meta.url),
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  {
    exports: roadmapExports,
    require: (name) => {
      if (name === "./practiceResults") return practiceResults;
      assert.equal(name, "./practiceCycle");
      return cycleExports;
    },
  },
);

test("more common goals have relevant exercises without requiring a practice brief", () => {
  const goals = [
    ["Learn French", "Phrase Recall"],
    ["Improve chess", "Chess Tactics"],
    ["Learn drawing", "Observation"],
    ["Write a short story", "Clarity"],
    ["Improve public speaking", "Clear Explanation"],
    ["Read more books", "Reading Comprehension"],
    ["Stop procrastinating", "Next Actions"],
    ["Make friends", "Listening"],
  ];
  for (const [goal, focus] of goals)
    for (const minutes of [5, 10, 20]) {
      const plan = createSevenDayPlan({
        ...fallbackProfile,
        ...quickStartProfile("custom", minutes, goal),
      });
      assert.equal(plan[0].focusSkill, focus, goal);
      assert.ok(plan.every((mission) => mission.duration <= minutes));
    }
  assert.notEqual(
    planner.getRecommendedSkills(
      "custom-life",
      "Learn Python programming language",
    )[0],
    "Phrase Recall",
  );
  assert.equal(
    planner.getRecommendedSkills("custom-life", "Chess vocabulary")[0],
    "Chess Tactics",
  );
});

test("expanded goal matching does not rewrite an existing unversioned practice cycle", () => {
  const old = {
    ...fallbackProfile,
    selectedGoals: ["custom-life"],
    customGoal: "Improve chess",
    weeklySkill: "Goal-specific practice",
    focusSkills: ["Goal-specific practice"],
    skillStartDate: "2026-11-20T12:00:00Z",
  };
  const legacy = createSevenDayPlan(old);
  assert.doesNotMatch(legacy[0].steps.join(" "), /beginner chess puzzle/);
  const updated = createSevenDayPlan({
    ...old,
    goalLibraryVersion: 2,
    skillStartDate: "2026-11-29T12:00:00Z",
  });
  assert.match(updated[0].steps.join(" "), /beginner chess puzzle/);
  assert.notEqual(updated[0].id, legacy[0].id);
});

function roadmapFixture(values = [1, 2, 3], direction = "higher") {
  const profile = {
    ...fallbackProfile,
    ...quickStartProfile(
      "custom",
      5,
      "Improve Beyblade",
      "2026-11-20T12:00:00Z",
    ),
  };
  const plan = createSevenDayPlan(profile);
  const records = plan.map((mission, index) => ({
    missionId: mission.id,
    status: "completed",
    completedSteps: [0, 1],
    feedback: {
      useful: true,
      difficulty: "right",
      submittedAt: "2026-11-28T12:00:00Z",
    },
    ...(index < values.length
      ? {
          measurement: {
            value: values[index],
            unit: "clean launches",
            direction,
            contextKey: practiceContextKey(
              profile.customGoal,
              mission.focusSkill,
              mission.goal,
              profile.goalLibraryVersion || 1,
            ),
            recordedAt: `2026-11-${21 + index}T12:00:00Z`,
          },
        }
      : {}),
  }));
  return { profile, plan, records };
}

test("roadmaps adapt examples from comparable results without mutating the active plan or raising time", () => {
  const { profile, plan, records } = roadmapFixture();
  const before = JSON.stringify(plan);
  const patch = roadmapExports.nextPracticeFocus(profile, plan, records);
  assert.equal(patch.practiceMode, "transfer");
  assert.equal(patch.roadmapStage, 2);
  assert.equal(JSON.stringify(plan), before);
  const next = createSevenDayPlan({
    ...profile,
    ...patch,
    practiceCycle: 2,
    skillStartDate: "2026-11-29T12:00:00Z",
  });
  assert.match(next[0].steps.join(" "), /different safe example/);
  assert.ok(next.every((item) => item.duration <= 5));
});

test("regressing or flat observations trigger review while unhelpful tasks trigger a relevant new example", () => {
  for (const [values, direction] of [
    [[3, 2, 1], "higher"],
    [[1, 2, 3], "lower"],
    [[2, 2, 2], "higher"],
  ]) {
    const { profile, plan, records } = roadmapFixture(values, direction);
    const patch = roadmapExports.nextPracticeFocus(profile, plan, records);
    assert.equal(patch.practiceMode, "repair");
    assert.equal(patch.roadmapStage, 1);
  }
  const { profile, plan, records } = roadmapFixture();
  records.forEach((record) => (record.feedback.useful = false));
  assert.equal(
    roadmapExports.nextPracticeFocus(profile, plan, records).practiceMode,
    "explore",
  );
});

test("unrelated, stale and incompatible measurements cannot force a harder next cycle", () => {
  const { profile, plan, records } = roadmapFixture();
  records[2].measurement.unit = "seconds";
  assert.equal(
    roadmapExports.nextPracticeFocus(profile, plan, records).practiceMode,
    "steady",
  );
  records.forEach((record) => {
    if (record.measurement) record.measurement.contextKey = "another goal";
  });
  assert.equal(
    roadmapExports.nextPracticeFocus(profile, plan, records).practiceMode,
    "steady",
  );
  const stale = roadmapFixture();
  stale.records.forEach(
    (record) => (record.missionId = `old-${record.missionId}`),
  );
  assert.equal(
    roadmapExports.nextPracticeFocus(stale.profile, stale.plan, stale.records)
      .practiceMode,
    "steady",
  );
  assert.equal(
    roadmapExports.nextPracticeFocus(stale.profile, stale.plan, stale.records)
      .roadmapStage,
    1,
  );
});

test("an unfamiliar goal can use a concrete personal practice brief without exceeding its budget", () => {
  const action = "Practise one juggling throw with a soft scarf";
  const patch = quickStartProfile(
    "custom",
    5,
    "Learn scarf juggling",
    "2026-11-28T12:00:00Z",
    { action, measure: "catches before dropping" },
  );
  const plan = createSevenDayPlan({ ...fallbackProfile, ...patch });
  assert.ok(plan.every((task) => task.duration <= 5));
  assert.match(plan[0].steps.join(" "), /soft scarf/);
  assert.match(plan[0].steps.join(" "), /catches before dropping/);
  assert.throws(() =>
    quickStartProfile("custom", 5, "Juggling", undefined, { action: "x" }),
  );
  const noTools = createSevenDayPlan({
    ...fallbackProfile,
    ...quickStartProfile("custom", 5, "Beyblade", undefined, { noTools: true }),
  });
  assert.match(noTools[0].steps[1], /safe alternative/);
});

test("new cycles use a clear feedback majority and leave ties unspecified", () => {
  const record = (difficulty, blocker, useful) => ({
    missionId: Math.random().toString(),
    status: "completed",
    completedSteps: [],
    feedback: {
      difficulty,
      blocker,
      useful,
      submittedAt: "2026-11-28T12:00:00Z",
    },
  });
  const patch = cycleExports.cycleFeedback([
    record("too_hard", "tools", false),
    record("too_hard", "tools", false),
    record("too_easy", "none", true),
  ]);
  assert.equal(patch.lastDifficultyFeedback, "too_hard");
  assert.equal(patch.lastBlocker, "tools");
  assert.equal(patch.lastMissionUseful, false);
  assert.equal(Object.keys(cycleExports.cycleFeedback([])).length, 0);
  assert.equal(
    Object.keys(
      cycleExports.cycleFeedback([
        record("too_hard", "tools", false),
        record("too_easy", "none", true),
      ]),
    ).length,
    0,
  );
});

test("result tracking validates input and only compares the same goal, measure and direction", () => {
  assert.equal(
    measurementInput("3,5", " clean launches ", "higher").value,
    3.5,
  );
  for (const value of ["", "NaN", "Infinity", "1e9", "3 seconds", "1000000001"])
    assert.throws(() => measurementInput(value, "launches", "higher"));
  const contextKey = practiceContextKey("Learn Beyblade", "Launch consistency");
  const item = (value, recordedAt, extra = {}) => ({
    measurement: {
      value,
      unit: "mistakes",
      direction: "lower",
      contextKey,
      recordedAt,
      ...extra,
    },
  });
  const records = [
    item(5, "2026-11-27T12:00:00Z"),
    item(3, "2026-11-28T12:00:00Z"),
    item(999, "2026-11-28T13:00:00Z", { contextKey: "other" }),
  ];
  const summary = summarizeMeasurements(records, contextKey);
  assert.equal(summary.count, 2);
  assert.equal(summary.improved, true);
  assert.equal(summary.change, -2);
  assert.equal(summarizeMeasurements([records[0]]).improved, null);
  assert.equal(
    summarizeMeasurements(
      [
        ...records.slice(0, 2),
        item(9, "2026-11-29T12:00:00Z", { unit: "seconds" }),
      ],
      contextKey,
    ).count,
    1,
  );
  assert.equal(summarizeMeasurements([]), null);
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


test("a single bad day, rebound or tied pair does not overrule an otherwise mixed trend", () => {
  for (const values of [[1, 3, 2], [10, 5, 6], [1, 2, 2], [3, 2]]) {
    const { profile, plan, records } = roadmapFixture(values);
    assert.equal(roadmapExports.nextPracticeFocus(profile, plan, records).practiceMode, "steady", values.join(","));
  }
  const { profile, plan, records } = roadmapFixture([3, 2, 1], "lower");
  assert.equal(roadmapExports.nextPracticeFocus(profile, plan, records).practiceMode, "transfer");
});

test("setup explains blocked custom drafts and uses the same rules when saving", () => {
  for (const [name, action, measure, problem] of [
    ["  a  ", "", "", /goal/], ["Guitar", "tap", "", /action/],
    ["Guitar", "  ", "x".repeat(101), /measure/],
  ]) {
    const issue = exports.quickStartIssue("custom", 5, name, action, measure);
    assert.match(issue, problem);
    assert.throws(() => quickStartProfile("custom", 5, name, undefined, { action, measure }), e => e.message === issue);
  }
  assert.equal(exports.quickStartIssue("custom", 5, "Guitar", "  "), "");
  assert.equal(exports.quickStartIssue("custom", 5, "Guitar", "strum"), "");
  assert.equal(exports.quickStartIssue("study", 5, "Guitar", "tap"), "");
  assert.equal(quickStartProfile("study", 5, "Guitar", undefined, {action:"tap"}).practiceAction, undefined);
});
