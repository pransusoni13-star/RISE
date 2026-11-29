export type PracticeMeasurement = {
  value: number;
  unit: string;
  direction: "higher" | "lower";
  contextKey: string;
  recordedAt: string;
};

export function practiceContextKey(goal: string, focus: string, domain = "", libraryVersion = 1): string {
  return JSON.stringify([
    libraryVersion,
    domain.trim().normalize("NFKC").toLowerCase(),
    goal.trim().normalize("NFKC").toLowerCase(),
    focus.trim().normalize("NFKC").toLowerCase(),
  ]);
}

export function isPracticeMeasurement(
  value: unknown,
): value is PracticeMeasurement {
  if (!value || typeof value !== "object") return false;
  const item = value as PracticeMeasurement;
  return (
    Number.isFinite(item.value) &&
    Math.abs(item.value) <= 1e9 &&
    typeof item.unit === "string" &&
    item.unit.trim().length > 0 &&
    item.unit.length <= 60 &&
    ["higher", "lower"].includes(item.direction) &&
    typeof item.contextKey === "string" &&
    item.contextKey.length <= 2000 &&
    typeof item.recordedAt === "string" &&
    Number.isFinite(Date.parse(item.recordedAt))
  );
}

export function measurementInput(
  value: string,
  unit: string,
  direction: "higher" | "lower",
) {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text))
    throw new Error("Enter a number, such as 3 or 3.5.");
  const parsed = Number(text.replace(",", "."));
  const label = unit.trim().replace(/\s+/g, " ");
  if (
    !Number.isFinite(parsed) ||
    Math.abs(parsed) > 1e9 ||
    !label ||
    label.length > 60 ||
    !["higher", "lower"].includes(direction)
  )
    throw new Error(
      "Add a short measure, such as clean launches or mistakes, and a number within one billion.",
    );
  return { value: parsed, unit: label, direction };
}

/** Compare like with like; completion and XP are not evidence of mastery. */
export function summarizeMeasurements(
  records: { measurement?: PracticeMeasurement }[],
  contextKey?: string,
) {
  const values = records
    .map((record) => record.measurement)
    .filter(isPracticeMeasurement)
    .filter((item) => !contextKey || item.contextKey === contextKey)
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  const latest = values[values.length - 1];
  if (!latest) return null;
  const comparable = values.filter(
    (item) =>
      item.contextKey === latest.contextKey &&
      item.direction === latest.direction &&
      item.unit.normalize("NFKC").toLowerCase() ===
        latest.unit.normalize("NFKC").toLowerCase(),
  );
  const baseline = comparable[0];
  const change = latest.value - baseline.value;
  const previous=comparable.length>1 ? comparable[comparable.length-2] : null;
  return {
    baseline,
    latest,
    count: comparable.length,
    change,
    previous,
    recentValues: comparable.slice(-3).map(item => item.value),
    recentChange:previous ? latest.value-previous.value : null,
    improved:
      comparable.length < 2
        ? null
        : latest.direction === "higher"
          ? change > 0
          : change < 0,
  };
}
