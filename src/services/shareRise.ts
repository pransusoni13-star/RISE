const DEFAULT_PUBLIC_RISE_URL = "https://rise-daily-skill-missions.vercel.app/challenge";

function validPublicRiseUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export const RISE_PUBLIC_URL = validPublicRiseUrl(process.env.EXPO_PUBLIC_SHARE_URL) || DEFAULT_PUBLIC_RISE_URL;

export function buildRiseInviteMessage(url = RISE_PUBLIC_URL): string {
  return `Try RISE free: start a useful practice session or the seven-day study challenge. The public iPhone beta requires TestFlight. ${url}`;
}

/** An explicit share preview only: no goal, account ID, proof, notes or measurements. */
export function buildPracticeShareMessage(completed: number): string {
  const count = Number.isFinite(completed) ? Math.max(0, Math.min(9999, Math.floor(completed))) : 0;
  return `I recorded ${count} completed practice ${count === 1 ? "mission" : "missions"} in Rize. This is self-reported practice, not a skill certification.\nTry one useful attempt: https://rise-daily-skill-missions.vercel.app/challenge`;
}
