const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' async function loadMedical('),end=source.indexOf(' function renderMedical(',start);
assert.ok(start>=0&&end>start);
for(const [offset,size] of [[0,50],[50,50],[50,12],[0,0]]){
 test('overlapping medical failure restores confirmed controls '+offset+'/'+size,async()=>{
  const mp={disabled:offset===0},mn={disabled:size<50},pending=[],ms={};
  const load=vm.runInNewContext('let medicalPatient={id:"synthetic"},medicalTicket=0,medicalOffset='+offset+',medicalRows=Array('+size+').fill({});\n'+source.slice(start,end)+'\nloadMedical',{mp,mn,ms,renderMedical(){},req:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))});
  const first=load(offset+50),second=load(offset+100);
  assert.equal(mp.disabled,true);assert.equal(mn.disabled,true);
  pending[1].reject(Error('synthetic failure'));await assert.rejects(second,/synthetic failure/);
  pending[0].resolve([]);await first;
  assert.equal(mp.disabled,offset===0);assert.equal(mn.disabled,size<50);
 });
}
