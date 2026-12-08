export const CROSSINDIE_PRIVACY_URL = "https://crossindie.com/privacy";
export const CROSSINDIE_API_ORIGIN = "https://api.crossindie.com";

/** Public publisher ID, not an account credential. No default, sample or test traffic. */
export function promotionAppId(enabled: string | undefined, id: string | undefined): string | null {
  if (enabled !== "true" || !id || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(id) || /^(?:preview|test|sample|demo|your_|replace_|example)/i.test(id)) return null;
  return id;
}
export const configuredPromotionAppId = promotionAppId(process.env.EXPO_PUBLIC_CROSS_PROMOTION_ENABLED, process.env.EXPO_PUBLIC_CROSSINDIE_APP_ID);

/** Only iPhone store destinations and provider-hosted creative can reach our slot. */
export function acceptablePromotion(ad: { target_url?: string; banner_image_url?: string; name?: string; description?: string }): boolean {
  try {
    if (!ad.name?.trim() || ad.name.length > 120 || (ad.description?.length || 0) > 2000 || !ad.target_url || ad.target_url.length > 2048) return false;
    const target = new URL(ad.target_url);
    if (target.protocol !== "https:" || target.hostname !== "apps.apple.com" || target.port || target.username || target.password || !/\/id\d+(?:\/|$)/.test(target.pathname)) return false;
    if (ad.banner_image_url) {
      if (ad.banner_image_url.length > 2048) return false;
      const image = new URL(ad.banner_image_url, CROSSINDIE_API_ORIGIN);
      if (image.protocol !== "https:" || image.origin !== CROSSINDIE_API_ORIGIN || !image.pathname.startsWith("/media/")) return false;
    }
    return true;
  } catch { return false; }
}
