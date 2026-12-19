/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const css = fs.readFileSync(path.join(__dirname, '../css/catalogue.css'), 'utf8');

test('catalogue atlas filter columns may shrink below their preferred width', () => {
    const grid = css.match(/\.physio-atlas-buttons\s*\{([^}]+)\}/)?.[1];
    assert.ok(grid);
    assert.match(grid, /grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(min\(150px,\s*100%\),\s*1fr\)\)/);
    assert.match(grid, /min-width:\s*min\(180px,\s*100%\)/);
    assert.match(grid, /max-width:\s*100%/);
});

test('labels can wrap without changing how selection and keyboard focus are shown', () => {
    const control = css.match(/\.physio-atlas-buttons button\s*\{([^}]+)\}/)?.[1];
    assert.ok(control);
    assert.match(control, /min-width:\s*0(?:;|$)/);
    assert.match(control, /white-space:\s*normal/);
    assert.match(control, /overflow-wrap:\s*anywhere/);
    assert.match(css, /\.physio-atlas-buttons button\[aria-pressed="true"\]\s*\{[^}]*text-decoration:\s*underline/);
    assert.match(css, /\.physio-atlas-buttons button\[aria-pressed\]:focus-visible\s*\{[^}]*outline:\s*2px dashed/);
});
