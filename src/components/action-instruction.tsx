import React, { useState } from "react";
import { Pressable, Text, View, type TextStyle } from "react-native";
import { useRiseAppearance } from "../services/appearance";

export function ActionInstruction({
  text,
  style,
}: {
  text: string;
  style: TextStyle;
}) {
  const { theme } = useRiseAppearance();
  const [expanded, setExpanded] = useState(false);
  const direct = text.replace(
    /^Set a \d+-minute limit\. Do only one small attempt from this task: /,
    "",
  );
  const first = direct.split(/(?<=[.!?])\s+/)[0];
  const canCondense =
    first.length >= 35 && first.length <= 220 && first !== text;
  return (
    <View>
      <Text style={style}>{expanded || !canCondense ? text : first}</Text>
      {canCondense ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          style={{ minHeight: 48, justifyContent: "center", marginTop: 8 }}
        >
          <Text style={{ color: theme.accent, fontSize: 14 }}>
            {expanded ? "Show the short version −" : "More guidance +"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
