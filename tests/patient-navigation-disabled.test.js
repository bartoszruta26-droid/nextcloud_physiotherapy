const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf("prev.addEventListener('click'"),end=source.indexOf('\n form.addEventListener',start);
assert.ok(start>=0&&end>start);
for(const [offset,disabled,expected] of [[0,true,[]],[100,true,[]],[100,false,[0,200]],[200,false,[100,300]]]){
 test('patient navigation '+offset+' disabled='+disabled,async()=>{
  const callbacks=[],requests=[];
  const control=()=>({disabled,addEventListener(_,fn){callbacks.push(fn);}});
  vm.runInNewContext(source.slice(start,end),{prev:control(),next:control(),offset,status:{},loadPage:async n=>requests.push(n)});
  callbacks.forEach(fn=>fn());
  assert.deepEqual(requests,expected);
 });
}
