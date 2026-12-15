/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioDicomCine=require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('disabling a focused CINE action keeps focus in the single viewer',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
 const controls=source.match(/ function cineControls\(\)\{[\s\S]*?\n \}(?=\n const cine=)/)?.[0];
 assert.ok(controls);
 let focused;
 const node=()=>({disabled:false,focus(){focused=this;}});
 const cineStart=node(),cineStop=node(),viewport=node(),unrelated=node();
 const sandbox=vm.createContext({document:{get activeElement(){return focused;}},
  cineStart,cineStop,viewport,loop:{checked:false},fps:node(),image:{},
  index:0,files:[{},{}],cine:{active:false},PhysioDicomCine});
 const update=vm.runInContext(controls+'\ncineControls',sandbox);
 cineStart.focus();sandbox.cine.active=true;update();
 assert.equal(focused,cineStop);
 sandbox.cine.active=false;update();
 assert.equal(focused,cineStart);
 cineStop.focus();sandbox.index=1;update();
 assert.equal(focused,viewport);
 unrelated.focus();sandbox.index=0;sandbox.cine.active=true;update();
 assert.equal(focused,unrelated);
});
