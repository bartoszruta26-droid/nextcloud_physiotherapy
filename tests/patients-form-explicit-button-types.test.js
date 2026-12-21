/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '../apps/nextcloud_patients/templates/main.php'), 'utf8',
);
function buttons(formId) {
  // Strip server-side template fragments; validate declarations, not the DOM.
  const markup = source.replace(/<\?php[\s\S]*?\?>/g, '');
  const forms = [...markup.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)];
  const matching = forms.filter(([, attrs]) => new RegExp('\\bid="' + formId + '"').test(attrs));
  assert.equal(matching.length, 1, formId);
  return [...matching[0][2].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)]
    .map(([, attrs, caption]) => {
      const type = attrs.match(/\btype="([^"]+)"/i)?.[1];
      assert.ok(type, caption.trim() + ' must not default to submit');
      return [caption.trim(), type];
    });
}

test('the record form separates saving from resetting a local draft', () => {
  assert.deepEqual(buttons('patient-form'), [['Zapisz', 'submit'], ['Nowy rekord', 'reset']]);
});
test('medical form helper buttons never become implicit save actions', () => {
  const actions = new Map(buttons('medical-form'));
  assert.deepEqual([...actions].filter(([, type]) => type !== 'button'), [['Dodaj wpis', 'submit']]);
  for (const caption of ['Nowy wpis', 'Wczytaj konspekty', 'Dopisz do ćwiczeń domowych',
    'Odłącz konspekty i zachowaj tekst']) assert.equal(actions.get(caption), 'button', caption);
});
