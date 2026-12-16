/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n function closeMedical', start);
const fieldLine = source.match(/ const fields=\[[^\n]+/);
assert.ok(start >= 0 && end > start && fieldLine);
const sameText = {givenName:'Fikcyjna',familyName:'Próba',birthDate:'',phone:'',email:'',preferredName:'Polka',preferredLanguage:'polski',preferredContact:'in_person'};

for (const fail of [false,true]) {
  test('a new draft stays a create after the earlier edit ' + (fail?'conflicts':'succeeds'), async () => {
    const button = {disabled:false}, status = {textContent:''}, calls = [];
    let submit, complete, reject, resets = 0;
    const pending = new Promise((resolve,fail)=>{complete=resolve;reject=fail;});
    const elements = Object.fromEntries(Object.entries({id:'old-fixture',revision:'7',...sameText})
      .map(([field,value]) => [field,{value}]));
    const form = {
      elements,
      addEventListener(event,fn){ assert.equal(event,'submit'); submit=fn; },
      querySelector(){ return button; },
      reset(){ resets++; for(const field of Object.values(elements))field.value=''; },
    };
    vm.runInNewContext(fieldLine[0]+'\n'+source.slice(start,end), {
      form,status,
      req(route,method,body) {
        calls.push([route,method,JSON.parse(JSON.stringify(body))]);
        return calls.length===1 ? pending : Promise.resolve({id:'new-fixture'});
      },
      async load(){},
    });
    const event = {preventDefault(){}};
    const editing = submit(event);
    assert.equal(button.disabled,true);
    form.reset(); // Simulated native "Nowy rekord".
    for (const [field,value] of Object.entries(sameText)) elements[field].value=value;
    if(fail)reject(Error('Błąd HTTP 409'));else complete({revision:8});
    await editing;
    assert.equal(elements.id.value,'');
    assert.equal(elements.revision.value,'');
    assert.equal(elements.givenName.value,sameText.givenName);
    assert.equal(resets,1);
    assert.equal(button.disabled,false);

    await submit(event);
    assert.deepEqual(calls, [
      ['/old-fixture','PUT',{revision:7,patient:sameText}],
      ['','POST',{patient:sameText}],
    ]);
    assert.equal(resets,2);
  });
}
