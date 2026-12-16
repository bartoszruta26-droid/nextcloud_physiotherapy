/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function utc(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))throw new RangeError('Expected UTC timestamp');
  const d=new Date(value);
  if(!Number.isFinite(d.getTime())||d.toISOString()!==value.slice(0,-1)+'.000Z')throw new RangeError('Invalid timestamp');
  return value.replace(/[-:]/g,'');
 }
 function serialize({uid,start,end,stamp,sequence=0,mode,audience}){
  if(typeof uid!=='string'||!/^physio-[a-f0-9]{32}$/.test(uid))throw new RangeError('Invalid opaque UID');
  if(!['home','individual','group'].includes(mode)||!['therapist','patient'].includes(audience))throw new RangeError('Invalid calendar context');
  if(!Number.isSafeInteger(sequence)||sequence<0||sequence>2147483647)throw new RangeError('Invalid sequence');
  const from=utc(start),to=utc(end),updated=utc(stamp);
  if(from>=to)throw new RangeError('Invalid interval');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Physiotherapy//Calendar//EN','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+updated,'DTSTART:'+from,'DTEND:'+to,'SEQUENCE:'+sequence,'SUMMARY:Training','CLASS:PRIVATE','TRANSP:'+(mode==='home'&&audience==='therapist'?'TRANSPARENT':'OPAQUE'),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
 }
 const api=Object.freeze({serialize});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarEvent=api;
})(globalThis);
