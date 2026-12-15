/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/templates/main.php'), 'utf8');

test('CINE controls are named as a group in the single viewer', () => {
  const group = [...html.matchAll(/<div role="group" aria-label="([^"]+)">([\s\S]*?)<\/div>/g)]
    .find(([, , body]) => body.includes('id="dicom-cine-start"'));
  assert.ok(group && /widoku pojedynczym/.test(group[1]));
  for (const id of ['dicom-cine-start', 'dicom-cine-stop']) {
    const button = group[2].match(new RegExp('<button\\b[^>]*\\bid="' + id + '"[^>]*>'))?.[0];
    assert.match(button ?? '', /aria-controls="dicom-viewport"/);
    assert.match(button, /\bdisabled\b/);
  }
  for (const id of ['dicom-cine-fps', 'dicom-cine-loop']) {
    assert.ok(group[2].includes('id="' + id + '"'));
  }
  assert.equal((html.match(/\bid="dicom-viewport"/g) ?? []).length, 1);
});
