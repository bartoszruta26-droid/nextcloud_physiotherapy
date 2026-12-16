/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../js/program-training-schedule.js');
const make=()=>create(require('../js/program-calendar-dates.js'),require('../js/program-training-time.js'));
const s=(extra={})=>({id:'1',date:'2026-12-16',start:'09:00',duration:60,mode:'home',patientId:'A',therapistId:'T',planId:'P',revision:1,...extra});
test('parallel home sessions retained',()=>{const p=make();p.add(s());assert.deepEqual(p.add(s({id:'2',patientId:'B'})),[]);assert.equal(p.list().length,2);});
test('supervised overlap warns without blocking',()=>{const p=make();p.add(s({mode:'individual'}));assert.deepEqual(p.add(s({id:'2',mode:'individual',patientId:'B'})),[{sessionId:'1',kind:'therapist-overlap'}]);assert.equal(p.list().length,2);});
test('duplicate rejected',()=>{const p=make();p.add(s());assert.throws(()=>p.add(s()));});
test('update excludes self',()=>{const p=make();p.add(s());assert.deepEqual(p.update(s({start:'10:00'})),[]);assert.equal(p.list()[0].start,'10:00');});
test('missing update rejected',()=>assert.throws(()=>make().update(s())));
test('invalid input leaves draft unchanged',()=>{const p=make();p.add(s());assert.throws(()=>p.update(s({date:'2026-02-30'})));assert.equal(p.list()[0].date,'2026-12-16');});
test('sort and removal',()=>{const p=make();p.add(s({start:'11:00'}));p.add(s({id:'2'}));assert.equal(p.list()[0].id,'2');assert.equal(p.remove('2'),true);});
test('draft isolation',()=>{const p=make(),q=make();const input=s();p.add(input);input.patientId='B';assert.equal(p.list()[0].patientId,'A');assert.equal(q.list().length,0);p.clear();assert.equal(p.list().length,0);});
test('group requires identifier',()=>assert.throws(()=>make().add(s({mode:'group'}))));
test('invalid revision rejected',()=>assert.throws(()=>make().add(s({revision:0}))));

test('range includes both boundaries and excludes outside dates',()=>{const p=make();p.add(s({date:'2026-12-15'}));p.add(s({id:'2',date:'2026-12-16'}));p.add(s({id:'3',date:'2026-12-17'}));assert.deepEqual(p.range('2026-12-16','2026-12-17').map(x=>x.id),['2','3']);});
test('range rejects reversed and invalid dates',()=>{const p=make();assert.throws(()=>p.range('2026-12-17','2026-12-16'));assert.throws(()=>p.range('2026-02-30','2026-03-01'));});
test('range returns independent collection',()=>{const p=make();p.add(s());p.range('2026-12-16','2026-12-16').pop();assert.equal(p.list().length,1);});

test('conflicts exclude parallel home sessions for different patients',()=>{const p=make();p.add(s());p.add(s({id:'2',patientId:'B'}));assert.deepEqual(p.conflicts(),[]);});
test('conflicts report each pair once in deterministic order',()=>{const p=make();p.add(s({id:'2',mode:'individual'}));p.add(s({mode:'individual'}));assert.deepEqual(p.conflicts(),[{firstId:'1',secondId:'2',kind:'patient-overlap'},{firstId:'1',secondId:'2',kind:'therapist-overlap'}]);});
test('conflicts recomputed after update and removal',()=>{const p=make();p.add(s());p.add(s({id:'2'}));assert.equal(p.conflicts().length,1);p.update(s({id:'2',start:'10:00'}));assert.deepEqual(p.conflicts(),[]);p.update(s({id:'2'}));p.remove('1');assert.deepEqual(p.conflicts(),[]);});
test('shared group does not block therapist',()=>{const p=make();p.add(s({mode:'group',groupId:'G'}));p.add(s({id:'2',mode:'group',groupId:'G',patientId:'B'}));assert.deepEqual(p.conflicts(),[]);});
test('conflicts do not survive clear',()=>{const p=make();p.add(s());p.add(s({id:'2'}));p.clear();assert.deepEqual(p.conflicts(),[]);});

test('optimized conflicts match exhaustive reference across mixed dates and modes',()=>{
 const p=make(),time=require('../js/program-training-time.js');
 for(let i=0;i<120;i++){
  const mode=['home','individual','group'][i%3];
  p.add(s({id:String(i).padStart(3,'0'),date:'2026-12-'+String(16+i%4),start:String(8+i%6).padStart(2,'0')+':00',duration:30+(i%4)*30,mode,groupId:'G'+i%2,patientId:'P'+i%7,therapistId:'T'+i%3}));
 }
 const items=p.list().sort((a,b)=>a.id.localeCompare(b.id)),expected=[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)for(const kind of time.warnings(items[i],items[j]))expected.push({firstId:items[i].id,secondId:items[j].id,kind});
 assert.deepEqual(p.conflicts(),expected);
});
test('adjacent intervals and midnight boundary do not overlap',()=>{const p=make();p.add(s({start:'22:00'}));p.add(s({id:'2',start:'23:00'}));p.add(s({id:'3',date:'2026-12-17',start:'00:00'}));assert.deepEqual(p.conflicts(),[]);});
test('nested intervals are not skipped by sweep',()=>{const p=make();p.add(s({duration:240}));p.add(s({id:'2',start:'10:00',duration:15}));p.add(s({id:'3',start:'12:00',duration:15}));assert.deepEqual(p.conflicts().map(x=>[x.firstId,x.secondId]),[['1','2'],['1','3']]);});

test('filter patient exact match',()=>{const p=make();p.add(s());p.add(s({id:'2',patientId:'B'}));assert.deepEqual(p.filter({patientId:'A'}).map(x=>x.id),['1']);});
test('filter therapist exact match',()=>{const p=make();p.add(s());p.add(s({id:'2',therapistId:'U'}));assert.deepEqual(p.filter({therapistId:'U'}).map(x=>x.id),['2']);});
test('filter combines criteria and inclusive bounds',()=>{const p=make();p.add(s());p.add(s({id:'2',date:'2026-12-17'}));p.add(s({id:'3',patientId:'B'}));assert.deepEqual(p.filter({patientId:'A',therapistId:'T',start:'2026-12-16',end:'2026-12-16'}).map(x=>x.id),['1']);});
test('filter supports open date bounds',()=>{const p=make();p.add(s());p.add(s({id:'2',date:'2026-12-17'}));assert.equal(p.filter({start:'2026-12-17'}).length,1);assert.equal(p.filter({end:'2026-12-16'}).length,1);});
test('filter rejects invalid criteria',()=>{const p=make();for(const criteria of [{patientId:''},{therapistId:null},{start:'2026-02-30'},{start:'2026-12-17',end:'2026-12-16'}])assert.throws(()=>p.filter(criteria));});
test('filter unknown patient returns empty and no criteria returns all',()=>{const p=make();p.add(s());assert.deepEqual(p.filter({patientId:'unknown'}),[]);assert.deepEqual(p.filter(),p.list());});
