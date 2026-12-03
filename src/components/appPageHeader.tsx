import { router, usePathname } from "expo-router";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRiseAppearance } from "../services/appearance";
import { APP_HEADER_ACTIONS, TOUR_ACTION } from "../services/appNavigation";

export function AppPageHeader({ minimal = false }: { minimal?: boolean }) {
  const { theme } = useRiseAppearance();
  const pathname = usePathname();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 350 || fontScale > 1.3;
  if (minimal) return <SafeAreaView edges={["top"]} style={{ backgroundColor: theme.background }}>
    <View style={[styles.header, { minHeight: 44, justifyContent: "flex-end" }]}>
      <HeaderButton {...TOUR_ACTION} active={false} />
    </View>
  </SafeAreaView>;
  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.safeArea,
        { backgroundColor: theme.background, borderBottomColor: theme.border },
      ]}
    >
      <View
        style={[
          styles.header,
          stacked && {
            flexDirection: "column",
            alignItems: "flex-start",
            paddingVertical: 6,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to today's RISE mission"
          hitSlop={8}
          onPress={() => router.replace("/(tabs)/today" as never)}
          style={({ pressed }) => [
            styles.logoButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.logo, { color: theme.accent }]}>RISE</Text>
        </Pressable>
        <View
          style={[
            styles.actions,
            stacked && {
              flex: 0,
              flexWrap: "wrap",
              justifyContent: "flex-start",
              width: "100%",
            },
          ]}
          accessibilityLabel="RISE shortcuts"
        >
          {APP_HEADER_ACTIONS.map((action) => (
            <HeaderButton
              key={action.route}
              {...action}
              active={pathname === action.route}
            />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function HeaderButton({
  label,
  route,
  accessibilityLabel,
  active,
}: {
  label: string;
  route: string;
  accessibilityLabel: string;
  active: boolean;
}) {
  const { theme } = useRiseAppearance();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      hitSlop={6}
      onPress={() => {
        if (!active) {
          if (route === TOUR_ACTION.route) router.push(route as never);
          else router.navigate(route as never);
        }
      }}
      style={({ pressed }) => [
        styles.button,
        active && {
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          { color: active ? theme.text : theme.muted },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { borderBottomWidth: StyleSheet.hairlineWidth },
  header: {
    width: "100%",
    maxWidth: 760,
    minHeight: 52,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 18,
  },
  logoButton: { minHeight: 44, justifyContent: "center" },
  logo: { fontSize: 16, fontWeight: "900", letterSpacing: 3.5 },
  actions: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 4,
  },
  button: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent",
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 12, fontWeight: "600" },
  pressed: { opacity: 0.72 },
});
