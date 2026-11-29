import assert from "node:assert/strict";
import test from "node:test";
import { setupDestination } from "../src/services/setupNavigation.ts";
import { missionLesson, missionLessonQuiz, missionQuizParams } from "../src/services/missionLesson.ts";
import { createSevenDayPlan, fallbackProfile } from "../src/services/missionPlanner.ts";
import { readFileSync } from "node:fs";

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
    assert.equal(quiz[0].options[quiz[0].answer], lesson.idea);
    assert.ok(quiz.every(q => q.options.length === 3 && q.explanation.length > 20));
    assert.equal(new Set(quiz.map(q => q.question)).size, 3);
  }
});

test("every mission quiz receives its skill and exercise rather than a generic rank-only context", () => {
  const mission = createSevenDayPlan(fallbackProfile)[0];
  const params = missionQuizParams(mission);
  assert.equal(params.lessonVersion, "1");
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
