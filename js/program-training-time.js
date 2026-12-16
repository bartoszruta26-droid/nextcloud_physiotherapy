/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function minutes(value){
  if(typeof value!=='string'||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value))throw new RangeError('Invalid start time');
  const [h,m]=value.split(':').map(Number);return h*60+m;
 }
 function slot(start,duration){
  const from=minutes(start);
  if(!Number.isSafeInteger(duration)||duration<1||duration>1440||from+duration>1440)throw new RangeError('Invalid duration');
  const to=from+duration;
  return Object.freeze({start,duration,from,to,end:String(Math.floor(to/60)).padStart(2,'0')+':'+String(to%60).padStart(2,'0')});
 }
 function overlaps(a,b){
  const x=slot(a.start,a.duration),y=slot(b.start,b.duration);
  return x.from<y.to&&y.from<x.to;
 }
 function warnings(a,b){
  const modes=['home','individual','group'];
  if(!modes.includes(a.mode)||!modes.includes(b.mode))throw new RangeError('Invalid training mode');
  if(typeof a.date!=='string'||typeof b.date!=='string'||!a.date||!b.date)throw new RangeError('Missing date');
  if(a.date!==b.date||!overlaps(a,b))return [];
  const same=(x,y)=>typeof x==='string'&&x.length>0&&x===y;
  const result=[];
  if(same(a.patientId,b.patientId))result.push('patient-overlap');
  const sharedGroup=a.mode==='group'&&b.mode==='group'&&same(a.groupId,b.groupId);
  if(a.mode!=='home'&&b.mode!=='home'&&same(a.therapistId,b.therapistId)&&!sharedGroup)result.push('therapist-overlap');
  return result;
 }
 const api=Object.freeze({slot,overlaps,warnings});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramTrainingTime=api;
})(globalThis);
