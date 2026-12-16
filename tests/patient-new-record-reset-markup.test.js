/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '../apps/nextcloud_patients/templates/main.php'), 'utf8',
);

function check(formSource) {
  const form = formSource.match(/<form\b[^>]*\bid="patient-form"[^>]*>([\s\S]*?)<\/form>/);
  assert.ok(form, 'Missing demographic form');
  const buttons = [...form[1].matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)];
  const reset = buttons.filter(([, , label]) => label.trim() === 'Nowy rekord');
  const save = buttons.filter(([, , label]) => label.trim() === 'Zapisz');
  assert.equal(reset.length, 1);
  assert.equal(save.length, 1);
  assert.match(reset[0][1], /\btype="reset"/);
  assert.match(save[0][1], /\btype="submit"/);

  // A native reset returns each field to its template default.
  // Neither of these hidden fields should default to an existing edit.
  for (const name of ['id', 'revision']) {
    const input = [...form[1].matchAll(/<input\b[^>]*>/g)]
      .map(([tag]) => tag).filter(tag => tag.includes('name="' + name + '"'));
    assert.equal(input.length, 1);
    assert.match(input[0], /\btype="hidden"/);
    assert.doesNotMatch(input[0], /\bvalue\s*=(?!\s*(?:""|'')(?=\s|>))/);
  }
}

test('New record is a reset action with blank template identity and revision', () => check(source));

test('the form check detects a submit button or a prefilled edit revision', () => {
  const wrongAction = source.replace('type="reset">Nowy rekord', 'type="submit">Nowy rekord');
  const wrongRevision = source.replace('name="revision">', 'name="revision" value="12">');
  for (const broken of [wrongAction, wrongRevision]) {
    assert.notEqual(broken, source);
    assert.throws(() => check(broken), assert.AssertionError);
  }
});
