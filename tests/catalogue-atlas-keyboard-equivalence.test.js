/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const template = readFileSync(join(__dirname, '../templates/main.php'), 'utf8');
const atlas = template.match(/<details\b[^>]*\bid="physio-atlas"[^>]*>([\s\S]*?)<\/details>/)?.[1];
assert.ok(atlas, 'atlas must remain a distinct disclosure');

test('each clickable SVG area also has one named native button', () => {
  const [, svgAttrs, svgContent] = atlas.match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/) ?? [];
  assert.ok(svgContent);
  assert.match(svgAttrs, /\baria-hidden="true"/);
  assert.match(svgAttrs, /\bfocusable="false"/);
  assert.doesNotMatch(svgContent, /\btabindex\s*=/i);
  const areas = [...svgContent.matchAll(/\bdata-area="([^"]+)"/g)].map(m => m[1]);
  assert.ok(areas.length > 0);
  assert.equal(new Set(areas).size, areas.length);
  const buttons = [...atlas.matchAll(/<button\b[^>]*\btype="button"[^>]*\bdata-area="([^"]*)"[^>]*>([^<]+)<\/button>/g)];
  assert.ok(buttons.every(([, , label]) => label.trim()), 'all labels must have text');
  assert.deepEqual(buttons.map(m => m[1]).sort(), ['', ...areas.sort()]);
});

test('only the no-filter button is pressed in the initial markup', () => {
  const buttons = [...atlas.matchAll(/<button\b[^>]*\bdata-area="([^"]*)"[^>]*\baria-pressed="([^"]*)"[^>]*>/g)];
  assert.equal(buttons.length, [...atlas.matchAll(/<button\b/g)].length);
  assert.deepEqual(buttons.filter(m => m[1] === '').map(m => m[2]), ['true']);
  assert.ok(buttons.filter(m => m[1] !== '').every(m => m[2] === 'false'));
});
