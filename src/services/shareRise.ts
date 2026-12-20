export const RIZE_APP_STORE_URL = "https://apps.apple.com/ca/app/rize-daily-skill-missions/id6817547191";
const DEFAULT_PUBLIC_RISE_URL = RIZE_APP_STORE_URL;

function validPublicRiseUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

export const RISE_PUBLIC_URL = validPublicRiseUrl(process.env.EXPO_PUBLIC_SHARE_URL) || DEFAULT_PUBLIC_RISE_URL;

export function buildRiseInviteMessage(url = RISE_PUBLIC_URL): string {
  return `Try Rize on iPhone: choose a goal and start a short practice mission. Free to download; a Rize account is required. ${url}`;
}

/** An explicit share preview only: no goal, account ID, proof, notes or measurements. */
export function buildPracticeShareMessage(completed: number): string {
  const count = Number.isFinite(completed) ? Math.max(0, Math.min(9999, Math.floor(completed))) : 0;
  return `I recorded ${count} completed practice ${count === 1 ? "mission" : "missions"} in Rize. This is self-reported practice, not a skill certification.\nTry Rize for iPhone: ${RIZE_APP_STORE_URL}\nFree to download; a Rize account is required.`;
}
