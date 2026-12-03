export const APP_LOCALE = "en-CA";
/** Date-only values represent local calendar days, not midnight UTC. */
export function formatCanadianDate(value: string | number | Date): string {
  let date: Date;
  const calendar = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (calendar) {
    const [year, month, day] = calendar.slice(1).map(Number);
    date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "Date unavailable";
  } else date = new Date(value instanceof Date ? value.getTime() : value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(APP_LOCALE, { year: "numeric", month: "short", day: "numeric" }).format(date) : "Date unavailable";
}

/** Localise app-authored prose at display time, keeping saved keys/answers stable.
 * Inline code remains verbatim. Do not use this to rewrite stored user input.
 */
export function formatCanadianCopy(value: string | null | undefined): string {
  if (!value) return "";
  if (value === "Google Safety Center") return value;
  return value.split(/(`[^`]*`)/g).map(part => part.startsWith("`") ? part : part
    .replace(/\bcolors\b/g, "colours").replace(/\bcolor\b(?!\s*:)/g, "colour")
    .replace(/\bColors\b/g, "Colours").replace(/\bColor\b(?!\s*:)/g, "Colour")
    .replace(/\bbehaviors\b/g, "behaviours").replace(/\bbehavior\b/g, "behaviour")
    .replace(/\bBehavior\b/g, "Behaviour").replace(/\bCentering\b/g, "Centring").replace(/\bCenter\b/g, "Centre")
    .replace(/(^|[.!?]\s+)Practice (?!day|result|projects?|steps?|log|time|focus|round|sessions?|questions?)/g, "$1Practise ")
  ).join("");
}
