/* global __dirname */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'invite.js'), 'utf8');
function setup(navigator) {
  const elements = Object.fromEntries(['invitation', 'share-invitation', 'copy-invitation', 'share-status'].map(id => [id, {
    value: 'Known invitation', hidden: true, disabled: false, textContent: '', handlers: {},
    addEventListener(event, callback) { this.handlers[event] = callback; },
    focus() { this.focused = true; }, select() { this.selected = true; },
  }]));
  // No fetch, storage or contacts capability is exposed: using one fails here.
  vm.runInNewContext(source, { navigator, document: { getElementById: id => elements[id] } });
  return elements;
}
test('unsupported clipboard selects visible message; copy remains usable', async () => {
  const e = setup({});
  assert.equal(e['share-invitation'].hidden, true);
  assert.equal(e['copy-invitation'].hidden, false);
  await e['copy-invitation'].handlers.click();
  assert.equal(e.invitation.selected, true);
  assert.equal(e['copy-invitation'].disabled, false);
});
test('clipboard permission denial falls back without reading the clipboard', async () => {
  const e = setup({ clipboard: { writeText: async () => { throw Error('denied'); } } });
  await e['copy-invitation'].handlers.click();
  assert.equal(e.invitation.focused, true);
  assert.equal(e.invitation.selected, true);
});
test('nothing happens before a click; copy writes the preview only', async () => {
  let written;
  const e = setup({ clipboard: { writeText: async value => { written = value; } } });
  assert.equal(written, undefined);
  await e['copy-invitation'].handlers.click();
  assert.equal(written, e.invitation.value);
  assert.match(e['share-status'].textContent, /copied/);
});
test('pending share disables repeat action and cancellation restores it', async () => {
  let reject;
  const e = setup({ share: () => new Promise((resolve, rejection) => { reject = rejection; }) });
  const pending = e['share-invitation'].handlers.click();
  assert.equal(e['share-invitation'].disabled, true);
  reject({ name: 'AbortError' });
  await pending;
  assert.equal(e['share-invitation'].disabled, false);
  assert.match(e['share-status'].textContent, /cancelled/);
});
test('share success does not claim delivery or an installation', async () => {
  let received;
  const e = setup({ share: async payload => { received = payload; } });
  assert.equal(received, undefined);
  await e['share-invitation'].handlers.click();
  assert.equal(received.text, e.invitation.value);
  assert.match(e['share-status'].textContent, /Delivery depends/);
});
test('share failure offers an alternative', async () => {
  const e = setup({ share: async () => { throw Error('unavailable'); } });
  await e['share-invitation'].handlers.click();
  assert.match(e['share-status'].textContent, /Copy the invitation/);
  assert.equal(e['share-invitation'].disabled, false);
});
