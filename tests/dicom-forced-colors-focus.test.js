/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/css/viewer.css'),'utf8');
const highContrast=css.match(/@media\s*\(forced-colors\s*:\s*active\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/)?.[1]??'';

test('both DICOM viewing surfaces keep a visible, offset keyboard outline in forced colors',()=>{
 const rule=highContrast.match(/#dicom-viewport:focus-visible\s*,\s*\.dv-surface:focus-visible\s*\{([^}]+)\}/);
 assert.ok(rule,'missing keyboard focus rule for either viewing surface');
 assert.match(rule[1],/outline\s*:\s*2px solid CanvasText\s*(?:;|$)/);
 assert.match(rule[1],/outline-offset\s*:\s*2px\s*(?:;|$)/);
});

test('the selected comparison panel differs from an inactive one without relying only on color',()=>{
 const rule=highContrast.match(/\.dv-panel\.is-active\s*\{([^}]+)\}/);
 assert.ok(rule,'missing high contrast active panel indicator');
 assert.match(rule[1],/border-style\s*:\s*dashed\s*(?:;|$)/);
 assert.doesNotMatch(highContrast,/forced-color-adjust\s*:\s*none/);
 assert.doesNotMatch(highContrast,/\b(?:height|width|transform)\s*:/);
});
