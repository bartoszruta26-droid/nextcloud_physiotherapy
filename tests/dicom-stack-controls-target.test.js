/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/templates/main.php'),'utf8');

test('single-view stack controls identify their own viewport, not the comparison grid', () => {
  const match = html.match(/<details><summary>Widok pojedynczy[^<]*<\/summary>([\s\S]*?)<\/details>/);
  assert.ok(match);
  const section = match[1];
  assert.equal((html.match(/\bid="dicom-viewport"/g) ?? []).length, 1);
  assert.match(section, /<div\b[^>]*\bid="dicom-viewport"[^>]*\btabindex="0"/);
  for (const id of ['first','prev','next','last','slice']) {
    const control = section.match(new RegExp('<(?:button|input)\\b[^>]*\\bid="dicom-'+id+'"[^>]*>'))?.[0];
    assert.ok(control, id);
    assert.match(control, /\baria-controls="dicom-viewport"/, id);
    assert.match(control, /\sdisabled(?:\s|>)/, id);
  }
  assert.match(section, /<label for="dicom-slice">Numer pliku<\/label>/);
  assert.match(section, /<output id="dicom-slice-label" for="dicom-slice">0 \/ 0<\/output>/);
});
