import { capturePrivateDataSession, isPrivateDataSessionCurrent } from "./auth";
import { canWriteFormDraft, getFormDraftGeneration, runFormDraftMutation } from "./formDrafts";
import { discardUnreferencedMissionMedia, retainMissionMedia } from "./missionMedia";
import type { ProofAssetDetails } from "./proofValidation";
/** Drain file retention before deleting drafts, including a picker that returns late. */
export function retainDraftMissionMedia(asset: ProofAssetDetails, session = capturePrivateDataSession(), epoch = getFormDraftGeneration()) {
  return runFormDraftMutation(async () => {
    if (!canWriteFormDraft(epoch) || !isPrivateDataSessionCurrent(session)) throw new Error("Attachment account or data changed.");
    const retained = await retainMissionMedia(asset);
    if (!canWriteFormDraft(epoch) || !isPrivateDataSessionCurrent(session)) { await retained.discard(); throw new Error("Attachment account or data changed."); }
    return retained;
  });
}

export function discardDraftMissionMedia(uri: string, references: readonly string[], session: number, epoch: number) {
  return runFormDraftMutation(async () => {
    if (!canWriteFormDraft(epoch) || !isPrivateDataSessionCurrent(session)) return false;
    return discardUnreferencedMissionMedia(uri, references);
  });
}
