import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPracticeShareMessage, buildRiseInviteMessage, RIZE_APP_STORE_URL } from '../src/services/shareRise.ts';

test('practice shares are bounded, factual and include no private context', () => {
  assert.match(buildPracticeShareMessage(1), /1 completed practice mission in/);
  assert.match(buildPracticeShareMessage(3.8), /3 completed practice missions/);
  for (const value of [NaN, Infinity, -1]) assert.match(buildPracticeShareMessage(value), /0 completed/);
  assert.match(buildPracticeShareMessage(1e9), /9999 completed/);
  assert.match(buildPracticeShareMessage(2), /self-reported/);
  assert.ok(buildPracticeShareMessage(2).includes(RIZE_APP_STORE_URL));
});
test('friend invitations point to the live store and disclose the account requirement', () => {
  const message = buildRiseInviteMessage();
  assert.ok(message.includes(RIZE_APP_STORE_URL));
  assert.match(message, /account is required/i);
  assert.doesNotMatch(message, /TestFlight|\/challenge/i);
});
