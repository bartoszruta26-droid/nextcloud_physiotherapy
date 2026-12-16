/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf('\n async function load()', start);
assert.ok(start >= 0 && end > start);

for (const [label, target, revision] of [
  ['Archiwizuj', '/fixture-active/archive', 3],
  ['Przywróć', '/fixture-archived/restore', 9],
]) {
  test(label + ' affects only the confirmed synthetic card, even when names match', async () => {
    const list = {children:[], replaceChildren(){this.children=[];}};
    const name = {givenName:'Próba', familyName:'Fikcyjna'};
    const rows = [
      {...name, id:'fixture-active', archived:false, revision:3},
      {...name, id:'fixture-archived', archived:true, revision:9},
    ];
    const writes = [];
    let approved = false, reloads = 0, asks = 0, resets = 0;
    vm.runInNewContext(source.slice(start, end) + '\nrender();', {
      list, rows, pageLoaded:true, search:{value:'Fikcyjna'}, state:{value:'all'},
      fields:['givenName','familyName','birthDate','phone','email'],
      medicalPatient:null, form:{elements:{id:{value:'fixture-active'},revision:{value:'3'},givenName:{value:name.givenName},familyName:{value:name.familyName},birthDate:{value:''},phone:{value:''},email:{value:''}},reset(){resets++;}},
      el(node, tag, text){const child={tag,text,children:[],buttons:{}};node.children.push(child);return child;},
      button(node, title, action){node.buttons[title]=action;},
      confirm(){asks++;return approved;},
      req:async (route, method, body)=>writes.push([route,method,body.revision]),
      load:async ()=>{reloads++;},
    });
    assert.equal(list.children.length, 2);
    const cards = list.children.filter(row => row.buttons[label]);
    assert.equal(cards.length, 1);
    await cards[0].buttons[label]();
    assert.deepEqual(writes, []);
    assert.equal(reloads, 0);
    assert.equal(resets, 0);
    approved = true;
    await cards[0].buttons[label]();
    assert.deepEqual(writes, [[target, 'POST', revision]]);
    assert.equal(asks, 2);
    assert.equal(reloads, 1);
    assert.equal(resets, label === 'Archiwizuj' ? 1 : 0);
  });
}
