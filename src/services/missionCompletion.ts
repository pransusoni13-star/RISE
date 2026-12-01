import { isMemberDataLocked, recordProgressEvent } from "./auth";
import { consentRepository } from "./consentRepository";
import { createSevenDayPlan, loadProfile } from "./personalization";
import { missionRepository } from "./missionRepository";
import { addSkillXP, addXP, progressRepository } from "./progressEngine";
import { createSerializedMutationQueue } from "./serializedMutations";
import { getAvailableMissionDay } from "./dayUnlock";
import { reflectionQuality, reviewProof, isProofUriReused, type ProofAssetDetails } from "./proofValidation";
import { missionQuizParams, missionLessonQuiz } from "./missionLesson";
import { measurementInput, practiceContextKey } from "./practiceResults";

const completeInOrder = createSerializedMutationQueue();

export function saveMissionMeasurement(missionId: string, value: string, unit: string, direction: "higher" | "lower") {
  return completeInOrder(async () => {
    const input = measurementInput(value, unit, direction);
    if (await isMemberDataLocked()) throw new Error("Sign in to the account that owns this saved work.");
    if (!(await consentRepository.hasCurrentConsent())) throw new Error("Review the current privacy information first.");
    const profile = await loadProfile();
    const mission = createSevenDayPlan(profile).find(item => item.id === missionId);
    if (!mission) throw new Error("Your plan changed. Open your current task from Today.");
    const saved = await missionRepository.get(missionId);
    if (saved.status !== "completed") throw new Error("Save your completed task before adding a result.");
    return missionRepository.patch(missionId, {measurement:{...input, contextKey:practiceContextKey(profile.customGoal, mission.focusSkill, mission.goal, profile.goalLibraryVersion || 1), recordedAt:saved.measurement?.recordedAt || new Date().toISOString()}});
  });
}

/** A deliberate completion tap is a self-report, not independent proof of ability. */
export function completeMission(missionId: string, note: string) {
  return completeInOrder(async () => {
    if (await isMemberDataLocked())
      throw new Error("Sign in to the account that owns this saved work.");
    if (!(await consentRepository.hasCurrentConsent()))
      throw new Error(
        "Review the current privacy and age information before continuing.",
      );
    const profile = await loadProfile();
    const plan = createSevenDayPlan(profile);
    const mission = plan.find((item) => item.id === missionId);
    if (!mission)
      throw new Error(
        "This plan has changed. Open your current task from Today.",
      );
    const record = await missionRepository.get(missionId);
    if (record.status === "completed") return { xp: 0, coins: 0 };
    const records = await missionRepository.list();
    const completedDays = plan
      .filter((item) =>
        records.some(
          (saved) =>
            saved.missionId === item.id && saved.status === "completed",
        ),
      )
      .map((item) => item.day);
    if (
      mission.day >
      getAvailableMissionDay(profile.skillStartDate, plan.length, completedDays)
    )
      throw new Error(
        "This task opens after today’s task and the daily wait. Return to Today.",
      );
    if (
      !mission.steps.every((_, index) => record.completedSteps.includes(index))
    )
      throw new Error("Finish each task step before saving your win.");
    if (mission.dailyFlowVersion === 1 && (!record.dailyQuiz?.passed || !record.proof?.review?.passed || !["photo", "video"].includes(record.proof.type) || !record.proof.uri || !reflectionQuality(note).passed))
      throw new Error("Save your summary and photo or video, then pass today's mission quiz.");
    const reflection = note.trim().slice(0, 1200);
    let credited = false;
    await progressRepository.update((current) => {
      if (
        current.events.some(
          (event) => event.metadata?.source === `proof:${missionId}`,
        )
      )
        return current;
      credited = true;
      return addSkillXP(
        addXP(
          current,
          mission.reward,
          "proof",
          `Completed: ${mission.title}`,
          mission.coinReward,
          {
            goal: mission.goal,
            skillId: mission.skillId,
            source: `proof:${missionId}`,
            passed: true,
          },
        ),
        mission.skillId,
        mission.reward,
        mission.goal,
      );
    });
    const completedAt = new Date().toISOString();
    await missionRepository.patch(missionId, {
      status: "completed",
      chosenResult: record.chosenResult || mission.title,
      reflection,
      completedAt,
      proof: mission.dailyFlowVersion === 1 ? record.proof : {
        type: "text",
        uri: "",
        missionId,
        submittedAt: completedAt,
        description: reflection || `Completed: ${mission.title}`,
        review: {
          passed: true,
          checkedAt: completedAt,
          checks: [
            {
              id: "self_report",
              label: "Completion confirmed by you",
              passed: true,
              detail:
                "You tapped Save my win after completing the steps. RISE does not independently verify this result.",
            },
          ],
        },
      },
    });
    await recordProgressEvent({
      clientEventId: `mission:${missionId}`,
      eventType: "mission_completed",
      skillSlug: mission.skillId,
      minutes: mission.duration,
      metadata: { goal: mission.goal, proofType: mission.dailyFlowVersion === 1 ? record.proof?.type : "text", completedAt },
    }).catch(() => undefined);
    return {
      xp: credited ? mission.reward : 0,
      coins: credited ? mission.coinReward : 0,
    };
  });
}


