/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n function closeMedical', start);
assert.ok(start >= 0 && end > start);

for (const switchRecord of [false, true]) {
  test(switchRecord ? 'saving A does not discard the newly selected card B'
    : 'saving the old version does not discard an edit typed while waiting', async () => {
    const status = {}, button = {disabled:false};
    const values = {id:{value:'fixture-A'}, revision:{value:'7'}, givenName:{value:'Szkic A'}};
    let onSubmit, resolveWrite, resets=0, reloads=0;
    const pending = new Promise(resolve => { resolveWrite = resolve; });
    const calls = [];
    const form = {
      elements:values,
      addEventListener(_type, callback) { onSubmit=callback; },
      querySelector() { return button; },
      reset() { resets++; for(const field of Object.values(values))field.value=''; },
    };
    vm.runInNewContext(source.slice(start,end), {
      form, status, fields:['givenName'],
      req:async (route,method,data) => {
        calls.push([route,method,data.revision,data.patient.givenName]);
        return pending;
      },
      load:async () => { reloads++; },
    });
    const saved=onSubmit({preventDefault(){}});
    assert.equal(button.disabled,true);
    if(switchRecord) { values.id.value='fixture-B'; values.revision.value='11'; }
    values.givenName.value='Nowszy szkic';
    resolveWrite({ok:true});
    await saved;
    assert.deepEqual(calls, [['/fixture-A','PUT',7,'Szkic A']]);
    assert.equal(values.id.value,switchRecord?'fixture-B':'fixture-A');
    assert.equal(values.revision.value,switchRecord?'11':'8');
    assert.equal(values.givenName.value,'Nowszy szkic');
    assert.equal(resets,0);
    assert.equal(reloads,1);
    assert.equal(button.disabled,false);
    assert.match(status.textContent,/Zapisano wysłaną wersję.*szkic pozostał bez zmian/);
    if(!switchRecord){
      await onSubmit({preventDefault(){}});
      assert.deepEqual(calls[1], ['/fixture-A','PUT',8,'Nowszy szkic']);
      assert.equal(resets,1);
    }
  });
}
