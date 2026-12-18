import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildRiseInviteMessage, buildPracticeShareMessage, RISE_PUBLIC_URL, RIZE_APP_STORE_URL } from "../src/services/shareRise.ts";

const root = process.cwd();

test("the invite shares one public link without private progress", () => {
  const message = buildRiseInviteMessage();
  assert.equal((message.match(/https:\/\//g) || []).length, 1);
  assert.match(RISE_PUBLIC_URL, /^https:\/\//);
  assert.match(message, /try Rize on iPhone/i);
  assert.match(message, /Free to download; a Rize account is required/);
  assert.doesNotMatch(message, /TestFlight|public iPhone beta/i);
  assert.doesNotMatch(message, /proof|coin|quiz score|mission completed|goal:/i);
});

test("public-release invitations and progress sharing lead to the owned App Store app", () => {
  const store = new URL(RIZE_APP_STORE_URL);
  assert.equal(store.hostname, 'apps.apple.com');
  assert.match(store.pathname, /\/id6817547191$/);
  const shared = buildPracticeShareMessage(3);
  assert.ok(shared.includes(RIZE_APP_STORE_URL));
  assert.match(shared, /3 completed practice missions/);
  assert.match(shared, /self-reported practice/);
  assert.match(shared, /Rize account is required/);
  assert.doesNotMatch(shared, /TestFlight|\/challenge|email|goal:/i);
});

test("referral measurement is consent-gated and removed on analytics opt-out", () => {
  const client = readFileSync(join(root, "src", "app", "settings.tsx"), "utf8");
  const server = readFileSync(join(root, "backend", "app", "main.py"), "utf8");
  assert.match(client, /user && usageAnalyticsOptIn/);
  assert.match(server, /\{"app_session", "invite_shared"\}/);
  assert.match(server, /\["app_session", "signup_completed", "invite_shared"\]/);
});
