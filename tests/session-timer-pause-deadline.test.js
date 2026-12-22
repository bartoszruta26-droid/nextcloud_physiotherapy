/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/session-timer.js'),'utf8');

function fixture(){
 let now=0,id=0;
 const timers=new Map(),scheduled=[],actions={};
 const input={value:'5'}, output={textContent:''};
 const root={querySelector(q){
  if(q==='input')return input;
  if(q==='output')return output;
  return {addEventListener(_,fn){actions[q]=fn;}};
 }};
 vm.runInNewContext(source,{
  document:{getElementById:()=>root},performance:{now:()=>now},
  setInterval(fn){const handle=id++;timers.set(handle,fn);scheduled.push(fn);return handle;},
  clearInterval(handle){timers.delete(handle);},
 });
 return {input,output,time(ms){now=ms;},press(name){actions['[data-'+name+']']();},
  stale(i){scheduled[i]();},running:()=>timers.size};
}

test('pause at or after the deadline settles elapsed time before the queued tick',()=>{
 for(const at of [5000,5001]){
  const h=fixture();h.press('start');h.time(at);
  assert.equal(h.output.textContent,'0:05','no tick has updated the stale display');
  h.press('pause');
  assert.equal(h.output.textContent,'0:00');assert.equal(h.running(),0);
  h.input.value='2';h.press('start');
  h.time(at+1000);h.stale(0);
  assert.equal(h.output.textContent,'0:02','the old tick must not change the new duration');
  assert.equal(h.running(),1);
  h.stale(1);assert.equal(h.output.textContent,'0:01');
 }
});

test('pause just before the deadline resumes the last millisecond, not a new duration',()=>{
 const h=fixture();h.press('start');h.time(4999);h.press('pause');
 assert.equal(h.output.textContent,'0:01');assert.equal(h.running(),0);
 h.input.value='2';h.time(9000);h.press('start');
 assert.equal(h.output.textContent,'0:01');assert.equal(h.running(),1);
 h.time(9001);h.stale(1);
 assert.equal(h.output.textContent,'0:00');assert.equal(h.running(),0);
});
