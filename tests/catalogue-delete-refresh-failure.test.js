/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = source.indexOf("    button(item,'Usuń'");
const end = source.indexOf('\n    const recipient=', start);
assert.ok(start >= 0 && end > start);

function fixture({ deleteFails = false, reloadFails = false, chooseOtherFocus = false, cancel = false } = {}) {
  const calls = [];
  const row = { id: 'fixture/a' };
  const existing = { id: 'fixture-b' };
  const trigger = { isConnected: true };
  const document = { body: {}, activeElement: trigger };
  let action;
  const context = {
    row, rows: [row, existing], item: {}, document,
    search: { focus() { calls.push('focus'); } },
    button(_item, _label, fn) { action = fn; },
    confirm: () => !cancel,
    async request(url, method) {
      calls.push([method, url]);
      if (deleteFails) throw new Error('DELETE failed');
    },
    async refresh() {
      calls.push('refresh');
      if (chooseOtherFocus) document.activeElement = {};
      if (reloadFails) throw new Error('reload failed');
      trigger.isConnected = false;
      if (!chooseOtherFocus) document.activeElement = document.body;
    },
    render() {
      calls.push('render');
      trigger.isConnected = false;
      if (!chooseOtherFocus) document.activeElement = document.body;
    },
    notify(message) { calls.push(message); },
  };
  vm.runInNewContext(source.slice(start, end), context);
  return {act: () => action(trigger, true), calls, context, original: [row, existing]};
}

test('confirmed deletion removes the stale card and reports the refresh failure distinctly', async () => {
  const f = fixture({reloadFails: true});
  await f.act();
  assert.deepEqual(Array.from(f.context.rows), [f.original[1]]);
  assert.deepEqual(f.calls, [['DELETE', '/fixture%2Fa'], 'refresh', 'render',
    'Usunięto ćwiczenie, ale nie udało się odświeżyć katalogu.', 'focus']);
});

test('failed or cancelled deletion keeps the existing cards and does not reload', async () => {
  const failed = fixture({deleteFails: true});
  await assert.rejects(failed.act(), /DELETE failed/);
  assert.deepEqual(Array.from(failed.context.rows), failed.original);
  assert.deepEqual(failed.calls, [['DELETE', '/fixture%2Fa']]);
  const cancelled = fixture({cancel: true});
  await cancelled.act();
  assert.deepEqual(Array.from(cancelled.context.rows), cancelled.original);
  assert.deepEqual(cancelled.calls, []);
});

test('failed reload does not steal focus after the person moves it elsewhere', async () => {
  const f = fixture({reloadFails: true, chooseOtherFocus: true});
  await f.act();
  assert.equal(f.calls.includes('focus'), false);
});
