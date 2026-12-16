/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/templates/main.php'), 'utf8');

test('medical section has a unique visible label independent of the selected record', () => {
  const panel = html.match(/<section\b([^>]*\bid="medical-panel"[^>]*)>([\s\S]*?)<\/section>/);
  assert.ok(panel);
  const target = panel[1].match(/\baria-labelledby="([^"]+)"/)?.[1];
  assert.equal(target, 'medical-section-label');
  assert.match(panel[1], /\shidden(?:\s|$)/);
  assert.equal((html.match(/\bid="medical-section-label"/g) ?? []).length, 1);
  assert.match(panel[2], /<h2><span id="medical-section-label">Dokumentacja medyczna<\/span>[^<]+<span id="medical-title"><\/span><\/h2>/);
  assert.match(panel[2], /<button\b[^>]*id="medical-close"[^>]*>Zamknij<\/button>/);
});
