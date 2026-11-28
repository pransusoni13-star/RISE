import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {localCalendarKey,millisecondsUntilNextLocalDay} from "../src/services/localCalendar.ts";
import { daysUntilMission, getAvailableMissionDay, getUnlockedDay, isMissionAvailable } from "../src/services/dayUnlock.ts";

test("only day one is available on the plan start date", () => {
  assert.equal(getUnlockedDay("2026-10-06T22:00:00Z", 7, new Date("2026-10-06T23:00:00Z")), 1);
});

test("one new mission unlocks on each local calendar day", () => {
  assert.equal(getUnlockedDay("2026-10-01T12:00:00Z", 7, new Date("2026-10-04T09:00:00Z")), 4);
  assert.equal(daysUntilMission(6, 4), 2);
});

test("unlocked day never exceeds the cycle length", () => {
  assert.equal(getUnlockedDay("2026-01-01T00:00:00Z", 7, new Date("2026-10-06T00:00:00Z")), 7);
});

test("tomorrow does not unlock until the earlier mission is complete", () => {
  const now = new Date("2026-10-04T09:00:00Z");
  assert.equal(getAvailableMissionDay("2026-10-01T12:00:00Z", 7, [], now), 1);
  assert.equal(getAvailableMissionDay("2026-10-01T12:00:00Z", 7, [1], now), 2);
  assert.equal(getAvailableMissionDay("2026-10-01T12:00:00Z", 7, [1, 2], now), 3);
});

test("finishing today never opens tomorrow early", () => {
  const now = new Date("2026-10-01T20:00:00Z");
  assert.equal(getAvailableMissionDay("2026-10-01T08:00:00Z", 7, [1], now), 1);
  assert.equal(isMissionAvailable(2, "2026-10-01T08:00:00Z", 7, [1], now), false);
});

test("Toronto daily unlocks count calendar days across both daylight-saving changes", () => {
  const moduleUrl = new URL("../src/services/dayUnlock.ts", import.meta.url).href;
  const result = execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", `
    import {getUnlockedDay} from ${JSON.stringify(moduleUrl)};
    console.log(JSON.stringify([
      getUnlockedDay("2026-03-08T12:00:00-04:00",7,new Date("2026-03-09T09:00:00-04:00")),
      getUnlockedDay("2026-11-01T12:00:00-05:00",7,new Date("2026-11-02T09:00:00-05:00"))
    ]));
  `], {env: {...process.env, TZ:"America/Toronto"},encoding:"utf8"});
  assert.deepEqual(JSON.parse(result.trim()),[2,2]);
});

test("daily refresh waits for the next local midnight across clock changes",()=>{
  const moduleUrl=new URL('../src/services/localCalendar.ts',import.meta.url).href;
  const script=`import {millisecondsUntilNextLocalDay} from ${JSON.stringify(moduleUrl)}; console.log(JSON.stringify([millisecondsUntilNextLocalDay(new Date('2026-03-08T00:00:00-05:00')),millisecondsUntilNextLocalDay(new Date('2026-11-01T00:00:00-04:00'))]));`;
  const output=execFileSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',script],{env:{...process.env,TZ:'America/Toronto'},encoding:'utf8'});
  assert.deepEqual(JSON.parse(output.trim()),[23*60*60*1000+50,25*60*60*1000+50]);
  assert.throws(()=>millisecondsUntilNextLocalDay(new Date('invalid')));
  assert.equal(localCalendarKey(new Date(2026,10,28,12)),'2026-11-28');
});
