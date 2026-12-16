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

const {warnings}=require('../js/program-training-time.js');
const session=(extra={})=>({date:'2026-12-16',start:'09:00',duration:60,mode:'individual',patientId:'A',therapistId:'T',...extra});
test('parallel home sessions allowed',()=>assert.deepEqual(warnings(session({mode:'home'}),session({mode:'home',patientId:'B'})),[]));
test('home and supervised may overlap',()=>assert.deepEqual(warnings(session(),session({mode:'home',patientId:'B'})),[]));
test('same patient overlap warns even at home',()=>assert.deepEqual(warnings(session({mode:'home'}),session({mode:'home'})),['patient-overlap']));
test('same therapist supervised overlap warns',()=>assert.deepEqual(warnings(session(),session({patientId:'B'})),['therapist-overlap']));
test('different therapists allowed',()=>assert.deepEqual(warnings(session(),session({patientId:'B',therapistId:'U'})),[]));
test('same group allowed',()=>assert.deepEqual(warnings(session({mode:'group',groupId:'G'}),session({mode:'group',groupId:'G',patientId:'B'})),[]));
test('different groups warn',()=>assert.deepEqual(warnings(session({mode:'group',groupId:'G'}),session({mode:'group',groupId:'H',patientId:'B'})),['therapist-overlap']));
test('different dates allowed',()=>assert.deepEqual(warnings(session(),session({date:'2026-12-17'})),[]));
test('unknown mode rejected',()=>assert.throws(()=>warnings(session(),session({mode:'unknown'})),RangeError));
