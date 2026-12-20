import { lessonChecks } from "./lessonChecks";
import type { MissionLesson } from "./missionLesson";
import type { PersonalizedMission } from "./missionPlanner";
import type { CycleQuestion } from "./cycleQuiz";

type Example = [example: string, question: string, correct: string, wrong: string, other: string, explanation: string, practice: string];
// Original worked examples. They illustrate a strategy, never report a user's result.
const examples: Record<string, Example[]> = {
  "Slow enough to notice": [
    ["Tap once per count. If the third tap comes late, the space between two and three gets longer.", "Beat two comes early. Which gap gets shorter?", "One to two", "Two to three", "Three to four", "The second tap arrives closer to the first. Count slowly to leave space for it.", "Try it with your hand or a single note."],
    ["Tap on one and two. Keep counting through a silent three, then tap on four.", "How many taps will you hear in four counts?", "Three", "Four", "Two", "There are three taps and one rest. The silent beat still takes time.", "Say the number of the silent beat."],
    ["The first tap stands out because it sounds louder. All four taps are still evenly spaced.", "How could you accent the second beat?", "Tap two a little louder", "Tap two earlier", "Skip the first tap", "A louder second tap changes the emphasis while keeping the time between beats steady.", "Count at the same pace through the accent."],
    ["The louder tap moves from beat one to beat three. The other three taps stay quiet.", "What should stay the same for a fair comparison?", "The pace", "The position of the accent", "The volume of every tap", "Moving only the accent lets you hear how the pattern changes.", "Count through both patterns without speeding up."],
    ["Tap on one, two and three. Keep four silent, then repeat. The next tap comes on one.", "How long is the gap from the last tap to the next?", "Two beats", "One beat", "Four beats", "From three to four is one beat. From four to the next one is another.", "Keep the last count as long as the others."],
    ["The last tap keeps coming early. Practising counts three and four together puts that gap in focus.", "Which pair would help if beat two came late?", "One and two", "Three and four", "Four and one", "The gap leading into the late tap is the place to start.", "Try a pair slowly before the full phrase."],
    ["On the first try, beat three came late. At the same pace today, the gaps sound more even.", "What would make the two tries harder to compare?", "Changing the pace and the pattern together", "Repeating the same four counts", "Keeping a note of each attempt", "If two things change at once, it is harder to tell what helped.", "Use one specific observation to plan your next try."],
  ],
  "Make the result testable": [
    ["A total uses price × quantity. Price 4 and quantity 3 produce 12.", "What should price 4 and quantity 2 return?", "8", "6", "12", "Multiply the two inputs: 4 × 2 = 8. The example's answer changes when quantity changes.", "Write the input and expected output for one small part of your project."],
    ["A counter starts at 0. Each press adds 1. One press shows 1.", "What should two presses show?", "2", "1", "0", "Each press adds one to the current count: 0 → 1 → 2.", "Choose an action in your project. Predict the result after using it twice, then test it."],
    ["A total rejects negative quantities instead of producing a misleading price.", "What should quantity −1 do?", "Show a clear input error", "Return a negative purchase total", "Pretend the quantity was 1", "A quantity validation rule must handle the invalid input explicitly.", "Choose one invalid input. State the error you expect and try that case."],
    ["Price 4 × quantity 0 gives 0. Zero is different from a missing quantity.", "What is the expected total for quantity 0?", "0", "4", "An empty screen", "Multiplication by zero gives zero. The UI should display a deliberate result.", "Test a zero or empty case appropriate to your project and compare the actual result."],
    ["A counter should keep its current value. Starting at 2, one more press produces 3.", "Which implementation matches that behaviour?", "Add 1 to the current count", "Set the count to 1 on every press", "Add 2 on every press", "Updating the current value preserves earlier presses; resetting to 1 does not.", "Repeat one interaction. Check that earlier state is preserved where it should be."],
    ["A name field trims outside spaces: '  Ada  ' becomes 'Ada'. It preserves spaces inside a full name.", "What should '  Ada Lovelace  ' become?", "Ada Lovelace", "AdaLovelace", "An empty name", "Trimming outside whitespace should not remove meaningful spaces within the name.", "Vary one input slightly and check whether your feature still behaves as intended."],
    ["A total is checked with a normal quantity, zero and a negative quantity. Each has an expected result.", "What makes these checks useful?", "Compare actual results with a stated expectation for each case", "Count how often the button was pressed", "Keep only the successful result", "An explicit expectation lets each test reveal a specific mismatch.", "Rerun your original case and one edge case. Save what changed and one remaining issue."],
  ],
  "Recall before you reread": [
    ["Read: evaporation changes a liquid into a gas. Cover it, explain it, then uncover and check.", "What should you do while the source is covered?", "Explain the idea from memory", "Copy the sentence while looking", "Only judge how familiar it feels", "Producing an answer from memory reveals gaps that familiarity can hide.", "Read one small idea from your actual study topic. Cover it and explain it."],
    ["A learner says evaporation turns gas into liquid. Checking the source reveals the direction is reversed.", "What is the useful correction?", "Liquid becomes gas; cover the source and explain again", "Reread without another attempt", "Keep the reversed explanation", "Correct the specific gap, then make a fresh recall attempt.", "Find one missing or incorrect part in your explanation, correct it and try again."],
    ["For 3/4, the denominator 4 means four equal parts; the numerator 3 means three of those parts.", "Which question checks understanding?", "Why must the four parts be equal?", "Does the page look familiar?", "How colourful are the notes?", "Explaining the equal-part requirement checks the meaning behind the notation.", "Ask why one detail matters in the idea you are studying. Answer without your notes."],
    ["Yesterday's idea is reviewed today by answering before reopening the source.", "What should come first in a review?", "Try recalling, then check", "Copy the source immediately", "Skip anything that feels familiar", "A recall attempt gives you evidence about what remains available after a delay.", "Recall one earlier idea before checking it. Then practise today's task."],
    ["A learner can define evaporation but cannot give an example. They try a puddle drying after rain.", "What does the new example add?", "A chance to apply the idea in a different situation", "Proof that everything about the topic is mastered", "A reason to stop checking the source", "A new example checks application beyond repeating a definition.", "Give a different example of your study idea and check that it actually fits."],
    ["A learner recalls two of three points. They practise the missing point and then retry all three.", "Where should the next short practice focus?", "The missing point, followed by another full attempt", "Only the two familiar points", "An unrelated chapter", "The observed gap guides practice, while the full retry checks the connection.", "Use your last recall gap to choose what to practise next."],
    ["A learner compares an early explanation with today's explanation, checking both against the source.", "What is useful evidence of improvement?", "Specific corrected or newly explained details", "Only a larger points total", "Only a longer paragraph", "Accuracy and explanation are meaningful observations; length and points alone are not.", "Compare your first and latest explanations. Name one improvement and one gap to revisit."],
  ],
  "Change one thing in the frame": [
    ["Two mug photos use the same light. In the second, the camera moves so a distracting bottle leaves the background.", "Which change is being compared?", "Framing", "Every camera setting", "The subject's identity", "The subject and light stay similar, making the framing change easier to compare.", "Photograph one safe subject, then move slightly to remove one distraction."],
    ["A mug fills only a small part of the first frame. A closer viewpoint makes it more prominent.", "What should you compare?", "Where attention goes first in each image", "Only file size", "Only how many shots were taken", "The comparison concerns subject emphasis, not the number or size of files.", "Try a closer framing while keeping the light similar. Compare subject emphasis."],
    ["A bright object behind a subject attracts attention. A small viewpoint change removes it.", "What is the most focused next step?", "Change viewpoint and compare the two backgrounds", "Add several filters at once", "Replace the subject, light and camera together", "Changing one thing makes its effect easier to inspect.", "Find one competing background detail and try one framing change."],
    ["Two viewpoints show the same subject. One keeps its outline separate from the background.", "Which detail helps you compare clarity?", "Whether the subject's outline is easier to distinguish", "Only the image name", "Only the coin reward", "Visible separation is an observable feature of the composition.", "Keep the subject and light similar. Compare two viewpoints for separation."],
    ["A framing choice is repeated with a second ordinary subject under similar conditions.", "What does this test?", "Whether the idea helps beyond the first photograph", "Whether every photo will look professional", "Whether more edits always help", "A small variation checks transfer without promising universal results.", "Use yesterday's framing idea with another safe subject and compare its effect."],
    ["An earlier photo had two distracting objects. A new attempt removes one; another still competes with the subject.", "What feedback helps the next attempt?", "Identify the remaining distraction and try one adjustment", "Say only 'bad photo'", "Change every setting randomly", "A specific observation gives the next attempt a concrete target.", "Choose one remaining distraction in your result and try one correction."],
    ["Early and recent images show the same subject. The learner compares attention and background distractions.", "What belongs in the progress summary?", "One visible improvement and one remaining issue", "Only the latest points total", "A claim that the whole skill is mastered", "A comparison can show specific progress while leaving room for further practice.", "Compare two saved images. Identify one visible improvement and your next experiment."],
  ],
};

