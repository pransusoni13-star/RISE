import { getRecommendedSkills, type RiseProfile } from "./missionPlanner";

export const QUICK_START_GOALS = [
  {
    id: "study",
    label: "Study better",
    detail: "Remember what you learn",
    goal: "student",
    title: "Study with more focus",
    mark: "Aa",
  },
  {
    id: "coding",
    label: "Learn to code",
    detail: "Practise a coding skill",
    goal: "software-engineer",
    title: "Learn to build software",
    mark: "</>",
  },
  {
    id: "music",
    label: "Make music",
    detail: "A little practice, often",
    goal: "music",
    title: "Improve my music skills",
    mark: "♪",
  },
  {
    id: "fitness",
    label: "Move more",
    detail: "Comfortable, gentle practice",
    goal: "fitness",
    title: "Build a comfortable movement habit",
    mark: "↗",
  },
  {
    id: "creative",
    label: "Take photos",
    detail: "Try a photography exercise",
    goal: "photography",
    title: "Improve my photography",
    mark: "◈",
  },
  {
    id: "custom",
    label: "My own goal",
    detail: "Tell us in your own words",
    goal: "custom-life",
    title: "",
    mark: "+",
  },
] as const;

/** Shared by the setup form and the save path, including restored drafts. */
export function quickStartIssue(id: string, minutes: number, custom = "", action = "", measure = "") {
  if (!QUICK_START_GOALS.some(option => option.id === id)) return "Choose a goal";
  if (![5, 10, 20].includes(minutes)) return "Choose a time";
  if (id !== "custom") return "";
  const name = custom.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 200) return "Use 3–200 characters for your goal";
  const length = action.trim().length;
  if (length > 0 && (length < 5 || length > 200)) return "Use 5–200 characters for your action or leave it blank";
  if (measure.trim().length > 100) return "Shorten your measure to 100 characters";
  return "";
}

export function quickStartProfile(
  id: string,
  minutes: number,
  customGoal = "",
  now = new Date().toISOString(),
  details: {
    action?: string;
    measure?: string;
    experienced?: boolean;
    noTools?: boolean;
  } = {},
): Partial<RiseProfile> {
  const choice = QUICK_START_GOALS.find((option) => option.id === id);
  const issue = quickStartIssue(id, minutes, customGoal, details.action, details.measure);
  if (!choice || issue) throw new Error(issue || "Choose a goal");
  const goal = id === "custom" ? customGoal.trim().replace(/\s+/g, " ") : choice.title;
  if (!Number.isFinite(Date.parse(now))) throw new Error("The start date could not be read.");
  const action = id === "custom" ? details.action?.trim() : undefined;
  const measure = id === "custom" ? details.measure?.trim() : undefined;
  const skills =
    id === "coding" ? ["Programming"] : getRecommendedSkills(choice.goal, goal);
  return {
    selectedGoals: [choice.goal],
    customGoal: goal,
    weeklySkill: skills[0],
    focusSkills: skills.slice(0, 1),
    availableTime: `${minutes} minutes`,
    commitment: "Every 7 days",
    experience: details.experienced
      ? "Already practising"
      : "Complete beginner",
    practiceAction: action || undefined,
    practiceMeasure: measure || undefined,
    skillStartDate: now,
    planIdentityVersion: 2,
    practiceCycle: 1,
    roadmapStage: 1,
    goalLibraryVersion: 2,
    dailyFlowVersion: 1,
    practiceMode: undefined,
    practiceReason: undefined,
    lastDifficultyFeedback: undefined,
    lastMissionUseful: undefined,
    lastBlocker: details.noTools ? "tools" : minutes === 5 ? "time" : undefined,
  };
}
