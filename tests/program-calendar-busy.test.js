/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {parse}=require('../js/program-calendar-busy.js');
function row(start,end,extra=''){
 return {href:'/calendar/test.ics',calendarData:['BEGIN:VCALENDAR','BEGIN:VEVENT','DTSTART:'+start,'DTEND:'+end,extra,'END:VEVENT','END:VCALENDAR'].join('\r\n')};
}
let result=parse([row('20260329','20260330')],'therapist','Europe/Warsaw');
assert.equal(result.complete,true);
assert.equal(result.events[0].start,'2026-03-28T23:00:00Z');
assert.equal(result.events[0].end,'2026-03-29T22:00:00Z');
result=parse([row('20261025','20261026')],'therapist','Europe/Warsaw');
assert.equal(result.events[0].start,'2026-10-24T22:00:00Z');
assert.equal(result.events[0].end,'2026-10-25T23:00:00Z');
assert.equal(parse([row('20260230','20260301')],'therapist','Europe/Warsaw').complete,false);
assert.equal(parse([row('20260329','20260330')],'therapist').complete,false);
assert.equal(parse([row('20260329T100000Z','20260329T110000Z','TRANSP:TRANSPARENT')],'therapist').events.length,0);
assert.equal(parse([row('20260329T100000Z','20260329T110000Z','STATUS:CANCELLED')],'therapist').events.length,0);
assert.equal(parse([row('20260329T100000Z','20260329T110000Z','RRULE:FREQ=WEEKLY')],'therapist').complete,false);
console.log('Calendar busy interval tests passed');
