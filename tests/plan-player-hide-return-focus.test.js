/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioPlanPlayer=require('../js/plan-player-core.js');
const src=fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8');
function events(fields={}){
 const handlers=new Map();
 return {...fields,addEventListener(key,fn){handlers.set(key,fn);},fire(key,argument){return handlers.get(key)?.(argument);}};
}
function fixture(){
 const nodes=new Map(),timers=new Map(),moves=[];
 let serial=0,now=0;
 const root={hidden:true,contains:()=>false};
 const document=events({hidden:false,body:{id:'body'},getElementById(id){
  if(id==='physio-plan-player')return root;
  if(!nodes.has(id))nodes.set(id,events({id,focus(){this.document.activeElement=this;moves.push(id);},document}));
  return nodes.get(id);
 }});
 const window=events({});
 const get=id=>document.getElementById('physio-player-'+id);
 vm.runInNewContext(src,{document,window,PhysioPlanPlayer,performance:{now:()=>now},
   setInterval(fn){timers.set(++serial,fn);return serial;},clearInterval(id){timers.delete(id);}});
 const open=()=>window.PhysioPlayerUI.open({items:[{title:'Fikcyjny krok',durationSeconds:5}]});
 const hide=ms=>{now=ms;document.hidden=true;document.fire('visibilitychange');};
 const show=()=>{document.hidden=false;document.fire('visibilitychange');};
 open();get('start').focus();get('start').fire('click');
 assert.equal(document.activeElement,get('pause'));
 return {document,window,get,open,hide,show,moves,timers};
}
for(const [time,target,clock] of [[1200,'start','0:04'],[5000,'next','0:00']]){
 test('return focuses available '+target+' without starting the clock',()=>{
  const h=fixture();h.hide(time);
  h.document.activeElement=h.document.body; // Some browsers blur a newly disabled button.
  h.window.fire('pagehide'); // A duplicate hide must not lose the saved focus origin.
  h.show();
  assert.equal(h.document.activeElement,h.get(target));
  assert.equal(h.get('clock').textContent,clock);
  assert.equal(h.timers.size,0);
  const moves=h.moves.length;
  h.window.fire('pageshow',{persisted:true});
  assert.equal(h.moves.length,moves);
 });
}
test('return does not steal focus or recover a previous player',()=>{
 const first=fixture();first.hide(1200);
 const outside={id:'external'};
 first.document.activeElement=outside;
 first.show();
 assert.equal(first.document.activeElement,outside);
 assert.equal(first.timers.size,0);
 const second=fixture();second.hide(1200);second.open();
 second.document.activeElement=second.document.body;
 second.show();
 assert.equal(second.document.activeElement,second.document.body);
 assert.equal(second.timers.size,0);
});
