import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPracticeShareMessage, buildRiseInviteMessage } from '../src/services/shareRise.ts';

test('practice shares are bounded, factual and include no private context', () => {
  assert.match(buildPracticeShareMessage(1), /1 completed practice mission in/);
  assert.match(buildPracticeShareMessage(3.8), /3 completed practice missions/);
  for (const value of [NaN, Infinity, -1]) assert.match(buildPracticeShareMessage(value), /0 completed/);
  assert.match(buildPracticeShareMessage(1e9), /9999 completed/);
  assert.match(buildPracticeShareMessage(2), /self-reported/);
  assert.match(buildPracticeShareMessage(2), /https:\/\/rise-daily-skill-missions\.vercel\.app\/challenge/);
});
test('friend invitations explain TestFlight and offer a free web challenge', () => {
  const message = buildRiseInviteMessage();
  assert.match(message, /TestFlight/);
  assert.match(message, /\/challenge/);
});
