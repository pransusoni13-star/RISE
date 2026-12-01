import type { CycleQuestion } from "./cycleQuiz";
export function quizDraftKey(identity: string, questions: CycleQuestion[]) {
  const input = JSON.stringify([identity, questions]);
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
  return `quiz:${identity}:${(hash >>> 0).toString(16)}`;
}
export function readQuizDraft(fields: { index: number; selected: number; answers: string }, questions: CycleQuestion[]) {
  const answers: unknown = JSON.parse(fields.answers);
  if (!Number.isInteger(fields.index) || fields.index < 0 || fields.index >= questions.length || !Array.isArray(answers) || answers.length > fields.index + 1 || answers.length < fields.index ||
    !answers.every((answer, i) => Number.isInteger(answer) && answer >= 0 && answer < questions[i].options.length) ||
    (fields.selected !== -1 && (!Number.isInteger(fields.selected) || fields.selected < 0 || fields.selected >= questions[fields.index].options.length)) ||
    (fields.selected === -1 ? answers.length !== fields.index : answers[fields.index] !== fields.selected)) throw new Error("Saved quiz answers could not be read.");
  return { index: fields.index, selected: fields.selected === -1 ? null : fields.selected, answers: answers as number[], score: answers.slice(0, fields.index).filter((answer, i) => answer === questions[i].answer).length };
}

let lastAttempt = 0;
/** Called by submit/retry events, never while rendering. */
export function createQuizAttemptId() { lastAttempt = Math.max(lastAttempt + 1, Date.now()); return lastAttempt; }
