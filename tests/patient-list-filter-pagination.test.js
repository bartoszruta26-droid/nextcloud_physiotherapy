/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('local filters can leave a full page empty without hiding access to later records', async () => {
  const source = readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
  const helper = source.indexOf(' function searchKey(');
  const start = helper < 0 ? source.indexOf(' function render(){') : helper;
  const end = source.indexOf("\n form.addEventListener('submit'", start);
  assert.ok(start >= 0 && end > start, 'missing real list event handlers');

  function element() {
    return {
      value:'', disabled:false, children:[],
      replaceChildren(){this.children = [];},
      addEventListener(type, listener){this[type] = listener;},
    };
  }
  const list = element(), search = element(), state = element();
  const prev = element(), next = element(), status = element();
  function el(parent, tag, textContent) {
    const child = {...element(), tag, textContent};
    parent.children.push(child);
    return child;
  }
  const first = Array.from({length:100}, (_, i) => ({
    id:'fixture-'+i, givenName:'Próba', familyName:i===0?'Wybrany':'Zwykły',
    archived:i===0,
  }));
  const second = [{id:'fixture-next', givenName:'Druga', familyName:'Wybrany', archived:false}];
  const requests = [];
  const req = url => {
    requests.push(url);
    assert.ok(['?offset=0','?offset=100'].includes(url));
    return Promise.resolve(url.endsWith('100') ? second : first);
  };
  const load = vm.runInNewContext(
    'let rows=[],offset=0,loadTicket=0,pageLoaded=false;\n' +
    source.slice(start,end) + '\nload',
    {list,search,state,prev,next,status,el,req,button(){}},
  );
  await load();
  assert.equal(list.children.length,100);
  assert.equal(next.disabled,false);

  search.value = '  WYBRANY  ';
  search.input();
  assert.equal(list.children[0].children[0].textContent,'Próba Wybrany');
  state.value = 'active';
  state.change();
  assert.equal(list.children.length,1);
  assert.equal(list.children[0].textContent,'Na tej stronie nie ma kartotek pasujących do filtrów.');
  assert.equal(next.disabled,false);
  assert.deepEqual(requests,['?offset=0']);

  next.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children[0].children[0].textContent,'Druga Wybrany');
  assert.equal(prev.disabled,false);
  assert.equal(next.disabled,true);
  assert.deepEqual(requests,['?offset=0','?offset=100']);

  prev.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children[0].textContent,'Na tej stronie nie ma kartotek pasujących do filtrów.');
  assert.equal(next.disabled,false);
  assert.deepEqual(requests,['?offset=0','?offset=100','?offset=0']);
});
