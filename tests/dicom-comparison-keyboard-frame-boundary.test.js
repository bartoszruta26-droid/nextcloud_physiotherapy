/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const PhysioDicomMultiState = require('../apps/nextcloud_dicomplus/js/multiview-state.js');
const source = fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
function section(from,to){
 const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start);
 return source.slice(start,end);
}

test('comparison keyboard changes only the active frame and never queues a repeat at its bounds',()=>{
 const panels=[{number:0,index:1,group:{items:[0,1,2]}},
  {number:1,index:2,group:{items:[3,4,5,6]}}];
 const queued=[];
 const fn=vm.runInNewContext(section('  function navigate(', '\n  function jumpFrom(')+
  '\n(function handler(p, i, active){\n'+
  'let keydown; const surface={addEventListener(_, cb){keydown=cb;}};\n'+
  section("   surface.addEventListener('keydown',", "\n   select.addEventListener(")+
  '\nreturn key => keydown({key, preventDefault(){}});\n})',
  {PhysioDicomMultiState,enqueue:panel=>queued.push([panel.number,panel.index])});
 const left=fn(panels[0],0,0),rightWhileInactive=fn(panels[1],1,0);
 rightWhileInactive('Home');
 left('Home');
 left('Home');
 left('PageUp');
 left('End');
 left('End');
 left('PageDown');
 assert.deepEqual(panels.map(p=>p.index),[2,2]);
 assert.deepEqual(queued,[[0,0],[0,2]]);
 const right=fn(panels[1],1,1);
 fn(panels[0],0,1)('Home');
 right('End');
 right('PageDown');
 right('Home');
 right('PageUp');
 assert.deepEqual(panels.map(p=>p.index),[2,0]);
 assert.deepEqual(queued,[[0,0],[0,2],[1,3],[1,0]]);
});
