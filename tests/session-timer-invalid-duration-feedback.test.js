/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/session-timer.js'),'utf8');

function fixture(){
 let now=0,id=0;
 const jobs=new Map(), listeners=new Map(), reports=[];
 const input={value:'5',error:'',
  addEventListener(type,fn){listeners.set(type,fn);},
  setCustomValidity(text){this.error=text;},
  reportValidity(){reports.push(this.error);return false;},
 };
 const output={textContent:''};
 const root={querySelector(q){
  if(q==='input')return input;
  if(q==='output')return output;
  return {addEventListener(type,fn){listeners.set(q+type,fn);}};
 }};
 vm.runInNewContext(source,{document:{getElementById:()=>root},performance:{now:()=>now},
  setInterval(fn){const next=++id;jobs.set(next,fn);return next;},
  clearInterval(key){jobs.delete(key);},
 });
 return {input,output,reports,jobs,
  edit(value){input.value=value;listeners.get('input')?.();},
  click(action){listeners.get('[data-'+action+']click')();},
  advance(ms){now+=ms;for(const tick of [...jobs.values()])tick();},
 };
}

test('invalid new duration reports a correction without starting the local timer',()=>{
 for(const value of ['', '0', '-1', '1.5', '86401']){
  const f=fixture();
  f.edit(value);
  f.click('start');
  assert.equal(f.jobs.size,0);
  assert.equal(f.output.textContent,'0:00');
  assert.deepEqual(f.reports,['Wpisz czas w pełnych sekundach od 1 do 86400.']);
  f.edit('2');
  assert.equal(f.input.error,'');
  f.click('start');
  assert.equal(f.jobs.size,1);
  assert.equal(f.output.textContent,'0:02');
  assert.equal(f.reports.length,1);
 }
});

test('resuming a paused timer does not revalidate the input for a future countdown',()=>{
 const f=fixture();
 f.click('start');
 f.advance(1000);
 f.click('pause');
 f.edit('0');
 f.click('start');
 assert.equal(f.jobs.size,1);
 assert.equal(f.output.textContent,'0:04');
 assert.deepEqual(f.reports,[]);
 f.advance(4000);
 assert.equal(f.output.textContent,'0:00');
 f.click('start');
 assert.equal(f.jobs.size,0);
 assert.equal(f.reports.length,1);
});
