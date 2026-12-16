/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8').split('\n');
const reset = source.find(line => line.startsWith(' function resetEntry()'));
const wire = source.find(line => line.includes("getElementById('medical-new').addEventListener"));
assert.ok(reset && wire);

for (const [zone, iso, expected] of [
  ['Europe/Warsaw','2026-12-31T23:05:00Z','2027-01-01'],
  ['America/Los_Angeles','2026-01-01T00:05:00Z','2025-12-31']
]) {
  test('new synthetic entry defaults to the local date in ' + zone, () => {
    const old = process.env.TZ;
    process.env.TZ = zone;
    try {
      let click, drafts = 0;
      const mf = {elements:{kind:{},corrects:{},eventDate:{}},reset(){drafts++;}};
      class FixedDate extends Date { constructor(){super(iso);} }
      vm.runInNewContext(reset+'\n'+wire,{
        mf, Date:FixedDate, renderDetailInputs(){},
        document:{getElementById(id){assert.equal(id,'medical-new');return {
          addEventListener(name, handler){assert.equal(name,'click');click=handler;}
        };}}
      });
      click();
      assert.equal(drafts,1);
      assert.equal(mf.elements.eventDate.value,expected);
    } finally {
      if(old===undefined)delete process.env.TZ;else process.env.TZ=old;
    }
  });
}
