/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function button(');
const stop = source.indexOf('\n function searchKey(', start);
const archiveStart = source.indexOf("button(a,'Archiwizuj',async()=>");
const archiveEnd = source.indexOf(");}else{button(a,'Przywróć'", archiveStart);
assert.ok(start >= 0 && stop > start && archiveStart >= 0 && archiveEnd > archiveStart);
const action = source.slice(archiveStart, archiveEnd + 1);

for (const error of ['Błąd HTTP 409', 'Błąd HTTP 503']) {
  test('archive error leaves card open and draft intact: ' + error, async () => {
    const a = {children:[]}, status = {};
    const form = {elements:{id:{value:'fixture-A'}, givenName:{value:'Szkic fikcyjny'}},
      reset(){this.elements.givenName.value=''; resets++;}};
    const calls = [];
    let resets = 0, opens = 0, reloads = 0, fail;
    vm.runInNewContext(source.slice(start, stop) + '\n' + action, {
      a, status, form, medicalPatient:{id:'fixture-A'},
      r:{id:'fixture-A', revision:4},
      confirm(){return true;},
      req(url, method, payload) {
        calls.push([url, method, payload.revision]);
        return new Promise((_, reject) => {fail = reject;});
      },
      closeMedical(){opens++;},
      async load(){reloads++;},
      el(parent, tag, textContent){
        const child = {tag, textContent, disabled:false, addEventListener(event, fn){this[event] = fn;}};
        parent.children.push(child);
        return child;
      },
    });
    const archive = a.children[0];
    const pending = archive.click();
    assert.equal(archive.disabled, true);
    assert.equal(form.elements.givenName.value, 'Szkic fikcyjny');
    fail(Error(error));
    await pending;
    assert.equal(archive.disabled, false);
    assert.equal(status.textContent, error);
    assert.equal(form.elements.id.value, 'fixture-A');
    assert.equal(form.elements.givenName.value, 'Szkic fikcyjny');
    assert.deepEqual([resets,opens,reloads], [0,0,0]);
    assert.deepEqual(calls, [['/fixture-A/archive','POST',4]]);
  });
}
