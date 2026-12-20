import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { lessonChecks } from "../src/services/lessonChecks.ts";
function moduleAt(path, imports) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, { exports, require: name => { if (!(name in imports)) throw Error(name); return imports[name]; } });
 return exports;
}
const teaching = moduleAt("../src/services/guidedTeaching.ts", { "./lessonChecks": { lessonChecks } });
const { teachingLesson, teachingFeedback, selectTeachingReview, teachingDefaults, validTeachingDraft, reviewTeachingPatch } = teaching;
const lesson = title => ({ title, idea: "A guide", example: "An existing worked example", recall: "Explain it" });
const titles = ["Make the result testable", "Recall before you reread", "Change one thing in the frame", "Slow enough to notice"];
test("four supported paths each provide seven different worked examples and valid explained checks", () => {
 for (const title of titles) {
  const seen = new Set();
  for (let day = 1; day <= 7; day++) {
   const model = teachingLesson(lesson(title), day, `mission:${day}`); seen.add(model.example);
   assert.ok(model.practice.length > 25); assert.equal(model.hints.length, 2);
   assert.equal(new Set(model.challenge.options).size, 3); assert.ok(model.challenge.options[model.challenge.answer]);
   assert.ok(teachingFeedback(model.challenge, model.challenge.answer).passed);
  }
  assert.equal(seen.size, 7);
 }
});
test("examples have correct arithmetic and meaningful input validation", () => {
 const first = teachingLesson(lesson(titles[0]), 1, "first"); assert.equal(first.challenge.options[first.challenge.answer], "8");
 const zero = teachingLesson(lesson(titles[0]), 4, "zero"); assert.equal(zero.challenge.options[zero.challenge.answer], "0");
 const invalid = teachingLesson(lesson(titles[0]), 3, "invalid"); assert.match(invalid.challenge.options[invalid.challenge.answer], /error/);
});
test("fallback goals retain their lesson example and domain-specific explanations", () => {
 for (const title of ["Control before speed", "Map the fade before cutting", "Compare a repeatable launch", "Read the response", "Reproduce before changing", "Inspect before committing", "Compare one light change", "Comfortable movement first", "Unknown topic"]) {
  for (let day = 1; day <= 7; day++) { const model = teachingLesson(lesson(title), day, "same"); assert.equal(model.example, lesson(title).example); assert.ok(model.challenge.explanation); }
 }
});
test("day bounds and option order are stable without an always-first correct answer", () => {
 for (const day of [-1, 0, 8, NaN, Infinity, 1.5]) assert.equal(teachingLesson(lesson(titles[0]), day, "x").example, teachingLesson(lesson(titles[0]), 1, "x").example);
 const positions = new Set();
 for (let i = 0; i < 20; i++) { const a = teachingLesson(lesson(titles[0]), 1, String(i)); assert.deepEqual(a, teachingLesson(lesson(titles[0]), 1, String(i))); positions.add(a.challenge.answer); }
 assert.equal(positions.size, 3);
});
test("feedback rejects malformed answers and gives a correction rather than a reward for wrong answers", () => {
 const q = teachingLesson(lesson(titles[0]), 1, "q").challenge;
 for (const value of [-1, 3, 0.5, NaN]) assert.equal(teachingFeedback(q, value), null);
 const feedback = teachingFeedback(q, (q.answer + 1) % 3); assert.equal(feedback.passed, false); assert.equal(feedback.detail, q.explanation); assert.match(feedback.next, /try.*again/);
});
const mission = (day, extra = {}) => ({ id: `m${day}`, day, goal: "Study", skillId: "recall", ...extra });
test("spaced review uses only completed, earlier work from the same goal and skill", () => {
 const plan = [mission(1), mission(2), mission(3), mission(4), mission(5), mission(6), mission(7)];
 const records = Object.fromEntries(plan.map(m => [m.id, { status: "completed" }]));
 assert.equal(selectTeachingReview(plan[1], plan, records), undefined);
 assert.equal(selectTeachingReview(plan[2], plan, records).id, "m1");
 assert.equal(selectTeachingReview(plan[5], plan, records).id, "m1");
 assert.equal(selectTeachingReview(plan[6], plan, records).id, "m2");
 assert.equal(selectTeachingReview(plan[2], [mission(1, { goal: "Other" }), plan[2]], records), undefined);
 assert.equal(selectTeachingReview(plan[2], [mission(1, { skillId: "other" }), plan[2]], records), undefined);
 assert.equal(selectTeachingReview(plan[2], plan, { m1: { status: "in_progress" } }), undefined);
});
test("saved state validates answer bounds, hint limits and completed practice semantics", () => {
 const q = teachingLesson(lesson(titles[0]), 1, "q").challenge;
 assert.equal(validTeachingDraft(teachingDefaults, q), true);
 assert.deepEqual(Object.keys(reviewTeachingPatch({ hint: 1 })), ["reviewHint"]);
 const reset = reviewTeachingPatch({ selected: -1, checked: false }); assert.equal(reset.reviewChecked, false); assert.equal(reset.reviewSelected, -1); assert.equal(Object.hasOwn(reset, "reviewHint"), false);
 for (const patch of [{ stage: 3 }, { hint: 3 }, { selected: 3 }, { checked: true }, { attempts: -1 }, { reviewSelected: 4 }, { reviewChecked: true }, { stage: 2 }]) assert.equal(validTeachingDraft({ ...teachingDefaults, ...patch }, q), false);
 assert.equal(validTeachingDraft({ ...teachingDefaults, stage: 2, checked: true, selected: q.answer, attempts: 1 }, q), true);
});
const jsx = (type, props, key) => ({ type, props, key });
const theme = { text: "#fff", muted: "#ccc", accent: "#7AF5B8", controlBorder: "#777", border: "#333", surface: "#111", surfaceStrong: "#222" };
function nodes(tree) { if (!tree || typeof tree !== "object") return []; return [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)]; }
test("the music sequence follows actual practice order on alternating days", () => {
 const rhythm = { ...lesson(titles[3]), sequenceDay: 2 };
 const model = teachingLesson(rhythm, 4, "same");
 assert.match(model.example, /silent three/);
 assert.equal(model.challenge.options[model.challenge.answer], "Three");
 assert.deepEqual(model, teachingLesson(lesson(titles[3]), 2, "same"));
});
test("four practice taps give real local feedback and a long pause restarts the count", () => {
 let taps = [], time = 0;
 const path = "../src/components/rhythm-practice.tsx";
 const code = readFileSync(new URL(path, import.meta.url), "utf8");
 assert.doesNotMatch(code, /fetch\(|AsyncStorage|setInterval|setTimeout|addXP|completeMission/);
 const output = {};
 const deps = {
   react: { __esModule: true, default: {}, useState: () => [taps, next => { taps = typeof next === "function" ? next(taps) : next; }] },
   "react/jsx-runtime": { jsx, jsxs: jsx },
   "react-native": { View: "View", Text: "Text", StyleSheet: {create: x => x} },
   "../services/appearance": { useRiseAppearance: () => ({ theme }) },
   "./rise-ui": { RiseButton: "RiseButton" },
 };
 vm.runInNewContext(ts.transpileModule(code, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText, { exports:output, require:name=>deps[name], performance:{now:()=>time} });
 const render = () => nodes(output.RhythmPractice());
 const button = () => render().find(n => n.type === "RiseButton").props;
 const count = () => render().find(n => n.props.accessibilityRole === "progressbar").props.accessibilityValue.now;
 const result = () => render().find(n => n.props.accessibilityLiveRegion === "polite").props.children;
 const press = t => {time = t; button().onPress();};
 assert.equal(count(), 0);
 [0, 500, 1210, 1710].forEach(press);
 assert.equal(count(), 4);
 assert.match(result(), /500, 710, 500 milliseconds.*before beat 3/);
 assert.equal(button().label, "Reset taps");
 press(2000);
 assert.equal(count(), 0);
 [2100, 2600, 9700].forEach(press);
 assert.equal(count(), 1);
 [10200, 10700, 11200].forEach(press);
 assert.match(result(), /All three gaps matched/);
});
function challengeHarness() {
 return moduleAt("../src/components/teaching-challenge.tsx", { react: { __esModule: true, default: {} }, "react/jsx-runtime": { jsx, jsxs: jsx }, "react-native": { Pressable: "Pressable", Text: "Text", View: "View", StyleSheet: { create: x => x } }, "../services/guidedTeaching": teaching, "../services/appearance": { useRiseAppearance: () => ({ theme }) }, "../services/canadianEnglish": { formatCanadianCopy: x => x }, "./rise-ui": { RiseButton: "RiseButton" } }).TeachingChallenge;
}
test("actual challenge supports hint, selection, wrong-answer explanation, retry and successful continuation", () => {
 const Component = challengeHarness(), q = teachingLesson(lesson(titles[0]), 1, "q").challenge;
 let value = { ...teachingDefaults }, passed = 0;
 const render = () => Component({ question: q, hints: ["A hint", q.explanation], value, onChange: patch => { value = { ...value, ...patch }; }, onPassed: () => passed++ });
 let tree = render(); assert.equal(nodes(tree).find(n => n.props?.label === "Check my prediction").props.disabled, true);
 nodes(tree).find(n => n.props?.label === "Give me a hint").props.onPress(); assert.equal(value.hint, 1);
 nodes(render()).filter(n => n.type === "Pressable")[(q.answer + 1) % 3].props.onPress();
 nodes(render()).find(n => n.props?.label === "Check my prediction").props.onPress(); assert.equal(value.checked, true);
 assert.ok(nodes(render()).some(n => n.props?.children === "One thing to adjust"));
 nodes(render()).find(n => n.props?.label === "Try again").props.onPress(); assert.equal(value.selected, -1); assert.equal(value.checked, false);
 nodes(render()).filter(n => n.type === "Pressable")[q.answer].props.onPress();
 nodes(render()).find(n => n.props?.label === "Check my prediction").props.onPress();
 nodes(render()).find(n => n.props?.label === "Try it yourself").props.onPress(); assert.equal(passed, 1); assert.equal(value.attempts, 2);
 assert.ok(nodes(render()).filter(n => n.type === "Pressable").every(n => n.props.disabled && n.props.accessibilityState.disabled));
});
test("practice has a single owner-scoped draft and cannot grant mission completion or XP", () => {
 const ui = readFileSync(new URL("../src/components/lesson-practice.tsx", import.meta.url), "utf8");
 assert.equal((ui.match(/useFormDraft\(/g) || []).length, 1);
 const challenge = readFileSync(new URL("../src/components/teaching-challenge.tsx", import.meta.url), "utf8"); assert.doesNotMatch(challenge, /useFormDraft/);
 for (const path of ["../src/services/guidedTeaching.ts", "../src/components/teaching-challenge.tsx", "../src/components/teaching-example.tsx", "../src/components/lesson-practice.tsx"]) assert.doesNotMatch(readFileSync(new URL(path, import.meta.url), "utf8"), /completeMission|addXP|redeemCoinReward|fetch\(/);
});

function lessonHarness(initial = teachingDefaults, loadError = false) {
 let value = { ...initial }, started = 0, cleared = 0;
 const draft = () => ({ value, ready: !loadError, loadError, status: "saved", hadSaved: true, retry() {}, clear: async () => { value = { ...teachingDefaults }; cleared++; }, update: async patch => { value = { ...value, ...patch }; } });
 const Component = moduleAt("../src/components/lesson-practice.tsx", { react: { __esModule: true, default: {}, useState: initial => [initial, () => {}] }, "react/jsx-runtime": { jsx, jsxs: jsx }, "react-native": { Text: "Text", View: "View", useWindowDimensions: () => ({ fontScale: 1 }), StyleSheet: { create: x => x } }, "../services/guidedTeaching": teaching, "../services/useFormDraft": { useFormDraft: draft }, "../services/quizDraft": { quizDraftKey: () => "teaching-draft" }, "../services/appearance": { useRiseAppearance: () => ({ theme }) }, "../services/canadianEnglish": { formatCanadianCopy: x => x }, "../services/practiceEngagement": { practiceArtwork: () => "study", visualLesson: () => ({ safety: "Keep the safety instruction visible." }) }, "./rise-ui": { RiseButton: "RiseButton" }, "./motion": { MotionAccordion: "MotionAccordion" }, "./practice-visuals": { PracticeArt: "PracticeArt" }, "./teaching-challenge": { TeachingChallenge: "TeachingChallenge" }, "./teaching-example": { TeachingExample: "TeachingExample" }, "./rhythm-practice": { RhythmPractice: "RhythmPractice" }, "./draft-status": { DraftStatus: "DraftStatus" } }).LessonPractice;
 return { render: () => Component({ lesson: lesson(titles[0]), missionId: "current", day: 1, finishLine: "A working test", practiceFocus: { task: "Practise your actual project", prompt: "Compare the result" }, onPractise: () => started++ }), value: () => value, started: () => started, cleared: () => cleared };
}
test("the actual lesson shows one stage, resumes its saved stage and routes to the real mission", () => {
 const h = lessonHarness(); let tree = h.render(); assert.ok(nodes(tree).some(n => n.type === "TeachingExample")); assert.ok(!nodes(tree).some(n => n.type === "TeachingChallenge"));
 nodes(tree).find(n => n.props?.label === "Make a prediction").props.onPress(); tree = h.render();
 const check = nodes(tree).find(n => n.type === "TeachingChallenge"); check.props.onChange({ selected: check.props.question.answer, checked: true, attempts: 1 }); check.props.onPassed();
 tree = h.render(); assert.ok(!nodes(tree).some(n => n.type === "TeachingChallenge")); nodes(tree).find(n => n.props?.label === "Start today’s task").props.onPress(); assert.equal(h.started(), 1);
 const restored = lessonHarness(h.value()); assert.ok(nodes(restored.render()).some(n => n.props?.label === "Start today’s task"));
});
test("unreadable practice never blocks the real task and its reset is isolated", async () => {
 const failed = lessonHarness(teachingDefaults, true); const tree = failed.render(); assert.ok(nodes(tree).some(n => n.props?.label === "Go to my task")); assert.ok(!nodes(tree).some(n => n.type === "TeachingChallenge"));
 assert.ok(nodes(tree).some(n => n.props?.children === "Keep the safety instruction visible."));
 const invalid = lessonHarness({ ...teachingDefaults, stage: 99 }); nodes(invalid.render()).find(n => n.props?.label === "Reset example practice").props.onPress(); await Promise.resolve(); assert.equal(invalid.cleared(), 1); assert.equal(invalid.value().stage, 0);
});
test("actual demonstrations allow covering a source and trying a bounded counter without awarding progress", () => {
 const states = []; let cursor = 0;
 const Component = moduleAt("../src/components/teaching-example.tsx", { react: { __esModule: true, default: {}, useState: initial => { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], next => { states[i] = typeof next === "function" ? next(states[i]) : next; }]; } }, "react/jsx-runtime": { jsx, jsxs: jsx }, "react-native": { Text: "Text", View: "View", useWindowDimensions: () => ({ fontScale: 1 }), StyleSheet: { create: x => x } }, "../services/appearance": { useRiseAppearance: () => ({ theme }) }, "../services/canadianEnglish": { formatCanadianCopy: x => x }, "./rise-ui": { RiseButton: "RiseButton" } }).TeachingExample;
 const render = title => { cursor = 0; return Component({ title, day: 2, example: "Source text" }); };
 nodes(render(titles[1])).find(n => n.props?.label === "Cover & recall").props.onPress(); assert.ok(!nodes(render(titles[1])).some(n => n.props?.children === "Source text"));
 nodes(render(titles[1])).find(n => n.props?.label === "Uncover & check").props.onPress(); assert.ok(nodes(render(titles[1])).some(n => n.props?.children === "Source text"));
 for (let i = 0; i < 20; i++) nodes(render(titles[0])).find(n => n.props?.label === "Add 1").props.onPress();
 assert.equal(states[1], 10); assert.equal(nodes(render(titles[0])).find(n => n.props?.label === "Add 1").props.disabled, true);
 nodes(render(titles[0])).find(n => n.props?.label === "Reset demo").props.onPress(); assert.equal(states[1], 0);
});
