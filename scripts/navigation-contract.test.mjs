import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_HEADER_ACTIONS } from "../src/services/appNavigation.ts";
import { TOUR_STEPS } from "../src/services/tourGuide.ts";
import {themes} from "../src/services/appearanceColors.ts";

const appRoot = join(process.cwd(), "src", "app");

test("shared text, primary actions and control outlines retain their contrast in both themes",()=>{
  const luminance=hex=>{
    const values=hex.match(/[0-9a-f]{2}/gi).map(value=>parseInt(value,16)/255).map(value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4);
    return values[0]*0.2126+values[1]*0.7152+values[2]*0.0722;
  };
  const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
  const focusColor = readFileSync(join(process.cwd(), "src", "global.css"), "utf8").match(/outline:\s*3px solid (#[a-f0-9]{6})/i)?.[1];
  assert.ok(focusColor, "Keyboard focus indicator must remain visible");
  for(const theme of Object.values(themes)) {
    for(const background of [theme.background,theme.surface,theme.surfaceStrong]) {
      for(const text of [theme.text,theme.muted,theme.accent])assert.ok(contrast(text,background)>=4.5,`${theme.mode}: text contrast`);
      assert.ok(contrast(focusColor,background)>=3,`${theme.mode}: keyboard focus contrast`);
      assert.ok(contrast(theme.controlBorder,background)>=3,`${theme.mode}: control outline`);
    }
    assert.ok(contrast(theme.accentInk,theme.accent)>=4.5,`${theme.mode}: primary action text`);
  }
});

function routeFile(route) {
  const clean = route.replace(/^\//, "");
  return join(appRoot, `${clean}.tsx`);
}

test("every persistent header button points to a real screen", () => {
  assert.deepEqual(APP_HEADER_ACTIONS.map((action) => action.label), ["Tour", "Plan", "Settings"]);
  for (const action of APP_HEADER_ACTIONS) {
    assert.equal(existsSync(routeFile(action.route)), true, `${action.label} route is missing: ${action.route}`);
  }
});

test("member navigation is described as Settings, never Menu", () => {
  const tourSource = readFileSync(join(process.cwd(), "src", "components", "tour-slides.tsx"), "utf8");
  assert.match(tourSource, /Replay from the Tour button or Settings\./);
  assert.doesNotMatch(tourSource, /always in Menu/i);
});

test("the tour explains the complete RISE loop in five concise steps", () => {
  assert.equal(TOUR_STEPS.length, 5);
  assert.deepEqual(
    TOUR_STEPS.map((step) => step.destination),
    ["Today tab", "Learn tab", "Your current task", "Progress tab", "Settings screen"],
  );
  for (const step of TOUR_STEPS) {
    assert.ok(step.description.length < 90, `${step.title} is too wordy`);
    assert.equal(step.previewRows.length, 3);
    assert.equal(existsSync(routeFile(step.destinationRoute)), true, `Tour destination is missing: ${step.destinationRoute}`);
  }
});

test("the plan keeps future missions locked behind time and completion", () => {
  const planSource = readFileSync(join(appRoot, "plan.tsx"), "utf8");
  assert.match(planSource, /isMissionAvailable\(mission\.day/);
  assert.match(planSource, /disabled=\{!available\}/);
  assert.match(planSource, /Finish today before tomorrow opens\./);
  assert.match(planSource, /Your one mission for today/);
});

test("finishing the cycle leads to the gated cycle quiz", () => {
  const planSource = readFileSync(join(appRoot, "plan.tsx"), "utf8");
  const todaySource = readFileSync(join(appRoot, "(tabs)", "today.tsx"), "utf8");
  for (const source of [planSource, todaySource]) {
    assert.match(source, /cycleComplete/);
    assert.match(source, /cycleGate: "1"/);
  }
});


test('static tour help remains outside the private-route gate and the header stays available',()=>{
 const root=readFileSync(join(appRoot,'_layout.tsx'),'utf8');
 const start=root.indexOf('<Stack.Protected');const tour=root.indexOf('<Stack.Screen name="tour"');
 assert.ok(tour>=0&&tour<start,'Signed-out people must be able to open static help');
 assert.match(root,/pathname !== "\/tour" \? <AppPageHeader/);
 assert.match(root,/<SafeAreaProvider style=\{\{ flex: 1 \}\}>/);
});
