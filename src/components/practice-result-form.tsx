import React, { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useRiseAppearance } from "../services/appearance";
import { saveMissionMeasurement } from "../services/missionCompletion";
import type { MissionRecord } from "../services/missionRepository";
import { RiseButton } from "./rise-ui";

export function PracticeResultForm({
  record,
  onSaved,
}: {
  record: MissionRecord;
  onSaved: (record: MissionRecord) => void;
}) {
  const { theme } = useRiseAppearance();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(
    record.measurement ? String(record.measurement.value) : "",
  );
  const [unit, setUnit] = useState(record.measurement?.unit || "");
  const [direction, setDirection] = useState<"higher" | "lower">(
    record.measurement?.direction || "higher",
  );
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const lock = useRef(false);
  const save = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      onSaved(
        await saveMissionMeasurement(record.missionId, value, unit, direction),
      );
      setMessage("Result saved on this device. Compare it in Progress.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Your result could not be saved. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const inputStyle = {
    color: theme.text,
    backgroundColor: theme.surface,
    borderColor: theme.controlBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 50,
  };
  return (
    <View style={{ width: "100%", marginTop: 20, gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ minHeight: 48, justifyContent: "center" }}
      >
        <Text style={{ color: theme.accent, fontSize: 15, fontWeight: "700" }}>
          {open
            ? "Hide result tracking −"
            : record.measurement
              ? `Saved: ${record.measurement.value} ${record.measurement.unit} · Edit +`
              : "Track a result (optional) +"}
        </Text>
      </Pressable>
      {open ? (
        <>
          <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 22 }}>
            Use the same measure and conditions next time. These are your
            observations, not a verified skill score.
          </Text>
          <Text style={{ color: theme.text, fontSize: 14 }}>
            What did you measure?
          </Text>
          <TextInput
            accessibilityLabel="What I measured"
            value={unit}
            onChangeText={setUnit}
            maxLength={60}
            editable={!busy}
            placeholder="For example: clean launches, mistakes"
            placeholderTextColor={theme.muted}
            style={inputStyle}
          />
          <Text style={{ color: theme.text, fontSize: 14 }}>Your result</Text>
          <TextInput
            accessibilityLabel="My numeric result"
            value={value}
            onChangeText={setValue}
            maxLength={24}
            editable={!busy}
            keyboardType="numbers-and-punctuation"
            placeholder="For example: 3"
            placeholderTextColor={theme.muted}
            style={inputStyle}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {(["higher", "lower"] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: direction === option,
                  disabled: busy,
                }}
                disabled={busy}
                onPress={() => setDirection(option)}
                style={{
                  minHeight: 48,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor:
                    direction === option ? theme.accent : theme.controlBorder,
                }}
              >
                <Text style={{ color: theme.text, fontSize: 14 }}>
                  {direction === option ? "✓ " : ""}
                  {option === "higher" ? "Higher is better" : "Lower is better"}
                </Text>
              </Pressable>
            ))}
          </View>
          <RiseButton
            label={busy ? "Saving result…" : "Save my result"}
            disabled={busy}
            onPress={() => void save()}
          />
          {message ? (
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: theme.text, fontSize: 14, lineHeight: 22 }}
            >
              {message}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
