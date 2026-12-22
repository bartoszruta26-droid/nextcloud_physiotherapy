const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../apps/nextcloud_patients/js/visit-calendar.js'),'utf8');
function setup(rows=[],status=207) {
 const calls = [];
 const ctx = {
  OC:{requestToken:'token'}, crypto:{randomUUID:()=> 'opaque'},
  fetch:async (url,options)=>{
   calls.push(options);
   return {status:options.method==='PUT'?201:status,text:async()=>''};
  },
  DOMParser:class {
   parseFromString(){return {documentElement:{namespaceURI:'DAV:',localName:'multistatus'},getElementsByTagNameNS:()=>rows};}
  }
 };
 vm.runInNewContext(source.replace('const panel =', 'Object.assign(globalThis,{slot,reserve,event}); return; const panel ='),ctx);
 return {...ctx,calls};
}
test('reject invalid dates and durations',()=>{
 const {slot}=setup();
 assert.throws(()=>slot('2026-02-31T12:00',60));
 for(const n of [4,481,5.5]) assert.throws(()=>slot('2026-01-01T10:00',n));
});
test('check before private creation, preserve elapsed duration',async()=>{
 const {slot,reserve,calls,event}=setup();
 const range=slot('2026-01-01T23:30',60);
 assert.equal(range.end-range.start,3600000);
 await reserve('/calendar/',range,true);
 assert.deepEqual(calls.map(c=>c.method),['REPORT','PUT']);
 assert.match(calls[0].body,/time-range/);
 assert.equal(calls[1].headers['If-None-Match'],'*');
 assert.match(calls[1].body,/SUMMARY:Rezerwacja\r\nCLASS:PRIVATE/);
 assert.match(calls[1].body,/TRIGGER:-PT15M/);
 assert.doesNotMatch(event(range,'opaque',false),/VALARM/);
});
for(const [name,rows,status] of [['busy',[{}],207],['denied',[],403]]) {
 test(name+' prevents write',async()=>{
  const {slot,reserve,calls}=setup(rows,status);
  await assert.rejects(reserve('/calendar/',slot('2026-01-01T12:00',60),false));
  assert.equal(calls.length,1);
 });
}
