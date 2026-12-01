import React from "react";
import { Image } from "expo-image";
export function AnimatedIcon() { return <Image accessible accessibilityLabel="Expo logo" source={require("@/assets/images/expo-logo.png")} style={{ width: 64, height: 64 }} />; }
