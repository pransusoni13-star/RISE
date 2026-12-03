export const TOUR_ACTION = { label: "Tour", route: "/tour", accessibilityLabel: "Open the RISE tour" } as const;

export const APP_HEADER_ACTIONS = [
  TOUR_ACTION,
  { label: "Plan", route: "/plan", accessibilityLabel: "Open and change my RISE plan" },
  { label: "Settings", route: "/settings", accessibilityLabel: "Open RISE settings" },
] as const;

