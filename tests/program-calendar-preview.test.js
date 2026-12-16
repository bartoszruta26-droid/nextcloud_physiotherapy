/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const dates=require('../js/program-calendar-dates.js');
const preview=require('../js/program-calendar-preview.js');
const entry={day:1,id:'a',revision:2,state:'ready'};
const planner=(entries,plan={id:'a',revision:2})=>({list:()=>entries,open:()=>plan});
test('weekly preview uses Monday',()=>assert.deepEqual(preview.create(dates,planner([entry]),'2026-12-16','week').sessions,[{date:'2026-12-14',day:1,planId:'a',revision:2}]));
test('monthly preview uses first day',()=>assert.equal(preview.create(dates,planner([entry]),'2026-12-16','month').sessions[0].date,'2026-12-01'));
test('changed entries blocked',()=>assert.equal(preview.create(dates,planner([{...entry,state:'changed'}]),'2026-12-16','week').blocked.length,1));
test('revision mismatch blocked',()=>assert.equal(preview.create(dates,planner([entry],{id:'a',revision:3}),'2026-12-16','week').sessions.length,0));
test('outside week reported',()=>assert.deepEqual(preview.create(dates,planner([{...entry,day:8}]),'2026-12-16','week').outside,[8]));
test('outside February reported',()=>assert.deepEqual(preview.create(dates,planner([{...entry,day:29}]),'2027-02-01','month').outside,[29]));
test('empty preview',()=>assert.deepEqual(preview.create(dates,planner([]),'2026-12-16','week').sessions,[]));
test('invalid mode rejected',()=>assert.throws(()=>preview.create(dates,planner([]),'2026-12-16','year'),RangeError));
