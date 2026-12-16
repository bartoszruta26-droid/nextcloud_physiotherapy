/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function date(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new RangeError('Invalid date');
  const d=new Date(value+'T00:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value||d.getUTCFullYear()<1900||d.getUTCFullYear()>9998)throw new RangeError('Invalid date');
  return d;
 }
 const format=d=>d.toISOString().slice(0,10);
 function addDays(value,offset){
  const d=date(value);
  if(!Number.isSafeInteger(offset)||Math.abs(offset)>366)throw new RangeError('Invalid offset');
  d.setUTCDate(d.getUTCDate()+offset);
  const result=format(d);date(result);return result;
 }
 function week(value){
  const d=date(value),start=addDays(value,-((d.getUTCDay()+6)%7));
  return Array.from({length:7},(_,i)=>addDays(start,i));
 }
 function month(value){
  const d=date(value),start=value.slice(0,7)+'-01';
  d.setUTCMonth(d.getUTCMonth()+1,0);
  return Array.from({length:d.getUTCDate()},(_,i)=>addDays(start,i));
 }
 const api=Object.freeze({addDays,week,month});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarDates=api;
})(globalThis);
