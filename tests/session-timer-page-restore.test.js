/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/session-timer.js'),'utf8');

function fixture(){
 let now=0,id=0;
 const timers=new Map(), actions={}, events={};
 const input={value:'5'}, output={textContent:''};
 const root={querySelector(q){
  if(q==='input')return input;
  if(q==='output')return output;
  return {addEventListener(_,fn){actions[q]=fn;}};
 }};
 vm.runInNewContext(source,{
  document:{getElementById:()=>root,addEventListener(){}},
  addEventListener(name,fn){events[name]=fn;},
  performance:{now:()=>now},
  setInterval(fn){const handle=id++;timers.set(handle,fn);return handle;},
  clearInterval(handle){timers.delete(handle);},
 });
 return {output,time(ms){now=ms;},press(name){actions['[data-'+name+']']();},
  restore(persisted=true){events.pageshow?.({persisted});},running:()=>timers.size};
}

test('return from the page cache updates the timer without waiting for a tick',()=>{
 const h=fixture();h.press('start');h.time(2200);h.restore();h.restore();
 assert.equal(h.output.textContent,'0:03');
 assert.equal(h.running(),1);
 h.time(5000);h.restore();
 assert.equal(h.output.textContent,'0:00');
 assert.equal(h.running(),0);
});

test('return from the page cache does not resume a paused or reset countdown',()=>{
 const h=fixture();h.press('start');h.time(1000);h.press('pause');h.time(10000);h.restore();
 assert.equal(h.output.textContent,'0:04');assert.equal(h.running(),0);
 h.press('reset');h.restore();
 assert.equal(h.output.textContent,'0:00');assert.equal(h.running(),0);
});

test('a normal page-show event does not change a running clock',()=>{
 const h=fixture();h.press('start');h.time(2200);h.restore(false);
 assert.equal(h.output.textContent,'0:05');assert.equal(h.running(),1);
});
