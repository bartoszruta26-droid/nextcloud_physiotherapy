/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function searchKey('),end=source.indexOf(' async function load(){',start);
assert.ok(start>=0&&end>start);
function fixture(){
 const fields=['givenName','familyName','birthDate','phone','email'];
 const row={id:'synthetic',revision:1,givenName:'Fixture',familyName:'Example',birthDate:'',phone:'',email:'',archived:false};
 const elements=Object.fromEntries([...fields,'id','revision'].map(k=>[k,{value:String(row[k])}]));
 let archive,resolve,resets=0,loads=0;
 const form={elements,reset(){resets++;}};
 const render=vm.runInNewContext(source.slice(start,end)+'\nrender',{fields,rows:[row],form,list:{replaceChildren(){}},search:{value:''},state:{value:'all'},pageLoaded:true,medicalPatient:null,el:()=>({}),button(p,label,fn){if(label==='Archiwizuj')archive=fn;},confirm:()=>true,req:()=>new Promise(r=>resolve=r),load:async()=>{loads++;}});
 render();
 return {elements,archive,resolve:()=>resolve({}),resets:()=>resets,loads:()=>loads};
}
for(const [field,value] of [['givenName','New'],['familyName','New'],['phone','123'],['email','fixture@example.invalid'],['birthDate','2000-01-01'],['revision','2'],['id','other']]){
 test('archive preserves changed '+field,async()=>{const h=fixture();const p=h.archive();h.elements[field].value=value;h.resolve();await p;assert.equal(h.resets(),0);assert.equal(h.elements[field].value,value);assert.equal(h.loads(),1);});
}
test('archive clears unchanged selected record',async()=>{const h=fixture();const p=h.archive();h.resolve();await p;assert.equal(h.resets(),1);assert.equal(h.loads(),1);});
