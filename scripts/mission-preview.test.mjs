import test from 'node:test';
import assert from 'node:assert/strict';
import { missionPreview } from '../src/services/missionPreview.ts';
import { createSevenDayPlan } from '../src/services/missionPlanner.ts';
const quickProfile = (goal) => ({selectedGoals:[goal],customGoal:goal,weeklySkill:goal==='music'?'Technique':'Programming',focusSkills:[goal==='music'?'Technique':'Programming'],availableTime:'5 minutes',lastBlocker:'time',skillStartDate:'2026-12-15T12:00:00Z',planIdentityVersion:2,goalLibraryVersion:2,dailyFlowVersion:1});

test('the five-minute Today preview names the actual action instead of only the timer', () => {
  for (const goal of ['student', 'software-engineer', 'music', 'fitness', 'photography']) {
    const profile = quickProfile(goal);
    const mission = createSevenDayPlan(profile)[0];
    const preview = missionPreview(mission);
    assert.ok(preview.length > 20);
    assert.doesNotMatch(preview, /^Set a \d+-minute limit/);
    assert.ok(mission.steps[1].includes(preview));
  }
});

test('guided music copy and proof are concrete while existing saved mission identities stay stable', () => {
  const profile = quickProfile('music');
  const missions = createSevenDayPlan(profile);
  assert.equal(missions[0].title, 'Play one short phrase');
  assert.match(missions[0].proof, /photo, screenshot or short video/);
  assert.doesNotMatch(missions[0].proof, /optional/);
  assert.equal(missions[0].id, createSevenDayPlan({...profile,lastBlocker:undefined})[0].id);
  assert.equal(missions[0].steps.length, 4);
  assert.match(missionPreview(missions[0]), /passage or rhythm/);
});

test('older two-step missions retain their original preview and optional evidence', () => {
  const mission = createSevenDayPlan({selectedGoals:['music'],customGoal:'Music',focusSkills:['Technique'],weeklySkill:'Technique',skillStartDate:'2026-12-15T12:00:00Z'})[0];
  assert.match(mission.proof, /optional/);
  assert.ok(missionPreview(mission));
  assert.equal(mission.rhythmDay, undefined);
  assert.equal(mission.steps.length, 2);
});

test('every guided music preview starts a distinct exercise with no instrument or web requirement', () => {
  for (const lastBlocker of ['time', 'tools', undefined]) {
    const plan = createSevenDayPlan({...quickProfile('music'), lastBlocker});
    assert.equal(new Set(plan.map(missionPreview)).size, 7);
    assert.ok(plan.every(m => m.duration === 5 && m.steps.length === 4));
    assert.ok(plan.every(m => m.steps[1] === missionPreview(m) && missionPreview(m).length <= 90));
    assert.ok(plan.every(m => !/linked guide|missing tool/.test(m.steps.join(' '))));
    assert.match(plan[1].steps[1], /rest on three/);
    assert.match(plan[6].steps[2], /first note/);
  }
});
