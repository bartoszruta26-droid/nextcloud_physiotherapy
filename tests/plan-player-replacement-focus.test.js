const assert = require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const PhysioPlanPlayer=require('../js/plan-player-core.js');

test('replacing playback keeps an external return target, not a control that will be hidden',()=>{
 const nodes=new Map();
 const document={activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,isConnected:true,hidden:true,checked:false,
   addEventListener(type,fn){this[type]=fn;},focus(){document.activeElement=this;},
   contains(node){return node?.id.startsWith('physio-player-');}});
  return nodes.get(id);
 }};
 const get=id=>document.getElementById(id);
 const window={addEventListener(){}};
 const source=fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8');
 vm.runInNewContext(source,{document,window,PhysioPlanPlayer,performance:{now:()=>0},clearInterval(){}});
 const show=title=>window.PhysioPlayerUI.open({items:[{title,durationSeconds:0}]});
 const first=get('fixture-first'), second=get('fixture-second'), close=get('physio-player-close');
 first.focus();show('Pierwszy plan');
 get('physio-player-next').focus();show('Drugi plan');
 assert.equal(get('physio-player-title').textContent,'Drugi plan');
 close.focus();close.click();
 assert.equal(document.activeElement,first);
 second.focus();show('Trzeci plan');close.click();
 assert.equal(document.activeElement,second);
});
