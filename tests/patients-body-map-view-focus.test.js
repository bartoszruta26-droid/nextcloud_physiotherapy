/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const css = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/css/patients.css'), 'utf8');

test('body-map side stays identifiable without borrowing the keyboard focus outline', () => {
    const active = css.match(/\.patient-body-map button\[aria-pressed="true"\]\s*\{([^}]+)\}/)?.[1];
    assert.ok(active);
    assert.match(active, /text-decoration:\s*underline/);
    assert.doesNotMatch(active, /outline/);
});

test('both body-map side buttons retain the same keyboard focus indicator in forced colors', () => {
    const outline = /#patient-app \.patient-body-map button\[aria-pressed\]:focus-visible\s*\{([^}]+)\}/;
    const regular = css.match(outline)?.[1];
    assert.ok(regular);
    assert.match(regular, /outline:\s*2px dashed currentColor/);
    assert.match(regular, /outline-offset:\s*3px/);
    const forced = css.match(/@media \(forced-colors: active\)\s*\{([^}]+\})\s*\}/)?.[1];
    assert.match(forced?.match(outline)?.[1] ?? '', /outline-color:\s*Highlight/);
});
