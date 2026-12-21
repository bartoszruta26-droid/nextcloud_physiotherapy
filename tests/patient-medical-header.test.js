const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' async function openMedical('),end=source.indexOf(' async function loadMedical(',start);
assert.ok(start>=0&&end>start);
for(const [row,name] of [[{givenName:'Fixture'},'Fixture'],[{familyName:'Example'},'Example'],[{givenName:null,familyName:'Example'},'Example'],[{givenName:'Fixture',familyName:'Example',archived:true},'Fixture Example']]){
 test('medical header '+JSON.stringify(row),async()=>{
  const mt={},mf={},medical={hidden:true};
  const open=vm.runInNewContext('let medicalPatient=null,medicalOpener=null;\n'+source.slice(start,end)+'\nopenMedical',{mt,mf,medical,document:{activeElement:null},closeMedical(){},resetEntry(){},loadMedical:async()=>{}});
  await open(row);assert.equal(mt.textContent,name);assert.equal(medical.hidden,false);assert.equal(mf.hidden,row.archived);
 });
}
for(const [role,archived,hidden] of [['read',false,true],['read',true,true],['append',false,false],['append',true,true],['manage',false,false]]){
 test('history remains available with role '+role+' archived='+archived,async()=>{
  const mf={dataset:{role}},medical={hidden:true};
  let loads=0;
  const open=vm.runInNewContext('let medicalPatient=null,medicalOpener=null;\n'+source.slice(start,end)+'\nopenMedical',{
   mt:{},mf,medical,document:{activeElement:null},closeMedical(){},resetEntry(){},loadMedical:async()=>{loads++}
  });
  await open({archived});
  assert.equal( medical.hidden,false);
  assert.equal(mf.hidden,hidden);
  assert.equal(loads,1);
 });
}
