import React from "react";
import { Alert, Linking } from "react-native";
import { PolicyPage } from "../components/policy-page";
import { RiseButton } from "../components/rise-ui";
import { SUPPORT_MAILTO } from "../constants/support";

export default function AccessibilityScreen() {
  return <PolicyPage title="Accessibility & support" intro="RISE aims to make daily learning usable with different abilities and devices. This is a description of available controls and testing limits, not a certification of full WCAG conformance." sections={[
    { title: "Text, appearance and navigation", text: "Use your device text-size controls and choose Light or Dark appearance in RISE Settings. Pages can scroll when text grows. Website controls have a visible keyboard focus indicator; reduced-motion browser preferences reduce interface animation. Account fields support autofill and Next/Go keyboard actions." },
    { title: "Learning and evidence", text: "Mission instructions and lessons are available as text. You can choose a photo or screenshot instead of recording a video; showing your face or speaking is not required. External courses and videos have their own accessibility features, so use a text guide when a video is unsuitable." },
    { title: "Report a barrier", text: "Email support with the screen name, device and operating-system version, the assistive technology or text-size setting you use, and what prevented you from continuing. Ask for help with an alternative way to access the information. Do not include passwords, verification codes or private mission evidence." },
    { title: "Testing still needed", text: "Automated checks cover shared theme contrast and selected navigation and form behaviour. Complete iPhone VoiceOver, large-text, external-keyboard and end-to-end usability testing remains necessary. External learning sites and every possible device configuration have not been verified." },
  ]}><RiseButton label="Contact accessibility support" onPress={() => { void Linking.openURL(SUPPORT_MAILTO).catch(() => Alert.alert("Email app unavailable", "Contact rise.app13@gmail.com from your email service.")); }} /></PolicyPage>;
}
