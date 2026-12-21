/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = src.indexOf(" mf.addEventListener('submit'");
const end = src.indexOf(' const historySelect=', start);
assert.ok(start >= 0 && end > start);

function fixture(receipts) {
  const calls = [], effects = [];
  let submit;
  const button = {disabled: false};
  const ms = {textContent: ''};
  const card = {id: 'synthetic', revision: 7};
  const mf = {
    elements: {kind: {value: 'visit'}, eventDate: {value: '2026-01-02'}, body: {value: 'Fikcyjna notatka'}},
    querySelector: () => button,
    addEventListener(_type, callback) { submit = callback; },
  };
  vm.runInNewContext(src.slice(start, end), {
    mf, ms, medicalPatient: card, readDetails() {return {};},
    req: async (route, method, payload) => {
      calls.push([route, method, JSON.parse(JSON.stringify(payload))]);
      return receipts.shift();
    },
    clearBodyHistory() {effects.push('clear-map');},
    clearHistory() {effects.push('clear-history');},
    clearAudit() {effects.push('clear-audit');},
    loadMedical(offset) {effects.push(['read-documentation', offset]);},
    load() {effects.push('read-list');},
    resetEntry() {effects.push('reset'); mf.elements.body.value = '';},
  });
  return {calls, effects, button, ms, card, mf, submit: () => submit({preventDefault() {}})};
}

for (const [label, invalid] of [
  ['missing', {}], ['same', {revision: 7}], ['older', {revision: 6}],
  ['non-integer', {revision: 8.5}], ['numeric text', {revision: '8'}],
]) {
  test(label + ' revision receipt does not clear a draft or confirm a write', async () => {
    const view = fixture([invalid]);
    await view.submit();
    assert.equal(view.calls.length, 1);
    assert.deepEqual(view.calls[0].slice(0, 2), ['/synthetic/medical', 'POST']);
    assert.equal(view.calls[0][2].revision, 7);
    assert.equal(view.card.revision, 7);
    assert.deepEqual(view.effects, []);
    assert.equal(view.mf.elements.body.value, 'Fikcyjna notatka');
    assert.match(view.ms.textContent, /Nie potwierdzono rewizji zapisu.*Zachowano szkic/);
    assert.equal(view.button.disabled, false);
  });
}

test('a later integer revision confirms the submitted draft and refreshes once', async () => {
  const view = fixture([{revision: 8}]);
  await view.submit();
  assert.equal(view.calls.length, 1);
  assert.equal(view.card.revision, 8);
  assert.deepEqual(view.effects, ['clear-map', 'clear-history', 'clear-audit',
    'reset', ['read-documentation', 0], 'read-list']);
  assert.equal(view.ms.textContent, 'Dodano nowy wpis.');
  assert.equal(view.button.disabled, false);
});
