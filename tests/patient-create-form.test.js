/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const first = source.indexOf(" form.addEventListener('submit'");
const last = source.indexOf('\n function closeMedical', first);
const fields = source.match(/ const fields=\[[^\n]+/);
const request = source.match(/ async function req\([^\n]+/);
assert.ok(first >= 0 && last > first && fields && request);

for (const code of [201, 422]) {
  test('new record has no revision in request; HTTP ' + code, async () => {
    let submit, resets = 0, reloads = 0, prevented = false;
    const calls = [];
    const button = { disabled: false };
    const values = { id:'', revision:'19', givenName:'Osoba testowa',
      familyName:'Próba', birthDate:'', phone:'', email:'',preferredName:'Polka',preferredLanguage:'polski',preferredContact:'in_person' };
    const form = {
      elements:Object.fromEntries(Object.entries(values).map(([k,value]) => [k,{value}])),
      addEventListener(name, listener) { assert.equal(name, 'submit'); submit = listener; },
      querySelector() { return button; },
      reset() { resets++; },
    };
    const status = { textContent:'' };
    vm.runInNewContext(fields[0] + '\n' + request[0] + '\n' + source.slice(first,last), {
      api:'/synthetic/patient-list', form, status, OC:{ requestToken:'offline-fixture' },
      load: async () => { reloads++; },
      fetch:async (url, init) => {
        assert.equal(button.disabled, true);
        calls.push([url,init.method,JSON.parse(init.body)]);
        return { ok:code===201, status:code, json:async () => ({}) };
      },
    });
    await submit({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(button.disabled, false);
    assert.deepEqual(calls, [['/synthetic/patient-list','POST',{patient:{
      givenName:'Osoba testowa', familyName:'Próba', birthDate:'', phone:'', email:'',preferredName:'Polka',preferredLanguage:'polski',preferredContact:'in_person',
    }}]]);
    assert.equal(resets, code===201 ? 1 : 0);
    assert.equal(reloads, code===201 ? 1 : 0);
    if (code===422) {
      assert.equal(status.textContent, 'Błąd HTTP 422');
      assert.equal(form.elements.givenName.value, values.givenName);
      assert.equal(form.elements.familyName.value, values.familyName);
    }
  });
}

{
function patient({id='',fail=false,refreshFail=false}={}){
 let submit,finish,finishLoad,requests=[],resets=0,loads=0,prevents=0;
 const button={disabled:false},status={textContent:''},form={elements:{id:{value:id},revision:{value:'4'},givenName:{value:'Fixture'}},addEventListener(_,fn){submit=fn;},querySelector(){return button;},reset(){resets++;}};
 vm.runInNewContext(source.slice(first,last),{form,status,fields:['givenName'],req:(url,method,body)=>{requests.push({url,method,body});return new Promise((ok,no)=>{finish=()=>fail?no(Error('failure')):ok({});});},load:()=>{loads++;return new Promise((ok,no)=>{finishLoad=()=>refreshFail?no(Error('refresh')):ok();});}});
 return {button,status,requests,form,fire:()=>submit({preventDefault(){prevents++;}}),finish:()=>finish(),finishLoad:()=>finishLoad(),resets:()=>resets,loads:()=>loads,prevents:()=>prevents};
}
const settle=()=>new Promise(setImmediate);
const cases=[
 ['duplicate create',async()=>{let h=patient();h.fire();h.fire();assert.equal(h.requests.length,1);}],
 ['duplicate edit',async()=>{let h=patient({id:'a b'});h.fire();h.fire();assert.equal(h.requests.length,1);}],
 ['prevents defaults',async()=>{let h=patient();h.fire();h.fire();assert.equal(h.prevents(),2);}],
 ['locked during refresh',async()=>{let h=patient();let p=h.fire();h.finish();await settle();h.fire();assert.equal(h.requests.length,1);h.finishLoad();await p;}],
 ['one reset',async()=>{let h=patient();let p=h.fire();h.fire();assert.equal(h.requests.length,1);h.finish();await settle();h.finishLoad();await p;assert.equal(h.resets(),1);}],
 ['successful unlock',async()=>{let h=patient();let p=h.fire();h.finish();await settle();h.finishLoad();await p;assert.equal(h.button.disabled,false);}],
 ['failed write unlock',async()=>{let h=patient({fail:true});let p=h.fire();h.finish();await p;assert.equal(h.button.disabled,false);assert.equal(h.resets(),0);}],
 ['retry after failure',async()=>{let h=patient({fail:true});let p=h.fire();h.finish();await p;let q=h.fire();assert.equal(h.requests.length,2);h.finish();await q;}],
 ['refresh failure confirms save',async()=>{let h=patient({refreshFail:true});let p=h.fire();h.finish();await settle();h.finishLoad();await p;assert.equal(h.status.textContent,'Zapisano rekord, ale nie udało się odświeżyć listy.');}],
 ['revision preserved',async()=>{let h=patient({id:'a b'});let p=h.fire();assert.deepEqual(JSON.parse(JSON.stringify(h.requests[0])),{url:'/a%20b',method:'PUT',body:{patient:{givenName:'Fixture'},revision:4}});h.finish();await settle();h.finishLoad();await p;}]];
for(const [name,check] of cases)test(name,check);
}
