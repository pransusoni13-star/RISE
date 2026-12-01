export function readDraftList(raw: string): string[] {
  try { const value: unknown = JSON.parse(raw); return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.length <= 300))].slice(0, 64) : []; } catch { return []; }
}
