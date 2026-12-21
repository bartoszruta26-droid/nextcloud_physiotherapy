/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const start=source.indexOf(' function selectGroup(){');
const end=source.indexOf(' async function indexFiles(){',start);
assert.ok(start>=0&&end>start);

function fixture(){
  const previews=[], statuses=[];
  const files=[{name:'fixture-a'},{name:'fixture-b'}];
  const note={textContent:'stale note'};
  const ctx=vm.createContext({
    allFiles:files,files:[files[1]],index:1,lastWheel:500,
    selector:{value:'1'},
    groups:[{items:[0],sortMethod:'instance'},{items:[1],sortMethod:'instance'}],
    cine:{stop(){}},
    open(){previews.push([ctx.index, ...ctx.files.map(file=>file.name)]);},
    setStatus(text){statuses.push(text);},
    get(){return note;},
  });
  const select=vm.runInContext(source.slice(start,end)+'\nselectGroup',ctx);
  return {previews,statuses,note,ctx,choose(value){ctx.selector.value=value;select();}};
}

for(const value of ['', ' ', '00', '1e0', '2']){
  test('an absent or invalid series selection does not fall back to another series: '+JSON.stringify(value),()=>{
    const h=fixture();
    h.choose(value);
    assert.deepEqual(h.previews,[[0]]);
    assert.equal(h.note.textContent,'');
    assert.deepEqual(h.statuses,['Nie wybrano serii.']);
    assert.equal(h.ctx.lastWheel,-Infinity);

    h.choose('0');
    h.choose('1');
    assert.deepEqual(h.previews,[[0],[0,'fixture-a'],[0,'fixture-b']]);
    assert.match(h.note.textContent,/InstanceNumber/);
    assert.deepEqual(h.statuses,['Nie wybrano serii.']);
  });
}
