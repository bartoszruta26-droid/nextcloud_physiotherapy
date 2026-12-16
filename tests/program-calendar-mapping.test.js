const test=require('node:test');
const assert=require('node:assert/strict');
const {normalize,snapshot}=require('../js/program-calendar-mapping.js');
const base={sessionId:'s1',calendarId:'c1',uid:'physio-'+'a'.repeat(32),etag:'"v1"',sequence:0};
test('valid mapping roundtrip',()=>assert.deepEqual(normalize(base),base));
test('clinical fields not retained',()=>assert.deepEqual(normalize({...base,patientName:'Example',diagnosis:'Example'}),base));
test('mapping immutable',()=>assert.equal(Object.isFrozen(normalize(base)),true));
test('weak etag rejected',()=>assert.throws(()=>normalize({...base,etag:'W/"v1"'})));
test('invalid uid rejected',()=>assert.throws(()=>normalize({...base,uid:'bad'})));
test('invalid sequence rejected',()=>assert.throws(()=>normalize({...base,sequence:-1})));
test('duplicate session in calendar rejected',()=>assert.throws(()=>snapshot([base,{...base,uid:'physio-'+'b'.repeat(32)}])));
test('duplicate uid in calendar rejected',()=>assert.throws(()=>snapshot([base,{...base,sessionId:'s2'}])));
test('same session across separate calendars allowed',()=>assert.equal(snapshot([base,{...base,calendarId:'c2'}]).length,2));
test('invalid snapshot rejected',()=>assert.throws(()=>snapshot(null)));

const {create}=require('../js/program-calendar-mapping.js');
test('conditional insert and lookup',()=>{const m=create();assert.equal(m.put(base),true);assert.deepEqual(m.find('c1','s1'),base);assert.equal(m.put(base),false);});
test('stale update rejected',()=>{const m=create([base]);assert.equal(m.put({...base,etag:'"v2"'},'"old"'),false);assert.deepEqual(m.list(),[base]);});
test('matching update accepted',()=>{const m=create([base]);assert.equal(m.put({...base,etag:'"v2"',sequence:1},base.etag),true);assert.equal(m.find('c1','s1').sequence,1);});
test('uid replacement rejected',()=>{const m=create([base]);assert.equal(m.put({...base,uid:'physio-'+'b'.repeat(32)},base.etag),false);});
test('sequence rollback rejected',()=>{const m=create([{...base,sequence:2}]);assert.equal(m.put(base,base.etag),false);});
test('conditional removal scoped to calendar',()=>{const m=create([base,{...base,calendarId:'c2'}]);assert.equal(m.remove('c1','s1','"old"'),false);assert.equal(m.remove('c1','s1',base.etag),true);assert.equal(m.list().length,1);assert.equal(m.list()[0].calendarId,'c2');});
test('duplicate uid update leaves snapshot unchanged',()=>{const m=create([base]);assert.throws(()=>m.put({...base,sessionId:'s2'}));assert.deepEqual(m.list(),[base]);});

test('calendar snapshot excludes other calendars',()=>{const m=create([base,{...base,calendarId:'c2'}]);assert.deepEqual(m.forCalendar('c1'),[base]);assert.deepEqual(m.forCalendar('unknown'),[]);});
test('calendar snapshot immutable and independent of later writes',()=>{const m=create([base]);const before=m.forCalendar('c1');assert.equal(Object.isFrozen(before),true);m.remove('c1','s1',base.etag);assert.equal(before.length,1);assert.equal(m.forCalendar('c1').length,0);});
