import { lessonChecks } from "./lessonChecks";
import type { PersonalizedMission } from "./missionPlanner";

export type MissionLesson = { title: string; idea: string; example: string; recall: string };

/** Small offline lessons. Domain examples are teaching examples, not reported user results. */
export function missionLesson(mission: Pick<PersonalizedMission, "goal" | "focusSkill"> & Partial<Pick<PersonalizedMission, "resourceUrl" | "guideUrl">>): MissionLesson {
  const context = `${mission.goal} ${mission.focusSkill}`.toLowerCase();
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
  if (/music|rhythm|ear training/.test(context)) return {
    title: "Slow enough to notice",
    idea: "Practise one short phrase or rhythm at a comfortable pace. Notice the same difficult part before changing speed.",
    example: "Clap a four-beat rhythm slowly twice. If beat three is late, repeat that transition at the same pace rather than rushing the full pattern.",
    recall: "Which transition needs attention, and what will you keep the same?",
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
  return { lessonVersion: "2", lessonSeed: mission.id, lessonTopic: missionLesson(mission).title, skillId: mission.skillId, goal: mission.goal, focusSkill: mission.focusSkill,
    missionTitle: mission.title, missionSteps: JSON.stringify(mission.steps),
    successCriteria: mission.successCriteria, reflectionPrompt: mission.reflectionPrompt || "" };
}

/** A short review of the lesson actually shown, rather than an unrelated skill exam. */
export function missionLessonQuiz(goal: string, focusSkill: string, seed = `${goal}:${focusSkill}`, topic?: string) {
  return lessonChecks(topic || missionLesson({ goal, focusSkill }).title, seed);
}
