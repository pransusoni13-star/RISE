export function setupDestination(saved: boolean, consent: boolean, toured: boolean) {
  if (!consent) return { pathname: "/onboarding", params: { next: saved ? "today" : "quick-start", reacknowledge: "1" } };
  if (!saved) return "/quick-start";
  if (!toured) return { pathname: "/tour", params: { required: "1" } };
  return "/(tabs)/today";
}

/** Learn on the first start; saved practice and completed work reopen directly. */
export function missionStartRoute(status: string | undefined): "/(tabs)/learn" | "/action" {
  return !status || status === "not_started" ? "/(tabs)/learn" : "/action";
}
