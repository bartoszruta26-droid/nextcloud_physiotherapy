/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const {slot,overlaps}=require('../js/program-training-time.js');
test('normal session',()=>assert.equal(slot('09:30',45).end,'10:15'));
test('midnight end',()=>assert.equal(slot('23:30',30).end,'24:00'));
test('invalid starts',()=>{for(const s of ['24:00','9:00','12:60',null])assert.throws(()=>slot(s,30),RangeError);});
test('invalid durations',()=>{for(const d of [0,-1,1.5,NaN,'30'])assert.throws(()=>slot('09:00',d),RangeError);});
test('cross-midnight rejected',()=>assert.throws(()=>slot('23:30',31),RangeError));
test('overlapping slots',()=>assert.equal(overlaps(slot('09:00',60),slot('09:30',60)),true));
test('adjacent slots',()=>assert.equal(overlaps(slot('09:00',60),slot('10:00',30)),false));
test('contained slot',()=>assert.equal(overlaps(slot('09:00',90),slot('09:15',15)),true));
test('disjoint slots',()=>assert.equal(overlaps(slot('09:00',30),slot('11:00',30)),false));
