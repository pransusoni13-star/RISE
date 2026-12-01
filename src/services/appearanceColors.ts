import type { RiseAppearanceMode, RiseTheme } from "./appearance";

export const themes: Record<RiseAppearanceMode, RiseTheme> = {
  dark: {
    mode: "dark",
    background: "#090B0A",
    surface: "#111412",
    surfaceStrong: "#1B211E",
    border: "#303A34",
    controlBorder: "#6B7B70",
    text: "#F8FBF9",
    muted: "#A1ADA6",
    accent: "#7AF5B8",
    accentInk: "#07110B",
    blueSurface: "#171C19",
    blueBorder: "#39483F",
  },
  light: {
    mode: "light",
    background: "#F7F8F7",
    surface: "#FFFFFF",
    surfaceStrong: "#EDF2EF",
    border: "#D7DED8",
    controlBorder: "#718174",
    text: "#101511",
    muted: "#626E66",
    accent: "#167D45",
    accentInk: "#FFFFFF",
    blueSurface: "#EEF6F0",
    blueBorder: "#A7C8B2",
  },
};
