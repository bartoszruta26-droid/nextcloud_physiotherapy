/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
const read=snippet=>{const line=src.split('\n').find(x=>x.includes(snippet));assert.ok(line,snippet);return line;};

test('a blank numeric draft cell stays blank when controls are rebuilt; zero remains an explicit number',()=>{
 const create=vm.runInNewContext(read('function editInput(')+'\neditInput',{
  el(_parent,tag){return {tag,addEventListener(name,fn){this[name]=fn;}};}
 });
 let model=4;
 const input=create({},'Synthetic field',model,v=>model=v,'number',100);
 assert.equal(input.required,true);
 input.value='';
 input.input();
 assert.equal(model,'');
 const rebuilt=create({},'Synthetic field',model,v=>model=v,'number',100);
 assert.equal(rebuilt.value,'');
 rebuilt.value='0';
 rebuilt.input();
 assert.equal(model,0);
});

test('synthetic submit is blocked when the form reports a required number missing',async()=>{
 let submit,calls=0,prevented=false;
 vm.runInNewContext(read("form.addEventListener('submit'"),{
  form:{checkValidity:()=>false,addEventListener(_name,fn){submit=fn;},
   querySelector(){return {disabled:false};},elements:{id:{value:''},title:{value:'Fixture'},description:{value:''}}},
  draftSignature:()=>'',req:async()=>{calls++;throw Error('unexpected write');},api:'/fixture',
  revision:0,draft:[{sets:''}],status:{}
 });
 await submit({preventDefault(){prevented=true;}});
 assert.equal(prevented,true);
 assert.equal(calls,0);
});
