/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const first = source.indexOf(' function searchKey(');
const end = source.indexOf('\n function render()', first);
assert.ok(first >= 0 && end > first);
const key = vm.runInNewContext(source.slice(first,end) + '\nsearchKey');

test('pasted whitespace is normalized without joining separate name tokens',()=>{
  const fixture = '  PRO\u0301BA\u00a0\t  ĆWICZENIA \n';
  assert.equal(key(fixture), 'próba ćwiczenia');
  assert.equal(key(fixture,true), 'proba cwiczenia');
  assert.notEqual(key(fixture), key('próbaćwiczenia'));
  assert.equal(key(' \t\u00a0\n'), '');
});
