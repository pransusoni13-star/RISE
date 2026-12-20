import { lessonChecks } from "./lessonChecks";
import type { PersonalizedMission } from "./missionPlanner";

export type MissionLesson = { title: string; idea: string; example: string; recall: string; sequenceDay?: number };

/** Small offline lessons. Domain examples are teaching examples, not reported user results. */
export function missionLesson(mission: Pick<PersonalizedMission, "goal" | "focusSkill"> & Partial<Pick<PersonalizedMission, "resourceUrl" | "guideUrl" | "rhythmDay">>): MissionLesson {
  const context = `${mission.goal} ${mission.focusSkill}`.toLowerCase();
  // A custom piano or guitar goal can have only "Technique" as its saved focus.
  if (mission.rhythmDay || /music|rhythm|ear training/.test(context)) return {
    title: "Slow enough to notice",
    idea: "Practise one short phrase or rhythm at a comfortable pace. Notice the difficult part before changing speed.",
    example: "Clap a four-beat rhythm slowly twice. If beat three is late, repeat that transition at the same pace.",
    recall: "Which transition needs attention, and what will you keep the same?",
    sequenceDay: mission.rhythmDay,
  };
  if (/basketball|ball[- ]handling|dribbl|usab\.com/i.test(`${context} ${mission.resourceUrl || ""} ${mission.guideUrl || ""}`)) return {
    title: "Control before speed",
    idea: "Practise a stationary dribble in a clear area. Use a comfortable stance and controlled bounces before trying to go faster. Count losses of control so you have something to compare.",
    example: "Dribble for 30 seconds with the same hand and conditions. Record three losses of control, repeat, then compare control rather than how quickly you moved.",
    recall: "What stayed the same, and how many times did you lose control?",
  };
  if (/barber|\bfades\b|clipper control/i.test(`${context} ${mission.resourceUrl || ""}`)) return {
    title: "Map the fade before cutting",
    idea: "Choose a fade height, then mark the planned transition zones on a drawing or mannequin. Study the linked sanitation and tool-safety guide before using equipment; a drawing is enough for planning practice.",
    example: "Draw a side view and label the fade height and each planned guard transition. Check for a missing transition before doing any cutting.",
    recall: "Where is each transition, and what will you check before using tools?",
  };
  if (/\bbeyblade\b/i.test(`${context} ${mission.resourceUrl || ""}`)) return {
    title: "Compare a repeatable launch",
    idea: "Keep the Beyblade, launcher and enclosed stadium the same. Change one safe variable and record each result before drawing a conclusion.",
    example: "Compare several launches at the same angle. One unusually long spin does not establish improvement; look for a repeatable pattern.",
    recall: "Which conditions must stay the same for a fair comparison?",
  };
  if (/\b(?:apis?|http|fetch)\b/.test(context)) return {"title": "Read the response", "idea": "Describe the request and inspect the status and returned data before using a response. Handle a failed response explicitly rather than treating it as successful data.", "example": "A profile request returns 200 with a name when signed in. A 401 response needs a sign-in path; it should not be displayed as a valid profile.", "recall": "What status and data do you expect, and what should happen when the request fails?"};
  if (/\bdebug(?:ging)?\b/.test(context)) return {"title": "Reproduce before changing", "idea": "Write the input, expected result and actual result for one reproducible failure. Change one suspected cause and rerun that same case.", "example": "A total is wrong only when quantity is zero. Keep that input, note the expected total, change one condition, then run the zero-quantity case again.", "recall": "Which exact case reproduces the issue, and how will you check the fix?"};
  if (/\bgit(?:hub)?\b/.test(context)) return {"title": "Inspect before committing", "idea": "Review the changed files and diff before committing. Keep a change focused and exclude credentials or private data from the commit.", "example": "Before saving a button fix, inspect its diff. Exclude an unrelated environment file and describe the button behaviour in the commit message.", "recall": "What belongs in this change, and what must stay out?"};
  if (/lighting|exposure/.test(context)) return {"title": "Compare one light change", "idea": "Keep the subject and viewpoint similar. Change one lighting or exposure choice, then compare visible detail rather than changing every camera setting at once.", "example": "Photograph the same mug from the same position before and after moving a lamp to the side. Compare the shadow and visible detail in both images.", "recall": "Which light choice changed, and what visible detail did it affect?"};
  if (/\b(?:software|program(?:ming)?|coding|react|typescript|debug(?:ging)?)\b/.test(context)) return {
    title: "Make the result testable",
    idea: "Describe the input and the output before writing code. Try one normal case and one failure case.",
    example: "A total-price function takes price and quantity. Price 4 × quantity 3 should return 12. A negative quantity should show a clear error.",
    recall: "Without looking: what input, expected output and failure case would you test?",
  };
  if (/student|study|recall|exam|note taking/.test(context)) return {
    title: "Recall before you reread",
    idea: "Close your notes and explain one idea from memory. Check the source, correct the gap, then try again.",
    example: "After reading about evaporation, cover the page. Explain how a liquid becomes a gas. Reopen the page to check what you missed.",
    recall: "What can you explain without your notes, and what needs another attempt?",
  };
  if (/photograph|composition|exposure|lighting/.test(context)) return {
    title: "Change one thing in the frame",
    idea: "Choose one subject and remove distractions. Keep the subject and light similar when comparing two compositions.",
    example: "Photograph a mug from eye level, then move slightly to remove a distracting object behind it. Compare where your eye goes first.",
    recall: "Which framing choice directs attention to your subject?",
  };
  if (/fitness|athlete|mobility|strength|cardio/.test(context)) return {
    title: "Comfortable movement first",
    idea: "Use a comfortable range and controlled movement. Reduce the range or stop if it does not feel right. Sharp pain or dizziness means stop.",
    example: "For a gentle shoulder movement, compare two comfortable ranges. Choose the one you can control without pain; more range is not automatically better.",
    recall: "What tells you to make the movement smaller or stop?",
  };
  return {
    title: "Learn from one controlled attempt",
    idea: "Start with today’s first action. Compare the result with the finish line, then change one specific thing on your next attempt.",
    example: "For a short explanation, keep the topic the same and change only the opening sentence. Compare which version makes the main point clearer.",
    recall: "What result will you look for, and which one thing could you change?",
  };
}

