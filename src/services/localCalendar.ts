export function localCalendarKey(date = new Date()): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function millisecondsUntilNextLocalDay(now = new Date()): number {
  if (!Number.isFinite(now.getTime()))
    throw new Error("The current date could not be read.");
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return Math.max(1, tomorrow.getTime() - now.getTime() + 50);
}
