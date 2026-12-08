import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { acceptablePromotion, promotionAppId } from '../src/services/crossPromotion.ts';

test('cross-promotion requires an explicit flag and non-placeholder public ID', () => {
  for (const flag of [undefined, '', 'false', 'TRUE', '1']) assert.equal(promotionAppId(flag, 'approved-123'), null);
  for (const id of [undefined, '', 'demo123', 'test-id', 'your_id', '../escape', 'a'.repeat(129)]) assert.equal(promotionAppId('true', id), null);
  assert.equal(promotionAppId('true', 'approved-123'), 'approved-123');
});
test('promotion destinations and media are bounded to App Store and provider hosts', () => {
  const good = {name:'Useful app', target_url:'https://apps.apple.com/ca/app/example/id123456789', banner_image_url:'/media/banner.webp'};
  assert.equal(acceptablePromotion(good), true);
  for (const target_url of ['javascript:alert(1)', 'http://apps.apple.com/id123', 'https://apps.apple.com.evil.test/id123', 'https://user@apps.apple.com/id123', 'https://apps.apple.com:444/id123', 'https://example.com/id123', 'https://apps.apple.com/search']) assert.equal(acceptablePromotion({...good,target_url}), false);
  for (const banner_image_url of ['https://other.test/media/a.png', '//other.test/media/a.png', '/not-media/a.png', 'data:image/png;base64,abc']) assert.equal(acceptablePromotion({...good,banner_image_url}), false);
  assert.equal(acceptablePromotion({...good,name:' '}), false);
});
test('vendored runtime retains the pinned upstream bytes', () => {
  const root = new URL('../vendor/crossindie-sdk-runtime/', import.meta.url);
  const provenance = JSON.parse(readFileSync(new URL('PROVENANCE.json', root), 'utf8'));
  assert.equal(provenance.commit, '09df07c208f9aebabde3055c2e82e9bf2090498c');
  for (const [file, hash] of Object.entries(provenance.sha256)) assert.equal(createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex'), hash, file);
});
