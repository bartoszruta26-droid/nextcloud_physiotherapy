/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' function renderMedical(){');
const end=src.indexOf('\n medicalFilter.addEventListener',start);
assert.ok(start>=0&&end>start);

for(const archived of [false,true]){
 test('correction action respects the synthetic record view: archived='+archived,()=>{
  const callbacks=[],calls=[];
  const mf={elements:{kind:{value:'visit'},corrects:{value:''},body:{focus(){calls.push('focus');}}}};
  const row=id=>({id,kind:'visit',eventDate:'2000-01-01',createdAt:0,sequence:1,body:'Fikcyjny wpis'});
  const ctx=vm.createContext({medicalPatient:{archived},medicalRows:[row('first'),row('second')],
   medicalFilter:{value:''},detailFields:{},ms:{},mf,ml:{replaceChildren(){}},
   el(){return {};},button(node,label,fn){assert.equal(label,'Sprostuj');callbacks.push(fn);},
   resetEntry(){calls.push('reset');},renderDetailInputs(){calls.push('render');}});
  vm.runInContext(src.slice(start,end)+'\nrenderMedical();',ctx);
  assert.equal(ctx.ms.textContent,'Widoczne wpisy: 2 / 2 na stronie');
  assert.equal(callbacks.length,archived?0:2);
  if(archived) return;
  callbacks[1]();
  assert.equal(mf.elements.kind.value,'correction');
  assert.equal(mf.elements.corrects.value,'second');
  assert.deepEqual(calls,['reset','render','focus']);
  callbacks[0]();
  assert.equal(mf.elements.corrects.value,'first');
 });
}
