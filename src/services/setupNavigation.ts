export function setupDestination(saved: boolean, consent: boolean, toured: boolean) {
  if (!consent) return { pathname: "/onboarding", params: { next: saved ? "today" : "quick-start", reacknowledge: "1" } };
  if (!saved) return "/quick-start";
  if (!toured) return { pathname: "/tour", params: { required: "1" } };
  return "/(tabs)/today";
}
