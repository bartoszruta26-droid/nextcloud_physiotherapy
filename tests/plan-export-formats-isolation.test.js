/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioPlanText = require('../js/plan-text.js');

test('concurrent local TXT and JSON preparations keep separate bytes and cleanup', async () => {
  const handlers = fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8')
    .match(/\n function downloadText\(plan\)\{[\s\S]*?\n function download\(plan\)[^\n]*/)?.[0];
  assert.ok(handlers, 'both local export handlers exist');
  const live = new Map(), timers = [], clicks = [], revoked = [];
  let serial = 0, notices = 0;
  const status = {textContent:'initial'};
  const {txt,json} = vm.runInNewContext(handlers + '\n({txt: downloadText, json: download})', {
    Blob, status, PhysioPlanText, confirm(){ notices++; return true; },
    document:{createElement(tag){ assert.equal(tag,'a'); return {click(){ clicks.push([this.href,this.download]); }}; }},
    URL:{
      createObjectURL(blob){const url = 'blob:fixture-' + ++serial; live.set(url,blob); return url;},
      revokeObjectURL(url){assert.equal(live.delete(url),true); revoked.push(url);},
    },
    setTimeout(fn,delay){assert.equal(delay,1000); timers.push(fn);},
  });
  const a = {title:'Próba TXT',items:[{title:'Ćwiczenie A'}]};
  const b = {id:'fixture-id',title:'Próba JSON',items:[{title:'Ćwiczenie B'}]};
  txt(a); json(b);
  assert.equal(notices,1);
  assert.deepEqual(clicks,[['blob:fixture-1','konspekt.txt'],['blob:fixture-2','konspekt.json']]);
  assert.match(await live.get('blob:fixture-1').text(),/Próba TXT\n\n1\. Ćwiczenie A/);
  assert.deepEqual(JSON.parse(await live.get('blob:fixture-2').text()).plan,
                   {title:'Próba JSON',items:[{title:'Ćwiczenie B'}]});
  assert.equal(status.textContent,'Przygotowano lokalny plik tekstowy');
  timers[1]();
  assert.equal(live.has('blob:fixture-1'),true);
  assert.equal(live.has('blob:fixture-2'),false);
  timers[0]();
  assert.deepEqual(revoked,['blob:fixture-2','blob:fixture-1']);
  assert.equal(live.size,0);
});
