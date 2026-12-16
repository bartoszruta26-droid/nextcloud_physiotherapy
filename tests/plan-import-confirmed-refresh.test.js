/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');

test('a confirmed snapshot import is not presented as a failed import when list reload fails', async () => {
  const elements = new Map(), writes = [];
  let reads = 0, rejectWrite = true, rejectRefresh = false;
  function element() {
    return {children:[], value:'', dataset:{}, textContent:'',
      append(x) { this.children.push(x); }, replaceChildren(){ this.children=[]; },
      before(){}, focus(){}, setAttribute(){},
      addEventListener(type, cb){ this[type]=cb; }};
  }
  function get(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  get('physio-app').dataset = {plansApi:'/fake-plans', api:'/fake-catalogue'};
  get('physio-plan-form').elements={id:{value:''},title:{value:''},description:{value:''}};
  vm.runInNewContext(source, {
    document:{getElementById:get, createElement:element}, window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},
    OC:{requestToken:'offline-fixture'}, confirm:()=>true,
    fetch:async (url, req) => {
      if (req.method === 'POST') {
        assert.equal(url, '/fake-plans/import-snapshot');
        writes.push(JSON.parse(req.body).document.plan.title);
        return rejectWrite ? {ok:false,status:422} : {ok:true,json:async()=>({})};
      }
      if (url === '/fake-plans') {
        reads++;
        if (rejectRefresh) return {ok:false,status:503};
      }
      return {ok:true,json:async()=>[]};
    },
  });
  await new Promise(resolve => setImmediate(resolve));
  const getPlan = suffix => get('physio-plan-' + suffix);
  const file = getPlan('import-file'), save = getPlan('import-save');
  const preview = getPlan('import-preview'), status = getPlan('status');
  async function select(title) {
    const doc = {format:'nextcloud-physiotherapy-plan',version:1,
      plan:{title,items:[{title:'Fikcyjne ćwiczenie'}]}};
    file.value = 'fixture.json';
    file.files = [{size:100,text:async()=>JSON.stringify(doc)}];
    await file.change();
    assert.equal(save.disabled, false);
  }

  await select('Próba A');
  await save.click();
  assert.match(status.textContent,/422/);
  assert.notEqual(preview.children.length,0);
  assert.equal(save.disabled,false);
  assert.equal(reads,1);

  rejectWrite=false;
  rejectRefresh=true;
  await save.click();
  assert.equal(file.value,'');
  assert.equal(file.disabled,false);
  assert.equal(save.disabled,true);
  assert.equal(preview.children.length,0);
  assert.match(status.textContent,/^Zaimportowano nowy prywatny konspekt, ale nie udało się odświeżyć listy\./);
  await save.click();
  assert.deepEqual(writes,['Próba A','Próba A']);
  assert.equal(reads,2);

  rejectRefresh=false;
  await select('Próba B');
  await save.click();
  assert.equal(status.textContent,'Zaimportowano nowy prywatny konspekt');
  assert.deepEqual(writes,['Próba A','Próba A','Próba B']);
});

