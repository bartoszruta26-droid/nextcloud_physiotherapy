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
 const api=Object.freeze({slot,overlaps});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramTrainingTime=api;
})(globalThis);
