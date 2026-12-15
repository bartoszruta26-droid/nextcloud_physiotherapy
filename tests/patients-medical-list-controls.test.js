/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/templates/main.php'), 'utf8');

test('medical page controls point to the medical list, not the patient list', () => {
  const panel = html.match(/<section\b[^>]*id="medical-panel"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(panel);
  const pager = panel.match(/<nav\s+aria-label="([^"]+)">([\s\S]*?)<\/nav>/);
  assert.ok(pager && pager[1].trim());
  for (const id of ['medical-prev', 'medical-next']) {
    const button = pager[2].match(new RegExp('<button\\b[^>]*\\bid="' + id + '"[^>]*>'))?.[0];
    assert.match(button ?? '', /aria-controls="medical-list"/);
    assert.match(button, /\btype="button"/);
  }
  assert.match(panel, /<select\b[^>]*id="medical-filter"[^>]*aria-controls="medical-list"/);
  assert.equal((html.match(/\bid="medical-list"/g) ?? []).length, 1);
  assert.match(panel, /<div\b[^>]*id="medical-list"[^>]*>/);
});
