/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

test('editing another synthetic card clears previous optional fields and revision', () => {
  const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
  const start = src.indexOf(' function render(){');
  const end = src.indexOf('\n async function load()', start);
  assert.ok(start >= 0 && end > start);
  const fields = ['givenName','familyName','birthDate','phone','email'];
  const first = {id:'first', revision:7, givenName:'Pierwsza', familyName:'Próba',
    birthDate:'2000-01-02', phone:'000000000', email:'first@example.invalid'};
  const second = {id:'second', revision:2, givenName:'Druga', familyName:'Próba',
    birthDate:null};
  const values = Object.fromEntries([...fields,'id','revision'].map(key=>[key,{value:''}]));
  let focusCount=0;
  values.givenName.focus=()=>{focusCount++;};
  const list = {rows:[], replaceChildren(){this.rows=[];}};
  function el(parent, type, text) {
    if(type !== 'article') return {};
    const node = {buttons:{}};
    parent.rows.push(node);
    return node;
  }
  function button(node,label,callback){node.buttons[label]=callback;}
  const render = vm.runInNewContext(src.slice(start,end)+'\nrender', {
    list, rows:[first,second], pageLoaded:true, fields, el, button,
    search:{value:''}, state:{value:'all'}, searchKey:value=>value.toLowerCase(),
    form:{elements:values}
  });
  render();
  list.rows[0].buttons.Edytuj();
  assert.equal(values.email.value,'first@example.invalid');
  list.rows[1].buttons.Edytuj();
  assert.deepEqual(Object.fromEntries(Object.entries(values).map(([key,control])=>[key,control.value])), {
    givenName:'Druga', familyName:'Próba', birthDate:'', phone:'', email:'', id:'second', revision:2
  });
  assert.equal(focusCount,2);
});