export function teachingLesson(lesson: MissionLesson, day: number, seed: string) {
  const lessonDay = lesson.sequenceDay ?? day;
  const index = Number.isInteger(lessonDay) && lessonDay >= 1 && lessonDay <= 7 ? lessonDay - 1 : 0;
  const row = Object.hasOwn(examples, lesson.title) ? examples[lesson.title][index] : undefined;
  const checks = lessonChecks(lesson.title, seed);
  const fallback = checks[index % checks.length];
  const challenge: CycleQuestion = row ? { focus: "Apply", question: row[1], options: [row[2], row[3], row[4]], answer: 0, explanation: row[5] } : fallback;
  // Stable rotation avoids an always-first correct answer without changing daily quiz identities.
  let hash = 0; for (const c of seed.slice(0, 512)) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  const shift = hash % challenge.options.length;
  const options = challenge.options.map((_, i) => challenge.options[(i + shift) % challenge.options.length]);
  return { example: row?.[0] || lesson.example, challenge: { ...challenge, options, answer: (challenge.answer - shift + options.length) % options.length }, practice: row?.[6], hints: [lesson.title === "Make the result testable" ? "Follow the example with the new input. Check what the output or error should be." : lesson.title === "Recall before you reread" ? "Choose the action that reveals what you can explain without the source." : "Compare what changed, what stayed similar and what you can observe.", challenge.explanation] };
}

