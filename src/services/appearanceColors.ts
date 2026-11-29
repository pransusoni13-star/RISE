import type { RiseAppearanceMode, RiseTheme } from "./appearance";

export const themes: Record<RiseAppearanceMode, RiseTheme> = {
  dark: {
    mode: "dark",
    background: "#090909",
    surface: "#121212",
    surfaceStrong: "#1B1E1C",
    border: "#303531",
    controlBorder: "#6B7B70",
    text: "#F8FBF9",
    muted: "#A1ADA6",
    accent: "#56E28A",
    accentInk: "#07110B",
    blueSurface: "#101A15",
    blueBorder: "#315840",
  },
  light: {
    mode: "light",
    background: "#F7F8F4",
    surface: "#FFFFFF",
    surfaceStrong: "#EAF5ED",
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
