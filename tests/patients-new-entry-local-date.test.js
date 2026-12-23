/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {test}=require('node:test');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function resetEntry(){');
const end=source.indexOf('\n async function openMedical(',start);
assert.ok(start>=0&&end>start);
const reset=source.slice(start,end);

const child=`
 const vm=require('node:vm');
 const assert=require('node:assert/strict');
 const {code,instant,expect}=JSON.parse(process.argv[1]);
 const day=new Date(instant);
 // Confirm the synthetic timezone straddles the UTC date boundary.
 assert.notEqual(day.toISOString().slice(0,10),expect);
 const mf={elements:{corrects:{value:'synthetic-old'},kind:{value:'correction'},
  eventDate:{value:'2000-01-01'}},reset(){}};
 class FixedDate extends Date { constructor(){super(instant);} }
 vm.runInNewContext(code+'\\nresetEntry();',{mf,Date:FixedDate,renderDetailInputs(){}});
 process.stdout.write(JSON.stringify({
  date:mf.elements.eventDate.value,kind:mf.elements.kind.value,corrects:mf.elements.corrects.value,
 }));
`;

for(const [zone,instant,expect] of [
 ['Europe/Warsaw','2026-12-31T23:30:00Z','2027-01-01'],
 ['America/Los_Angeles','2027-01-01T04:30:00Z','2026-12-31'],
]){
 test('new entry uses the local calendar day in '+zone,()=>{
  const run=spawnSync(process.execPath,['-e',child,JSON.stringify({code:reset,instant,expect})],{
   env:{...process.env,TZ:zone},encoding:'utf8',timeout:3000,
  });
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout),{date:expect,kind:'visit',corrects:''});
 });
}