export function missionQuizParams(mission: PersonalizedMission) {
  return { lessonVersion: "3", lessonDay: String(mission.rhythmDay ?? mission.day), lessonSeed: mission.id, lessonTopic: missionLesson(mission).title, skillId: mission.skillId, goal: mission.goal, focusSkill: mission.focusSkill,
    missionTitle: mission.title, missionSteps: JSON.stringify(mission.steps),
    successCriteria: mission.successCriteria, reflectionPrompt: mission.reflectionPrompt || "" };
}

/** A short review of the lesson actually shown, rather than an unrelated skill exam. */
export function missionLessonQuiz(goal: string, focusSkill: string, seed = `${goal}:${focusSkill}`, topic?: string, day?: number) {
  const questions = lessonChecks(topic || missionLesson({ goal, focusSkill }).title, seed, day);
  if (day !== undefined && Number.isInteger(day) && day >= 1 && day <= 7) return [...questions.slice(0, 2), ...lessonChecks(`Practice day ${day}`, seed)];
  return questions;
}

/** The UI and the evidence check must grade exactly the same mission. */
export function dailyMissionQuiz(mission: PersonalizedMission) {
  const params = missionQuizParams(mission);
  return missionLessonQuiz(params.goal, params.focusSkill, params.lessonSeed, params.lessonTopic, Number(params.lessonDay));
}


const practicePhases = [
  ["Name the finish line", "Before you begin, say what a finished attempt will show."],
  ["Repeat fairly", "Repeat under similar conditions. Keep both results, including mistakes."],
  ["Find the gap", "Compare your result with the finish line. Name one specific gap."],
  ["Change one thing", "Choose one adjustment from your last attempt. Compare what changes."],
  ["Recall then check", "Explain the idea without looking at the guide, then check what you missed."],
  ["Try a small variation", "If the basic attempt is controlled and safe, vary one small condition. Compare the result."],
  ["Review the evidence", "Compare saved attempts. Choose one useful adjustment for the next practice cycle."],
] as const;

export function missionPracticeFocus(mission: Pick<PersonalizedMission, "day" | "steps" | "dailyFlowVersion" | "successCriteria">) {
  const day = Number.isInteger(mission.day) && mission.day >= 1 && mission.day <= 7 ? mission.day : 1;
  const [title, prompt] = practicePhases[day - 1];
  return { title, prompt, task: mission.steps[mission.dailyFlowVersion === 1 ? 1 : 0] || mission.successCriteria };
}
