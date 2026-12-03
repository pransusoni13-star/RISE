import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { capturePrivateDataSession, isPrivateDataSessionCurrent } from "./auth";
import { canWriteFormDraft, getFormDraftGeneration, getFormDraftOwner, runFormDraftMutation, validateDraftFields, type DraftFields, type DraftResume } from "./formDrafts";
const KEY = "RISE_PRIVATE_FOCUS_DRAFT";
let webDraft: string | null = null;
const read = () => Platform.OS === "web" ? Promise.resolve(webDraft) : SecureStore.getItemAsync(KEY);
const write = async (value: string) => { if (Platform.OS === "web") webDraft = value; else await SecureStore.setItemAsync(KEY, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }); };
export async function deleteFocusDraft() { webDraft = null; if (Platform.OS !== "web") await SecureStore.deleteItemAsync(KEY); }
export const focusDrafts = {
  async load<T extends DraftFields>(name: string, defaults: T): Promise<T | null> {
    const epoch = getFormDraftGeneration();
    const session = capturePrivateDataSession(), owner = await getFormDraftOwner();
    const raw = await read();
    if (epoch !== getFormDraftGeneration() || !isPrivateDataSessionCurrent(session)) throw new Error("Draft account or data changed.");
    if (!raw) return null;
    if (raw.length > 6000) throw new Error("Protected draft is too large to open safely.");
    const saved = JSON.parse(raw);
    if (saved?.owner !== owner || saved?.name !== name) return null;
    if (saved.version !== 1 || !validateDraftFields(saved.fields, defaults)) throw new Error("Protected draft could not be read.");
    return saved.fields as T;
  },
  save<T extends DraftFields>(name: string, fields: T, _resume?: DraftResume, epoch = getFormDraftGeneration()) {
    const session = capturePrivateDataSession(), ownerPromise = getFormDraftOwner();
    void ownerPromise.catch(() => undefined);
    return runFormDraftMutation(async () => {
      const owner = await ownerPromise;
      if (!canWriteFormDraft(epoch) || !isPrivateDataSessionCurrent(session)) throw new Error("Protected draft account or data changed.");
      const raw = JSON.stringify({ version: 1, owner, name, fields });
      if (raw.length > 6000) throw new Error("Shorten the protected draft before saving.");
      if (!canWriteFormDraft(epoch) || !isPrivateDataSessionCurrent(session) || owner !== await getFormDraftOwner()) throw new Error("Protected draft account or data changed.");
      await write(raw);
    });
  },
  remove(name: string) {
    const session = capturePrivateDataSession();
    return runFormDraftMutation(async () => {
      const raw = await read(), owner = await getFormDraftOwner();
      if (!isPrivateDataSessionCurrent(session)) throw new Error("Draft account changed.");
      if (raw) { const saved = JSON.parse(raw); if (saved.owner === owner && saved.name === name) await deleteFocusDraft(); }
    });
  },
  async suspendResume(_name: string) {},
};