export function submitMissionEvidence(missionId: string, input: { asset: ProofAssetDetails; sourceUri?: string; reflection: string; description: string; matchesMission: boolean; ownsWork: boolean }) {
  return completeInOrder(async () => {
    if (await isMemberDataLocked()) throw new Error("Sign in to the account that owns this work.");
    if (!(await consentRepository.hasCurrentConsent())) throw new Error("Review the current privacy information first.");
    if (typeof input.reflection !== "string" || input.reflection.length > 1200 || typeof input.description !== "string" || input.description.length > (input.description === input.reflection ? 1200 : 500)) throw new Error("Keep your summary within 1,200 characters and a separate media description within 500.");
    if (!input.asset || !["photo", "video"].includes(input.asset.type)) throw new Error("Attach one photo or video for this mission.");
    const profile = await loadProfile();
    const plan = createSevenDayPlan(profile);
    const mission = plan.find(m => m.id === missionId);
    if (!mission || mission.dailyFlowVersion !== 1) throw new Error("Open your current mission from Today.");
    const record = await missionRepository.get(missionId);
    if (record.status === "completed") return record;
    if (!mission.steps.every((_, i) => record.completedSteps.includes(i))) throw new Error("Complete the four steps before submitting evidence.");
    const records = await missionRepository.list();
    const completed = plan.filter(m => records.some(r => r.missionId === m.id && r.status === "completed")).map(m => m.day);
    if (mission.day > getAvailableMissionDay(profile.skillStartDate, plan.length, completed)) throw new Error("Finish today's mission before opening the next day.");
    if (isProofUriReused(records, input.asset.uri, missionId) || (input.sourceUri && isProofUriReused(records, input.sourceUri, missionId))) throw new Error("Use a new photo or video for this mission.");
    const review = reviewProof({ evidenceType: "media", asset: input.asset, reflection: input.reflection, proofDescription: input.description, missionContext: `${mission.title} ${mission.focusSkill} ${mission.successCriteria}`, matchesMission: input.matchesMission === true, ownsWork: input.ownsWork === true });
    if (!review.passed) throw new Error(review.checks.filter(c => !c.passed).map(c => c.detail).join(" "));
    return missionRepository.patch(missionId, { status: "proof_submitted", reflection: input.reflection.trim(), dailyQuiz: undefined, proof: { type: input.asset.type, uri: input.asset.uri, sourceUri: input.sourceUri, missionId, submittedAt: new Date().toISOString(), description: input.description.trim(), review } });
  });
}

export async function submitDailyMissionQuiz(missionId: string, answers: number[]) {
  const saved = await completeInOrder(async () => {
    if (await isMemberDataLocked()) throw new Error("Sign in to the account that owns this work.");
    if (!(await consentRepository.hasCurrentConsent())) throw new Error("Review the current privacy information first.");
    const mission = createSevenDayPlan(await loadProfile()).find(m => m.id === missionId);
    if (!mission || mission.dailyFlowVersion !== 1) throw new Error("Open today's mission quiz from your saved evidence.");
    const record = await missionRepository.get(missionId);
    if (!record.proof?.review?.passed || !["photo", "video"].includes(record.proof.type) || !record.proof.uri || !reflectionQuality(record.reflection || "").passed) throw new Error("Save the summary and media evidence before taking this quiz.");
    const params = missionQuizParams(mission);
    const questions = missionLessonQuiz(params.goal, params.focusSkill, params.lessonSeed, params.lessonTopic, mission.day);
    if (!Array.isArray(answers) || answers.length !== questions.length || !answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < questions[i].options.length)) throw new Error("Answer each question before saving.");
    const score = questions.filter((q, i) => q.answer === answers[i]).length;
    const passed = score >= Math.ceil(questions.length * 0.8);
    if (record.status !== "completed") await missionRepository.patch(missionId, { dailyQuiz: { score, total: questions.length, passed, submittedAt: new Date().toISOString() } });
    return { score, total: questions.length, passed, reflection: record.reflection || "" };
  });
  const reward = saved.passed ? await completeMission(missionId, saved.reflection) : { xp: 0, coins: 0 };
  return { ...saved, ...reward };
}
