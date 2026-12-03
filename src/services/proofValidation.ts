export type ProofAssetDetails = {
  type: "photo" | "video";
  uri: string;
  width?: number;
  height?: number;
  duration?: number | null;
  fileSize?: number;
  fileName?: string | null;
  mimeType?: string | null;
};

export type ProofReview = {
  passed: boolean;
  checkedAt: string;
  checks: { id: string; label: string; passed: boolean; detail: string }[];
};

export function isProofUriReused(records: { missionId: string; proof?: { uri?: string; sourceUri?: string } }[], uri: string, missionId: string): boolean {
  const normalized = uri.trim();
  return Boolean(normalized) && records.some((record) => record.missionId !== missionId && (record.proof?.uri?.trim() === normalized || record.proof?.sourceUri?.trim() === normalized));
}

const stopWords = new Set([
  "about", "after", "again", "build", "complete", "create", "daily", "finish",
  "from", "learn", "mission", "progress", "result", "show", "skill", "today",
  "using", "with", "work", "your",
]);

const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_BYTES = 150 * 1024 * 1024;
const PHOTO_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const VIDEO_MIME_TYPES = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"]);
const PHOTO_EXTENSION = /\.(jpe?g|png|webp|heic|heif)$/i;
const VIDEO_EXTENSION = /\.(mp4|mov|webm|m4v)$/i;

export function validateProofAsset(asset: ProofAssetDetails): { allowed: boolean; reason: string } {
  if (!/^(?:file:\/\/|content:\/\/|ph:\/\/|blob:|data:(?:image|video)\/)/i.test(asset.uri.trim())) {
    return { allowed: false, reason: "Choose a photo or video from this device using the attachment picker." };
  }
  if (!Number.isFinite(asset.fileSize) || !Number.isInteger(asset.fileSize) || (asset.fileSize ?? 0) <= 0) {
    return { allowed: false, reason: "RISE could not read this file's size. Choose a downloaded photo or video and try again." };
  }
  if ([asset.width, asset.height, asset.duration].some(value => value != null && (!Number.isFinite(value) || value < 0))) {
    return { allowed: false, reason: "This attachment has invalid media details. Choose another file." };
  }
  const maxBytes = asset.type === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES;
  if (asset.fileSize != null && asset.fileSize > maxBytes) {
    return {
      allowed: false,
      reason: `${asset.type === "video" ? "Video" : "Photo"} must be smaller than ${Math.round(maxBytes / 1024 / 1024)} MB.`,
    };
  }

  const mimeType = asset.mimeType?.toLowerCase();
  const allowedMimeTypes = asset.type === "video" ? VIDEO_MIME_TYPES : PHOTO_MIME_TYPES;
  if (mimeType && !allowedMimeTypes.has(mimeType)) {
    return { allowed: false, reason: "Choose a standard photo, screenshot, or video file." };
  }

  const fileName = asset.fileName?.trim();
  const allowedExtension = asset.type === "video" ? VIDEO_EXTENSION : PHOTO_EXTENSION;
  if (fileName && !allowedExtension.test(fileName)) {
    return { allowed: false, reason: "This file extension is not supported for mission proof." };
  }

  return { allowed: true, reason: "File type and size are supported." };
}

export function reflectionQuality(value: string) {
  const text = value.trim().replace(/\s+/g, " ");
  const words = text ? text.split(" ").filter(Boolean) : [];
  const sentences = text
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const substantialSentences = sentences.filter(
    (sentence) => sentence.split(/\s+/).filter(Boolean).length >= 4
  );
  const passed =
    sentences.length >= 2 &&
    sentences.length <= 3 &&
    substantialSentences.length === sentences.length &&
    words.length >= 18;

  return {
    passed,
    sentenceCount: sentences.length,
    wordCount: words.length,
    message: passed
      ? `${sentences.length} clear sentences · ${words.length} words`
      : sentences.length < 2
        ? "Write at least 2 complete sentences."
        : sentences.length > 3
          ? "Keep this reflection focused to 2–3 sentences."
          : words.length < 18
            ? `Add more detail (${words.length}/18 words).`
            : "Make each sentence explain a complete idea.",
  };
}

function normalizeProofTerms(value: string): string {
  return value.toLowerCase().replace(/\bcolors?\b/g, word => word === "color" ? "colour" : "colours")
    .replace(/\bbehaviors?\b/g, word => word === "behavior" ? "behaviour" : "behaviours")
    .replace(/\bcenters?\b/g, word => word === "center" ? "centre" : "centres")
    .replace(/\bpractise\b/g, "practice");
}

function missionKeywords(context: string): string[] {
  return Array.from(
    new Set(
      normalizeProofTerms(context)
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length >= 4 && !stopWords.has(word))
    )
  );
}

export function reviewProof(input: {
  evidenceType?: "media" | "text";
  asset?: ProofAssetDetails | null;
  reflection: string;
  proofDescription: string;
  missionContext: string;
  matchesMission: boolean;
  ownsWork: boolean;
}): ProofReview {
  const reflection = reflectionQuality(input.reflection);
  const descriptionWords = input.proofDescription.trim().split(/\s+/).filter(Boolean);
  const keywords = missionKeywords(input.missionContext);
  const description = normalizeProofTerms(input.proofDescription);
  const matchedKeywords = keywords.filter((keyword) => description.includes(keyword));
  const asset = input.asset;
  const assetRestriction = asset ? validateProofAsset(asset) : null;
  const usableAsset = !!asset?.uri && assetRestriction?.allowed === true && (
    asset.type === "video"
      ? (asset.duration == null || (asset.duration >= 2000 && asset.duration <= 60000))
      : (asset.width == null || asset.width >= 200) && (asset.height == null || asset.height >= 200)
  );
  const meaningfulFile = asset?.fileSize == null || asset.fileSize >= 10_000;
  const contextMatch = descriptionWords.length >= 8 && (
    matchedKeywords.length > 0 || keywords.length === 0
  );

  const checks: ProofReview["checks"] = [
    {
      id: "attachment",
      label: input.evidenceType === "text" ? "Specific written result" : "Usable attachment",
      passed: input.evidenceType === "text" ? contextMatch && descriptionWords.length >= 12 : usableAsset && meaningfulFile,
      detail: input.evidenceType === "text"
        ? "Record what you did and an observable result in at least 12 words. A photo is optional."
        : asset?.type === "video"
        ? assetRestriction?.allowed === false ? assetRestriction.reason : "Video must be usable and no longer than 60 seconds."
        : assetRestriction?.allowed === false ? assetRestriction.reason : "Photo or screenshot must be large enough to review.",
    },
    {
      id: "reflection",
      label: "2–3 sentence reflection",
      passed: reflection.passed,
      detail: reflection.message,
    },
    {
      id: "match",
      label: "Mission description and your confirmation",
      passed: contextMatch && input.matchesMission,
      detail: contextMatch
        ? "Your summary names this mission; the work itself is self-reported."
        : "Use at least 8 words and name something specific from this mission.",
    },
    {
      id: "ownership",
      label: "Original or permitted work",
      passed: input.ownsWork,
      detail: "Only submit work you created or have permission to use.",
    },
  ];

  return {
    passed: checks.every((check) => check.passed),
    checkedAt: new Date().toISOString(),
    checks,
  };
}
