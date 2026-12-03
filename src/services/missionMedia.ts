import { Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import type { ProofAssetDetails } from "./proofValidation";

const evidenceFolder = () => new Directory(Paths.document, "rise-mission-evidence");

/** Copy picker cache files into private app storage before saving their record. */
export async function retainMissionMedia(asset: ProofAssetDetails) {
  if (Platform.OS === "web") return { asset, discard: async () => undefined };
  const source = new File(asset.uri);
  if (!source.exists || source.size !== asset.fileSize) throw new Error("The attachment changed or is unavailable. Choose it again.");
  const folder = evidenceFolder();
  const root = new URL(folder.uri.endsWith("/") ? folder.uri : `${folder.uri}/`);
  if (new URL(source.uri).pathname.startsWith(root.pathname)) return { asset: { ...asset, fileSize: source.size }, discard: async () => undefined };
  folder.create({ idempotent: true, intermediates: true });
  const extension = asset.fileName?.match(/\.(jpe?g|png|webp|heic|heif|mp4|mov|webm|m4v)$/i)?.[1] || (asset.type === "video" ? "mp4" : "jpg");
  const target = new File(folder, `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}.${extension}`);
  const discard = async () => { if (target.exists) await target.delete(); };
  try {
    await source.copy(target);
    if (!target.exists || target.size !== source.size) throw new Error("The attachment could not be saved completely. Try again.");
    return { asset: { ...asset, uri: target.uri, fileSize: target.size }, discard };
  } catch (error) { await discard(); throw error; }
}

export async function deleteRetainedMissionMedia() {
  if (Platform.OS === "web") return;
  const folder = evidenceFolder();
  if (folder.exists) await folder.delete();
}

/** Remove an abandoned private copy, never a gallery file or recorded proof. */
export async function discardUnreferencedMissionMedia(uri: string, referencedUris: readonly string[]) {
  if (Platform.OS === "web" || !uri || referencedUris.includes(uri)) return false;
  const folder = new URL(`${evidenceFolder().uri.replace(/\/$/, "")}/`);
  let candidate: URL;
  try { candidate = new URL(uri); } catch { return false; }
  if (candidate.protocol !== "file:" || candidate.hostname !== folder.hostname || !candidate.pathname.startsWith(folder.pathname)) return false;
  const relative = candidate.pathname.slice(folder.pathname.length);
  if (!/^[a-z0-9-]+\.(?:jpe?g|png|webp|heic|heif|mp4|mov|webm|m4v)$/i.test(relative)) return false;
  const file = new File(uri);
  if (!file.exists) return false;
  await file.delete();
  return true;
}
