/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const load = src.slice(src.indexOf(' async function loadMedical('),
                       src.indexOf('\n function renderMedical()'));
assert.ok(load.startsWith(' async function loadMedical('));

for (const outcome of ['old page succeeds', 'old page fails']) {
  test('reopening the same synthetic record keeps the new page when ' + outcome, async () => {
    const pending = [], rendered = [];
    const ctx = vm.createContext({
      req: url => new Promise((resolve,reject) => pending.push({url, resolve, reject})),
      mp:{disabled:true}, mn:{disabled:true}, ms:{},
      renderMedical(){ rendered.push(ctx.snapshot().rows); },
    });
    vm.runInContext(`
      let medicalPatient={id:'fixture'}, medicalTicket=0, medicalOffset=0, medicalRows=[];
      ${load}
      this.load=loadMedical;
      this.reopen=()=>{medicalTicket++;medicalPatient={id:'fixture'};medicalOffset=0;medicalRows=[];};
      this.snapshot=()=>({rows:medicalRows,offset:medicalOffset,prev:mp.disabled,next:mn.disabled});
    `,ctx);
    const old = ctx.load(50);
    ctx.reopen();
    const current = ctx.load(0);
    const rows = [{id:'new synthetic entry'}];
    pending[1].resolve(rows);
    await current;
    if(outcome.endsWith('fails')) pending[0].reject(Error('obsolete read failed'));
    else pending[0].resolve([{id:'old synthetic entry'}]);
    await old;
    assert.equal(ctx.snapshot().rows,rows);
    assert.equal(ctx.snapshot().offset,0);
    assert.equal(ctx.snapshot().prev,true);
    assert.equal(ctx.snapshot().next,true);
    assert.deepEqual(rendered,[rows]);
    assert.deepEqual(pending.map(x=>x.url),['/fixture/medical?offset=50','/fixture/medical?offset=0']);
  });
}
