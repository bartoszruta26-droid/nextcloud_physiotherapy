/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const template = readFileSync(join(__dirname, '../templates/main.php'), 'utf8');
const section = template.match(/<details><summary>Import ćwiczeń \(JSON lub CSV\)<\/summary>([\s\S]*?)<\/details>/)?.[1];
assert.ok(section, 'import remains in its own disclosure');
const field = section.match(/<input\b[^>]*\bid="physio-import-file"[^>]*>/)?.[0];
assert.ok(field);
test('the file chooser has a unique, visible explicit label', () => {
    assert.equal([...template.matchAll(/\bid="physio-import-file"/g)].length, 1);
    const labels = [...section.matchAll(/<label\s+for="physio-import-file">([^<]+)<\/label>/g)];
    assert.equal(labels.length, 1);
    assert.match(labels[0][1], /Plik z ćwiczeniami.*JSON.*CSV/);
    assert.ok(section.indexOf(labels[0][0]) < section.indexOf(field));
});
test('the chooser refers to the visible import instructions and keeps the accepted formats', () => {
    assert.match(field, /\baria-describedby="physio-import-file-help"/);
    assert.equal([...template.matchAll(/\bid="physio-import-file-help"/g)].length, 1);
    assert.match(section, /<p id="physio-import-file-help">[^<]*UTF-8[^<]*<\/p>/);
    assert.match(field, /\btype="file"/);
    assert.match(field, /\baccept="\.json,\.csv,application\/json,text\/csv"/);
});
