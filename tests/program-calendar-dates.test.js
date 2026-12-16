/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const {addDays,week,month}=require('../js/program-calendar-dates.js');
test('leap February',()=>assert.equal(month('2028-02-15').length,29));
test('ordinary February',()=>assert.equal(month('2027-02-15').length,28));
test('30 day month',()=>assert.equal(month('2026-04-30').length,30));
test('31 day month',()=>assert.equal(month('2026-12-01').at(-1),'2026-12-31'));
test('week crosses year',()=>assert.deepEqual(week('2027-01-01'),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']));
test('civil date across DST',()=>assert.equal(addDays('2026-03-29',1),'2026-03-30'));
test('reject invalid dates',()=>{for(const v of ['2026-02-29','2026-04-31','2026-1-01',null])assert.throws(()=>month(v),RangeError);});
test('reject invalid offsets',()=>{for(const v of [1.5,367,NaN])assert.throws(()=>addDays('2026-12-16',v),RangeError);});
