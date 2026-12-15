/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const PhysioPlanText = require('../js/plan-text.js');

const source = fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
const begin = source.indexOf(' function downloadText(plan)');
const end = source.indexOf(' function download(plan)',begin);
assert.ok(begin >= 0 && end > begin);
const plan = {id:'fixture-hidden-id', revision:83, title:'Próba lokalna', items:[{title:'Pozycja A'}]};

function harness({accepted = true, blocked = false} = {}) {
  const blobs = [], revoked = [], scheduled = [], status = {textContent:'Nie rozpoczęto'};
  const link = {clicks:0,click(){ this.clicks++; if(blocked) throw Error('synthetic click error'); }};
  const run = vm.runInNewContext(source.slice(begin,end) + '\ndownloadText', {
    confirm:() => accepted, PhysioPlanText, Blob, status,
    URL:{createObjectURL(blob){ blobs.push(blob); return 'blob:fixture'; },
      revokeObjectURL(url){ revoked.push(url); }},
    document:{createElement(tag){ assert.equal(tag,'a'); return link; }},
    setTimeout(fn,ms){ scheduled.push({fn,ms}); },
  });
  return {run,blobs,revoked,scheduled,link,status};
}

test('cancelled local TXT export allocates no download and keeps prior status', () => {
  const h = harness({accepted:false});
  h.run(plan);
  assert.equal(h.blobs.length,0);
  assert.equal(h.scheduled.length,0);
  assert.equal(h.link.clicks,0);
  assert.equal(h.status.textContent,'Nie rozpoczęto');
});

test('confirmed TXT export prepares local UTF-8 text and releases its URL', async () => {
  const h = harness();
  h.run(plan);
  assert.equal(h.blobs.length,1);
  assert.equal(h.blobs[0].type,'text/plain;charset=utf-8');
  assert.equal(await h.blobs[0].text(),'Próba lokalna\n\n1. Pozycja A\n');
  assert.equal(h.link.download,'konspekt.txt');
  assert.equal(h.link.clicks,1);
  assert.equal(h.status.textContent,'Przygotowano lokalny plik tekstowy');
  assert.equal(h.scheduled.length,1);
  h.scheduled[0].fn();
  assert.deepEqual(h.revoked,['blob:fixture']);
});

test('failed activation releases the temporary URL without claiming preparation', () => {
  const h = harness({blocked:true});
  assert.throws(() => h.run(plan), /synthetic click error/);
  assert.equal(h.status.textContent,'Nie rozpoczęto');
  assert.equal(h.scheduled.length,1);
  h.scheduled[0].fn();
  assert.deepEqual(h.revoked,['blob:fixture']);
});

test('TXT download releases URL if link construction fails', () => {
  const timers=[], revoked=[], status={textContent:'Nie rozpoczęto'};
  const run=vm.runInNewContext(source.slice(begin,end)+'\ndownloadText',{
    confirm:()=>true,PhysioPlanText,Blob,status,
    URL:{createObjectURL(){return 'blob:fixture';},revokeObjectURL(url){revoked.push(url);}},
    document:{createElement(){throw Error('synthetic link construction failure');}},
    setTimeout(fn){timers.push(fn);}
  });
  assert.throws(()=>run(plan),/synthetic link construction failure/);
  assert.equal(status.textContent,'Nie rozpoczęto');
  assert.equal(timers.length,1);
  timers[0]();
  assert.deepEqual(revoked,['blob:fixture']);
});
