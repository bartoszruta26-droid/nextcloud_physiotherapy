/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function normalize(input){
  if(!input||typeof input!=='object')throw new RangeError('Invalid mapping');
  const {sessionId,calendarId,uid,etag,sequence}=input;
  for(const value of [sessionId,calendarId])if(typeof value!=='string'||!value.trim()||value.length>128||/[\x00-\x1f\x7f]/.test(value))throw new RangeError('Invalid identifier');
  if(typeof uid!=='string'||!/^physio-[a-f0-9]{32}$/.test(uid))throw new RangeError('Invalid UID');
  if(typeof etag!=='string'||!/^"[\x21\x23-\x7e]+"$/.test(etag))throw new RangeError('Invalid ETag');
  if(!Number.isInteger(sequence)||sequence<0||sequence>2147483647)throw new RangeError('Invalid sequence');
  return Object.freeze({sessionId,calendarId,uid,etag,sequence});
 }
 function snapshot(items){
  if(!Array.isArray(items)||items.length>10000)throw new RangeError('Invalid snapshot');
  const keys=new Set(),uids=new Set();
  return Object.freeze(items.map(input=>{
   const item=normalize(input),key=JSON.stringify([item.calendarId,item.sessionId]),uidKey=JSON.stringify([item.calendarId,item.uid]);
   if(keys.has(key)||uids.has(uidKey))throw new RangeError('Duplicate mapping');
   keys.add(key);uids.add(uidKey);return item;
  }));
 }
 function create(initial=[]){
  let items=snapshot(initial);
  return Object.freeze({
   list:()=>items,
   forCalendar:calendarId=>Object.freeze(items.filter(x=>x.calendarId===calendarId)),
   find:(calendarId,sessionId)=>items.find(x=>x.calendarId===calendarId&&x.sessionId===sessionId)||null,
   put(input,expectedEtag=null){
    const item=normalize(input);
    const old=items.find(x=>x.calendarId===item.calendarId&&x.sessionId===item.sessionId);
    if((old?.etag??null)!==expectedEtag)return false;
    if(old&&(old.uid!==item.uid||item.sequence<old.sequence))return false;
    items=snapshot([...items.filter(x=>x!==old),item]);return true;
   },
   remove(calendarId,sessionId,expectedEtag){
    const old=items.find(x=>x.calendarId===calendarId&&x.sessionId===sessionId);
    if(!old||old.etag!==expectedEtag)return false;
    items=snapshot(items.filter(x=>x!==old));return true;
   }
  });
 }
 const api=Object.freeze({normalize,snapshot,create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarMapping=api;
})(globalThis);
