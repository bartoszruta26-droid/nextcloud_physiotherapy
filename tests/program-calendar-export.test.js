const test=require('node:test');
const assert=require('node:assert/strict');
const dates=require('../js/program-calendar-dates.js');
const time=require('../js/program-training-time.js');
const schedule=require('../js/program-training-schedule.js');
const zone=require('../js/program-calendar-timezone.js');
const event=require('../js/program-calendar-event.js');
const exp=require('../js/program-calendar-export.js');
function setup(){
 const s=schedule.create(dates,time);
 const input={id:'1',date:'2026-12-16',start:'09:00',duration:60,mode:'home',patientId:'SECRET',therapistId:'T',planId:'P',revision:1};
 s.add(input);
 const options={start:'2026-12-01',end:'2026-12-31',audience:'therapist',stamp:'2026-12-01T00:00:00Z',identity:id=>({uid:'physio-'+id.padStart(32,'0'),sequence:0})};
 return {s,input,options,p:exp.create(s,zone,event)};
}
test('pipeline resolves UTC and duration',()=>{const {p,options}=setup();const r=p.preview(options);assert.equal(r.blocked.length,0);assert.match(r.ready[0].ics,/DTSTART:20261216T080000Z/);assert.match(r.ready[0].ics,/DTEND:20261216T090000Z/);assert.doesNotMatch(r.ready[0].ics,/SECRET/);});
test('parallel sessions exported separately',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',patientId:'B'});assert.equal(p.preview(options).ready.length,2);});
test('partial failure does not discard valid sessions',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2'});const r=p.preview({...options,identity:id=>({uid:id==='2'?'bad':'physio-'+'a'.repeat(32),sequence:0})});assert.equal(r.ready.length,1);assert.deepEqual(r.blocked,[{sessionId:'2',reason:'invalid-event'}]);});
test('range limits export',()=>{const {p,options}=setup();assert.equal(p.preview({...options,end:'2026-12-15'}).ready.length,0);});
test('patient event opaque',()=>{const {p,options}=setup();assert.match(p.preview({...options,audience:'patient',patientId:'SECRET'}).ready[0].ics,/TRANSP:OPAQUE/);});
test('duration across midnight UTC',()=>{const {s,input,p,options}=setup();s.update({...input,start:'00:00'});assert.match(p.preview(options).ready[0].ics,/DTSTART:20261215T230000Z/);});

test('patient export excludes other patients',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',patientId:'B'});const r=p.preview({...options,audience:'patient',patientId:'B'});assert.deepEqual(r.ready.map(x=>x.sessionId),['2']);});
test('patient export requires scope',()=>{const {p,options}=setup();assert.throws(()=>p.preview({...options,audience:'patient'}));});
test('unknown patient has empty preview',()=>{const {p,options}=setup();assert.deepEqual(p.preview({...options,audience:'patient',patientId:'unknown'}),{ready:[],blocked:[]});});
test('duplicate UID blocked',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2'});const r=p.preview({...options,identity:()=>({uid:'physio-'+'a'.repeat(32),sequence:0})});assert.equal(r.ready.length,1);assert.deepEqual(r.blocked,[{sessionId:'2',reason:'invalid-event'}]);});
test('unknown audience rejected',()=>{const {p,options}=setup();assert.throws(()=>p.preview({...options,audience:'public'}));});

test('bundle contains one calendar and multiple events',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',patientId:'B'});const r=p.bundle(options);assert.equal(r.ics.match(/BEGIN:VCALENDAR/g).length,1);assert.equal(r.ics.match(/BEGIN:VEVENT/g).length,2);assert.equal(r.ics.match(/END:VEVENT/g).length,2);assert.ok(r.ics.endsWith('END:VCALENDAR\r\n'));assert.doesNotMatch(r.ics,/SECRET/);});
test('bundle refuses partial export on duplicate UID',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2'});const r=p.bundle({...options,identity:()=>({uid:'physio-'+'a'.repeat(32),sequence:0})});assert.equal(r.ics,null);assert.equal(r.blocked.length,1);});
test('bundle respects patient scope',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',patientId:'B'});const r=p.bundle({...options,audience:'patient',patientId:'B'});assert.deepEqual(r.ready.map(x=>x.sessionId),['2']);assert.equal(r.ics.match(/BEGIN:VEVENT/g).length,1);});
test('empty bundle does not produce invalid empty calendar',()=>{const {p,options}=setup();assert.equal(p.bundle({...options,end:'2026-12-15'}).ics,null);});

test('therapist bundle excludes other therapists',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',therapistId:'U'});assert.deepEqual(p.bundle({...options,therapistId:'T'}).ready.map(x=>x.sessionId),['1']);});
test('patient and therapist scopes intersect',()=>{const {s,input,p,options}=setup();s.add({...input,id:'2',therapistId:'U'});assert.deepEqual(p.bundle({...options,audience:'patient',patientId:'SECRET',therapistId:'U'}).ready.map(x=>x.sessionId),['2']);});
test('invalid therapist scope rejected',()=>{const {p,options}=setup();assert.throws(()=>p.bundle({...options,therapistId:''}));});
