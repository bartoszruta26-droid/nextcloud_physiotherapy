/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');

test('distinguish a confirmed save followed by a failed list refresh from a failed save', async () => {
  const elements = new Map(), writes = [];
  let reads = 0, resets = 0, rejectWrite = true, rejectRefresh = false;
  function element(tag = '') {
    return {tag, children:[], value:'', dataset:{}, textContent:'',
      append(x) { this.children.push(x); }, replaceChildren(){ this.children=[]; },
      before(){}, focus(){}, setAttribute(){},
      addEventListener(type, cb){ this[type]=cb; }};
  }
  function get(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  get('physio-app').dataset = {plansApi:'/fake-plans', api:'/fake-catalogue'};
  const form = get('physio-plan-form'), submit = element('button');
  form.elements = {id:element(), title:element(), description:element()};
  form.querySelector = () => submit;
  form.reset = () => {
    resets++;
    for (const field of Object.values(form.elements)) field.value = '';
  };
  vm.runInNewContext(source, {
    document:{getElementById:get, createElement:element}, window:{},
    OC:{requestToken:'offline-fixture'},
    fetch:async (url, req) => {
      if (req.method === 'POST') {
        writes.push(JSON.parse(req.body).plan.title);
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

  const status = get('physio-plan-status');
  const save = () => form.submit({preventDefault(){}});
  form.elements.title.value = 'Próba A';
  await save();
  assert.equal(form.elements.title.value, 'Próba A');
  assert.match(status.textContent, /422/);
  assert.doesNotMatch(status.textContent, /Zapisano/);
  assert.equal(resets, 0);
  assert.equal(reads, 1);

  rejectWrite = false;
  rejectRefresh = true;
  await save();
  assert.equal(form.elements.title.value, '');
  assert.equal(resets, 1);
  assert.equal(reads, 2);
  assert.equal(submit.disabled, false);
  assert.match(status.textContent, /^Zapisano konspekt, ale nie udało się odświeżyć listy\./);
  assert.deepEqual(writes, ['Próba A','Próba A']);

  rejectRefresh = false;
  form.elements.title.value = 'Próba B';
  await save();
  assert.equal(status.textContent, 'Zapisano konspekt');
  assert.deepEqual(writes, ['Próba A','Próba A','Próba B']);
});


test('submit guard remains active during write and refresh',async()=>{
 const start=source.indexOf(" form.addEventListener('submit'");
 const end=source.indexOf("\n const file=",start);
 assert.ok(start>=0&&end>start);
 let submit,writeDone,loadDone,writes=0,loads=0,resets=0,prevented=0;
 const b={disabled:false},status={textContent:''};
 const form={elements:{id:{value:''},title:{value:'Synthetic'},description:{value:''}},querySelector:()=>b,addEventListener(_,fn){submit=fn;}};
 vm.runInNewContext(source.slice(start,end),{form,status,api:'/fixture',revision:0,draft:[],req(){writes++;return new Promise(ok=>writeDone=ok);},reset(){resets++;},load(){loads++;return new Promise(ok=>loadDone=ok);}});
 const fire=()=>submit({preventDefault(){prevented++;}});
 const first=fire();await fire();assert.equal(writes,1);assert.equal(b.disabled,true);
 writeDone();await new Promise(setImmediate);await fire();
 assert.equal(writes,1);assert.equal(loads,1);assert.equal(resets,1);assert.equal(b.disabled,true);
 loadDone();await first;assert.equal(b.disabled,false);assert.equal(prevented,3);
 const second=fire();assert.equal(writes,2);writeDone();await new Promise(setImmediate);loadDone();await second;
 assert.equal(status.textContent,'Zapisano konspekt');
});
