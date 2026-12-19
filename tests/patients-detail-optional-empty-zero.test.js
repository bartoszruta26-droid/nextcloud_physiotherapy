/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('detail collection drops blank optional fields without discarding the string zero', () => {
 const source = fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'), 'utf8');
 const start = source.indexOf(' function readDetails()');
 const end = source.indexOf('\n async function req', start);
 assert.ok(start >= 0 && end > start);
 const fields = [
  {dataset: {detail: 'value'}, value: '0'},
  {dataset: {detail: 'side'}, value: ''},
  {dataset: {detail: 'bodyRegion'}, value: ' \t\u00A0 '},
  {dataset: {detail: 'unit'}, value: 'j.'},
  {dataset: {detail: 'method'}, value: 'próba\n drugi wiersz'},
 ];
 const detailBox = {querySelectorAll(selector) { assert.equal(selector, '[data-detail]'); return fields; }};
 const collect = vm.runInNewContext(source.slice(start, end) + '\nreadDetails;', {detailBox,mf:{elements:{kind:{value:'measurement'}}}});
 assert.deepEqual({...collect()}, {value: '0', unit: 'j.', method: 'próba\n drugi wiersz'});
 assert.equal(fields[2].value, ' \t\u00A0 ');
 fields[0].value = '';
 assert.deepEqual({...collect()}, {unit: 'j.', method: 'próba\n drugi wiersz'});
});
