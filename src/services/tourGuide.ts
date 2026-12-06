export type TourStep = {
  eyebrow: string;
  title: string;
  description: string;
  previewTitle: string;
  previewRows: string[];
  destination: string;
  destinationRoute: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    eyebrow: "STEP 1 · TODAY",
    title: "Do one mission today.",
    description: "Find today’s skill, mission and time. Completed tasks stay visible.",
    previewTitle: "START YOUR DAILY LOOP",
    previewRows: ["Open Today", "Start the mission", "Follow the next action"],
    destination: "Today tab",
    destinationRoute: "/(tabs)/today",
  },
  {
    eyebrow: "STEP 2 · LEARN",
    title: "Learn only what helps.",
    description: "See an example, predict, then practise. Use hints or revisit an earlier idea.",
    previewTitle: "BUILD THE SKILL",
    previewRows: ["Try an example and get explained feedback", "Use hints or revisit an earlier idea", "Open courses, videos and practice projects"],
    destination: "Learn tab",
    destinationRoute: "/(tabs)/learn",
  },
  {
    eyebrow: "STEP 3 · PROVE",
    title: "Do a little. Save your win.",
    description: "Follow the practice steps. Save a summary and photo or video, then pass the daily quiz.",
    previewTitle: "COMPLETE THE MISSION",
    previewRows: ["Complete the practice steps", "Save your summary and a photo or video", "Pass the quiz to complete the mission"],
    destination: "Your current task",
    destinationRoute: "/(tabs)/today",
  },
  {
    eyebrow: "STEP 4 · PROGRESS",
    title: "Your work stays here.",
    description: "Keep your completed work, practice milestones and earned badges together.",
    previewTitle: "KNOW WHAT CHANGED",
    previewRows: ["See saved missions and practice milestones", "Find earned badges in your collection", "Return tomorrow for the next mission"],
    destination: "Progress tab",
    destinationRoute: "/(tabs)/progress",
  },
  {
    eyebrow: "STEP 5 · YOUR RISE",
    title: "Make RISE fit you.",
    description: "Plan changes your goal. Settings has reminders and this tour.",
    previewTitle: "STAY IN CONTROL",
    previewRows: ["Change your plan", "Set reminders and appearance", "Replay the tour or send feedback"],
    destination: "Settings screen",
    destinationRoute: "/settings",
  },
];

