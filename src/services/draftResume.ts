import { formDrafts } from "./formDrafts";
import { createSevenDayPlan, type RiseProfile } from "./missionPlanner";
import { missionRepository } from "./missionRepository";
export async function draftResumeRoute(profile: RiseProfile | null) {
  const route = await formDrafts.latestResume();
  if (!route) return null;
  if (route.pathname === "/quick-start" || route.pathname === "/goals") return route;
  if (!profile) return null;
  if (route.pathname === "/proof" || route.pathname === "/quiz") {
    const id = route.params?.missionId || route.params?.dailyMissionId;
    const mission = createSevenDayPlan(profile).find(item => item.id === id);
    if (!mission || (await missionRepository.get(mission.id)).status === "completed") return null;
    return route;
  }
  if (route.pathname === "/project" && route.params?.goals) {
    try { const goals = JSON.parse(route.params.goals); if (!Array.isArray(goals) || !goals.some(goal => profile.selectedGoals.includes(goal))) return null; } catch { return null; }
  }
  return route;
}