export function teachingFeedback(question: CycleQuestion, selected: number) {
  if (!Number.isInteger(selected) || selected < 0 || selected >= question.options.length) return null;
  const passed = selected === question.answer;
  return { passed, title: passed ? "Example checked" : "One thing to adjust", detail: question.explanation, next: passed ? "Try the idea in your own work." : "Read the explanation, then try the question again." };
}

/** Review only completed work from this plan and goal after at least two mission days. */
export function selectTeachingReview(mission: PersonalizedMission, plan: PersonalizedMission[], records: Record<string, { status: string }>) {
  const gap = mission.day >= 6 ? 5 : 2;
  return plan.filter(item => item.id !== mission.id && item.goal === mission.goal && item.skillId === mission.skillId && mission.day - item.day >= 2 && records[item.id]?.status === "completed")
    .sort((a, b) => Math.abs(mission.day - a.day - gap) - Math.abs(mission.day - b.day - gap) || b.day - a.day)[0];
}

export type TeachingAttempt = { selected: number; checked: boolean; hint: number; attempts: number };
export const teachingDefaults = { stage: 0, selected: -1, checked: false, hint: 0, attempts: 0, reviewSelected: -1, reviewChecked: false, reviewHint: 0, reviewAttempts: 0 };
function validAttempt(value: TeachingAttempt, optionCount: number) {
  return Number.isInteger(value.selected) && value.selected >= -1 && value.selected < optionCount && typeof value.checked === "boolean" && (!value.checked || (value.selected >= 0 && value.attempts >= 1)) && Number.isInteger(value.hint) && value.hint >= 0 && value.hint <= 2 && Number.isInteger(value.attempts) && value.attempts >= 0 && value.attempts <= 1000;
}
export function validTeachingDraft(value: typeof teachingDefaults, question: CycleQuestion, reviewOptionCount = 3) {
  return Number.isInteger(value.stage) && value.stage >= 0 && value.stage <= 2 && validAttempt(value, question.options.length) && (value.stage !== 2 || (value.checked && value.selected === question.answer)) && validAttempt({ selected: value.reviewSelected, checked: value.reviewChecked, hint: value.reviewHint, attempts: value.reviewAttempts }, reviewOptionCount);
}

/** Preserve other in-flight review edits when only one answer or hint changes. */
export function reviewTeachingPatch(fields: Partial<TeachingAttempt>) {
  const patch: Partial<typeof teachingDefaults> = {};
  if (fields.selected !== undefined) patch.reviewSelected = fields.selected;
  if (fields.checked !== undefined) patch.reviewChecked = fields.checked;
  if (fields.hint !== undefined) patch.reviewHint = fields.hint;
  if (fields.attempts !== undefined) patch.reviewAttempts = fields.attempts;
  return patch;
}
